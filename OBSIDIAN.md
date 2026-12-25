---
tags: [projet]
projet: enzo.dev
maj: 2026-12-25
---
# enzo.dev, le portfolio

## C'est quoi
Le site de l'activité de création de sites web d'Enzo. Il présente les offres, les tarifs, la méthode et les réalisations, en sept langues. Les démos sont des marques inventées, signalées comme telles.

## Comment c'est fait
Vite, React 19, TypeScript, Tailwind 4, wouter, icônes Papicons. Chaque page est générée en HTML au moment du build. Les démos sont des sites à part, en HTML, CSS et JavaScript, sans dépendre de React. Hébergement sur Vercel.

## Le lancer
`npm install`, puis `npm run dev`. Pour la version finale : `npm run build`, puis `node scripts/serve.mjs`.

## Fichiers importants
- `src/pages/` : les pages du portfolio
- `src/lib/projects.ts` : la liste des réalisations, dans l'ordre d'affichage
- `src/i18n/` : les textes dans les sept langues
- `scripts/prerender.mjs` : génération des pages, du plan du site et de `llms.txt`
- `public/exemples/` : les démos, un dossier par site
- `public/projets/` : les captures affichées dans les réalisations
- `PRODUCT.md` : le positionnement et les règles du site

## Où ça en est
Quatorze démos. Tapage (24 décembre 2026) est une boutique fictive de meubles et d'objets en couleurs : accueil, catalogue de 81 produits avec filtres et recherche, fiche produit, favoris et panier. Les produits sont dans `public/exemples/tapage/data.js`, les photos viennent d'Unsplash (auteurs dans `CREDITS.md`). La commande s'arrête avant le paiement, c'est voulu.
Tapage est en ligne depuis le 25 décembre 2026. Ajoutés ensuite : un menu plein écran en bandes de couleur, et sur l'accueil un essai où le commerçant écrit le nom de son commerce et choisit sa couleur.
Longjour (25 décembre 2026) est une agence de voyage fictive vécue depuis le hublot d'un avion : ouverture en plein ciel, six mondes en 3D à survoler, séquence cinéma, globe, photos à lancer, valise et billet qui s'écrit. Rien n'est réservé ni envoyé, c'est voulu.
Zia Fulmine (25 décembre 2026) est une pizzeria fictive : sur l'accueil, une pizza en 3D se prépare au fil du défilement ; carte à personnaliser, atelier pour composer sa pizza, commande à emporter et choix de table sur plan. Rien n'est envoyé ni payé, c'est voulu.

## Zia Fulmine, fichier par fichier
Site dans `public/exemples/zia-fulmine/` :
- `index.html`, `commander.html`, `reserver.html` : les trois pages, chacune avec son `.js`
- `commun.js` : plats, prix, allergènes, horaires, panier et suivi de commande. C'est ici qu'on change la carte
- `four.js` : le moteur 3D assemblé (three.js compris), à ne pas modifier à la main
- `img/` : les plats, dessinés par ce même moteur, donc sans photo ni licence

Sources 3D dans `scripts/zia-fulmine/` : `pizza.js` (pâte, garnitures, lumière), `plats.js` (entrées, desserts, boissons), `rendus.js` (images de la carte). `four.js` s'obtient en assemblant `Pizza` et `plateau` de `pizza.js` avec esbuild ; three.js 0.180 n'est pas une dépendance du portfolio.

## Longjour, fichier par fichier
HTML, CSS et JavaScript sans bibliothèque, dans `public/exemples/longjour/`. Texture de la Terre : NASA Blue Marble.
- `donnees.js` : voyages, prix, photos, objets
- `mondes.js` : relief et points de vue des six mondes. `moteur.js` : rendu WebGL 2. `bruit.js` : calculs lourds dans un fil séparé, pour ne jamais figer la page
- `vol.js` : pilotage. Ajouter `?survol=force` à l'adresse pour tester sans carte graphique
- `film.js` : l'ouverture. `cine.js` : une journée entière sur l'atoll des Tuamotu, volée en 3D (trajet et lumières dans `vol.js`). `ciel.js` : shaders
- `fiche.js` : la page d'un voyage. `jeux.js` : globe, photos, valise. `longjour.js` : prix, billet, menu, lumière

## Notes à créer dans un coffre
- Les offres et les tarifs
- Les démos, une note par marque inventée
- La boutique Tapage
- Longjour, démo d'agence de voyage
- Zia Fulmine, démo de restaurant
- Les langues du site
- La mise en ligne

## Pour une IA : en faire un coffre Obsidian complet
1. Lis cette fiche, puis `PRODUCT.md`, puis les fichiers importants listés plus haut.
2. Crée un dossier au nom du projet, avec une note d'accueil qui reprend « C'est quoi ».
3. Crée une note par élément de « Notes à créer », courte, avec des liens `[[...]]` vers les autres.
4. Mets ce qui reste à faire en cases `- [ ]`, avec une date si elle est connue.
5. N'invente rien : ce qui n'est pas vérifié se note « à vérifier ».
6. Ne copie jamais de mot de passe, de clé, de jeton, de fichier `.env` ni de donnée personnelle.
