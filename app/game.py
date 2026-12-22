from dataclasses import dataclass, field
import random

SUITS=("braises","marees","ronces","astres")
SPECIALS=("oracle","follet")

@dataclass(frozen=True)
class Card:
    suit:str
    value:int|None=None

def make_deck():
    return [Card(s,n) for s in SUITS for n in range(1,14)]+[Card("oracle") for _ in range(4)]+[Card("follet") for _ in range(4)]

@dataclass
class Player:
    id:str
    name:str
    is_bot:bool=False
    hand:list=field(default_factory=list)
    bid:int|None=None
    tricks:int=0
    score:int=0

class Game:
    def __init__(self, players, seed=None):
        self.players=[Player(*p) for p in players]
        self.rng=random.Random(seed)
        self.dealer=0; self.round_no=0; self.phase="ready"; self.trump=None
        self.trump_pending=False; self.trump_card=None; self.plays=[]; self.trick_leader=0
        self.bids_done=0; self.history=[]
    @property
    def max_round(self): return 60//len(self.players)
    def start_round(self):
        if self.round_no>=self.max_round: self.phase="finished"; return
        self.round_no+=1; deck=make_deck(); self.rng.shuffle(deck)
        for p in self.players:
            p.hand=[deck.pop() for _ in range(self.round_no)]; p.bid=None; p.tricks=0
        self.trump_card=deck.pop() if self.round_no<self.max_round else None
        self.trump=None; self.trump_pending=False
        if self.trump_card:
            if self.trump_card.suit=="oracle": self.trump_pending=True
            elif self.trump_card.suit!="follet": self.trump=self.trump_card.suit
        self.plays=[]; self.bids_done=0; self.trick_leader=(self.dealer+1)%len(self.players); self.phase="bidding"
    def choose_trump(self,suit):
        if not self.trump_pending: raise ValueError("Aucun choix d'atout")
        if suit not in SUITS and suit is not None: raise ValueError("Couleur invalide")
        self.trump=suit; self.trump_pending=False
    def bid(self,pid,amount):
        p=self.player(pid)
        expected=self.players[(self.dealer+1+self.bids_done)%len(self.players)]
        if self.phase!="bidding" or p.id!=expected.id: raise ValueError("Ce n'est pas votre tour d'annonce")
        if not isinstance(amount,int) or not 0<=amount<=self.round_no: raise ValueError("Annonce invalide")
        p.bid=amount; self.bids_done+=1
        if self.bids_done==len(self.players): self.phase="playing"
    def player(self,pid):
        return next(p for p in self.players if p.id==pid)
    def current_player(self):
        if self.phase=="bidding": return self.players[(self.dealer+1+self.bids_done)%len(self.players)]
        if self.phase=="playing": return self.players[(self.trick_leader+len(self.plays))%len(self.players)]
        return None
    def legal_cards(self,pid):
        hand=self.player(pid).hand
        if not self.plays: return list(range(len(hand)))
        lead=next((c.suit for _,c in self.plays if c.suit not in SPECIALS),None)
        if lead is None: return list(range(len(hand)))
        suited=[i for i,c in enumerate(hand) if c.suit==lead]
        specials=[i for i,c in enumerate(hand) if c.suit in SPECIALS]
        return suited+specials if suited else list(range(len(hand)))
    def play(self,pid,index):
        p=self.player(pid)
        if self.phase!="playing" or self.current_player().id!=pid: raise ValueError("Ce n'est pas votre tour")
        if index not in self.legal_cards(pid): raise ValueError("Vous devez suivre la couleur")
        self.plays.append((pid,p.hand.pop(index)))
        if len(self.plays)==len(self.players): self.resolve_trick()
    def resolve_trick(self):
        lead=next((c.suit for _,c in self.plays if c.suit not in SPECIALS),None)
        oracles=[(pid,c) for pid,c in self.plays if c.suit=="oracle"]
        trumps=[(pid,c) for pid,c in self.plays if self.trump and c.suit==self.trump]
        suited=[(pid,c) for pid,c in self.plays if lead and c.suit==lead]
        if oracles: winner=oracles[0][0]
        elif trumps: winner=max(trumps,key=lambda x:x[1].value or 0)[0]
        elif suited: winner=max(suited,key=lambda x:x[1].value or 0)[0]
        else: winner=self.plays[0][0]
        self.player(winner).tricks+=1
        self.plays=[]; self.trick_leader=next(i for i,p in enumerate(self.players) if p.id==winner)
        if all(not p.hand for p in self.players): self.finish_round()
    def finish_round(self):
        for p in self.players:
            p.score += 20+10*p.tricks if p.bid==p.tricks else -10*abs(p.bid-p.tricks)
        self.history.append({"round":self.round_no,"scores":[p.score for p in self.players]})
        self.dealer=(self.dealer+1)%len(self.players)
        self.phase="round_end" if self.round_no<self.max_round else "finished"
    def public_state(self,viewer=None):
        return {"phase":self.phase,"round":self.round_no,"max_round":self.max_round,"dealer":self.players[self.dealer].id,"trick_leader":self.players[self.trick_leader].id,"trump":self.trump,"trump_pending":self.trump_pending,"trump_card":self.card_json(self.trump_card),"players":[{"id":p.id,"name":p.name,"is_bot":p.is_bot,"bid":p.bid,"tricks":p.tricks,"score":p.score,"count":len(p.hand),"hand":[self.card_json(c) for c in p.hand] if p.id==viewer else None} for p in self.players],"plays":[{"player":pid,"card":self.card_json(c)} for pid,c in self.plays],"current_player":self.current_player().id if self.current_player() else None,"legal":self.legal_cards(viewer) if viewer and self.phase=="playing" and self.current_player().id==viewer else []}
    @staticmethod
    def card_json(c): return {"suit":c.suit,"value":c.value} if c else None

def bot_bid(hand,round_no,trump):
    return min(round_no,round(sum(c.suit=="oracle" for c in hand)+sum(c.suit==trump and (c.value or 0)>=10 for c in hand)*.65))
def bot_card(game,p):
    legal=game.legal_cards(p.id)
    if game.plays and any(c.suit=="oracle" for _,c in game.plays): return min(legal,key=lambda i:p.hand[i].value or 99)
    if not game.plays: return max(legal,key=lambda i:(p.hand[i].suit=="oracle",p.hand[i].value or 0))
    return min(legal,key=lambda i:(p.hand[i].suit=="oracle",p.hand[i].value or 99))
