"""Lieux et rencontres de la campagne, partagés avec le client."""
import json
from pathlib import Path

from .rules import RuleError

REGIONS = json.loads((Path(__file__).resolve().parents[1] / "static" / "histoire" / "campagne.json").read_text(encoding="utf-8"))
MISSIONS = {n["id"]: n for r in REGIONS for n in r["niveaux"]}
COMPAGNONS = [
    [("Quartier-maître", "marees-9"), ("Gabier", "marees-2"), ("Vigie", "marees-3"), ("Canonnier", "marees-6")],
    [("Sentinelle", "ronces-2"), ("Herboriste", "ronces-3"), ("Barde", "ronces-8"), ("Dresseur", "ronces-9")],
    [("Héraut", "astres-2"), ("Érudite", "astres-7"), ("Valet", "astres-3"), ("Patricien", "astres-9")],
    [("Guérisseur", "braises-8"), ("Tisserand", "braises-6"), ("Conteur", "braises-5"), ("Palefrenier", "braises-2")],
    [("Gardien astral", "oracle-2"), ("Scribe", "astres-7"), ("Veilleur", "oracle-3"), ("Étoile errante", "oracle-4")],
    [("Masque d’argent", "follet-2"), ("Ménestrel", "follet-3"), ("Farceur", "follet-1"), ("Ombre", "follet-4")],
]

def mission_for(value):
    if type(value) is not int or value not in MISSIONS:
        raise RuleError("Cette mission n’existe pas.")
    return MISSIONS[value]

def opponents(n):
    # Le champion de la rencontre accompagné de figures de son royaume.
    named = [(n["nom"], n["portrait"]), *COMPAGNONS[n["c"]]]
    return named[:n["bots"]]
