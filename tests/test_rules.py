import random

import pytest

from app import bots
from app.rules import (DECK, Game, RuleError, SUITS, is_suit, legal_cards,
                       score, value, winning_index, led_suit)


def test_paquet():
    assert len(DECK) == len(set(DECK)) == 60
    assert sum(map(is_suit, DECK)) == 52


@pytest.mark.parametrize("cards,trump,expected", [
    (["B5", "O1", "O2"], "B", 1),          # premier Oracle
    (["B13", "M1", "B2"], "M", 1),         # atout
    (["B3", "M1", "M9"], "M", 2),          # plus fort atout
    (["B3", "M13", "B9"], None, 2),        # couleur demandée
    (["B3", "M13", "A13"], "R", 0),        # défausses sans effet
    (["F1", "F2", "F3"], "R", 0),          # que des Follets : le premier
    (["F1", "B2", "M13"], None, 1),        # le Follet n'impose rien
    (["F1", "F2", "R1"], "B", 2),
])
def test_gagnant_du_pli(cards, trump, expected):
    assert winning_index(cards, trump) == expected


@pytest.mark.parametrize("table,expected", [
    ([], ["B5", "M3", "O1", "F1"]),
    (["B9"], ["B5", "O1", "F1"]),               # suivre, spéciales toujours jouables
    (["A9"], ["B5", "M3", "O1", "F1"]),         # ne peut pas suivre
    (["F2", "M9"], ["M3", "O1", "F1"]),         # Follet ouvre
    (["F2"], ["B5", "M3", "O1", "F1"]),
    (["O2", "B9"], ["B5", "O1", "F1"]),         # Oracle ouvre : suivre B
    (["O2"], ["B5", "M3", "O1", "F1"]),         # pas encore de couleur
    (["O2", "F2", "M9"], ["M3", "O1", "F1"]),   # plusieurs spéciales
    (["F2", "O2", "M9"], ["M3", "O1", "F1"]),   # Follet ouvre : 1re couleur
])
def test_cartes_jouables(table, expected):
    assert legal_cards(["B5", "M3", "O1", "F1"], table) == expected


def test_scores():
    assert (score(0, 0), score(3, 3), score(3, 1), score(0, 2)) == (20, 50, -20, -20)


def game_with(trump_kind, dealer=1):
    for seed in range(5000):
        g = Game(4, random.Random(seed), dealer)
        if (g.trump_card[0] in SUITS) if trump_kind == "suit" else g.trump_card[0] == trump_kind:
            return g


def test_atout_retourne():
    g = game_with("suit")
    assert g.trump == g.trump_card[0] and (g.phase, g.turn) == ("bid", 2)
    g = game_with("F")
    assert (g.phase, g.turn, g.trump) == ("bid", 2, None)
    g = game_with("O")
    assert (g.phase, g.turn, g.trump) == ("choose_trump", 2, None)
    assert g.blind and g.legal_bids(2) == []
    with pytest.raises(RuleError):
        g.choose_trump(1, "M")  # le donneur ne choisit pas
    with pytest.raises(RuleError):
        g.choose_trump(2, "")
    with pytest.raises(RuleError):
        g.bid(2, 0)
    g.choose_trump(2, "M")
    assert (g.phase, g.turn, g.trump) == ("bid", 2, "M")
    assert g.blind
    g.bid(2, 0)
    assert g.turn == 3


def test_ordre_et_refus():
    g = game_with("suit")
    with pytest.raises(RuleError):
        g.bid(1, 0)
    for bad in (-1, 2, True, "1", None):
        with pytest.raises(RuleError):
            g.bid(2, bad)
    for p in (2, 3, 0, 1):
        g.bid(p, 0)
    assert (g.phase, g.turn) == ("play", 2)
    with pytest.raises(RuleError):
        g.play(2, g.hands[3][0])


def reference_winner(cards, trump):
    """Seconde écriture, indépendante, de la règle du pli."""
    best, lead = 0, None
    for i, c in enumerate(cards):
        if c[0] == "O":
            return i
        if c[0] == "F":
            continue
        if lead is None:
            lead, best = c[0], i
            continue
        b = cards[best]
        if (c[0] == b[0] and value(c) > value(b)) or (c[0] == trump != b[0]):
            best = i
    return best


@pytest.mark.parametrize("n", [3, 4, 5, 6])
def test_parties_simulees(n):
    """150 parties complètes par effectif, chaque invariant vérifié à chaque pli."""
    seen, hits, total = set(), 0, 0
    for seed in range(150):
        rng = random.Random(seed)
        g = Game(n, rng)
        assert g.rounds == 60 // n
        totals, dealer = [0] * n, g.dealer
        for number in range(1, g.rounds + 1):
            assert g.round == number and g.dealer == dealer
            assert all(len(h) == number for h in g.hands)
            dealt = [c for h in g.hands for c in h]
            assert len(set(dealt)) == n * number and g.trump_card not in dealt
            if number == g.rounds:
                assert g.trump_card is None and g.trump is None
            if g.trump_card and g.trump_card[0] == "O":
                seen.add("oracle")
                assert g.phase == "choose_trump" and g.turn == g.left(dealer)
                bots.act(g, g.turn, rng)
                assert g.trump in SUITS and g.turn == g.left(dealer)
            elif g.trump_card and g.trump_card[0] == "F":
                seen.add("follet")
                assert g.trump is None
            elif g.trump_card:
                assert g.trump == g.trump_card[0]
            for k in range(1, n + 1):
                assert g.phase == "bid" and g.turn == (dealer + k) % n
                bots.act(g, g.turn, rng)
            assert sum(g.bids) != number
            leader, played = (dealer + 1) % n, []
            for _ in range(number):
                for k in range(n):
                    p = (leader + k) % n
                    assert g.turn == p and set(g.legal(p)) <= set(g.hands[p])
                    bots.act(g, p, rng)
                assert g.phase == "trick_end"
                cards = g.table()
                played += cards
                assert g.winner == (leader + reference_winner(cards, g.trump)) % n
                leader = g.winner
                g.advance()
            assert sorted(played) == sorted(dealt)
            h = g.history[-1]
            assert sum(h["won"]) == number
            assert any(b != w for b, w in zip(h["bids"], h["won"]))
            for p in range(n):
                ok = h["bids"][p] == h["won"][p]
                hits += ok
                total += 1
                totals[p] += 20 + 10 * h["won"][p] if ok else -10 * abs(h["bids"][p] - h["won"][p])
            assert g.scores == totals
            if number < g.rounds:
                assert g.phase == "round_end"
                g.advance()
            dealer = (dealer + 1) % n
        assert g.phase == "game_end"
        with pytest.raises(RuleError):
            g.advance()
    assert seen == {"oracle", "follet"}
    print(f"{n} joueurs : annonces réussies {hits / total:.0%}")
    assert hits / total > 0.35


def test_bot_meilleur_que_le_hasard():
    wins = 0
    for seed in range(200):
        rng = random.Random(seed)
        g = Game(4, rng)
        while g.phase != "game_end":
            if g.phase in ("trick_end", "round_end"):
                g.advance()
            elif g.turn == 0:
                bots.act(g, 0, rng)
            elif g.phase == "choose_trump":
                g.choose_trump(g.turn, rng.choice(SUITS))
            elif g.phase == "bid":
                allowed = g.legal_bids(g.turn)
                small = [b for b in allowed if b <= max(1, g.round // 3)]
                g.bid(g.turn, rng.choice(small or allowed))
            else:
                g.play(g.turn, rng.choice(g.legal(g.turn)))
        wins += g.scores[0] == max(g.scores)
    assert wins > 160


@pytest.mark.parametrize("premiere", ["O1", "F1"])
def test_couleur_apres_speciale_et_coupe_facultative(premiere):
    assert led_suit([premiere]) is None
    assert led_suit([premiere, "F2", "O2", "M5"]) == "M"
    assert legal_cards(["M2", "B13", "R4"], [premiere, "M5"]) == ["M2"]
    assert legal_cards(["B1", "R13"], [premiere, "M13"]) == ["B1", "R13"]
    assert winning_index(["M13", "B1", "R13"], "B") == 1
    assert winning_index(["M13", "B1", "R13"], None) == 0
    assert winning_index(["O1", "M13", "B1"], "B") == 0


@pytest.mark.parametrize("n,rounds", [(3, 1), (4, 5), (5, 6), (6, 10)])
def test_parties_courtes(n, rounds):
    for seed in range(10):
        rng = random.Random(seed)
        g = Game(n, rng, rounds=rounds)
        assert g.rounds == rounds
        while g.phase != "game_end":
            if g.round == rounds:
                assert g.trump_card is None and g.trump is None
            if g.phase in ("trick_end", "round_end"):
                g.advance()
            else:
                bots.act(g, g.turn, rng)
        assert g.round == rounds and len(g.history) == rounds
        assert [h["round"] for h in g.history] == list(range(1, rounds + 1))


@pytest.mark.parametrize("bad", [0, -1, 11, 100, True, 2.5, "5", []])
def test_nombre_manches_invalide(bad):
    with pytest.raises(RuleError):
        Game(6, rounds=bad)


@pytest.mark.parametrize("premiere", ["O1", "F1"])
def test_moteur_refuse_hors_couleur_apres_speciale(premiere):
    g = Game(4, rounds=2)
    g.phase, g.turn, g.trump = "play", 0, "B"
    g.hands = [[premiere, "R1"], ["M13", "R2"], ["M1", "B13"], ["B1", "R13"]]
    g.play(0, premiere)
    g.play(1, "M13")
    with pytest.raises(RuleError, match="suivre"):
        g.play(2, "B13")
    g.play(2, "M1")
    assert g.legal(3) == ["B1", "R13"]
    g.play(3, "B1")
    assert g.winner == (0 if premiere == "O1" else 3)


@pytest.mark.parametrize("n,number,earlier,forbidden", [
    (3, 1, [1, 0], 0), (3, 1, [0, 0], 1),
    (4, 5, [1, 2, 0], 2), (6, 3, [0, 1, 1, 1, 0], 0),
    (4, 5, [2, 3, 2], None),  # total déjà supérieur : tous les choix sont permis
])
def test_derniere_annonce_interdite(n, number, earlier, forbidden):
    g = Game(n, random.Random(7), dealer=0)
    g._deal(number)
    if g.phase == "choose_trump":
        g.choose_trump(g.turn, "B")
    for p, count in enumerate(earlier, 1):
        assert g.legal_bids(p) == list(range(number + 1))
        g.bid(p, count)
    assert g.legal_bids(0) == [i for i in range(number + 1) if i != forbidden]
    if forbidden is not None:
        with pytest.raises(RuleError, match="Vous ne pouvez pas annoncer ce nombre"):
            g.bid(0, forbidden)
        assert g.turn == 0 and g.bids[0] is None
    g.bid(0, g.legal_bids(0)[0])
    assert g.phase == "play" and sum(g.bids) != number


@pytest.mark.parametrize("trump_card", ["O4", "F4", "M1"])
def test_bot_ne_connait_pas_sa_carte_cachee(trump_card):
    import copy
    g = Game(4, random.Random(12), dealer=0)
    g.hands = [["B1"], ["M13"], ["R1"], ["F1"]]
    g.trump_card = trump_card
    g.trump = trump_card[0] if is_suit(trump_card) else None
    g.phase, g.turn = "bid", 0
    g.bids = [None, 0, 0, 0]
    variant = copy.deepcopy(g)
    variant.hands[0] = ["O1"]
    assert g.blind and g.visible_cards(0) == [None, "M13", "R1", "F1"]
    for trump in (*SUITS, None):
        assert bots.blind_win_probability(g, 0, trump) == bots.blind_win_probability(variant, 0, trump)
    bots.act(g, 0, random.Random(5))
    bots.act(variant, 0, random.Random(5))
    assert g.trump == variant.trump and g.bids == variant.bids

def test_sans_atout_couleur_change_a_chaque_pli():
    g = game_with("F", dealer=3)
    # Deux plis, chacun avec une couleur demandée différente.
    g.round = 2
    g.hands = [["M2", "B12"], ["M5", "B3"], ["R13", "A13"], ["F1", "B8"]]
    for p in (0, 1, 2, 3):
        g.bid(p, 0)
    g.play(0, "M2")
    assert led_suit(g.table()) == "M"
    with pytest.raises(RuleError, match="suivre"):
        g.play(1, "B3")
    g.play(1, "M5")
    g.play(2, "R13")  # défausse, même plus forte : ne remporte pas le pli
    g.play(3, "F1")
    assert g.winner == 1
    g.advance()
    assert g.turn == 1 and led_suit(g.table()) is None and g.trump is None
    g.play(1, "B3")
    assert led_suit(g.table()) == "B"
    g.play(2, "A13")
    g.play(3, "B8")
    g.play(0, "B12")
    assert g.winner == 0

def test_bot_choisit_atout_sans_connaitre_carte_cachee():
    import copy
    g = game_with("O", dealer=3)
    g.hands = [["B1"], ["M13"], ["R1"], ["F1"]]
    g.trump_card = "O4"
    variant = copy.deepcopy(g)
    variant.hands[0] = ["O1"]
    assert g.blind and g.turn == 0
    bots.act(g, 0, random.Random(5))
    bots.act(variant, 0, random.Random(5))
    assert g.phase == variant.phase == "bid" and g.turn == variant.turn == 0
    assert g.trump == variant.trump and g.trump in SUITS
