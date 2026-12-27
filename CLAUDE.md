# Règles du dépôt

- `main` est le site en ligne. Ne rien y pousser sans l'accord explicite d'Enzo.
- 12 fichiers dans `api/` : c'est le maximum de l'offre Vercel. Étendre un fichier existant.

## Mesure de lecture : à prévoir sur chaque page

`src/lib/measure.ts` suit toute page publique, dès que la personne a accepté.

- Chaque `<section>` d'une page publique porte un `id`, un `aria-labelledby` ou un `data-measure="nom-simple"`. Le test « chaque partie d'une page publique est mesurée » le vérifie.
- Donner un nom clair à la partie dans `PARTS`, ou à la page dans `PAGES` (`src/track/Stats.tsx`). Sans cela, elle est comptée sous son nom technique.
- Un geste important sans lien s'ajoute avec `act("nom")`.
- Une page privée ou de paiement s'ajoute à `PRIVATE`.
- Jamais de nom, d'adresse IP, de texte écrit ni de numéro gardé sur l'appareil. Pas d'enregistrement d'écran. Rien ne part sans accord. Refuser reste aussi simple qu'accepter.
- Toute nouvelle donnée mesurée s'écrit aussi dans la page Confidentialité.

## Prix et textes : la gestion passe avant le code

- Enzo change ses prix, une annonce et des phrases dans `/gestion`, Réglages. Ces choix sont gardés en base et posés par-dessus le code (`server/live.js`).
- Écrire les prix dans les textes avec les valeurs de `BASE`. Un nouveau texte hors du dictionnaire passe par `priced()` ou `rate()`, sinon il gardera un ancien prix.
- L'espace client (demandes, messages, fichiers) est ouvert en ligne ; Enzo le ferme dans Réglages (`needDoor` dans `server/site.js`). Vendre et payer attendent `TERMS_VALIDATED`.
- Un compte client s'ouvre à tous, dès la première visite (`signup` dans `server/client.js`). Son e-mail n'est pas vérifié : il n'ouvre jamais rien par simple ressemblance d'adresse.
- Un lien personnel, seul, n'ouvre rien ailleurs que sur l'appareil du client : mot de passe si la demande a un compte, sinon e-mail ou téléphone de la demande.
- Claude entre dans la gestion par `server/claude.js`. Tout ce qui touche un client, l'argent ou le site y reste une proposition, jamais un geste direct.
- Un client supprime lui-même son compte et ses demandes non payées (`leave`, `dropAsk`). Toute nouvelle donnée liée à un client doit partir avec. Une commande payée reste, sans accès.
