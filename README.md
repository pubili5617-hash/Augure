# Augure
Jeu de plis et d'annonces mobile-first en français. FastAPI, WebSockets et HTML/CSS/JavaScript natif.

## Lancer en local
```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```
Ouvrir http://127.0.0.1:8000.

## Déploiement Render
Dans Render : New + → Blueprint, connecter ce dépôt et valider le service défini dans render.yaml. Les salons sont en mémoire et sont réinitialisés lors d'un redémarrage.

## Tests
```bash
python -m pytest -q
```

Les portraits SVG sont des placeholders artistiques. Les prompts pour les portraits cinématographiques sont dans PORTRAITS.md.
