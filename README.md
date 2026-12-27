# enzo.dev

Portfolio d'Enzo, développeur web indépendant. Vite, React, TypeScript, Tailwind.

```
npm install
npm run dev      # travailler en local
npm run build    # construire et pré-rendre les pages en 7 langues
```

- `src/` : le portfolio
- `public/exemples/` : les sites d'exemple, autonomes
- `api/` et `server/` : demandes, devis, paiement, suivi client et gestion (base Postgres)
- `/gestion` : le tableau de bord d'Enzo. Prix, annonce et phrases du site s'y changent sans toucher au code
- `server/claude.js` : l'accès de Claude à la gestion. Il lit et prépare, rien ne part sans le oui d'Enzo
- `npm test` : essais du serveur, avec une base vide réservée aux essais
- `PRODUCT.md` : le cadrage du projet
