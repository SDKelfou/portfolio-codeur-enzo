# enzo.dev, le portfolio (et sa démo Longjour)

## C'est quoi
Le portfolio d'Enzo, développeur web. Il présente ses services et des sites d'exemple. Longjour est la démo la plus récente : une agence de voyage fictive vécue depuis le hublot d'un avion. Elle montre qu'un site peut vendre une expérience, pas seulement des produits.

## Comment c'est fait
- Portfolio : Vite, React 19, Tailwind, 7 langues, pages prérendues.
- Longjour : HTML, CSS et JavaScript sans bibliothèque, WebGL pour la cabine, les paysages et le globe.
- Les paysages, la cabine, l'aile et les objets sont des images 3D calculées par du code, avec une carte de profondeur pour bouger la caméra. Chaque destination existe de jour et de nuit.
- Polices Anybody et B612, licence OFL. Icônes Papicons. Texture de la Terre : NASA Blue Marble.

## Le lancer
`npm install`, puis `npm run dev`. La démo est à l'adresse `/exemples/longjour/`. Vérifier avec `npm run build` et `npm run lint`.

## Fichiers importants
- `src/lib/projects.ts` : liste des réalisations.
- `src/i18n/` : textes en 7 langues.
- `public/exemples/longjour/index.html` et `style.css` : la page et son apparence.
- `public/exemples/longjour/donnees.js` : voyages, prix, photos, objets.
- `public/exemples/longjour/mondes.js` : relief, matières et points de vue des six mondes 3D. `moteur.js` : rendu WebGL 2. `vol.js` : pilotage, photo, points de vue. Ajouter `?survol=force` à l'adresse pour tester sans carte graphique.
- `public/exemples/longjour/ciel.js` : shaders. `film.js` : l'ouverture au défilement. `fiche.js` : la page d'un voyage. `jeux.js` : globe, photos, valise. `longjour.js` : prix, billet, réservation.
- `Documents\Projets\longjour-rendus`, hors du dépôt : le code qui calcule les images.

## Où ça en est
Au 25/12/2026, Longjour est en ligne à l'adresse `/exemples/longjour/` et figure dans la page Projets. Ouverture : une journée défile en plein ciel, puis on recule jusqu'au hublot, avec le Fuji en 3D réelle derrière la vitre. Le bruit des nuages est calculé dans un fil séparé (`bruit.js`) pour ne jamais figer la page.

## Notes à créer dans un coffre
- enzo.dev, le portfolio
- Longjour, démo d'agence de voyage
- Méthode : paysages 3D calculés puis animés par la profondeur

## Pour une IA : en faire un coffre Obsidian complet
Créer une note d'accueil qui relie les notes ci-dessus. Dans chacune, reprendre les parties « Comment c'est fait » et « Fichiers importants », puis lire les fichiers cités pour compléter. Écrire en français courant, noter « à vérifier » en cas de doute, ne jamais inclure de mot de passe, de clé ni de donnée personnelle.
