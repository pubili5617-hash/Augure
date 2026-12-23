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


def play_on(ws, stop):
    """Joue au plus simple jusqu'à ce que stop(état) soit vrai."""
    acted = None
    while True:
        s = until(ws, kind("state"))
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
        assert len(s["players"]) == 3 and len(s["game"]["hand"]) == 1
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
    # Trois humains, aucun bot ; une seule manche pour éviter un choix d'atout.
    with client.websocket_connect("/ws") as a, client.websocket_connect("/ws") as b, client.websocket_connect("/ws") as c:
        a.send_json({"t": "create", "name": "A"})
        code = until(a, kind("seat"))["code"]
        for ws, name in [(b, "B"), (c, "C")]:
            ws.send_json({"t": "join", "code": code, "name": name})
            until(ws, kind("seat"))
        a.send_json({"t": "rounds", "count": 1})
        a.send_json({"t": "start"})
        sockets = [a, b, c]
        state = until(a, lambda m: m["t"] == "state" and m["game"])
        dealer = state["game"]["dealer"]
        for p, val in [((dealer + 1) % 3, 1), ((dealer + 2) % 3, 0)]:
            ws = sockets[p]
            s = state if p == 0 and state["game"]["turn"] == p else until(ws, lambda m: m["t"] == "state" and m["game"] and m["game"]["turn"] == p)
            assert s["game"]["legalBids"] == [0, 1]
            ws.send_json({"t": "bid", "v": val})
        ws = sockets[dealer]
        s = until(ws, lambda m: m["t"] == "state" and m["game"] and m["game"]["turn"] == dealer)
        assert s["game"]["legalBids"] == [1]
        ws.send_json({"t": "bid", "v": 0})
        assert "Dernière annonce" in until(ws, kind("error"))["msg"]
        ws.send_json({"t": "bid", "v": 1})
        s = until(ws, lambda m: m["t"] == "state" and m["game"] and m["game"]["phase"] == "play")
        assert sum(s["game"]["bids"]) == 2
