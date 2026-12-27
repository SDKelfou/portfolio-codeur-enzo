# Mettre la vente en service

**Reprendre le projet.** Branche de travail : `claude/quizzical-pascal-b3ee0b-ht4d3z`. Site public : `main`, à ne pas modifier avant la fin des essais. Lancer en local : `npm install`, `npm run build`, `npm run preview`.
Serveur : `api/` (adresses), `server/` (commandes, Stripe, e-mails, base). Pages : `src/pages/Pay.tsx`, `Withdraw.tsx`, `Manage.tsx`.

## La liste courte : les clés à relier

À faire dans Vercel, dans cet ordre. Aucune clé ne se donne à Claude ni par message : Claude peut vérifier ensuite que tout répond, sans les voir.

- [ ] **Base** : Vercel, projet, Storage, Neon, offre gratuite, région Europe, « Preview » seulement. Les demandes et les conversations fonctionnent dès ce moment.
- [ ] **`ADMIN_PASSWORD`** : 14 caractères au moins.
- [ ] **Stripe en test** : `STRIPE_SECRET_KEY` (`sk_test_`). C'est tout : le site crée et répare lui-même son webhook.
- [ ] **E-mails** : un nom de domaine, puis `RESEND_API_KEY` et `EMAIL_FROM`. Peut attendre : la conversation marche sans.
- [ ] Sans nom de domaine, pour essayer les e-mails vers vous seulement : `EMAIL_FROM` = `enzo.dev <onboarding@resend.dev>` et `NOTIFY_EMAIL` = l'adresse de votre compte Resend. Les clients ne recevront rien avant le vrai domaine.
- [ ] Redéployer, puis `/gestion`, Réglages, « Tester les services ».
- [ ] **Informations légales** : SIRET, adresse, téléphone, médiateur, CGV relues.
- [ ] **Mise en ligne** : seulement après votre accord, avec les variables « Production » de la partie 3.

S'il manque une clé, `/gestion` dit laquelle. Une clé collée avec des guillemets ou des espaces est acceptée quand même. Un nom de domaine relié dans Vercel est repris tout seul dans les liens, les e-mails et le référencement.

Rien n'est encaissé tant que ces étapes ne sont pas faites. Les clés se collent uniquement dans Vercel : Settings, Environment Variables. Jamais dans le code, un message ou un e-mail.

## Publier sans aucune clé (site à montrer)

Le site public fonctionne sans base ni paiement : toutes les pages, les exemples et « Demander mon site », qui finit par un e-mail déjà rédigé. « Mon suivi » reste caché, les brouillons juridiques aussi, et rien ne peut être payé.

## 1. Essai, sans argent réel (variables réservées à « Preview »)

| Variable | Où la trouver |
|---|---|
| `DATABASE_URL` | Une base Postgres (par exemple Neon, qui a une offre gratuite). Les tables se créent toutes seules. |
| `STRIPE_SECRET_KEY` | Stripe en mode test, Développeurs, Clés API : elle commence par `sk_test_` |
| `ADMIN_PASSWORD` | À inventer, 14 caractères au moins. Ouvre la page `/gestion` |
| `RESEND_API_KEY`, `EMAIL_FROM` | Facultatif, pour écrire aux clients. Resend, après avoir validé un nom de domaine. Exemple : `enzo.dev <bonjour@mondomaine.fr>` |
| `NOTIFY_EMAIL` | Facultatif : l'adresse qui reçoit les alertes |

Modèle des noms, sans valeur : `.env.example`. Les fichiers `.env` sont exclus de GitHub.

**Dans l'ordre**
1. Neon : créer une base en Europe, copier l'adresse « pooled » dans `DATABASE_URL`.
2. Inventer `ADMIN_PASSWORD`, redéployer, ouvrir `/gestion`. Les demandes de devis fonctionnent déjà à ce stade.
3. Stripe : coller la clé de test, redéployer, puis `/gestion`, Réglages, « Tester les services ». Le webhook se crée à ce moment-là, ou au premier paiement.
4. Facultatif. Resend : valider le domaine, coller la clé et l'adresse, redéployer, tester : un e-mail d'essai doit arriver.

Après chaque changement de variable, il faut redéployer l'aperçu.

**Webhook Stripe.** Rien à créer à la main : le site s'abonne tout seul (`ensureHook`, `server/stripe.js`). Chaque avis reçu est redemandé à Stripe avec la clé avant d'être cru, donc aucun secret à copier. `STRIPE_WEBHOOK_SECRET` reste accepté si on préfère un webhook créé à la main.
Aperçus protégés par une connexion Vercel : créer un secret dans Deployment Protection, Protection Bypass for Automation. Vercel le donne au site tout seul et l'adresse du webhook le reprend. Sans lui, un paiement d'essai est quand même confirmé par la page de retour.

**À vérifier avec les cartes de test de Stripe** (date future et code à 3 chiffres au choix)

| Carte | Résultat attendu |
|---|---|
| `4242 4242 4242 4242` | Payé, visible dans `/gestion` |
| `4000 0025 0000 3155` | La banque demande une confirmation, puis payé |
| `4000 0000 0000 0002` | Refusé, rien n'est marqué payé |

1. Créer un devis dans la gestion, le payer, puis essayer de le payer une deuxième fois : le site doit dire « déjà payé ».
2. Créer un devis dans `/gestion`, ouvrir son lien, le payer.
3. Payer puis fermer la page avant le retour : la commande doit quand même passer à « Payée ».
4. Rembourser depuis Stripe : la commande passe à « Remboursée ».
5. Dans Stripe, Webhooks : chaque envoi doit afficher 200.

## Le minimum, depuis un téléphone

Pour recevoir les demandes dans le site, sans boîte mail :
1. Vercel, projet, Storage, Create Database, Neon, offre gratuite, région Europe. Connecter au projet pour « Preview » seulement : `DATABASE_URL` se remplit tout seul.
2. Settings, Environment Variables : `ADMIN_PASSWORD`, 14 caractères au moins, « Preview » seulement.
3. Deployments : redéployer le dernier aperçu, ouvrir `/gestion`, activer les notifications.

## 2. Informations légales

Compléter les lignes vides de `src/lib/site.ts` : nom légal, adresse, téléphone, SIRET, TVA, médiateur, hébergeur des données. Faire valider les CGV : voir `docs/CGV-A-VALIDER.md`. Le paiement réel reste fermé tant que `TERMS_VALIDATED` vaut `false` dans `server/terms.js`.
Si l'encaissement ne passe plus par Impérial Boutique, corriger l'article 4 des CGV, la confidentialité et le texte `collected` des traductions.

## 3. Argent réel (variables réservées à « Production »)

Une autre base, la clé `sk_live_`, un `ADMIN_PASSWORD`, un `CRON_SECRET` (longue suite au hasard, pour la vérification quotidienne) et, en dernier, `PAYMENTS_LIVE` avec la valeur `oui`.

Garde-fous : une clé réelle est refusée hors du site public, une clé de test est refusée sur le site public, et sans `PAYMENTS_LIVE` le bouton de paiement reste un e-mail.

## Gestion au quotidien

- Demandes : nouvelle, à étudier, devis en préparation, devis envoyé, accepté, refusé. Un rappel part par e-mail après 24 h sans réponse (seulement en ligne, avec `CRON_SECRET`).
- « Préparer un devis » reprend le nom, le contact et la langue. Quand le devis est payé, la demande passe seule à « accepté ».
- Projet en images : « Envoyer à Claude » (téléphone) ou « Télécharger le dossier ». Un seul PDF : consigne, cahier des charges, aperçu du site imaginé par le client et images, sans son nom, son contact ni son SIRET.
- « Vérifier l'entreprise » ouvre la fiche officielle à partir du SIRET : nom, forme juridique et adresse pour les mentions légales.
- Notifications : `/gestion`, « Activer les notifications ». Sur iPhone, poser d'abord Gestion sur l'écran d'accueil. Aucun service tiers ni clé à créer, et le message ne contient aucune donnée de client.
- La gestion a quatre rubriques. **Aujourd'hui** : ce qui vous attend, et rien d'autre. **Clients** : en cours, demandes, terminés, avec une seule recherche. **Argent** : devis, paiements, rétractations. **Réglages** : annoncer une absence, notifications, sécurité.
- Suivi du client (`/suivi`) : il s'ouvre seul quand une commande est payée. Ouvrez un client, puis « Fiche » (à droite sur ordinateur) pour changer d'étape. Rien n'avance sans vous.
- Chaque demande ouvre une conversation, avant tout paiement et sans numéro de téléphone. Le client la retrouve sur son appareil, ou ailleurs avec son lien personnel (30 jours). Quand il commande, la conversation suit.
- Envoyer : plusieurs photos et vidéos d'un coup, documents, messages vocaux. Sur ordinateur, glisser les fichiers ou les coller marche aussi. Formats : PNG, JPG, WebP, HEIC, MP4, MOV, WebM, MP3, M4A, WAV, PDF, Word, Excel, ZIP et les autres. Les programmes sont refusés.
- Récupérer : bouton « Fichiers » en haut de la conversation. Choisir, puis télécharger : un ZIP sur ordinateur, le partage du téléphone sur mobile. Ce sont les originaux, sans perte.
- Limites : 100 Mo par fichier, 150 Mo par demande, 250 Mo par commande, 40 fichiers par message. Au-delà, le site propose SwissTransfer et le client colle son lien. L'offre gratuite de Neon est petite (vérifier sa taille le jour venu) : une longue vidéo passe mieux par un lien.
- Donner des nouvelles : dans la fiche du client, une photo ou une phrase suffit. Il la voit en haut de son suivi en moins de 20 secondes si la page est ouverte. Un message envoyé trop vite se retire.
- « Rappel tous les jours » ouvre Google Agenda avec un rappel à 18 h déjà rempli, 30 jours. Il suffit d'enregistrer. Une fois le site en production, une notification part aussi chaque matin si un client n'a rien reçu depuis 20 h.
- L'assistant du client répond avec des phrases écrites d'avance, dans `src/track/bot.ts`. Aucun abonnement.
- La V1 : mettre son lien, le client valide ou demande des changements depuis son suivi. Vous recevez une notification et le client apparaît dans « Aujourd'hui ».
- « Demander le solde » ajoute le paiement final dans son suivi.
- Payé par virement ou en espèces : Argent, « Déjà payé autrement ». Puis la fiche du client, Solde et accès, « Lien pour choisir un mot de passe », à envoyer au client.
- Mot de passe oublié sans service d'e-mails : le même lien. Il marche 30 jours, une seule fois, et déconnecte ses anciens appareils.
- Supprimer une demande efface aussi ses copies dans les e-mails enregistrés.
- Changer `ADMIN_PASSWORD` déconnecte tous les appareils.

## Tests

`DATABASE_URL=postgres://…/essai npm test` : base vide réservée aux essais, elle est effacée à chaque lancement. Stripe et les e-mails y sont simulés.
