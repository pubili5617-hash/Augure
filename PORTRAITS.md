# Portraits d'Augure

Le paquet actuel contient 60 portraits cinématographiques originaux, un par carte, au format
WebP optimisé pour mobile (256 × 384). Les quatre couleurs sont rouge, bleu, vert et or.
Les quatre Oracles sont des mages vêtus d'ivoire, les quatre Follets des fous en noir et blanc.
Les anciens portraits génériques sont conservés comme secours.

Les prompts ci-dessous documentent l'univers et permettent de produire des alternatives.

## Installer une image

1. Générez l'image au **format portrait 2:3** (par exemple 1024 × 1536).
2. Réduisez-la si possible à 600 × 900, en JPG ou WebP, **moins de 300 Ko** : elle s'affiche jusqu'à vingt fois à l'écran.
3. Nommez-la comme indiqué ci-dessous et déposez-la dans `static/portraits/`.

Elle remplace la silhouette sans toucher au code. Formats acceptés : `.webp`, `.jpg`, `.jpeg`, `.png`.
Majuscules et accents sont tolérés (`Marées.JPG` convient).

Depuis un téléphone : ouvrez le dépôt sur github.com dans le navigateur, entrez dans
`static/portraits`, puis **Add file → Upload files → Commit changes**. Render redéploie tout seul.

Cadrage : gardez le visage dans le tiers supérieur et au centre. Les coins haut gauche et bas
droit sont couverts par la valeur, et le visage sert aussi de médaillon rond.

## Prompts de référence des peuples

### `braises.jpg` : les Braises, forgerons (rouge)

> Portrait photoréaliste, image de film, format vertical 2:3. Une forgeronne adulte d'une cinquantaine d'années, personnage fictif, carrure puissante, cheveux gris acier tressés serré, peau marquée de suie et de fines cicatrices de brûlure, regard calme et direct. Tablier de cuir épais aux rivets de cuivre, gants brûlés, lourd marteau posé sur l'épaule. Derrière elle, une forge creusée dans la roche, braises en suspension, nuit au-dehors. Lumière principale rouge orangé venant du foyer en contre-plongée, contre-jour bleu nuit. Objectif 85 mm, faible profondeur de champ, texture de peau naturelle, grain de pellicule léger, palette rouge braise et noir. Cadrage buste, visage centré dans le tiers supérieur, fond sombre dans les coins. Univers fantasy original, sans texte, sans logo, sans cadre, sans filigrane.

### `marees.jpg` : les Marées, navigateurs (bleu)

> Portrait photoréaliste, image de film, format vertical 2:3. Un navigateur adulte d'une quarantaine d'années, personnage fictif, peau brune tannée par le sel, barbe courte perlée d'embruns, yeux clairs plissés vers le large. Long manteau de toile cirée bleu profond aux fermoirs d'argent terni, foulard trempé, longue-vue de laiton à la main. Pont d'un navire la nuit, houle noire, pleine lune voilée derrière lui. Lumière froide de lune en contre-jour, faible lueur de lanterne sur la joue. Objectif 85 mm, faible profondeur de champ, gouttes d'eau nettes, texture de peau naturelle, grain de pellicule léger, palette bleu marine et argent. Cadrage buste, visage centré dans le tiers supérieur, fond sombre dans les coins. Univers fantasy original, sans texte, sans logo, sans cadre, sans filigrane.

### `ronces.jpg` : les Ronces, veilleurs (vert)

> Portrait photoréaliste, image de film, format vertical 2:3. Une veilleuse de forêt adulte d'une trentaine d'années, personnage fictif, traits anguleux, taches de rousseur, regard vigilant sous une capuche de laine vert mousse. Parure de ronces et de bois de cerf tressés sur la capuche, broche en forme d'épine, cape humide couverte de lichen. Forêt ancienne la nuit, brume basse, lucioles. Lumière verte diffuse filtrant entre les troncs, contre-jour pâle, reflet vif dans les yeux. Objectif 85 mm, faible profondeur de champ, texture de peau naturelle, grain de pellicule léger, palette vert sombre et mousse. Cadrage buste, visage centré dans le tiers supérieur, fond sombre dans les coins. Univers fantasy original, sans texte, sans logo, sans cadre, sans filigrane.

### `astres.jpg` : les Astres, astronomes (or)

> Portrait photoréaliste, image de film, format vertical 2:3. Un astronome adulte d'environ soixante-dix ans, personnage fictif, peau noire, cheveux blancs relevés en chignon, fines lignes d'or peintes sur les tempes, expression sereine et curieuse. Haut col de velours indigo brodé de constellations d'or, petit astrolabe suspendu à la poitrine. Observatoire de pierre la nuit, grande sphère armillaire de laiton floue derrière lui, étoiles visibles. Lumière dorée de bougies par le côté, contre-jour bleu nuit. Objectif 85 mm, faible profondeur de champ, texture de peau naturelle, grain de pellicule léger, palette or et indigo. Cadrage buste, visage centré dans le tiers supérieur, fond sombre dans les coins. Univers fantasy original, sans texte, sans logo, sans cadre, sans filigrane.

### `oracle.jpg` : l'Oracle

> Portrait cinématographique photoréaliste vertical 2:3. Mage adulte fictif en robe et capuche d'ivoire, regard solennel, cristal lumineux ou sceptre, halo blanc argenté comme une étoile derrière le visage. Palette blanche, platine et gris clair, détails réalistes de peau, textile et métal, une seule figure centrée, aucun cadre ni texte.

### `follet.jpg` : le Follet

> Portrait cinématographique photoréaliste vertical 2:3. Bouffon adulte fictif, sourire malicieux, bonnet de fou à pointes et grelots, vêtement de velours à losanges noirs et gris, maquillage ou masque de théâtre. Palette noir, gris et blanc, fond sombre, aucune auréole ni sceptre, une seule figure centrée, aucun cadre ni texte.

## Pour aller plus loin

Une carte précise peut recevoir son propre portrait : `braises-13.jpg` pour le 13 des Braises,
`oracle-1.jpg` à `oracle-4.jpg` pour chaque Oracle, etc. Sans fichier dédié, c'est le portrait du peuple qui sert.
