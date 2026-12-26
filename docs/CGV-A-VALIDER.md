# CGV : brouillon à faire valider

**Statut : non validé, non publié.** Le texte est dans `src/legal/brouillon.ts`. Il s'affiche seulement sur les aperçus Vercel, avec un bandeau. Le site public garde les textes de `src/legal/content.ts`.

## Les quatre situations

| Situation | Ce que récupère le client | Ce que garde l'activité |
|---|---|---|
| Rétractation légale (14 jours) | Tout, sous 14 jours | Le travail déjà fourni, seulement s'il l'avait demandé expressément par écrit |
| Annulation avant le début | Tout | Les frais extérieurs acceptés par écrit, sur justificatif |
| Annulation après le début | Ce qui dépasse le travail réalisé | Le travail réalisé, selon les étapes du devis |
| Annulation ou défaillance du prestataire | Tout, sauf les éléments terminés qu'il choisit de garder | Rien d'autre |

## Choix commerciaux provisoires, à décider

1. Acompte remboursé en totalité si le devis final n'est pas accepté. **Provisoire.**
2. Remboursement avant le début du travail, même après acceptation du devis.
3. Projet à l'arrêt : deux relances à 15 jours, 60 jours de suspension, dernier avis de 15 jours.
4. Montants des acomptes : 240 € et 300 €.
5. Aucun travail pendant les 14 jours, sauf demande écrite.

## Questions pour le professionnel du droit

1. Qui est le vendeur : Enzo ou Impérial Boutique ? Qui rembourse, qui facture, qui répond en cas de litige ?
2. La réservation avec acompte avant le devis final est-elle valable, alors que le prix définitif n'est pas encore connu ? (Le site ne propose plus cette réservation : on ne paie qu'un devis accepté. Les passages des CGV qui en parlent peuvent être retirés à la validation.)
3. Droit de rétractation des petites entreprises : la condition « hors établissement » suffit-elle, ou faut-il l'accorder aussi à distance ?
4. L'exception pour les biens personnalisés s'applique-t-elle à un site sur mesure ? Le brouillon ne s'en sert pas.
5. Faut-il ajouter les garanties légales (contenus et services numériques) et leur encadré obligatoire ?
6. La clause « projet à l'arrêt » est-elle équilibrée face à un particulier ?
7. Le lien « Renoncer au contrat » et son accusé de réception respectent-ils les textes en vigueur depuis le 19 juin 2026 ?
8. La cession des droits doit-elle être plus détaillée (droits, durée, territoire) ?

Textes à relire sur Légifrance : Code de la consommation, L214-1, L216-1 à L216-7, L221-3, L221-18 à L221-28, R212-1 et R212-2.

## Après validation

Reporter les corrections dans `src/legal/brouillon.ts`, compléter `src/lib/site.ts`, puis dans `server/terms.js` mettre la version datée et `TERMS_VALIDATED = true`. Avant cela, aucun paiement réel ne peut s'ouvrir.
