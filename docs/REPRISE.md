# Reprendre le travail

À lire en premier dans une nouvelle conversation. État au 27 décembre 2026.

## Où en est le site

- Le vrai site et le brouillon ont le même code public (commit `2bdbe0e`). Le brouillon ajoute seulement ce fichier et `tests/navigateur`.
- Brouillon : branche `claude/quizzical-pascal-b3ee0b-ht4d3z`. `main` met le vrai site à jour : il faut l'accord explicite d'Enzo à chaque fois.
- Ouverts en ligne : compte client, demandes, messages, fichiers, gestion, mesure des visites avec accord.
- Fermé : vendre et payer. `TERMS_VALIDATED` reste à faux tant qu'un professionnel n'a pas relu les CGV.
- La base est la même pour le vrai site et l'aperçu : un essai fait dans l'aperçu se voit dans la vraie gestion. Le nommer ESSAI et le supprimer.
- L'offre gratuite de Vercel refuse les aperçus d'un dépôt privé d'organisation : vérifier ce point avant de passer le dépôt en privé.

## Ce qui attend Enzo, dans l'ordre

1. Essai sur téléphone et notifications.
2. SIRET, puis nom, adresse professionnelle, téléphone, TVA et médiateur pour les mentions légales.
3. Vercel Pro, avant de vendre.
4. Nom de domaine, puis Resend (`RESEND_API_KEY`, `EMAIL_FROM`) et `CRON_SECRET`.
5. Stripe en test, sur Preview seulement.
6. CGV relues, puis dire qui encaisse : les textes nomment aujourd'hui Impérial Boutique. Vrai paiement en dernier.

Déjà branchés : la base de données et le mot de passe de la gestion. Le détail technique est dans `MISE-EN-VENTE.md`.

## Façon de travailler

- Enzo ne code pas. Parler français, simplement, une étape à la fois, avec les noms exacts des boutons.
- Une clé ne passe jamais par une conversation ni par GitHub : Enzo la colle dans Vercel.
- Aucun paiement réel, abonnement ou achat à sa place. Rien de publié sur ses comptes sans le lui dire avant.
- Ne pas inventer d'information légale, d'avis ou de client. Dire ce qui n'a pas été testé.

## Goûts

- Blanc, jaune `#FFF010` et noir, Archivo large en majuscules. Pas de rouge.
- Professionnel, clair, peu de texte. Pas d'animation enfantine, de blocs partout, de pastilles ni d'aspect blog ou modèle tout prêt.
- Ne jamais revenir à la première version (« Faites décoller votre projet ») ni aux anciennes démos.
- Téléphone d'abord, boutons d'au moins 44 px, réactions sous 300 ms. L'ordinateur a sa propre mise en page (`.on-desk`, `src/track/Desk.tsx`).

## Vérifier

- `npx tsc -b --noEmit`, `npx oxlint`, `npm test` (demande une base PostgreSQL locale dans `DATABASE_URL`).
- `VERCEL_ENV=preview npm run build`, puis `bash tests/navigateur/lot.sh perdu metier pal`. Deux ou trois essais à la fois, jamais avec `npm test`. Résultats dans `/tmp/essais`.
- Il faut PostgreSQL 16 avec un utilisateur local `essai`, et Playwright.
- Version de production : `SANS=1 VERCEL_ENV=production bash tests/navigateur/lot.sh compte`, un essai à la fois. `inscription` ne marche que dans ce mode, après un build de production.
- Quatre essais lisent aussi axe-core : `npm install --prefix /tmp/essais axe-core`, jamais dans le projet.
- Une tâche programmée faisait avancer le brouillon toutes les 2 heures. Elle est en pause : demander à Enzo avant d'en recréer une.
