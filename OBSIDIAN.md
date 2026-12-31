---
tags: [projet]
projet: enzo.dev
maj: 2026-12-27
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
- `api/` et `server/` : l'espace client, les demandes, les fichiers et la gestion. `server/shield.js` refuse les pseudos piégés et les mots de passe trop faciles
- `src/track/` : l'écran du client. `Transfer.tsx` propose SwissTransfer quand un envoi est trop lourd
- `scripts/prerender.mjs` : génération des pages, du plan du site et de `llms.txt`
- `public/exemples/` : les démos, un dossier par site
- `public/projets/` : les captures affichées dans les réalisations
- `PRODUCT.md` : le positionnement et les règles du site

## Où ça en est
Espace client (27 décembre 2026, sur la branche de brouillon) : photos plus grandes et plus nombreuses (100 Mo par fichier, 40 par message), lien SwissTransfer au-delà, pseudos piégés refusés, textes suspects signalés à Claude, changement de mot de passe par le client. Le paiement reste fermé.

Compteur de visites (31 décembre 2026) : du 26 décembre au soir jusqu'à la mise en ligne de la réparation, le site refusait les arrivées, donc la gestion restait bloquée à 2. Réparé dans `api/visit.js`. Pour les jours perdus, la gestion reprend les visites qui ont accepté la mesure (`ARRIVALS` dans `server/stats.js`) ; les autres sont perdues. L'accueil de la gestion montre le total de 7 jours, le prochain palier et le record (`src/track/Cheer.tsx`).

Sur ordinateur seulement (27 décembre 2026), l'accueil montre en plus un aperçu de l'espace client à essayer (`src/components/Room.tsx`), la vitesse mesurée chez le visiteur (`Speed.tsx`, cachée si la mesure est lente ou absente) et six questions fréquentes. La page Tarifs a un tableau pour comparer les trois formules (`Compare.tsx`). Le téléphone ne change pas. Les textes sont sous `desk` dans `src/i18n/`, en sept langues.

Seize démos. Nadir (27 décembre 2026) est un hôtel sous-marin fictif en 3D : on descend en capsule en défilant, puis on visite une chambre et le jardin d'hiver. Sa fiche est dans `demos/nadir/OBSIDIAN.md`. Tapage (24 décembre 2026) est une boutique fictive de meubles et d'objets en couleurs : accueil, catalogue de 81 produits avec filtres et recherche, fiche produit, favoris et panier. Les produits sont dans `public/exemples/tapage/data.js`, les photos viennent d'Unsplash (auteurs dans `CREDITS.md`). La commande s'arrête avant le paiement, c'est voulu.
Tapage est en ligne depuis le 25 décembre 2026. Ajoutés ensuite : un menu plein écran en bandes de couleur, et sur l'accueil un essai où le commerçant écrit le nom de son commerce et choisit sa couleur.
Longjour (25 décembre 2026) est une agence de voyage fictive vécue depuis le hublot d'un avion : ouverture en plein ciel, six mondes en 3D à survoler, séquence cinéma, globe, photos à lancer, valise et billet qui s'écrit. Rien n'est réservé ni envoyé, c'est voulu.
Tantine (27 décembre 2026) est une boutique fictive d'objets de maison : une pièce en 3D dont on tire le cordon du store, 14 objets, fiches produit, panier, commande sans compte et aide. Rien n'est vendu ni envoyé, c'est voulu. Le dossier `public/exemples/tantine/` est le résultat fabriqué : les sources sont dans un projet à part, `tantine`, avec sa propre fiche. Pour la changer, modifier les sources, lancer `npm run build`, puis recopier `dist/`.

Sept démos ont été entièrement refaites le 25 décembre 2026 : Café Mistral, Atelier Lune, Maison Ferrand, Soleiade, Dévers, Grésil et Dix œuvres rouges. Deux pages chacune : un accueil qui donne envie, et une page où l'on agit (réserver, commander, prendre un billet). Photos Unsplash. Rien n'est envoyé ni payé, c'est voulu.

Quatre autres démos ont été refaites en boutiques complètes et mises à jour le 27 décembre 2026 : Aurèle (`montre-rose/`), Bullo, Écume et Calanque. Elles partagent `public/exemples/_kit/` : `boutique.js` (catalogue, fiches, panier, commande fictive), `boutique.css` et `icones.svg` (Papicons). Leurs photos de produits sont des rendus Blender ; Aurèle montre le démontage de la montre image par image. Écume affiche un t-shirt 3D en temps réel, avec un tissu simulé (`ecume/tissu.js`, forme dans `tissu.bin`).

Vesprée (27 décembre 2026) est la boutique fictive d'une lampe champignon en verre orangé, en 3D : on tire sur la chaînette, la lampe s'allume et toute la page change. Quatre pages. La commande est fictive, rien n'est envoyé.

## Les sept démos refaites
Elles partagent `public/exemples/commun/` : `base.css` et `base.js` (menu, « ouvert maintenant », dates, vérification des formulaires) et `commande.js` (panier). Chaque site a ensuite son `style.css`, son propre `.js` et son dossier `photos/`.
- Café Mistral : `carte.html`, le décor change selon l'heure
- Atelier Lune : `rendez-vous.html`
- Maison Ferrand : `commander.html`
- Soleiade : `marche.html`
- Dévers (`escalade/`) : `reserver.html`, la corde est dessinée par `devers.js`
- Grésil (`radio/`) : `semaine.html`, le son est créé dans le navigateur par `gresil.js`
- Dix œuvres rouges : `billets.html`, tableaux du domaine public (Wikimedia Commons)

## Longjour, fichier par fichier
HTML, CSS et JavaScript sans bibliothèque, dans `public/exemples/longjour/`. Texture de la Terre : NASA Blue Marble.
- `donnees.js` : voyages, prix, photos, objets
- `mondes.js` : relief et points de vue des six mondes. `moteur.js` : rendu WebGL 2. `bruit.js` : calculs lourds dans un fil séparé, pour ne jamais figer la page
- `vol.js` : pilotage. Ajouter `?survol=force` à l'adresse pour tester sans carte graphique
- `film.js` : l'ouverture. `cine.js` : une journée entière sur l'atoll des Tuamotu, volée en 3D (trajet et lumières dans `vol.js`). `ciel.js` : shaders
- `fiche.js` : la page d'un voyage. `jeux.js` : globe, photos, valise. `longjour.js` : prix, billet, menu, lumière

## Vesprée, fichier par fichier
HTML, CSS et JavaScript, avec three.js dans `lib/`, dans `public/exemples/vespree/`. La lumière de la pièce a été calculée dans Blender, lampe éteinte puis allumée ; le site mélange les deux images. Pour charger vite, le grain du verre (petite texture 3D créée au démarrage) et les reflets du laiton (`img/reflet-*.webp`) sont préparés d'avance ; `img/affiche*.webp` montre la pièce pendant que la 3D arrive, et rien n'est redessiné quand rien ne bouge.
- `verre.js` : le verre, ses couleurs et le rendu. `lampe.js` : la lampe et sa chaînette
- `piece.js` : la pièce de l'accueil. `plateau.js` : la lampe qui tourne et l'atelier
- `commun.js` : ce que le navigateur retient (verre, décor, panier), jamais le nom ni l'adresse
- Sans 3D, des photos remplacent la lampe

## Notes à créer dans un coffre
- Les offres et les tarifs
- Les démos, une note par marque inventée
- La boutique Tapage
- Longjour, démo d'agence de voyage
- Vesprée, démo de la lampe en 3D
- Tantine, boutique avec une pièce en 3D
- Les langues du site
- La mise en ligne

## Pour une IA : en faire un coffre Obsidian complet
1. Lis cette fiche, puis `PRODUCT.md`, puis les fichiers importants listés plus haut.
2. Crée un dossier au nom du projet, avec une note d'accueil qui reprend « C'est quoi ».
3. Crée une note par élément de « Notes à créer », courte, avec des liens `[[...]]` vers les autres.
4. Mets ce qui reste à faire en cases `- [ ]`, avec une date si elle est connue.
5. N'invente rien : ce qui n'est pas vérifié se note « à vérifier ».
6. Ne copie jamais de mot de passe, de clé, de jeton, de fichier `.env` ni de donnée personnelle.
