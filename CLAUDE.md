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
