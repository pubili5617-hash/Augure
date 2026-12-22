from app.game import Game,Card,Player,make_deck,SUITS
import random

def test_deck_60():
 d=make_deck(); assert len(d)==60
 assert sum(c.suit=="oracle" for c in d)==4 and sum(c.suit=="follet" for c in d)==4
 assert all(sum(c.suit==s for c in d)==13 for s in SUITS)

def test_full_bot_games():
 for n in range(3,7):
  g=Game([(str(i),f"Bot {i}",True) for i in range(n)],seed=n)
  while g.phase!="finished":
   if g.phase in ("ready","round_end"): g.start_round(); continue
   if g.trump_pending: g.choose_trump(None); continue
   p=g.current_player()
   if g.phase=="bidding": g.bid(p.id,0)
   elif g.phase=="playing": g.play(p.id,random.choice(g.legal_cards(p.id)))
  assert g.round_no==60//n

def test_special_cards_follow_any_suit():
 g=Game([("a","A",False),("b","B",False),("c","C",False)])
 g.players[0].hand=[Card("braises",4)];g.players[1].hand=[Card("marees",3),Card("oracle"),Card("follet")]
 g.plays=[("a",Card("braises",5))]
 assert g.legal_cards("b")==[1,2]
