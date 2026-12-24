"""Salons : joueurs, connexions et déroulement temporel des parties."""
from __future__ import annotations

import asyncio
import logging
import os
import random
import secrets
import time
from dataclasses import dataclass, field

from . import bots
from .campaign import opponents
from .rules import MAX_PLAYERS, MIN_PLAYERS, Game, RuleError, led_suit, round_count

log = logging.getLogger("augure")

SPEED = float(os.environ.get("AUGURE_SPEED", "1"))  # 0 = instantané (tests)
GRACE = float(os.environ.get("AUGURE_GRACE", "30"))  # avant qu'un bot relaie un absent
ROOM_TTL = 45 * 60      # salon sans personne de connecté
LOBBY_TTL = 10 * 60     # absent d'un salon pas encore lancé
ROUND_TIMEOUT = 40      # attente du « Continuer » entre amis
MAX_ROOMS = 500
CODE_LETTERS = "ABCDEFGHJKLMNPRSTUVWXYZ"
ARENAS = ("marees", "ronces", "astres", "braises", "astralis", "fous")
ARENA_MODES = ("random", "taverne")

def arena_mode(value):
    if value is None:
        return "random"
    if not isinstance(value, str) or value not in ARENA_MODES:
        raise RuleError("Choisissez une arène aléatoire ou la taverne.")
    return value

BOT_NAMES = ["Isaure", "Corentin", "Maëlle", "Taran", "Oriane", "Silvère", "Édern", "Nolwenn"]


class Conn:
    """Une connexion : file d'envoi, pour qu'un client lent ne bloque personne."""

    def __init__(self, ws):
        self.ws = ws
        self.queue: asyncio.Queue = asyncio.Queue(maxsize=64)

    def send(self, message: dict) -> None:
        try:
            self.queue.put_nowait(message)
        except asyncio.QueueFull:
            # L'état complet est renvoyé à la reconnexion : rien n'est perdu.
            self.close()

    def close(self) -> None:
        while not self.queue.empty():
            self.queue.get_nowait()
        self.queue.put_nowait(None)

    async def writer(self) -> None:
        try:
            while (message := await self.queue.get()) is not None:
                await asyncio.wait_for(self.ws.send_json(message), 10)
            await asyncio.wait_for(self.ws.close(), 5)
        except Exception:  # connexion morte : la boucle de lecture fait le ménage
            pass


@dataclass(eq=False)
class Seat:
    name: str
    is_bot: bool = False
    avatar: str | None = None
    token: str = field(default_factory=lambda: secrets.token_urlsafe(18))
    conn: Conn | None = None
    left: bool = False
    since: float = field(default_factory=time.monotonic)  # dernier changement de présence
    portrait: str | None = None

    @property
    def human(self) -> bool:
        return not self.is_bot and not self.left


class Room:
    def __init__(self, code: str, solo: bool):
        self.code, self.solo = code, solo
        self.seats: list[Seat] = []
        self.bots = 0
        self.mission: dict | None = None
        self.arena_mode = "random"
        self.arena: str | None = None
        self.rounds: int | None = None  # None = toutes les manches possibles
        self.host: Seat | None = None
        self.game: Game | None = None
        self.ready: set[int] = set()
        self.fresh_deal = False
        self.rng = random.Random()
        self.wake = asyncio.Event()
        self.task: asyncio.Task | None = None
        self.touched = time.monotonic()

    # -- présence ------------------------------------------------------------
    def anyone(self) -> bool:
        return any(s.conn for s in self.seats)

    def unique_name(self, name: str) -> str:
        taken = {s.name.casefold() for s in self.seats}
        base, k = name, 2
        while name.casefold() in taken:
            name, k = f"{base} {k}", k + 1
        return name

    def add_human(self, name: str, avatar: str | None = None) -> Seat:
        if self.game:
            raise RuleError("Cette partie a déjà commencé.")
        if len(self.seats) >= MAX_PLAYERS:
            raise RuleError("Ce salon est complet.")
        seat = Seat(self.unique_name(name), avatar=avatar)
        self.seats.append(seat)
        self.host = self.host or seat
        self.bots = min(self.bots, MAX_PLAYERS - len(self.seats))
        self._clamp_rounds()
        return seat

    def attach(self, seat: Seat, conn: Conn) -> None:
        if seat.conn and seat.conn is not conn:
            seat.conn.send({"t": "replaced"})
            seat.conn.queue.put_nowait(None) if not seat.conn.queue.full() else seat.conn.close()
        seat.conn, seat.since = conn, time.monotonic()
        self.changed()

    def detach(self, seat: Seat, conn: Conn) -> None:
        if seat.conn is conn:
            seat.conn, seat.since = None, time.monotonic()
            self.changed()

    def leave(self, seat: Seat) -> None:
        """Départ volontaire : en partie, un bot reprend définitivement le siège."""
        seat.conn, seat.left = None, True
        seat.avatar = None
        if not self.game:
            self.seats.remove(seat)
        self._pick_host()
        self.changed()

    def _pick_host(self) -> None:
        if self.host not in self.seats or not self.host.human:
            humans = [s for s in self.seats if s.human]
            self.host = next((s for s in humans if s.conn), humans[0] if humans else None)

    def sweep(self, now: float) -> bool:
        """Ménage périodique ; renvoie False si le salon doit disparaître."""
        if self.anyone():
            self.touched = now
        if not any(s.human for s in self.seats) or now - self.touched > ROOM_TTL:
            return False
        if not self.game:
            gone = [s for s in self.seats if not s.conn and now - s.since > LOBBY_TTL]
            if gone and self.anyone():
                self.seats = [s for s in self.seats if s not in gone]
                self._pick_host()
                self.changed()
        if self.host and not self.host.conn and now - self.host.since > 60:
            other = next((s for s in self.seats if s.human and s.conn), None)
            if other:
                self.host = other
                self.changed()
        return True

    # -- actions des joueurs ---------------------------------------------------
    @property
    def max_rounds(self) -> int:
        total = len(self.seats) + (0 if self.game else self.bots)
        return round_count(max(MIN_PLAYERS, total))

    def _clamp_rounds(self) -> None:
        if self.rounds is not None:
            self.rounds = min(self.rounds, self.max_rounds)

    def set_rounds(self, seat: Seat, count) -> None:
        self._host_only(seat)
        if self.game:
            raise RuleError("Impossible maintenant.")
        if count is not None and (type(count) is not int or not 1 <= count <= self.max_rounds):
            raise RuleError(f"Choisissez de 1 à {self.max_rounds} manches.")
        self.rounds = count
        self.changed()

    def set_arena(self, seat: Seat, mode) -> None:
        self._host_only(seat)
        if self.game:
            raise RuleError("Impossible maintenant.")
        self.arena_mode = arena_mode(mode)
        self.changed()

    def set_bots(self, seat: Seat, count) -> None:
        self._host_only(seat)
        if self.game or type(count) is not int:
            raise RuleError("Impossible maintenant.")
        self.bots = max(0, min(count, MAX_PLAYERS - len(self.seats)))
        self._clamp_rounds()
        self.changed()

    def start(self, seat: Seat) -> None:
        self._host_only(seat)
        if self.game:
            raise RuleError("La partie est déjà lancée.")
        total = len(self.seats) + self.bots
        if not MIN_PLAYERS <= total <= MAX_PLAYERS:
            raise RuleError("Il faut de 3 à 6 joueurs : ajoutez des bots.")
        self._clamp_rounds()
        # Une seule arène par partie, partagée par tous et conservée à la reconnexion.
        self.arena = ARENAS[self.mission["c"]] if self.mission else (
            "taverne" if self.arena_mode == "taverne" else secrets.choice(ARENAS))
        names = opponents(self.mission) if self.mission else [(name, None) for name in self.rng.sample(BOT_NAMES, len(BOT_NAMES))]
        for name, portrait in names[:self.bots]:
            self.seats.append(Seat(self.unique_name(name), is_bot=True, portrait=portrait))
        self.game = Game(total, self.rng, rounds=self.rounds)
        self.ready.clear()
        self.fresh_deal = True
        self.task = asyncio.create_task(self._run())
        self.changed()

    def again(self, seat: Seat) -> None:
        """Après la fin : retour au salon (ou nouvelle partie directe en solo)."""
        self._host_only(seat)
        if not self.game or self.game.phase != "game_end":
            raise RuleError("La partie n'est pas finie.")
        self.game = None
        self.arena = None
        self.seats = [s for s in self.seats if s.human]
        if self.solo:
            self.start(seat)
        else:
            self.changed()

    def act(self, seat: Seat, kind: str, arg) -> None:
        if not self.game:
            raise RuleError("La partie n'a pas commencé.")
        p = self.seats.index(seat)
        if kind == "ready":
            if self.game.phase == "round_end":
                self.ready.add(p)
        elif kind == "bid":
            self.game.bid(p, arg)
        elif kind == "play":
            self.game.play(p, arg)
        else:
            self.game.choose_trump(p, arg)
        self.changed()

    def _host_only(self, seat: Seat) -> None:
        if seat is not self.host:
            raise RuleError("Seul l'hôte du salon peut faire cela.")

    # -- déroulement -----------------------------------------------------------
    def changed(self) -> None:
        self.broadcast()
        self.wake.set()

    async def _wait(self, timeout: float | None) -> None:
        self.wake.clear()
        try:
            await asyncio.wait_for(self.wake.wait(), timeout)
        except TimeoutError:
            pass

    async def _run(self) -> None:
        game = self.game
        try:
            while self.game is game and game.phase != "game_end":
                if not self.anyone():
                    await self._wait(None)  # tout le monde est parti : pause
                elif game.phase == "trick_end":
                    await asyncio.sleep(2.1 * SPEED)
                    game.advance()
                    self.changed()
                elif game.phase == "round_end":
                    await self._round_break(game)
                    if self.game is game and self.anyone():
                        self.ready.clear()
                        self.fresh_deal = True
                        game.advance()
                        self.changed()
                else:
                    await self._turn(game)
        except Exception:
            log.exception("Salon %s : partie interrompue", self.code)

    async def _round_break(self, game: Game) -> None:
        connected = lambda: {i for i, s in enumerate(self.seats) if s.conn}
        humans = sum(s.human for s in self.seats)
        end = time.monotonic() + ROUND_TIMEOUT
        while self.anyone() and not connected() <= self.ready:
            # Seul face aux bots : on prend son temps.
            left = end - time.monotonic() if humans > 1 else None
            if left is not None and left <= 0:
                break
            await self._wait(left)

    async def _turn(self, game: Game) -> None:
        if self.fresh_deal:
            self.fresh_deal = False
            await asyncio.sleep(3.2 * SPEED)  # le temps de la distribution
            return
        p = game.turn
        seat = self.seats[p]
        if seat.human:
            if seat.conn:
                return await self._wait(None)
            absent = time.monotonic() - seat.since
            if absent < GRACE:
                return await self._wait(GRACE - absent)
        await asyncio.sleep(self.rng.uniform(0.8, 1.4) * SPEED)
        # Le joueur a pu revenir, ou jouer, pendant la réflexion du bot.
        if game.turn == p and not seat.conn and game.phase != "trick_end":
            bots.act(game, p, self.rng)
            self.changed()

    # -- vues --------------------------------------------------------------------
    def view(self, me: int) -> dict:
        out = {
            "t": "state", "code": self.code, "solo": self.solo, "you": me,
            **({"mission": self.mission["id"]} if self.mission else {}),
            "host": self.seats.index(self.host) if self.host in self.seats else None,
            "bots": self.bots, "rounds": self.rounds, "maxRounds": self.max_rounds,
            "arenaMode": self.arena_mode, "arena": self.arena,
            "players": [
                {"name": s.name, "bot": not s.human, "on": s.is_bot or s.left or bool(s.conn),
                 **({"avatar": s.avatar} if s.avatar and s.human else {}),
                 **({"portrait": s.portrait} if s.portrait and s.is_bot else {})}
                for s in self.seats
            ],
            "game": None,
        }
        if g := self.game:
            out["game"] = {
                "round": g.round, "rounds": g.rounds, "phase": g.phase, "dealer": g.dealer,
                "turn": g.turn, "hand": [] if g.blind else g.hands[me],
                "blind": g.blind, "visibleCards": g.visible_cards(me),
                "legal": g.legal(me), "legalBids": g.legal_bids(me),
                "counts": [len(h) for h in g.hands], "trumpCard": g.trump_card,
                "trump": g.trump, "ledSuit": led_suit(g.table()), "trick": g.trick, "winner": g.winner, "bids": g.bids,
                "won": g.won, "scores": g.scores, "history": g.history,
                "ready": sorted(self.ready),
            }
        return out

    def broadcast(self) -> None:
        for i, seat in enumerate(self.seats):
            if seat.conn:
                seat.conn.send(self.view(i))


class Lobby:
    """Registre de tous les salons du serveur (en mémoire)."""

    def __init__(self):
        self.rooms: dict[str, Room] = {}

    def create(self, solo: bool) -> Room:
        if len(self.rooms) >= MAX_ROOMS:
            raise RuleError("Trop de parties en cours, réessayez plus tard.")
        while (code := "".join(secrets.choice(CODE_LETTERS) for _ in range(4))) in self.rooms:
            pass
        room = self.rooms[code] = Room(code, solo)
        return room

    def get(self, code) -> Room | None:
        return self.rooms.get(code.strip().upper()) if isinstance(code, str) else None

    def find_seat(self, code, token) -> tuple[Room, Seat] | None:
        room = self.get(code)
        if room and isinstance(token, str):
            for s in room.seats:
                if s.human and secrets.compare_digest(s.token.encode(), token.encode()):
                    return room, s
        return None

    def sweep(self) -> None:
        now = time.monotonic()
        for code, room in list(self.rooms.items()):
            if not room.sweep(now):
                if room.task:
                    room.task.cancel()
                del self.rooms[code]

    async def janitor(self) -> None:
        while True:
            await asyncio.sleep(20)
            try:
                self.sweep()
            except Exception:
                log.exception("Ménage des salons")

