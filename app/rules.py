"""Moteur de règles d'Augure : pur, synchrone, sans réseau.

Une carte est une chaîne : lettre du peuple + valeur ("B13", "M1"),
"O1".."O4" pour les Oracles, "F1".."F4" pour les Follets.
"""
from __future__ import annotations

import random

SUITS = "BMRA"  # Braises, Marées, Ronces, Astres
MIN_PLAYERS, MAX_PLAYERS = 3, 6
DECK = [f"{s}{v}" for s in SUITS for v in range(1, 14)] + [
    f"{k}{i}" for k in "OF" for i in range(1, 5)
]


class RuleError(Exception):
    """Coup refusé ; le message est affichable au joueur."""


def is_suit(card: str) -> bool:
    return card[0] in SUITS


def value(card: str) -> int:
    return int(card[1:])


def led_suit(cards: list[str]) -> str | None:
    """La première carte de couleur fixe la couleur, même après un Oracle ou un Follet."""
    return next((c[0] for c in cards if is_suit(c)), None)


def legal_cards(hand: list[str], cards: list[str]) -> list[str]:
    led = led_suit(cards)
    if led is None or not any(c[0] == led for c in hand):
        return list(hand)
    return [c for c in hand if c[0] == led or not is_suit(c)]


def winning_index(cards: list[str], trump: str | None) -> int:
    """Position, dans l'ordre de jeu, de la carte qui remporte le pli."""
    for i, c in enumerate(cards):
        if c[0] == "O":
            return i
    for suit in (trump, led_suit(cards)):
        matching = [i for i, c in enumerate(cards) if suit and c[0] == suit]
        if matching:
            return max(matching, key=lambda i: value(cards[i]))
    return 0  # que des Follets


def round_count(n: int, rounds: int | None = None) -> int:
    """Nombre choisi de manches, limité par les 60 cartes disponibles."""
    maximum = len(DECK) // n
    if rounds is None:
        return maximum
    if type(rounds) is not int or not 1 <= rounds <= maximum:
        raise RuleError(f"Choisissez de 1 à {maximum} manches.")
    return rounds


def score(bid: int, won: int) -> int:
    return 20 + 10 * won if bid == won else -10 * abs(bid - won)


def sort_hand(hand: list[str]) -> list[str]:
    return sorted(hand, key=lambda c: ("OBMRAF".index(c[0]), -value(c)))


class Game:
    """Phases : choose_trump (Oracle) → bid → play ⇄ trick_end → round_end → … → game_end."""

    def __init__(self, n: int, rng: random.Random | None = None, dealer: int | None = None,
                 rounds: int | None = None):
        if not MIN_PLAYERS <= n <= MAX_PLAYERS:
            raise RuleError("Il faut de 3 à 6 joueurs.")
        self.n = n
        self.rng = rng or random.Random()
        self.rounds = round_count(n, rounds)
        self.scores = [0] * n
        self.history: list[dict] = []
        self.dealer = self.rng.randrange(n) if dealer is None else dealer
        self._deal(1)

    # -- déroulement ---------------------------------------------------------
    def _deal(self, number: int) -> None:
        self.round = number
        deck = DECK[:]
        self.rng.shuffle(deck)
        self.hands = [sort_hand(deck[i * number:(i + 1) * number]) for i in range(self.n)]
        rest = deck[self.n * number:]
        self.trump_card = rest[0] if rest and number < self.rounds else None
        self.trump: str | None = None
        self.bids: list[int | None] = [None] * self.n
        self.won = [0] * self.n
        self.trick: list[tuple[int, str]] = []
        self.winner: int | None = None
        self.turn: int | None = self.left(self.dealer)
        self.phase = "bid"
        # Le premier annonceur (à gauche du donneur) choisit l'atout de l'Oracle.
        if self.trump_card and self.trump_card[0] == "O":
            self.phase = "choose_trump"
        elif self.trump_card and is_suit(self.trump_card):
            self.trump = self.trump_card[0]

    @property
    def blind(self) -> bool:
        """Première manche : carte personnelle cachée jusqu'à la fin des annonces."""
        return self.round == 1 and self.phase in ("choose_trump", "bid")

    def visible_cards(self, p: int) -> list[str | None]:
        """Pendant la manche à l'aveugle, seules les cartes des autres sont visibles."""
        return [hand[0] if self.blind and i != p else None for i, hand in enumerate(self.hands)]

    def left(self, p: int) -> int:
        return (p + 1) % self.n

    def _expect(self, p: int, phase: str) -> None:
        if self.phase != phase:
            raise RuleError("Ce n'est pas le moment.")
        if self.turn != p:
            raise RuleError("Ce n'est pas votre tour.")

    def choose_trump(self, p: int, suit: str) -> None:
        self._expect(p, "choose_trump")
        if not isinstance(suit, str) or len(suit) != 1 or suit not in SUITS:
            raise RuleError("Atout inconnu.")
        self.trump = suit
        self.phase = "bid"  # le même joueur annonce immédiatement après son choix

    def legal_bids(self, p: int) -> list[int]:
        """Le dernier annonceur ne peut pas égaler le nombre de plis de la manche."""
        if self.phase != "bid" or self.turn != p:
            return []
        forbidden = self.round - sum(b for b in self.bids if b is not None) if p == self.dealer else None
        return [b for b in range(self.round + 1) if b != forbidden]

    def bid(self, p: int, count: int) -> None:
        self._expect(p, "bid")
        if type(count) is not int or not 0 <= count <= self.round:
            raise RuleError("Annonce impossible.")
        if count not in self.legal_bids(p):
            raise RuleError("Vous ne pouvez pas annoncer ce nombre.")
        self.bids[p] = count
        self.turn = self.left(p)
        if p == self.dealer:
            self.phase = "play"

    def table(self) -> list[str]:
        return [c for _, c in self.trick]

    def legal(self, p: int) -> list[str]:
        if self.phase != "play" or self.turn != p:
            return []
        return legal_cards(self.hands[p], self.table())

    def play(self, p: int, card: str) -> None:
        self._expect(p, "play")
        if card not in self.hands[p]:
            raise RuleError("Vous n'avez pas cette carte.")
        if card not in self.legal(p):
            raise RuleError("Il faut suivre la couleur demandée.")
        self.hands[p].remove(card)
        self.trick.append((p, card))
        if len(self.trick) < self.n:
            self.turn = self.left(p)
            return
        self.winner = self.trick[winning_index(self.table(), self.trump)][0]
        self.won[self.winner] += 1
        self.phase, self.turn = "trick_end", None

    def advance(self) -> None:
        """Passe la fin de pli ou la fin de manche."""
        if self.phase == "trick_end":
            leader, self.winner, self.trick = self.winner, None, []
            if self.hands[0]:
                self.phase, self.turn = "play", leader
            else:
                self._score_round()
        elif self.phase == "round_end":
            self.dealer = self.left(self.dealer)
            self._deal(self.round + 1)
        else:
            raise RuleError("Rien à passer.")

    def _score_round(self) -> None:
        deltas = [score(b, w) for b, w in zip(self.bids, self.won)]
        self.scores = [s + d for s, d in zip(self.scores, deltas)]
        self.history.append({
            "round": self.round, "bids": self.bids[:], "won": self.won[:],
            "deltas": deltas, "totals": self.scores[:],
        })
        self.phase = "game_end" if self.round == self.rounds else "round_end"
