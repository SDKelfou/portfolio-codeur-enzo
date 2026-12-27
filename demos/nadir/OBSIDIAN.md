---
tags: [projet]
projet: Nadir
maj: 2026-12-27
---
# Nadir, hôtel sous-marin

## C'est quoi
Le site d'un hôtel imaginaire au fond de la mer, fait comme exemple pour le portfolio enzo.dev. En défilant, on descend en capsule du sommet d'un fjord jusqu'à l'hôtel : nuages, falaises, passage sous l'eau, forêt de varech, baleine, méduses, chambres, jardin d'hiver, puis réservation. L'hôtel n'existe pas et le formulaire n'envoie rien.

## Comment c'est fait
Three.js et Lenis, assemblés par esbuild. Les modèles 3D viennent de scripts Blender, le relief d'un script Python. Les nuages, l'eau et la lumière sont calculés en direct par la carte graphique. Sans 3D possible, la page garde ses textes sur un fond coloré.

## Le lancer
1. Dans `demos/nadir` : `npm install`, puis `node build.mjs`.
2. Lancer le portfolio et ouvrir `/exemples/nadir/index.html`.

Refaire les modèles ou le relief est rarement utile : scripts dans `demos/nadir/blender`, puis `node demos/nadir/pack.mjs <dossier des fichiers bruts>`. Pour l'hôtel seul : `blender -b --factory-startup -P demos/nadir/blender/hotel.py -- <dossier>`, puis la même commande avec `hotel` à la fin.

## Fichiers importants
- `public/exemples/nadir/index.html` et `style.css` : textes et mise en page
- `public/exemples/nadir/assets/` : modèles et relief
- `demos/nadir/blender/hotel.py` : l'hôtel, ses meubles et ses lumières
- `demos/nadir/src/main.js` : trajet de la caméra et scènes
- `demos/nadir/src/above.js` : montagne, fjord, surface
- `demos/nadir/src/below.js` : tout ce qui est sous l'eau
- `demos/nadir/src/post.js` : nuages, eau, couleurs
- `demos/nadir/src/ui.js` : menu, jauge, formulaire

## Où ça en est
- [x] Site terminé et vérifié en images sur ordinateur et en taille mobile (25 décembre 2026)
- [x] Hôtel refait en béton voûté, avec grandes baies vitrées, meubles et lumières calculées dans Blender (27 décembre 2026)
- [x] Ajouté aux réalisations du portfolio dans les sept langues (mise en ligne à vérifier)
- [ ] Le tester sur un téléphone réel

## Notes à créer dans un coffre
- Le trajet, étape par étape
- L'hôtel : chambres et jardin d'hiver
- La fabrication des modèles 3D
- Les réglages de la caméra

## Pour une IA : en faire un coffre Obsidian complet
1. Lis cette fiche, puis les fichiers importants listés plus haut.
2. Crée un dossier au nom du projet, avec une note d'accueil qui reprend « C'est quoi ».
3. Crée une note par élément de « Notes à créer », courte, avec des liens `[[...]]` vers les autres.
4. Mets ce qui reste à faire en cases `- [ ]`, avec une date si elle est connue.
5. N'invente rien : ce qui n'est pas vérifié se note « à vérifier ».
6. Ne copie jamais de mot de passe, de clé, de jeton, de fichier `.env` ni de donnée personnelle.
