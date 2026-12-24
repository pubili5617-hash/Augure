"""Régressions du mode histoire : mêmes règles, nouvelles rencontres."""
import os
import random

os.environ["AUGURE_SPEED"] = "0"
os.environ["AUGURE_GRACE"] = "0"

from fastapi.testclient import TestClient

from app import bots
from app.campaign import MISSIONS, REGIONS, opponents
from app.main import app
from app.rules import Game, score
from app.rooms import ARENAS


def test_campaign_every_mission_is_playable():
    assert list(MISSIONS) == list(range(1, 30))
    assert len(REGIONS) == 6
    for mission in MISSIONS.values():
        roster = opponents(mission)
        assert roster[0] == (mission["nom"], mission["portrait"])
        assert len(roster) == mission["bots"]
        assert len(set(name for name, _ in roster)) == len(roster)
        rng = random.Random(mission["id"])
        game = Game(mission["bots"] + 1, rng, rounds=mission["rounds"])
        while game.phase != "game_end":
            if game.phase in ("round_end", "trick_end"):
                game.advance()
            else:
                bots.act(game, game.turn, rng)
        assert len(game.history) == mission["rounds"]
        for rec in game.history:
            assert sum(rec["won"]) == rec["round"]
            assert sum(rec["bids"]) != rec["round"]
            assert rec["deltas"] == [score(b, w) for b, w in zip(rec["bids"], rec["won"])]


def test_narrative_is_independent_of_card_matches():
    from pathlib import Path
    js = Path("static/js/recit.js").read_text()
    assert "export function avancer" in js
    assert "Le miroir des Fous" in js
    assert "winning_index" not in js
    assert "joueurs" not in js


def get_game(ws):
    for _ in range(500):
        message = ws.receive_json()
        if message["t"] == "state" and message.get("game"):
            return message
    raise AssertionError("État du jeu manquant")


def test_campaign_character_and_reconnect():
    with TestClient(app) as client:
        for i in [1, 5, 10, 15, 20, 25, 29]:
            n = MISSIONS[i]
            with client.websocket_connect("/ws") as ws:
                # The server, not the client, chooses the campaign settings.
                ws.send_json({"t": "solo", "mission": i, "bots": 2, "rounds": 1, "name": "Voyageur"})
                seat = ws.receive_json()
                assert seat["t"] == "seat"
                state = get_game(ws)
                assert state["mission"] == i
                assert state["arena"] == ARENAS[n["c"]]
                assert len(state["players"]) == n["bots"] + 1
                assert state["game"]["rounds"] == n["rounds"]
                assert state["players"][1]["name"] == n["nom"]
                assert state["players"][1]["portrait"] == n["portrait"]
            with client.websocket_connect("/ws") as ws:
                ws.send_json({"t": "resume", "code": seat["code"], "token": seat["token"]})
                assert ws.receive_json()["t"] == "seat"
                repris = get_game(ws)
                assert repris["mission"] == i and repris["arena"] == ARENAS[n["c"]]
                ws.send_json({"t": "leave"})
        with client.websocket_connect("/ws") as ws:
            ws.send_json({"t": "solo", "mission": 99, "bots": 2, "rounds": 1, "name": "Test"})
            assert ws.receive_json()["t"] == "error"
        with client.websocket_connect("/ws") as ws:
            ws.send_json({"t": "solo", "bots": 2, "rounds": 3, "name": "Test"})
            state = get_game(ws)
            assert "mission" not in state
            assert state["game"]["rounds"] == 3


def test_campaign_assets_and_markup():
    with TestClient(app) as client:
        assert client.get("/api/sante").json() == {"ok": True}
        html = client.get("/").text
        for ident in ("recit-actions", "histoire-carte", "histoire-rencontre", "reglages-son", "volume-musique", "volume-effets",
                      "histoire-journal", "histoire-evenement", "mission-lancer", "parcours-niveaux", "mission-parties", "mission-total"):
            assert f'id="{ident}"' in html
        assert '<dialog id="histoire-rencontre"' in html
        assert html.index('<dialog id="histoire-rencontre"') > html.index('</dialog>', html.index('<dialog id="histoire"'))
        assert 'id="histoire-defis"' not in html
        assert client.get("/static/histoire/campagne.json").json() == REGIONS
        for file in ("carte-eldoria.webp", *(f"personnage-{k}.webp" for k in "MRABOF"), *(f"region-{k}.webp" for k in "MRABOF")):
            response = client.get(f"/static/histoire/{file}")
            assert response.status_code == 200 and response.headers["content-type"] == "image/webp"

        for arena in ARENAS:
            response = client.get("/static/decor/arene-" + arena + ".webp")
            assert response.status_code == 200 and response.headers["content-type"] == "image/webp"
            assert len(response.content) > 40_000
        assert client.get("/static/decor/taverne.webp").status_code == 200
        for ident in ("choix-avatar", "avatar-grille", "solo-arene", "salon-arene"):
            assert f'id="{ident}"' in html

        for file in ("eldoria.mp3", "fou.mp3"):
            response = client.get("/static/audio/" + file)
            assert response.status_code == 200 and response.headers["content-type"] == "audio/mpeg"
            assert len(response.content) > 10_000
