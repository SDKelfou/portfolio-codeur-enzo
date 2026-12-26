# Mettre la vente en service

Rien n'est encaissé tant que ces étapes ne sont pas faites. Les clés se collent uniquement dans Vercel : Settings, Environment Variables. Jamais dans le code, un message ou un e-mail.

## 1. Essai, sans argent réel (variables réservées à « Preview »)

| Variable | Où la trouver |
|---|---|
| `DATABASE_URL` | Une base Postgres (par exemple Neon, qui a une offre gratuite). Les tables se créent toutes seules. |
| `STRIPE_SECRET_KEY` | Stripe en mode test, Développeurs, Clés API : elle commence par `sk_test_` |
| `STRIPE_WEBHOOK_SECRET` | Stripe en mode test, Webhooks (voir plus bas) : `whsec_` |
| `ADMIN_PASSWORD` | À inventer, 14 caractères au moins. Ouvre la page `/gestion` |
| `RESEND_API_KEY`, `EMAIL_FROM` | Resend, après avoir validé un nom de domaine. Exemple : `enzo.dev <bonjour@mondomaine.fr>` |
| `NOTIFY_EMAIL` | Facultatif : l'adresse qui reçoit les alertes |

Après chaque changement de variable, il faut redéployer l'aperçu.

**Webhook Stripe.** Adresse : `https://<adresse de l'aperçu>/api/webhook`. Événements : `checkout.session.completed`, `checkout.session.expired`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `charge.refunded`, `charge.dispute.created`.
Si les aperçus sont protégés par une connexion Vercel, créer un secret dans Deployment Protection, Protection Bypass for Automation, puis ajouter `?x-vercel-protection-bypass=<secret>` à la fin de l'adresse.

**À vérifier avec les cartes de test de Stripe**
- `4242 4242 4242 4242` : payé, visible dans `/gestion`, deux e-mails reçus.
- `4000 0000 0000 0002` : refusé, rien n'est marqué payé.
- `4000 0025 0000 3155` : la banque demande une confirmation.
- Rembourser depuis Stripe : la commande passe à « Remboursée ».

## 2. Informations légales

Compléter les lignes vides de `src/lib/site.ts` : nom légal, adresse, téléphone, SIRET, TVA, médiateur, hébergeur des données. Faire relire les CGV par un professionnel.
Si l'encaissement ne passe plus par Impérial Boutique, corriger l'article 4 des CGV, la confidentialité et le texte `collected` des traductions.

## 3. Argent réel (variables réservées à « Production »)

Une autre base, la clé `sk_live_`, un webhook créé en mode réel, un `ADMIN_PASSWORD`, un `CRON_SECRET` (longue suite au hasard, pour la vérification quotidienne) et, en dernier, `PAYMENTS_LIVE` avec la valeur `oui`.

Garde-fous : une clé réelle est refusée hors du site public, une clé de test est refusée sur le site public, et sans `PAYMENTS_LIVE` le bouton de paiement reste un e-mail.

## Tests

`DATABASE_URL=postgres://…/essai npm test` : base vide réservée aux essais, elle est effacée à chaque lancement. Stripe et les e-mails y sont simulés.
