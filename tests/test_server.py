import os

os.environ["AUGURE_SPEED"] = "0"
os.environ["AUGURE_GRACE"] = "0"

import pytest
from fastapi.testclient import TestClient

from app import main, rooms


@pytest.fixture
def client():
    with TestClient(main.app) as c:
        yield c


def until(ws, test, limit=5000):
    for _ in range(limit):
        m = ws.receive_json()
        if test(m):
            return m
    raise AssertionError("message jamais reçu")


def kind(t):
    return lambda m: m["t"] == t


def play_on(ws, stop, initial=None):
    """Joue au plus simple jusqu'à ce que stop(état) soit vrai."""
    acted = None
    while True:
        s = initial if initial is not None else until(ws, kind("state"))
        initial = None
        g = s["game"]
        if g and stop(s):
            return s
        if not g:
            continue
        me = s["you"]
        mark = (g["round"], g["phase"], len(g["hand"]), g["bids"][me])
        if mark == acted:
            continue
        if g["phase"] == "round_end":
            ws.send_json({"t": "ready"})
        elif g["turn"] != me:
            continue
        elif g["phase"] == "bid":
            ws.send_json({"t": "bid", "v": g["legalBids"][0]})
        elif g["phase"] == "choose_trump":
            ws.send_json({"t": "trump", "v": "B"})
        elif g["phase"] == "play":
            ws.send_json({"t": "play", "v": g["legal"][0]})
        else:
            continue
        acted = mark


def test_pages(client):
    assert client.get("/api/sante").json() == {"ok": True}
    assert "Augure" in client.get("/s/ABCD").text
    names = client.get("/api/portraits").json()
    assert {"braises", "marees", "ronces", "astres", "oracle", "follet"} <= set(names)
    for url in names.values():
        assert client.get(url).status_code == 200


def test_interface_versionnee_et_sans_cache(client):
    import re
    from urllib.parse import urljoin

    # L'accueil et les invitations ne doivent jamais réutiliser un ancien HTML.
    for path in ("/", "/s/ABCD"):
        page = client.get(path)
        assert page.headers["cache-control"] == "no-store"
        assert f'{main.ASSET_PREFIX}/style.css' in page.text
        script = re.search(r'<script type="module" src="([^"]+)"', page.text)[1]
        assert script == f"{main.ASSET_PREFIX}/js/app.js"
        js = client.get(script)
        assert js.status_code == 200 and "Annonce à l’aveugle" in js.text
        # Tous les imports JS relatifs utilisent le même préfixe de version.
        for module in re.findall(r"from '(\./[^']+)'", js.text):
            assert client.get(urljoin(script, module)).status_code == 200
        assert client.get(f"{main.ASSET_PREFIX}/style.css").status_code == 200
        assert client.get(f"{main.ASSET_PREFIX}/fonts/grenze-gotisch-latin-600-normal.woff2").status_code == 200
    assert client.get("/static/js/app.js").headers["cache-control"] == "no-store"
    assert client.get("/static/style.css").headers["cache-control"] == "no-store"


def test_cinematique_et_univers(client):
    import re
    page = client.get("/").text
    assert 'id="intro"' in page and 'id="intro-passer"' in page
    assert 'id="intro-revoir"' in page
    assert len(re.findall('data-scene hidden', page)) == 5
    # Images chargées au lancement de l'intro seulement, toutes servies par FastAPI.
    sources = re.findall(r'data-src="([^"]+)"', page)
    assert len(sources) == 8
    for url in sources:
        assert url.startswith(main.ASSET_PREFIX)
        response = client.get(url)
        assert response.status_code == 200 and response.headers["content-type"] == "image/webp"
    intro = client.get(f"{main.ASSET_PREFIX}/js/intro.js").text
    assert "sessionStorage" in intro and "prefers-reduced-motion" in intro
    cartes = client.get(f"{main.ASSET_PREFIX}/js/cartes.js").text
    assert all(role in cartes for role in ("Moussaillon", "Capitaine", "Roi gobelin", "Monarque", "Cheffe de clan"))


def test_portraits_du_paquet_complet(client):
    from app.rules import DECK
    import hashlib

    peuples = dict(B="braises", M="marees", R="ronces", A="astres", O="oracle", F="follet")
    portraits = client.get("/api/portraits").json()
    images = []
    for c in DECK:
        url = portraits[f"{peuples[c[0]]}-{c[1:]}"]
        response = client.get(url)
        assert response.status_code == 200
        assert response.headers["content-type"] == "image/webp"
        images.append(hashlib.sha256(response.content).hexdigest())
    assert len(images) == len(set(images)) == 60


def test_solo_complet_puis_rejouer(client):
    with client.websocket_connect("/ws") as ws:
        ws.send_json({"t": "solo", "name": "Ada", "bots": 5})
        s = play_on(ws, lambda s: s["game"]["phase"] == "game_end")
        assert s["game"]["round"] == 10 and len(s["game"]["history"]) == 10
        ws.send_json({"t": "again"})
        s = until(ws, lambda m: m["t"] == "state" and m["game"] and m["game"]["round"] == 1)
        assert len(s["players"]) == 6


def test_salon_amis_et_reconnexion(client):
    with client.websocket_connect("/ws") as a:
        a.send_json({"t": "create", "name": "Ada"})
        code = until(a, kind("seat"))["code"]
        assert len(code) == 4 and code.isalpha()
        b = client.websocket_connect("/ws").__enter__()
        b.send_json({"t": "join", "code": code.lower(), "name": "ada"})
        token = until(b, kind("seat"))["token"]
        s = until(b, kind("state"))
        assert [p["name"] for p in s["players"]] == ["Ada", "ada 2"]
        b.send_json({"t": "start"})
        assert "hôte" in until(b, kind("error"))["msg"]
        a.send_json({"t": "start"})
        assert "3 à 6" in until(a, kind("error"))["msg"]
        a.send_json({"t": "bots", "count": 1})
        a.send_json({"t": "start"})
        s = until(b, lambda m: m["t"] == "state" and m["game"])
        assert len(s["players"]) == 3 and s["game"]["hand"] == []
        assert s["game"]["blind"] and s["game"]["counts"] == [1, 1, 1]
        assert s["game"]["visibleCards"][s["you"]] is None
        assert "token" not in str(s)
        # b disparaît : un bot le relaie, la partie avance sans lui.
        b.__exit__(None, None, None)
        s = play_on(a, lambda s: s["game"]["round"] == 3)
        assert s["players"][1] == {"name": "ada 2", "bot": False, "on": False}
        # b revient à sa place, avec l'état complet.
        with client.websocket_connect("/ws") as b2:
            b2.send_json({"t": "resume", "code": code, "token": token})
            s = until(b2, kind("state"))
            assert s["you"] == 1 and s["game"]["round"] == 3
            # Le même siège ouvert ailleurs remplace l'ancien onglet.
            with client.websocket_connect("/ws") as b3:
                b3.send_json({"t": "resume", "code": code, "token": token})
                until(b3, kind("state"))
                until(b2, kind("replaced"))
        with client.websocket_connect("/ws") as c:
            c.send_json({"t": "join", "code": code, "name": "Tard"})
            assert "commencé" in until(c, kind("error"))["msg"]
            c.send_json({"t": "resume", "code": code, "token": "faux"})
            until(c, kind("gone"))


def test_messages_invalides(client):
    with client.websocket_connect("/ws") as ws:
        for bad in ("[]", "{", "null", '"x"', "x" * 5000):
            ws.send_text(bad)
        ws.send_json({"t": "join", "code": ["A"]})
        assert "code" in until(ws, kind("error"))["msg"]
        ws.send_json({"t": "bid", "v": 1})
        until(ws, kind("error"))
        ws.send_json({"t": "solo", "name": 3, "bots": 2})
        s = until(ws, kind("state"))
        assert s["players"][0]["name"] == "Voyageur"
        for v in ("Z9", None, ["B1"], {"a": 1}):
            ws.send_json({"t": "play", "v": v})
            until(ws, kind("error"))
        ws.send_json({"t": "leave"})
        until(ws, kind("left"))


def test_depart_et_menage(client):
    with client.websocket_connect("/ws") as a, client.websocket_connect("/ws") as b:
        a.send_json({"t": "create", "name": "Ada"})
        code = until(a, kind("seat"))["code"]
        b.send_json({"t": "join", "code": code, "name": "Bo"})
        until(b, kind("state"))
        a.send_json({"t": "leave"})
        s = until(b, lambda m: m["t"] == "state" and len(m["players"]) == 1)
        assert s["host"] == 0
        b.send_json({"t": "leave"})
        until(b, kind("left"))
        main.lobby.sweep()
        assert code not in main.lobby.rooms


def test_solo_manches_personnalisees(client):
    with client.websocket_connect("/ws") as ws:
        for bad in (0, 21, True, "5"):
            ws.send_json({"t": "solo", "bots": 2, "rounds": bad})
            assert "manches" in until(ws, kind("error"))["msg"]
        ws.send_json({"t": "solo", "bots": 2, "rounds": 3})
        s = play_on(ws, lambda s: s["game"]["phase"] == "game_end")
        assert s["game"]["round"] == s["game"]["rounds"] == 3
        assert len(s["game"]["history"]) == 3
        assert s["game"]["trumpCard"] is None
        ws.send_json({"t": "again"})
        s = until(ws, lambda m: m["t"] == "state" and m["game"] and m["game"]["round"] == 1)
        assert s["game"]["rounds"] == 3


def test_salon_manches_personnalisees(client):
    with client.websocket_connect("/ws") as host, client.websocket_connect("/ws") as guest:
        host.send_json({"t": "create", "name": "Ada"})
        code = until(host, kind("seat"))["code"]
        guest.send_json({"t": "join", "code": code, "name": "Bo"})
        until(guest, kind("state"))
        guest.send_json({"t": "rounds", "count": 5})
        assert "hôte" in until(guest, kind("error"))["msg"]
        host.send_json({"t": "rounds", "count": 20})
        s = until(guest, lambda m: m["t"] == "state" and m["rounds"] == 20)
        assert s["maxRounds"] == 20
        host.send_json({"t": "bots", "count": 4})
        s = until(guest, lambda m: m["t"] == "state" and m["rounds"] == 10)
        assert s["maxRounds"] == 10
        host.send_json({"t": "rounds", "count": 11})
        assert "manches" in until(host, kind("error"))["msg"]
        host.send_json({"t": "rounds", "count": None})
        until(guest, lambda m: m["t"] == "state" and m["rounds"] is None)
        host.send_json({"t": "rounds", "count": 5})
        until(guest, lambda m: m["t"] == "state" and m["rounds"] == 5)
        host.send_json({"t": "start"})
        s = until(guest, lambda m: m["t"] == "state" and m["game"])
        assert s["game"]["rounds"] == 5 and len(s["players"]) == 6
        host.send_json({"t": "rounds", "count": 2})
        assert "Impossible" in until(host, kind("error"))["msg"]


def test_annonce_interdite_websocket(client):
    # Trois humains, aucun bot ; une seule manche, donc sans atout fixe.
    with client.websocket_connect("/ws") as a, client.websocket_connect("/ws") as b, client.websocket_connect("/ws") as c:
        a.send_json({"t": "create", "name": "A"})
        code = until(a, kind("seat"))["code"]
        for ws, name in [(b, "B"), (c, "C")]:
            ws.send_json({"t": "join", "code": code, "name": name})
            until(ws, kind("seat"))
        a.send_json({"t": "rounds", "count": 1})
        a.send_json({"t": "start"})
        sockets = [a, b, c]
        initial = [until(ws, lambda m: m["t"] == "state" and m["game"]) for ws in sockets]
        state = initial[0]
        dealer = state["game"]["dealer"]
        # Chaque carte n'est révélée qu'aux deux autres joueurs.
        dealt = [initial[(p + 1) % 3]["game"]["visibleCards"][p] for p in range(3)]
        assert len(set(dealt)) == 3 and None not in dealt
        for p, message in enumerate(initial):
            g = message["game"]
            assert g["blind"] and g["hand"] == [] and g["legal"] == []
            assert g["counts"] == [1, 1, 1]
            assert g["visibleCards"] == [None if j == p else dealt[j] for j in range(3)]
        for p, val in [((dealer + 1) % 3, 1), ((dealer + 2) % 3, 0)]:
            ws = sockets[p]
            s = initial[p] if initial[p]["game"]["turn"] == p else until(ws, lambda m: m["t"] == "state" and m["game"] and m["game"]["turn"] == p)
            assert s["game"]["legalBids"] == [0, 1]
            ws.send_json({"t": "bid", "v": val})
        ws = sockets[dealer]
        s = until(ws, lambda m: m["t"] == "state" and m["game"] and m["game"]["turn"] == dealer)
        assert s["game"]["legalBids"] == [1]
        ws.send_json({"t": "bid", "v": 0})
        assert "Vous ne pouvez pas annoncer ce nombre" in until(ws, kind("error"))["msg"]
        ws.send_json({"t": "bid", "v": 1})
        s = until(ws, lambda m: m["t"] == "state" and m["game"] and m["game"]["phase"] == "play")
        assert sum(s["game"]["bids"]) == 2
        for p, other_ws in enumerate(sockets):
            revealed = s if p == dealer else until(other_ws, lambda m: m["t"] == "state" and m["game"] and m["game"]["phase"] == "play")
            assert not revealed["game"]["blind"]
            assert revealed["game"]["hand"] == [dealt[p]]
            assert revealed["game"]["visibleCards"] == [None, None, None]


@pytest.mark.parametrize("kind", ["O", "F"])
def test_visibilite_reconnexion_et_atout(kind):
    import random
    from app.rules import Game
    room = rooms.Room("TEST", solo=False)
    for i in range(4):
        room.add_human(str(i))
    g = room.game = next(g for seed in range(1000)
                         if (g := Game(4, random.Random(seed), dealer=0)).trump_card[0] == kind)
    assert g.phase == ("choose_trump" if kind == "O" else "bid") and g.turn == 1 and g.trump is None
    for p in range(4):
        view = room.view(p)["game"]
        assert view["blind"] and view["hand"] == []
        assert view["trump"] is None and view["trumpCard"][0] == kind
        assert view["visibleCards"] == [None if p == i else g.hands[i][0] for i in range(4)]
    with pytest.raises(main.RuleError):
        room.act(room.seats[0], "trump", "B")
    if kind == "O":
        room.act(room.seats[1], "trump", "B")
        assert g.trump == "B" and g.turn == 1 and g.phase == "bid"
    else:
        with pytest.raises(main.RuleError):
            room.act(room.seats[1], "trump", "B")
        assert g.trump is None and g.phase == "bid"
    assert room.view(0)["game"]["blind"]
    g._deal(2)
    for p in range(4):
        view = room.view(p)["game"]
        assert not view["blind"] and view["hand"] == g.hands[p]
        assert view["visibleCards"] == [None] * 4


def test_avatar_facultatif_partage_et_reconnexion(client):
    import base64

    from pathlib import Path
    data = (Path(__file__).parent / "fixtures" / "avatar.jpg").read_bytes()
    photo = "data:image/jpeg;base64," + base64.b64encode(data).decode()
    assert 1000 < len(photo) < main.AVATAR_MAX
    assert main.jpeg_dimensions(data) == (96, 96)
    assert data.startswith(b"\xff\xd8\xff") and data.endswith(b"\xff\xd9")
    with client.websocket_connect("/ws") as host:
        host.send_json({"t": "create", "name": "Ada", "avatar": photo})
        seat = until(host, kind("seat"))
        assert until(host, kind("state"))["players"][0]["avatar"] == photo
        with client.websocket_connect("/ws") as guest:
            for invalide in ["https://example.com/image.jpg", "data:image/svg+xml;base64,AAAA", "data:image/jpeg;base64,AAAA", "data:image/jpeg;base64," + "A" * 14200]:
                guest.send_json({"t": "join", "name": "Bo", "code": seat["code"], "avatar": invalide})
                assert "Photo" in until(guest, kind("error"))["msg"]
            guest.send_json({"t": "join", "name": "Bo", "code": seat["code"]})
            s = until(guest, kind("state"))
            assert s["players"][0]["avatar"] == photo
            assert "avatar" not in s["players"][1]
        with client.websocket_connect("/ws") as back:
            back.send_json({"t": "resume", "code": seat["code"], "token": seat["token"]})
            assert until(back, kind("state"))["players"][0]["avatar"] == photo
            back.send_json({"t": "leave"})
            until(back, kind("left"))


def test_noms_et_compatibilite_cartes(client):
    page = client.get("/").text
    for peuple in ("Pirates", "Gobelins", "Aristocrates", "Clans du désert"):
        assert f"<h2>{peuple}</h2>" in page
    assert 'id="photo-fichier"' in page
    portraits = client.get("/api/portraits").json()
    for type_ in ("oracle", "follet"):
        for i in range(1, 5):
            r = client.get(portraits[f"{type_}-{i}-compat"])
            assert r.status_code == 200 and r.headers["content-type"] == "image/jpeg"
            assert r.content.startswith(b"\xff\xd8\xff")



def test_avatar_des_cartes_et_arene_partagee(client):
    # Seuls les IDs exacts des 60 cartes sont acceptés par le serveur.
    cartes = [f"carte:{k}{i}" for k in "BMRAOF" for i in range(1, (4 if k in "OF" else 13) + 1)]
    assert len(cartes) == 60
    assert all(main.clean_avatar(c) == c for c in cartes)
    for mauvais in ["carte:M0", "carte:M14", "carte:F5", "carte:O01", "carte:M1/../../", "carte:<svg>", "carte:x1"]:
        with pytest.raises(main.RuleError):
            main.clean_avatar(mauvais)
    with client.websocket_connect("/ws") as h, client.websocket_connect("/ws") as g:
        h.send_json({"t": "create", "name": "Hôte", "avatar": "carte:M12"})
        siege = until(h, kind("seat"))
        g.send_json({"t": "join", "name": "Invité", "code": siege["code"], "avatar": "carte:F2"})
        gs = until(g, kind("seat"))
        s = until(g, kind("state"))
        assert [p["avatar"] for p in s["players"]] == ["carte:M12", "carte:F2"]
        assert s["arenaMode"] == "random"
        g.send_json({"t": "arena", "mode": "taverne"})
        assert "hôte" in until(g, kind("error"))["msg"]
        h.send_json({"t": "arena", "mode": "inconnue"})
        assert "arène" in until(h, kind("error"))["msg"]
        h.send_json({"t": "arena", "mode": "taverne"})
        until(g, lambda m: m["t"] == "state" and m["arenaMode"] == "taverne")
        h.send_json({"t": "bots", "count": 1})
        h.send_json({"t": "start"})
        a = until(h, lambda m: m["t"] == "state" and m["game"])
        b = until(g, lambda m: m["t"] == "state" and m["game"])
        assert a["arena"] == b["arena"] == "taverne"
        h.send_json({"t": "arena", "mode": "random"})
        assert "Impossible" in until(h, kind("error"))["msg"]
        with client.websocket_connect("/ws") as reprise:
            reprise.send_json({"t": "resume", "code": gs["code"], "token": gs["token"]})
            until(reprise, kind("seat"))
            s = until(reprise, kind("state"))
            assert s["arena"] == "taverne" and s["players"][1]["avatar"] == "carte:F2"


@pytest.mark.parametrize("mode", ["random", "taverne"])
def test_arene_solo_classique(client, mode):
    with client.websocket_connect("/ws") as ws:
        ws.send_json({"t": "solo", "bots": 2, "rounds": 2, "arena": mode})
        until(ws, kind("seat"))
        s = until(ws, lambda m: m["t"] == "state" and m["game"])
        assert s["arena"] in (rooms.ARENAS if mode == "random" else ["taverne"])
        assert s["arenaMode"] == mode
        arena = s["arena"]
        s = play_on(ws, lambda m: m["game"]["round"] == 2, initial=s)
        assert s["arena"] == arena
