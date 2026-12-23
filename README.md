# Augure

Jeu de plis et de prédictions en ligne, en français, pensé pour le téléphone.
Seul contre 2 à 5 bots, ou entre amis (3 à 6 joueurs) avec un code à 4 lettres. Sans compte.

Univers original de bande dessinée fantasy : quatre peuples (pirates, gobelins, aristocrates, clans du désert), 60 illustrations distinctes et une courte cinématique d’ouverture que l’on peut passer ou rejouer.

## Mettre en ligne depuis un téléphone (Render, offre gratuite)

1. Dans le navigateur, ouvrez **render.com** et connectez-vous avec GitHub.
2. Touchez **New → Blueprint**.
3. Autorisez Render à lire ce dépôt, puis sélectionnez-le.
4. Choisissez la **branche** qui contient le jeu. Render y lit `render.yaml` : il n'y a rien à remplir.
5. Touchez **Apply** (ou **Deploy Blueprint**) et patientez quelques minutes.
6. Ouvrez l'adresse affichée, du type `https://augure-xxxx.onrender.com`. C'est elle que vous partagez.
7. Facultatif : menu de partage du navigateur → **Sur l'écran d'accueil**.

Ensuite, chaque commit sur cette branche redéploie le jeu.

À savoir avec l'offre gratuite :

- Sans visite pendant 15 minutes, le serveur s'endort. Le réveil prend environ une minute.
- Les parties vivent en mémoire : un redéploiement ou une mise en veille les efface.
- Gardez une seule instance, sinon les salons ne se verraient plus entre eux.

## Lancer en local

```sh
pip install -r requirements-dev.txt
uvicorn app.main:app --reload     # http://localhost:8000
pytest                            # règles, 600 parties simulées, serveur
```

## Organisation

| Chemin | Rôle |
|---|---|
| `app/rules.py` | Règles, sans réseau |
| `app/bots.py` | Bots : ils ne voient que leur main et la table |
| `app/rooms.py` | Salons, reconnexion, rythme de la partie |
| `app/main.py` | FastAPI et WebSocket |
| `static/` | Interface HTML, CSS et JS, sans framework |
| `PORTRAITS.md` | Prompts des portraits et mode d'emploi |
| `tools/remplacements.cjs` | Dessine les images de remplacement |

## Choix de règles

- Première manche à l’aveugle : chaque joueur voit les cartes des autres et l’atout jusqu’à la fin des annonces, puis découvre la sienne. Les bots ont exactement la même visibilité.
- Le joueur à gauche du donneur annonce et ouvre le premier. Le premier donneur est tiré au sort.
- Avant le départ (solo ou entre amis), choisissez de 1 à 60 / nombre de joueurs manches. Le choix « Toutes » conserve le format complet. La dernière manche choisie se joue sans atout.
- Un Oracle retourné permet au premier annonceur (à gauche du donneur) de choisir l’atout, avant son annonce. Un Follet retourné signifie qu’il n’y a pas d’atout fixe. Une carte de couleur retournée ou l’atout choisi conserve sa priorité pour toute la manche.
- La première carte de couleur du pli fixe la couleur demandée, même après un Oracle ou un Follet. Il faut suivre si possible ; les cartes spéciales restent jouables à tout moment. Sans la couleur, couper à l’atout est permis mais facultatif.
- Le donneur annonce en dernier. Son annonce doit rendre la somme des annonces différente du nombre de plis, afin qu’au moins un joueur rate son annonce à chaque manche.

## Déconnexions

Le siège est mémorisé sur l'appareil : rouvrir la page suffit pour revenir. Après 30 secondes
d'absence, un bot joue à la place de l'absent, qui reprend la main à son retour. Si plus personne
n'est connecté, la partie se met en pause, et disparaît au bout de 45 minutes.

Polices Alegreya, Grenze Gotisch et Source Serif 4, sous licence SIL OFL (`static/fonts/`).

Le joueur peut choisir une photo de profil à l'accueil : elle est recadrée et
compressée localement, mémorisée sur l'appareil et partagée dans son salon seulement.
Les photos ne sont pas archivées sur le serveur et disparaissent du siège au départ.
