"""Bots : mêmes cartes et informations visibles que les joueurs humains."""
from __future__ import annotations

import random

from .rules import DECK, SUITS, Game, is_suit, legal_cards, value, winning_index


def strength(card: str, trump: str | None, n: int, size: int, suit_len: int = 1) -> float:
    """Probabilité approximative que la carte remporte un pli."""
    if card[0] == "O":
        return 0.95
    if card[0] == "F":
        return 0.0
    v = value(card) / 13
    # Peu de cartes en jeu : même une carte moyenne peut passer.
    crowd = (n - 1) * (0.55 + 0.45 * min(1, size / 8))
    if card[0] == trump:
        return 0.12 + 0.83 * v ** (crowd * 0.45)
    p = 0.85 * v ** crowd
    if trump:
        p *= 0.8
    # Longue couleur : les adversaires en manquent et coupent.
    return p * max(0.5, 1 - 0.07 * max(0, suit_len - 3))


def _strengths(hand: list[str], trump: str | None, n: int) -> dict[str, float]:
    lens = {s: sum(c[0] == s for c in hand) for s in SUITS}
    return {c: strength(c, trump, n, len(hand), lens.get(c[0], 1)) for c in hand}


def pick_trump(hand: list[str]) -> str:
    return max(SUITS, key=lambda s: sum(4 + value(c) for c in hand if c[0] == s))


def pick_bid(hand: list[str], trump: str | None, n: int, rng: random.Random) -> int:
    # Correction mesurée en simulation : plus on est nombreux, plus un pli échappe.
    expected = sum(_strengths(hand, trump, n).values()) - 0.17 * (n - 3) ** 0.5 * min(len(hand), 6) ** 0.5
    return max(0, min(len(hand), round(expected + rng.uniform(-0.2, 0.2))))


def blind_win_probability(game: Game, p: int, trump: str | None) -> float:
    """Évalue le pli unique à partir des cartes visibles, jamais de sa propre carte."""
    visible = game.visible_cards(p)
    known = set(visible) | {game.trump_card}
    candidates = [c for c in DECK if c not in known]
    order = [(game.dealer + k) % game.n for k in range(1, game.n + 1)]
    own_index = order.index(p)
    wins = 0
    for candidate in candidates:
        cards = [candidate if i == p else visible[i] for i in order]
        wins += winning_index(cards, trump) == own_index
    return wins / len(candidates)


def pick_card(hand: list[str], table: list[str], trump: str | None, n: int, need: int) -> str:
    legal = legal_cards(hand, table)
    power = _strengths(hand, trump, n)
    # À puissance égale (petites cartes), départager par la valeur.
    rank = lambda c: (power[c], value(c) if is_suit(c) else 0)
    last = len(table) == n - 1

    if not table:
        if need <= 0:
            return min(legal, key=rank)
        suited = [c for c in legal if is_suit(c)]
        # Ouvrir d'une carte forte, en gardant les Oracles tant que ce n'est pas serré.
        if suited and need < len(hand):
            best = max(suited, key=rank)
            if power[best] > 0.45:
                return best
        if need >= sum(p > 0.5 for p in power.values()) and any(c[0] == "O" for c in legal):
            return next(c for c in legal if c[0] == "O")
        return min(legal, key=rank)

    winners = [c for c in legal if winning_index(table + [c], trump) == len(table)]
    losers = [c for c in legal if c not in winners]
    if need > 0 and winners:
        if last:
            return min(winners, key=rank)
        best = max(winners, key=rank)
        if power[best] > 0.35 or not losers:
            return best
    if losers:
        # Pli visé : se défausser du plus faible ; sinon brûler une carte dangereuse.
        return min(losers, key=rank) if need > 0 else max(losers, key=rank)
    return max(winners, key=rank) if last else min(winners, key=rank)


def act(game: Game, p: int, rng: random.Random) -> None:
    """Joue le coup attendu du joueur p."""
    if game.phase == "choose_trump":
        suit = (max(SUITS, key=lambda s: blind_win_probability(game, p, s))
                if game.blind else pick_trump(game.hands[p]))
        game.choose_trump(p, suit)
    elif game.phase == "bid":
        # En manche 1, comparer l'espérance des annonces 0 et 1 (barème du jeu).
        preferred = (int(blind_win_probability(game, p, game.trump) >= 3 / 7)
                     if game.blind else pick_bid(game.hands[p], game.trump, game.n, rng))
        allowed = game.legal_bids(p)
        # Si l'annonce préférée est interdite, choisir l'alternative la plus proche.
        game.bid(p, min(allowed, key=lambda count: abs(count - preferred)))
    elif game.phase == "play":
        need = game.bids[p] - game.won[p]
        game.play(p, pick_card(game.hands[p], game.table(), game.trump, game.n, need))
