"""Serveur web d'Augure : fichiers statiques et WebSocket de jeu."""
from __future__ import annotations

import asyncio
import base64
import binascii
import hashlib
import json
import re
import unicodedata
from contextlib import asynccontextmanager
from pathlib import Path
from urllib.parse import quote

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles

from .rooms import Conn, Lobby, Room, Seat, arena_mode
from .campaign import mission_for
from .rules import RuleError, round_count

STATIC = Path(__file__).resolve().parent.parent / "static"
PORTRAITS = STATIC / "portraits"
IMAGE_TYPES = (".webp", ".jpg", ".jpeg", ".png")


def asset_revision() -> str:
    """Versionner l'interface et ses modules, y compris les imports relatifs."""
    digest = hashlib.sha256()
    for path in sorted(p for p in STATIC.rglob("*") if p.is_file()):
        if path.is_relative_to(PORTRAITS):
            continue  # Les portraits ont déjà leur propre URL versionnée.
        digest.update(path.relative_to(STATIC).as_posix().encode())
        digest.update(path.read_bytes())
    return digest.hexdigest()[:16]


ASSET_PREFIX = f"/assets/{asset_revision()}"

lobby = Lobby()


@asynccontextmanager
async def lifespan(_: FastAPI):
    task = asyncio.create_task(lobby.janitor())
    yield
    task.cancel()


app = FastAPI(title="Augure", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def headers(request, call_next):
    response = await call_next(request)
    # Ne pas conserver une ancienne page ou un ancien script non versionné.
    # Les URL des modules actuels changent automatiquement à chaque modification.
    content_type = response.headers.get("content-type", "")
    if content_type.startswith("text/html") or (
        request.url.path.startswith("/static/") and request.url.path.endswith((".js", ".css"))
    ):
        response.headers["Cache-Control"] = "no-store"
    else:
        response.headers.setdefault("Cache-Control", "no-cache")
    response.headers["X-Content-Type-Options"] = "nosniff"
    return response


@app.get("/api/sante")
async def health():
    return {"ok": True}


def plain(text: str) -> str:
    """« Marées » → « marees » : les noms de fichiers envoyés d'un téléphone varient."""
    text = unicodedata.normalize("NFD", text.lower())
    return "".join(c for c in text if not unicodedata.combining(c)).strip()


@app.get("/api/portraits")
async def portraits():
    """Nom → adresse. Une image déposée dans portraits/ prime sur le remplacement."""
    found = {}
    for folder in (PORTRAITS / "remplacement", PORTRAITS):
        files = [f for f in folder.iterdir() if f.suffix.lower() in IMAGE_TYPES]
        # Le format le plus léger est lu en dernier, donc l'emporte.
        for f in sorted(files, key=lambda f: -IMAGE_TYPES.index(f.suffix.lower())):
            url = quote(f.relative_to(STATIC).as_posix())
            revision = hashlib.sha256(f.read_bytes()).hexdigest()[:16]
            found[plain(f.stem)] = f"/static/{url}?v={revision}"
    return found


@app.get("/")
@app.get("/s/{code}")
async def index(code: str = ""):
    html = (STATIC / "index.html").read_text(encoding="utf-8")
    return HTMLResponse(html.replace('"/static/', f'"{ASSET_PREFIX}/'))


app.mount(ASSET_PREFIX, StaticFiles(directory=STATIC), name="assets")
app.mount("/static", StaticFiles(directory=STATIC), name="static")


def clean_name(raw) -> str:
    text = raw if isinstance(raw, str) else ""
    text = "".join(c for c in text if not unicodedata.category(c).startswith("C"))
    return " ".join(text.split())[:14].strip() or "Voyageur"


AVATAR_MAX = 14_000
AVATAR_PREFIX = "data:image/jpeg;base64,"


def jpeg_dimensions(data: bytes) -> tuple[int, int] | None:
    """Lire les dimensions du segment JPEG SOF, sans décoder une image fournie."""
    p = 2
    while p + 4 <= len(data):
        if data[p] != 0xff:
            return None
        while p < len(data) and data[p] == 0xff:
            p += 1
        if p >= len(data):
            return None
        marker = data[p]
        p += 1
        if marker in (0xd9, 0xda):
            return None
        if p + 2 > len(data):
            return None
        length = int.from_bytes(data[p:p + 2], "big")
        if length < 2 or p + length > len(data):
            return None
        if marker in (0xc0, 0xc1, 0xc2) and length >= 8:
            return (int.from_bytes(data[p + 3:p + 5], "big"),
                    int.from_bytes(data[p + 5:p + 7], "big"))
        p += length
    return None


def clean_avatar(raw) -> str | None:
    """Avatar des 60 cartes ou petite image JPEG ; jamais une URL externe ou du SVG."""
    if raw is None or raw == "":
        return None
    if isinstance(raw, str) and re.fullmatch(r"carte:(?:[BMRA](?:[1-9]|1[0-3])|[OF][1-4])", raw):
        return raw
    if not isinstance(raw, str) or len(raw) > AVATAR_MAX or not raw.startswith(AVATAR_PREFIX):
        raise RuleError("Photo de profil invalide.")
    try:
        data = base64.b64decode(raw[len(AVATAR_PREFIX):], validate=True)
    except (ValueError, binascii.Error):
        raise RuleError("Photo de profil invalide.") from None
    if not data.startswith(b"\xff\xd8\xff") or not data.endswith(b"\xff\xd9"):
        raise RuleError("Photo de profil invalide.")
    dimensions = jpeg_dimensions(data)
    if not dimensions or not all(1 <= n <= 256 for n in dimensions):
        raise RuleError("Photo de profil invalide.")
    return raw


class Session:
    """Ce qu'une connexion occupe : au plus un siège."""

    def __init__(self, conn: Conn):
        self.conn = conn
        self.room: Room | None = None
        self.seat: Seat | None = None

    def sit(self, room: Room, seat: Seat) -> None:
        self.release()
        self.room, self.seat = room, seat
        self.conn.send({"t": "seat", "code": room.code, "token": seat.token})
        room.attach(seat, self.conn)

    def release(self) -> None:
        if self.room:
            self.room.detach(self.seat, self.conn)
        self.room = self.seat = None

    def handle(self, m: dict) -> None:
        t = m.get("t")
        if t == "ping":
            self.conn.send({"t": "pong"})
        elif t == "solo":
            mission = mission_for(m["mission"]) if m.get("mission") is not None else None
            count = mission["bots"] if mission else m.get("bots")
            if type(count) is not int or not 2 <= count <= 5:
                raise RuleError("Choisissez de 2 à 5 bots.")
            rounds = mission["rounds"] if mission else m.get("rounds")
            round_count(count + 1, rounds)  # valider avant de créer le salon
            avatar = clean_avatar(m.get("avatar"))
            mode = arena_mode(m.get("arena"))
            room = lobby.create(solo=True)
            room.mission = mission
            room.arena_mode = mode
            seat = room.add_human(clean_name(m.get("name")), avatar)
            room.bots = count
            room.rounds = rounds
            self.sit(room, seat)
            room.start(seat)
        elif t == "create":
            avatar = clean_avatar(m.get("avatar"))
            mode = arena_mode(m.get("arena"))
            room = lobby.create(solo=False)
            room.arena_mode = mode
            self.sit(room, room.add_human(clean_name(m.get("name")), avatar))
        elif t == "join":
            room = lobby.get(m.get("code"))
            if not room or room.solo:
                raise RuleError("Aucun salon ne porte ce code.")
            self.sit(room, room.add_human(clean_name(m.get("name")), clean_avatar(m.get("avatar"))))
        elif t == "resume":
            found = lobby.find_seat(m.get("code"), m.get("token"))
            if found:
                self.sit(*found)
            else:
                self.conn.send({"t": "gone"})
        elif not self.room or self.seat.conn is not self.conn:
            raise RuleError("Vous n'êtes dans aucune partie.")
        elif t == "leave":
            room, seat = self.room, self.seat
            self.room = self.seat = None
            room.leave(seat)
            self.conn.send({"t": "left"})
        elif t == "bots":
            self.room.set_bots(self.seat, m.get("count"))
        elif t == "rounds":
            self.room.set_rounds(self.seat, m.get("count"))
        elif t == "arena":
            self.room.set_arena(self.seat, m.get("mode"))
        elif t == "start":
            self.room.start(self.seat)
        elif t == "again":
            self.room.again(self.seat)
        elif t in ("bid", "play", "trump", "ready"):
            self.room.act(self.seat, t, m.get("v"))


@app.websocket("/ws")
async def websocket(ws: WebSocket):
    await ws.accept()
    conn = Conn(ws)
    session = Session(conn)
    writer = asyncio.create_task(conn.writer())
    try:
        while True:
            text = await ws.receive_text()
            try:
                message = json.loads(text) if len(text) <= AVATAR_MAX + 1000 else None
                if isinstance(message, dict) and len(text) > 1000 and message.get("t") not in ("solo", "create", "join"):
                    message = None
            except ValueError:
                message = None
            if not isinstance(message, dict):
                continue
            try:
                session.handle(message)
            except RuleError as e:
                conn.send({"t": "error", "msg": str(e)})
    except (WebSocketDisconnect, RuntimeError, KeyError):
        pass
    finally:
        session.release()
        writer.cancel()

