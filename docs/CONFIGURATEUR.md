# Configurateur de projet : plan d'intégration

État : socle prêt, non branché au site. La construction de la page attend l'accord sur ce plan.

## Ce qui existe et sera réutilisé

| Besoin | Déjà en place |
| --- | --- |
| Page à la demande, pré-rendue, 7 langues | `src/pages/registry.ts`, `src/App.tsx`, `src/entry-server.tsx`, `scripts/prerender.mjs` |
| Boutons, choix, filtres animés, couleurs, polices | `.btn`, `.chips`, `.sort`, variables CSS, `public/exemples/fonts` |
| Agrandissement d'une image | fenêtre et retour arrière de `DemoViewer.tsx` |
| Demandes, référence `R-…`, limite d'envois, accusé de réception | `api/lead.js`, `server/http.js`, `server/mails.js` |
| Espace de gestion, notes, statuts, devis prérempli | `api/admin.js`, `src/pages/Manage.tsx` |
| Base PostgreSQL à schéma automatique | `server/db.js` |

Une demande du configurateur est une demande ordinaire avec un brief en plus. Il n'y a pas de second système.

## Parcours

C'est la seule façon de demander un site : tous les boutons « Demander mon site » y mènent, et `/contact` y renvoie. Parcours : `QUICK` dans `server/brief/catalog.js`, 13 écrans, plus boutique, réservation ou langues si le projet en a. Réponses obligatoires : `MUST`, au même endroit ; le SIRET, lui, reste facultatif. Les autres questions sont facultatives, repliées sous « Ajouter des détails » à la relecture. Tout peut être passé, sauf le nom et le contact à la fin. Les questions laissées de côté se retrouvent dans la relecture.

1. Projet : activité et nom, objectif, public
2. Style : galerie, rendu 2D ou 3D (puis détails 3D), animations, couleurs, typographie
3. Site : pages, fonctions (puis boutique, réservation, réalisations, membres, mise à jour, langues)
4. Contenu : ce qui existe déjà, références, description libre (clavier ou voix), dossier partagé, entreprise et cadre légal
5. Envoi : budget et délai, contact, récapitulatif modifiable

## Aperçu qui se construit

- `src/brief/Live.tsx` : le site du client, dessiné en formes avec ses réponses. Aucune photo, aucun faux texte : des lignes à la place. L'accroche est un exemple par activité. Tableau `LOOKS` : allure des 15 styles.
- Téléphone : vignette en haut, bandeau sur les écrans qui changent l'allure. Ordinateur : colonne à droite. Un appui l'ouvre en grand, page par page. « Masquer » est retenu sur l'appareil.
- `previewPages` et `previewHome` (`catalog.js`) décident des rubriques, pour l'écran comme pour le texte du brief.
- `src/brief/sketch.ts` : le même dessin en image, première image du PDF donné à Claude.

## Entreprise et cadre légal

Le SIRET suffit : la gestion ouvre l'annuaire officiel des entreprises pour le reste. La clé de contrôle signale une faute de frappe sans bloquer. `legalList` (`write.js`) ajoute au brief ce qu'il faut prévoir selon l'activité : c'est une liste de contrôle, pas un avis juridique. Le SIRET, le nom et le contact ne figurent jamais dans la version pour Claude.

## Architecture

- `server/brief/catalog.js` : questions, conditions, nettoyage des réponses. Partagé entre l'écran et le serveur. **Fait.**
- `server/brief/write.js` : brief court, brief détaillé, version pour Claude, alertes, questions ouvertes. **Fait.**
- `server/brief/words-fr.js` : textes français. **Fait.** Six autres langues dans `src/brief/i18n`.
- `design/styles` : sources des 15 mini-sites et des rendus 3D ; captures dans `public/styles`. **Fait.**
- `src/pages/Brief.tsx` : page `/configurateur`, chargée seulement quand on l'ouvre.
- `api/brief.js` : reçoit le projet. `api/file.js` : reçoit une image à la fois, la rend à la gestion seulement. `api/drive.js` : reçoit le lien d'un dossier partagé. Total : 11 fonctions Vercel sur 12.
- `server/files.js` : `put`, `get`, `remove`. Seul endroit à changer pour passer à un autre stockage.

## Prix de départ

Un seul endroit : `START` dans `server/brief/catalog.js` (vitrine 799, direction artistique 990, boutique 2 490, application 4 900). Les textes de `PLANS` (`server/brief/write.js`) et les descriptions `pricing` des 7 traductions les répètent.

## Données

- `leads` : colonne `brief jsonb` (réponses). Les textes du brief sont rédigés à la lecture, donc toujours à jour.
- `lead_files` : `id, lead_id, key, name, type, size, data bytea, at`, supprimés avec la demande.
- Statuts, pour toutes les demandes : nouvelle demande, à étudier, devis en préparation, devis envoyé, accepté, refusé.

Images : allégées dans le navigateur (JPEG, 1600 px, position GPS retirée), 8 au plus, format vérifié sur le contenu réel. PDF servis en téléchargement uniquement. Lien d'envoi signé et limité dans le temps.

## Sans services configurés

- Côté client : brouillon gardé sur l'appareil. À l'envoi, le site dit que l'envoi direct n'est pas ouvert et propose de télécharger le projet et d'écrire un e-mail. Jamais de faux « envoyé ».
- Côté gestion : projets d'exemple marqués « Démonstration », uniquement sur l'aperçu, jamais en production.

## Étapes

1. Page et parcours complet en français, téléphone d'abord
2. Références, sauvegarde sur l'appareil, récapitulatif, téléchargement
3. Envoi, stockage, statuts, tests avec une vraie base PostgreSQL locale
4. Gestion : lecture du brief, images, export Markdown et PDF, copie pour Claude, démonstration
5. Six autres langues, liens depuis le site, accessibilité, vitesse, vérification complète

## À configurer plus tard

- Neon : enregistrement réel des projets et des images
- Resend, facultatif : accusés de réception aux clients. Les alertes passent par les notifications du téléphone.
- `ADMIN_PASSWORD` : gestion réelle
- Validation du texte de confidentialité (brouillon) avant ouverture au public
