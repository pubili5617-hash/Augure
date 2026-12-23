# Les illustrations d’Augure

Le paquet d’Augure comporte 60 illustrations originales au format WebP, une par carte.
La direction artistique est une bande dessinée fantasy : contours à l’encre, silhouettes
expressives, ombres peintes et textures de gouache. Les personnages sont intégralement
fictifs et les graphismes sont créés pour Augure.

## Les quatre peuples

Les noms ci-dessous correspondent aux valeurs 1 à 13 dans l’ordre.

- **Marées (bleu) — pirates** : moussaillon, vigie, matelot, coq, charpentier,
  canonnier, navigatrice, chirurgien, bosco, intendant, sorcière, seconde, capitaine.
  Flots turquoise, uniformes bleus, embruns, cordages, gréements et galions.
- **Ronces (vert) — gobelins** : cueilleur, gardien, herboriste, éclaireur, piégeur,
  fermier, alchimiste, barde, dresseur, veilleur, chamane, chasseuse, roi gobelin.
  Peaux vertes variées, oreilles pointues, mousses, fougères et villages arboricoles.
- **Astres (jaune et or) — aristocrates** : page, valet, couturière, marchand,
  cuisinier, élégante, érudit, musicien, patricien, comtesse, marquis, duchesse, monarque.
  Brocarts, bijoux solaires, costumes baroques imaginaires et palais dorés.
- **Braises (rouge) — clans du désert** : porteur d’eau, palefrenier, potière, coureur,
  conteur, tisserand, musicien, guérisseur, éclaireur, caravanier, gardien du feu,
  protecteur, cheffe de clan. Tissus écarlates, motifs géométriques inventés,
  canyons de grès et oasis. Civilisation complètement fictive.
- **Oracles** : sage, voyante, mystique, prophète. Mages d’ivoire et d’argent,
  cristaux et halos lunaires.
- **Follets** : farceur, bouffon, arlequine, masqué. Bouffons noir et blanc,
  costumes à damier, bonnets à grelots, expressions espiègles.

## Prompts de référence pour une nouvelle illustration

Créer une illustration de personnage fantasy adulte et fictif, contemporaine et originale,
dans le style d'une bande dessinée d’aventure européenne : traits d’encre expressifs,
aplats colorés peints, texture de gouache, lumière dramatique, buste centré. Respecter
l’univers, les vêtements et les couleurs du peuple décrit ci-dessus, ainsi que le métier
correspondant à la valeur de la carte. Pas de cadre, de texte, de chiffre ni de logo.
Chaque personnage dispose d’un visage, d’un costume et d’un arrière-plan distincts.

## Installer ou remplacer une illustration

1. Générer l’image au format portrait 2:3.
2. Exporter une version légère en WebP, idéalement sous 100 Ko, au moins 256 × 384 pixels.
3. Déposer le fichier dans `static/portraits/` en reprenant le nom de la carte, par
   exemple `marees-1.webp` (moussaillon), `marees-13.webp` (capitaine), `oracle-1.webp`.
4. Les unités de secours restent dans `static/portraits/remplacement/`.

Les quatre décors de la cinématique sont dans `static/intro/`. La cinématique utilise
les héros de valeur 13 et ces décors, sans vidéo lourde, et peut être passée ou rejouée.

Depuis un téléphone : ouvrir le dépôt GitHub, ouvrir le dossier correspondant,
puis **Add file → Upload files → Commit changes**. Render redéploie ensuite automatiquement.
