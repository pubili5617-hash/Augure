import asyncio, random, string, uuid
from pathlib import Path
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from .game import Game, bot_bid, bot_card, SUITS

ROOT=Path(__file__).resolve().parent
app=FastAPI(title="Augure")
app.mount("/static",StaticFiles(directory=ROOT/"static"),name="static")
rooms={}

class SoloRequest(BaseModel):
    name:str="Voyageur"
    players:int=3

class Room:
    def __init__(self,host,name):
        self.code="".join(random.choices(string.ascii_uppercase,k=4)); self.host=host
        self.members=[(host,name,False)]; self.game=None; self.sockets={}
    def lobby(self): return {"code":self.code,"players":[{"id":i,"name":n,"is_bot":b} for i,n,b in self.members]}

@app.get("/")
async def home(): return FileResponse(ROOT/"static/index.html")
@app.get("/health")
async def health(): return {"status":"ok"}

@app.post("/api/solo")
async def solo(req:SoloRequest):
    if not 2<=req.players<=6: raise HTTPException(400,"Choisir 2 à 6 joueurs")
    pid=str(uuid.uuid4()); members=[(pid,req.name[:24] or "Voyageur",False)]
    members += [(f"bot{i}",f"Oracle {i}",True) for i in range(req.players-1)]
    g=Game(members); g.start_round()
    rooms[pid]=Room(pid,req.name); rooms[pid].game=g; rooms[pid].code=pid[:4].upper()
    return {"room":pid,"player":pid,"state":g.public_state(pid)}

@app.post("/api/rooms")
async def create_room(data:dict):
    pid=str(uuid.uuid4()); r=Room(pid,str(data.get("name","Voyageur"))[:24]); rooms[r.code]=r
    return {"code":r.code,"player":pid,"invite":f"/?room={r.code}"}
@app.post("/api/rooms/{code}/join")
async def join_room(code:str,data:dict):
    r=rooms.get(code.upper())
    if not r: raise HTTPException(404,"Salon introuvable")
    pid=str(uuid.uuid4()); r.members.append((pid,str(data.get("name","Invité"))[:24],False))
    return {"code":r.code,"player":pid,"lobby":r.lobby()}
async def broadcast(room):
    for pid,ws in list(room.sockets.items()):
        try: await ws.send_json({"state":room.game.public_state(pid) if room.game else None,"lobby":room.lobby()})
        except: pass
async def run_bots(room):
    g=room.game
    while g and g.phase not in ("finished",) and g.current_player() and g.current_player().is_bot:
        p=g.current_player()
        if g.phase=="bidding": g.bid(p.id,bot_bid(p.hand,g.round_no,g.trump))
        elif g.phase=="playing": g.play(p.id,bot_card(g,p))
        await broadcast(room); await asyncio.sleep(.35)
        if g.phase=="round_end": break
@app.websocket("/ws/{code}/{pid}")
async def ws_endpoint(ws:WebSocket,code:str,pid:str):
    await ws.accept(); room=rooms.get(code.upper()) or rooms.get(code)
    if not room: await ws.close(code=4404); return
    room.sockets[pid]=ws
    try:
        await ws.send_json({"state":room.game.public_state(pid) if room.game else None,"lobby":room.lobby()})
        if room.game: asyncio.create_task(run_bots(room))
        while True:
            msg=await ws.receive_json(); g=room.game
            try:
                if msg.get("action")=="start":
                    if len(room.members)<3:
                        room.members += [(f"bot{i}",f"Augure {i}",True) for i in range(3-len(room.members))]
                    g=Game(room.members); room.game=g; g.start_round()
                elif g and msg.get("action")=="bid": g.bid(pid,int(msg["value"]))
                elif g and msg.get("action")=="play": g.play(pid,int(msg["index"]))
                elif g and msg.get("action")=="trump": g.choose_trump(msg.get("suit"))
                elif g and msg.get("action")=="next" and g.phase=="round_end": g.start_round()
                await broadcast(room)
                if g: asyncio.create_task(run_bots(room))
            except (ValueError,KeyError) as e: await ws.send_json({"error":str(e)})
    except WebSocketDisconnect: room.sockets.pop(pid,None)
