import { ADDRESS, CONTACT_EMAIL, DATA_HOSTS, LEGAL_NAME, MEDIATOR, OWNER_NAME, PHONE, SIRET, SITE_URL, VAT } from "../lib/site";

import type { LegalDoc, LegalPageKey } from "./content";

/* BROUILLONS : non validés, jamais affichés sur le site public. Voir docs/CGV-A-VALIDER.md. */

const HOST_FR = "Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis, vercel.com, téléphone +1 559 288 7060";
const HOST_EN = "Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, United States, vercel.com, phone +1 559 288 7060";

const EDITOR = LEGAL_NAME || OWNER_NAME;
const known = (...lines: (string | false)[]) => lines.filter((l): l is string => Boolean(l));

const fr: Record<LegalPageKey, LegalDoc> = {
  notice: {
    title: "Mentions légales",
    sections: [
      {
        h: "Éditeur du site",
        p: known(
          `Le site ${SITE_URL} est édité par ${EDITOR}, développeur web indépendant.`,
          SIRET ? `SIRET : ${SIRET}` : "Activité en cours d'immatriculation : le numéro SIRET sera publié ici dès son obtention.",
          VAT && `TVA : ${VAT}`,
          ADDRESS && `Adresse : ${ADDRESS}`,
          PHONE && `Téléphone : ${PHONE}`,
          `Contact : ${CONTACT_EMAIL}`,
          `Directeur de la publication : ${EDITOR}.`
        ),
      },
      { h: "Hébergement", p: [`Le site est hébergé par ${HOST_FR}.`] },
      {
        h: "Propriété intellectuelle",
        p: [
          "L'ensemble des contenus de ce site (textes, design, code, animations, logos) est protégé par le droit d'auteur. Toute reproduction, même partielle, sans autorisation écrite préalable est interdite.",
          "Les projets « Bullo », « Écume Studio », « Calanque Piscines », « Maison Ferrand », « Soleiade », « Café Mistral », « Atelier Lune », « Aurèle », « Dévers », « Grésil », « Galerie du Quai », « Tapage », « Longjour », « Tantine » et « Vesprée » sont des exemples fictifs réalisés pour illustrer mon savoir-faire : toute ressemblance avec des établissements existants serait fortuite.",
        ],
      },
      {
        h: "Responsabilité",
        p: [
          "Les informations de ce site sont fournies à titre indicatif et peuvent évoluer. Les prix affichés sont des prix de départ ; seul le devis accepté fait foi.",
        ],
      },
    ],
  },
  privacy: {
    title: "Politique de confidentialité et cookies",
    sections: [
      {
        h: "Responsable du traitement",
        p: [`${OWNER_NAME} — ${CONTACT_EMAIL}. Je collecte le minimum de données nécessaires et je ne les revends jamais.`],
      },
      {
        h: "Données que je traite",
        p: known(
          "Demandes de contact et de devis : votre nom, votre e-mail ou téléphone, votre métier, vos besoins, votre délai, l'adresse de votre site actuel et votre message, reçus par le formulaire ou par e-mail. Base légale : mesures précontractuelles prises à votre demande. Durée de conservation : 3 ans après notre dernier échange, ou la durée légale de conservation des documents comptables si nous travaillons ensemble.",
          "Projet dessiné en ligne : vos choix, vos textes, vos liens et les images ou PDF que vous ajoutez, pour préparer votre devis. Les images sont allégées et leur position GPS est retirée sur votre appareil avant l'envoi. Même durée de conservation, effacés avec votre demande. Votre cahier des charges et vos images, sans votre nom ni votre contact, peuvent être lus par un outil d'intelligence artificielle (Claude, d'Anthropic) qui m'aide à construire le site.",
          "Dictée vocale : si vous touchez « Parler », votre navigateur transforme votre voix en texte, parfois avec les serveurs de son éditeur (Google ou Apple, par exemple). Ce site ne reçoit et ne garde que le texte, jamais le son. Dossier partagé : si vous donnez un lien Google Drive, SwissTransfer ou autre, je garde ce lien avec votre demande et je copie les fichiers utiles à votre site. Ces services appliquent leurs propres règles. Entreprise : si vous donnez votre SIRET, il sert à retrouver votre entreprise dans l'annuaire public et à écrire les mentions légales de votre site.",
          "Facturation : si nous travaillons ensemble, les informations nécessaires à la facture (nom, adresse, montant) sont transmises à Impérial Boutique, qui émet les factures pour le compte du Prestataire.",
          "Commandes et paiement en ligne : votre nom, votre e-mail, votre téléphone, l'objet, le montant et l'état du paiement sont enregistrés pour exécuter le contrat, et conservés 10 ans au titre des obligations comptables. Le paiement est traité par Stripe : je ne reçois ni ne stocke vos données bancaires. Voir stripe.com/fr/privacy.",
          "Conversation et suivi : dès votre demande, vos messages, les fichiers que vous envoyez (photos, vidéos, messages vocaux, documents) et vos validations sont gardés avec votre demande, puis avec votre commande. L'heure de votre dernière lecture est gardée et je la vois. Je peux choisir de vous montrer la mienne (« vu »). Seuls vous et moi pouvons les voir, ainsi que toute personne à qui vous donnez à la fois votre lien personnel et votre mot de passe, ou les coordonnées de votre demande si vous n'avez pas de compte. Les fichiers sont conservés tels quels, pour garder leur qualité : une photo peut contenir sa date et son lieu de prise de vue. Un message envoyé par erreur peut être retiré, et ses fichiers avec. Si vos fichiers sont trop lourds, vous pouvez me donner un lien de transfert (SwissTransfer par exemple) : le lien est gardé avec vos messages, et les fichiers restent chez le service que vous avez choisi, selon ses propres règles. L'assistant automatique donne des réponses écrites d'avance : il ne transmet rien à une intelligence artificielle. Si vous créez un compte, votre pseudo, votre e-mail et une empreinte de votre mot de passe sont enregistrés, jamais le mot de passe lui-même. Si vous ajoutez une photo de profil, elle est réduite sur votre appareil, gardée sans sa date ni son lieu de prise de vue, et vue par vous et moi seulement. Vous pouvez supprimer votre compte vous-même, dans « Mon compte », quand vous voulez : photo, demandes, messages et fichiers sont effacés tout de suite. Une commande payée reste, avec ses messages, comme preuve du contrat et du paiement. Sinon, le compte est effacé avec votre dernière demande, ou 3 ans après la dernière activité.",
          "Rétractation : votre nom, votre e-mail, le numéro de commande et la date de votre déclaration sont conservés 5 ans, comme preuve.",
          "Protection contre les abus : votre adresse IP est transformée en une empreinte, effacée après 2 à 3 jours.",
          "Base de données : vos demandes, messages et fichiers sont gardés chez Neon, un service de la société américaine Databricks.",
          "Hébergement : Vercel enregistre des journaux techniques (adresse IP, navigateur) nécessaires à la sécurité et au bon fonctionnement du site.",
          "Notifications (seulement si vous les activez) : l'adresse technique donnée par votre navigateur est gardée pour vous prévenir d'un nouveau message. Elle est effacée quand vous les désactivez, ou avec votre conversation. La notification ne contient aucun message.",
          "Nombre de visites : le site compte ses arrivées, jour par jour. C'est un simple total : aucune page, aucun appareil et aucune personne n'y sont associés. Pour éviter les abus, votre adresse IP est transformée en une empreinte, effacée après quelques jours.",
          "Mesure de lecture (uniquement si vous l'acceptez) : pages lues et ordre de lecture, jour et heure, temps passé, parties regardées et dernière partie vue, nombre de clics et liens touchés, langue, type d'appareil, site d'où vous venez, liens survolés à la souris et ville approximative (déduite de votre adresse IP, qui n'est pas gardée), ainsi que les signes de difficulté (clics répétés ou sans effet, retour aussitôt en arrière, défilement répété, zoom, erreurs, lenteurs). Un numéro tiré au hasard relie les pages d'une même visite ; il n'est pas gardé sur votre appareil et change à chaque visite. Votre appareil retient seulement le jour de votre dernière visite, sans numéro, jusqu'à ce que vous retiriez votre accord. Ni votre nom, ni votre adresse IP, ni ce que vous écrivez n'y figurent. Base légale : votre consentement. Durée de conservation : 25 mois. Chaque visite acceptée est suivie de l'arrivée au départ, geste par geste et à la milliseconde, et je peux la consulter une par une. Des totaux et des déroulés de visite, sans nom, ville ni date, peuvent être analysés avec l'assistant Claude (Anthropic). Les passages de robots sont comptés à part.",
          DATA_HOSTS && `Services qui stockent ces données pour mon compte : ${DATA_HOSTS}.`
        ),
      },
      {
        id: "cookies",
        h: "Cookies et stockage local",
        p: [
          "Essentiels (toujours actifs, sans consentement requis) : mémorisation de votre langue, de votre thème clair/sombre, de votre couleur, de vos choix de cookies et, si vous commandez, du numéro de votre tentative pour éviter un double paiement, dans le stockage local de votre navigateur. Le brouillon de votre demande de devis, sans votre nom ni votre contact, est gardé jusqu'à la fermeture de l'onglet. Le projet dessiné en ligne et ses images restent 30 jours sur votre appareil, sans votre nom ni votre contact, pour que vous puissiez le reprendre. Quand vous créez un compte, envoyez une demande ou commandez, un cookie de connexion ouvre votre suivi sur cet appareil pendant 90 jours, ou jusqu'à ce que vous vous déconnectiez.",
          "Mesure de lecture (optionnelle) : active uniquement après votre accord, et arrêtée dès que vous le retirez. Votre choix est conservé 6 mois, puis vous sera redemandé.",
          "Vous pouvez modifier votre choix à tout moment via le lien « Gérer les cookies » en bas de chaque page.",
        ],
      },
      {
        h: "Transferts hors de l'Union européenne",
        p: [
          "Pour m'organiser et préparer mes réponses, je peux utiliser l'assistant Claude, de la société américaine Anthropic. Il lit alors votre demande et notre conversation, sans votre e-mail ni votre téléphone. Il n'envoie rien : je relis et décide moi-même.",
          "Vercel, Neon et Stripe sont des services de sociétés américaines. Les transferts de données sont encadrés par le EU-U.S. Data Privacy Framework et/ou les clauses contractuelles types de la Commission européenne.",
        ],
      },
      {
        h: "Vos droits",
        p: [
          `Conformément au RGPD, vous disposez d'un droit d'accès, de rectification, d'effacement, d'opposition, de limitation et de portabilité de vos données. Écrivez-moi à ${CONTACT_EMAIL} : je réponds sous un mois maximum.`,
          "Vous pouvez également introduire une réclamation auprès de la CNIL (cnil.fr).",
        ],
      },
    ],
  },
  terms: {
    title: "Conditions générales de vente",
    sections: [
      {
        h: "1. Objet",
        p: [
          `Les présentes conditions encadrent les prestations de création de sites web et de développement proposées par ${OWNER_NAME} (« le Prestataire ») à ses clients professionnels ou particuliers (« le Client »).`,
        ],
      },
      {
        h: "2. Devis et commande",
        p: [
          "Chaque prestation fait l'objet d'un devis gratuit et détaillé, valable 30 jours. La commande devient ferme à l'acceptation écrite du devis par le Client ou au paiement de ce devis. L'acompte versé en ligne avant le devis final réserve une place : il n'engage pas le Client à accepter ce devis.",
        ],
      },
      {
        h: "3. Prix",
        p: [
          "Les prix sont exprimés en euros. L'offre Essentiel démarre à 799 € ; un prix inférieur est possible pour un site plus court, à condition que le Client fournisse sa charte graphique (polices, couleurs, formes). L'offre Direction artistique démarre à 990 € ; la Création totale est sur devis. Le montant final est celui du devis : il peut être inférieur ou supérieur selon le projet. Le régime de TVA applicable est précisé sur le devis.",
        ],
      },
      {
        h: "4. Paiement",
        p: [
          "Pour une commande passée directement en ligne, l'acompte est de 240 € pour l'offre Essentiel et de 300 € pour l'offre Direction artistique. Il est déduit du prix final, fixé par le devis envoyé au Client avant le début du travail.",
          "Un acompte, dont le montant est indiqué sur le devis, est demandé au lancement du projet ; le solde est dû à la livraison. Le paiement s'effectue par carte bancaire via Stripe (paiement sécurisé) ou par virement.",
          "Dans l'attente de l'immatriculation de la structure du Prestataire, les factures sont émises et les paiements encaissés par Impérial Boutique (Saint-Paul-Trois-Châteaux), pour le compte du Prestataire.",
          "Pour les clients professionnels, tout retard de paiement entraîne des pénalités au taux légal en vigueur et une indemnité forfaitaire de 40 € pour frais de recouvrement.",
        ],
      },
      {
        h: "4 bis. Formule Sérénité (hébergement et nom de domaine)",
        p: [
          "En option, pour 30 € par mois, le Prestataire prend en charge l'hébergement sécurisé du site (HTTPS), le renouvellement du nom de domaine, les mises à jour de sécurité et la sauvegarde du site.",
          "Un nom de domaine classique (.fr, .com…) d'un coût annuel inférieur ou égal à 20 € est inclus ; pour un domaine dont le coût est supérieur, la différence est facturée au Client après accord. Le nom de domaine est enregistré au nom du Client, qui en est le titulaire légal. Le Prestataire en assure uniquement la gestion technique. Les modalités de durée et de résiliation sont précisées sur le devis.",
        ],
      },
      {
        h: "5. Délais et réalisation",
        p: [
          "Le devis indique la date ou le délai de livraison. Ce délai court à partir de la remise par le Client des contenus nécessaires (textes, images, accès) ; il est prolongé de la durée du retard si ces contenus arrivent plus tard. Pour un Client consommateur, faute de date indiquée, la prestation est exécutée au plus tard 30 jours après la conclusion du contrat. Les retouches prévues au devis sont incluses ; les demandes supplémentaires font l'objet d'un devis complémentaire.",
        ],
      },
      {
        h: "6. Droit de rétractation légal",
        p: [
          `Bénéficiaires : le Client consommateur dispose de 14 jours pour se rétracter d'un contrat conclu à distance ou hors établissement, sans se justifier et sans pénalité. Un Client professionnel en bénéficie aussi lorsque le contrat est conclu hors établissement, que son objet n'entre pas dans le champ de son activité principale et qu'il emploie cinq salariés au plus.`,
          `Point de départ : le délai court à partir de la conclusion du contrat. Si le Client a versé un acompte en ligne avant de recevoir le devis final, le délai court à partir de son acceptation de ce devis ; il peut aussi se rétracter avant.`,
          `Comment faire : avec le lien « Renoncer au contrat » en bas de chaque page, ou par toute déclaration claire envoyée à ${CONTACT_EMAIL}. Un accusé de réception est envoyé.`,
          `Pas de travail pendant ce délai : le Prestataire ne commence pas la prestation avant la fin des 14 jours, sauf demande expresse et écrite du Client.`,
          `Remboursement : toutes les sommes versées sont remboursées au plus tard 14 jours après la réception de la rétractation, par le même moyen de paiement, sauf accord du Client pour un autre moyen. Si le Client a expressément demandé un démarrage anticipé, seul le montant correspondant au travail déjà fourni, en proportion du prix convenu, reste dû. Sans cette demande expresse, rien n'est dû.`,
          `Le droit de rétractation prend fin si la prestation est entièrement exécutée avant la fin du délai, avec l'accord exprès du Client et après qu'il a reconnu perdre ce droit.`,
          `Modèle de formulaire : « À l'attention de ${EDITOR}, ${CONTACT_EMAIL}. Je vous notifie ma rétractation du contrat portant sur la prestation suivante : … Commandée le : … Numéro de commande ou de devis : … Nom : … Adresse : … Date : … Signature (si le formulaire est sur papier) : … »`,
          `Les articles 7 et 8 s'appliquent en dehors de ce droit et ne le réduisent jamais.`,
        ],
      },
      {
        h: "7. Annulation avant le début du travail",
        p: [
          `Début du travail : la date indiquée sur le devis ou, à défaut, celle que le Prestataire confirme par écrit au Client avant de commencer la conception.`,
          `Désaccord sur le devis final : si le Client a versé un acompte en ligne et que les deux parties ne s'accordent pas sur le devis final, chacune peut renoncer et l'acompte est remboursé en totalité.`,
          `Annulation par le Client après acceptation du devis : elle se fait par écrit. Les sommes versées sont remboursées, sauf les frais extérieurs déjà engagés avec son accord écrit et non récupérables (par exemple un nom de domaine enregistré à son nom), sur justificatif.`,
          `Annulation par le Prestataire : il rembourse toutes les sommes versées, sans aucune retenue. Le Client conserve le droit de demander réparation de son préjudice.`,
        ],
      },
      {
        h: "8. Annulation après le début du travail",
        p: [
          `Annulation par le Client : elle se fait par écrit et prend effet à sa réception. Le Client règle le travail réellement effectué à cette date, selon les étapes et les prix du devis, ainsi que les frais extérieurs engagés avec son accord. Le Prestataire lui remet un décompte détaillé. Le total ne peut pas dépasser le prix du devis et aucune pénalité ne s'ajoute.`,
          `Si l'acompte dépasse ce montant, la différence est remboursée. S'il est inférieur, le complément est facturé. Les éléments réglés sont remis au Client dans leur état d'avancement.`,
          `Annulation par le Prestataire sans faute du Client : le Prestataire rembourse toutes les sommes versées, sauf la part correspondant à des éléments terminés que le Client choisit de conserver. Le Client garde le droit de demander réparation de son préjudice.`,
          `Retard ou inexécution : si le Prestataire ne livre pas à la date prévue, le Client peut le mettre en demeure de livrer dans un délai supplémentaire raisonnable, puis mettre fin au contrat s'il ne livre toujours pas. Le Client consommateur est alors remboursé de toutes les sommes versées dans les 14 jours.`,
          `Projet à l'arrêt : si le Client ne fournit pas les éléments indispensables malgré deux relances écrites espacées de 15 jours, le Prestataire peut suspendre le projet. Après 60 jours de suspension et un dernier avis écrit resté 15 jours sans réponse, il peut mettre fin au contrat, avec le même décompte que pour une annulation par le Client.`,
        ],
      },
      {
        h: "9. Acomptes et remboursements",
        p: [
          `Les sommes versées avant la livraison sont des acomptes, et non des arrhes : elles sont déduites du prix final. Un acompte n'est jamais conservé automatiquement ; son sort dépend du moment et de la cause de la fin du contrat.`,
          `Rétractation légale : remboursement intégral, moins le travail fourni à la demande expresse du Client (article 6).`,
          `Désaccord sur le devis final : remboursement intégral (article 7).`,
          `Annulation par le Client avant le début du travail : remboursement, moins les frais extérieurs acceptés et justifiés (article 7).`,
          `Annulation par le Client après le début du travail : remboursement de la part qui dépasse le travail effectué et les frais acceptés (article 8).`,
          `Annulation ou défaillance du Prestataire : remboursement selon les articles 7 et 8, sans retenue pour un travail inutilisable.`,
          `Paiement en double ou erreur de montant : remboursement intégral du trop-perçu dès qu'il est constaté.`,
          `Délai : les remboursements sont lancés au plus tard 14 jours après la rétractation, l'annulation ou l'accord sur le décompte, par le même moyen de paiement. La banque du Client peut ajouter quelques jours.`,
        ],
      },
      {
        h: "10. Propriété du site",
        p: [
          "Les droits d'exploitation du site livré sont cédés au Client après paiement intégral. Le Prestataire peut mentionner la réalisation dans son portfolio, sauf refus écrit du Client.",
        ],
      },
      {
        h: "11. Responsabilité",
        p: [
          "Le Client est responsable des contenus qu'il fournit (textes, images, marques) et garantit disposer des droits nécessaires à leur utilisation.",
        ],
      },
      {
        h: "12. Litiges",
        p: [
          "Les présentes conditions sont soumises au droit français. En cas de litige, une solution amiable sera recherchée en priorité.",
          MEDIATOR ? `Le Client consommateur peut recourir gratuitement au médiateur de la consommation : ${MEDIATOR}.` : "Le Client consommateur peut recourir gratuitement à un médiateur de la consommation, dont les coordonnées seront précisées ici dès l'immatriculation de l'activité.",
        ],
      },
    ],
  },
};

const en: Record<LegalPageKey, LegalDoc> = {
  notice: {
    title: "Legal notice",
    sections: [
      {
        h: "Publisher",
        p: known(
          `${SITE_URL} is published by ${EDITOR}, independent web developer.`,
          SIRET ? `SIRET: ${SIRET}` : "Business registration in progress: the SIRET number will be published here once issued.",
          VAT && `VAT: ${VAT}`,
          ADDRESS && `Address: ${ADDRESS}`,
          PHONE && `Phone: ${PHONE}`,
          `Contact: ${CONTACT_EMAIL}`,
          `Publication director: ${EDITOR}.`
        ),
      },
      { h: "Hosting", p: [`This site is hosted by ${HOST_EN}.`] },
      {
        h: "Intellectual property",
        p: [
          "All content on this site (text, design, code, animations, logos) is protected by copyright. Any reproduction, even partial, without prior written consent is prohibited.",
          "“Bullo”, “Écume Studio”, “Calanque Piscines”, “Maison Ferrand”, “Soleiade”, “Café Mistral”, “Atelier Lune”, “Aurèle”, “Dévers”, “Grésil”, “Galerie du Quai”, “Tapage”, “Longjour”, “Tantine” and “Vesprée” are fictional examples created to showcase my work; any resemblance to existing businesses is coincidental.",
        ],
      },
      {
        h: "Liability",
        p: ["Information on this site is provided for guidance and may change. Prices shown are starting prices; only the accepted quote is binding."],
      },
    ],
  },
  privacy: {
    title: "Privacy and cookie policy",
    sections: [
      {
        h: "Data controller",
        p: [`${OWNER_NAME} — ${CONTACT_EMAIL}. I collect as little data as possible and never sell it.`],
      },
      {
        h: "Data I process",
        p: known(
          "Contact and quote requests: your name, email or phone, trade, needs, deadline, current website address and message, received through the form or by email. Legal basis: pre-contractual steps taken at your request. Retention: 3 years after our last exchange, or the legal retention period for accounting records if we work together.",
          "Project designed online: your choices, texts, links and the images or PDFs you add, to prepare your quote. Images are made lighter and their GPS position is removed on your device before sending. Same retention period, deleted with your request. Your specification and images, without your name or contact details, may be read by an artificial intelligence tool (Claude, by Anthropic) that helps me build the site.",
          "Voice dictation: if you tap “Speak”, your browser turns your voice into text, sometimes using its publisher's servers (Google or Apple, for example). This site only receives and keeps the text, never the sound. Shared folder: if you give a Google Drive, SwissTransfer or other link, I keep that link with your request and copy the files your site needs. Those services apply their own rules. Business: if you give your company number, I use it to find your business in the public register and to write your site's legal notice.",
          "Invoicing: if we work together, the details needed for the invoice (name, address, amount) are shared with Impérial Boutique, which issues invoices on the Provider's behalf.",
          "Orders and online payment: your name, email, phone, the item, amount and payment status are stored to perform the contract, and kept for 10 years under accounting obligations. Payment is processed by Stripe: I never receive or store your card details. See stripe.com/privacy.",
          "Conversation and tracking: from your first request, your messages, the files you send (photos, videos, voice messages, documents) and your approvals are kept with your request, then with your order. The time you last read the conversation is kept and I can see it; I may choose to show you mine (\"seen\"). Only you and I can see them, along with anyone you give both your personal link and your password, or the contact details of your request if you have no account. Files are kept as they are to preserve their quality: a photo may contain the date and place it was taken. A message sent by mistake can be withdrawn, along with its files. If your files are too large, you can give me a transfer link (SwissTransfer for example): the link is kept with your messages, and the files stay with the service you chose, under its own rules. The automatic assistant gives pre-written answers: it sends nothing to an artificial intelligence. If you create an account, your display name, your email and a fingerprint of your password are stored, never the password itself. The account is erased with your last request, 3 years after the last activity, or earlier if you ask me.",
          "Withdrawal: your name, email, order number and the date of your statement are kept for 5 years as proof.",
          "Abuse protection: your IP address is turned into a fingerprint, erased after 2 to 3 days.",
          "Database: your requests, messages and files are stored with Neon, a service of the US company Databricks.",
          "Hosting: Vercel keeps technical logs (IP address, browser) required for security and operation of the site.",
          "Notifications (only if you turn them on): the technical address given by your browser is kept to tell you about a new message. It is erased when you turn them off, or with your conversation. The notification contains no message.",
          "Number of visits: the site counts arrivals, day by day. It is a plain total: no page, device or person is linked to it. To prevent abuse, your IP address is turned into a fingerprint, erased after a few days.",
          "Reading measurement (only if you accept): pages read and their order, day and time, time spent, parts viewed and last part seen, number of clicks and links tapped, language, type of device, the site you came from, links hovered with a mouse and approximate city (derived from your IP address, which is not kept), along with signs of difficulty (repeated or ineffective clicks, going straight back, repeated scrolling, zooming, errors, slowness). A random number links the pages of a single visit; it is not kept on your device and changes with every visit. Your device only remembers the day of your last visit, with no number, until you withdraw your consent. It never includes your name, your IP address or anything you write. Legal basis: your consent. Retention: 25 months. Each accepted visit is followed from arrival to departure, action by action and to the millisecond, and I can view it individually. Totals and visit timelines, with no name, city or date, may be analysed with the assistant Claude (Anthropic). Robot visits are counted separately.",
          DATA_HOSTS && `Services storing this data on my behalf: ${DATA_HOSTS}.`
        ),
      },
      {
        id: "cookies",
        h: "Cookies and local storage",
        p: [
          "Essential (always on, no consent required): your language, light/dark theme, accent colour, cookie choices and, if you order, your attempt number to prevent double payment, are remembered in your browser's local storage. The draft of your quote request, without your name or contact details, is kept until you close the tab. The project designed online and its images stay on your device for 30 days, without your name or contact details, so that you can pick it up again. When you create an account, send a request or order, a sign-in cookie opens your project page on this device for 90 days, or until you sign out.",
          "Reading measurement (optional): active only after your consent, and stopped as soon as you withdraw it. Your choice is kept for 6 months, then asked again.",
          "You can change your choice at any time with the “Manage cookies” link at the bottom of every page.",
        ],
      },
      {
        h: "Transfers outside the EU",
        p: [
          "To organise my work and prepare my replies, I may use the assistant Claude, by the US company Anthropic. It then reads your request and our conversation, without your email or phone number. It sends nothing: I review and decide myself.",
          "Vercel, Neon and Stripe are services of US companies. Transfers are covered by the EU-U.S. Data Privacy Framework and/or the European Commission's standard contractual clauses.",
        ],
      },
      {
        h: "Your rights",
        p: [
          `Under the GDPR you have the right to access, rectify, erase, object to, restrict and port your data. Email ${CONTACT_EMAIL}; I reply within one month.`,
          "You may also lodge a complaint with your data protection authority (in France: CNIL, cnil.fr).",
        ],
      },
    ],
  },
  terms: {
    title: "Terms and conditions of sale",
    sections: [
      {
        h: "1. Scope",
        p: [`These terms govern the website design and development services provided by ${OWNER_NAME} (“the Provider”) to business or private clients (“the Client”).`],
      },
      {
        h: "2. Quotes and orders",
        p: ["Every service is subject to a free, detailed quote valid for 30 days. The order becomes firm when the Client accepts the quote in writing or pays that quote. A deposit paid online before the final quote reserves a slot: it does not oblige the Client to accept that quote."],
      },
      {
        h: "3. Prices",
        p: ["Prices are in euros. The Essential offer starts at €799; a lower price is possible for a shorter site, provided the Client supplies their brand guidelines (fonts, colours, shapes). The Art Direction offer starts at €990; Full Creation is quoted individually. Any quote may cost less or more depending on the project. Applicable VAT is stated on the quote."],
      },
      {
        h: "4. Payment",
        p: [
          "For an order placed directly online, the deposit is €240 for the Essential offer and €300 for the Art Direction offer. It is deducted from the final price, set by the quote sent to the Client before work begins.",
          "A deposit, stated on the quote, is due when the project starts; the balance is due on delivery. Payment by card via Stripe (secure) or by bank transfer.",
          "Until the Provider's own business is registered, invoices are issued and payments collected by Impérial Boutique (Saint-Paul-Trois-Châteaux) on the Provider's behalf.",
          "For business clients, late payment incurs penalties at the statutory rate plus a €40 fixed recovery fee.",
        ],
      },
      {
        h: "4a. Peace of Mind plan (hosting and domain name)",
        p: [
          "As an option, for €30 per month, the Provider handles secure hosting (HTTPS), domain name renewal, security updates and website backups.",
          "A standard domain name (.fr, .com…) costing up to 20 € a year is included; for a domain costing more, the difference is invoiced to the Client with their agreement. The domain name is registered in the Client's name; the Client is its legal holder. The Provider only manages it technically. Duration and cancellation terms are set out in the quote.",
        ],
      },
      {
        h: "5. Timing and delivery",
        p: ["The quote states the delivery date or period. This period starts when the Client provides the required content (text, images, access); it is extended by the length of any delay in providing it. For a consumer Client, if no date is stated, the service is performed no later than 30 days after the contract is concluded. Revisions included in the quote are free; additional requests are quoted separately."],
      },
      {
        h: "6. Statutory right of withdrawal",
        p: [
          `Who: consumer Clients have 14 days to withdraw from a distance or off-premises contract, without giving a reason and without penalty. Business Clients also have this right when the contract is concluded off-premises, its subject falls outside their main activity and they have no more than five employees.`,
          `Start: the period runs from the conclusion of the contract. If the Client paid a deposit online before receiving the final quote, it runs from their acceptance of that quote; they may also withdraw earlier.`,
          `How: with the “Withdraw from contract” link at the bottom of every page, or by any clear statement sent to ${CONTACT_EMAIL}. An acknowledgement is sent.`,
          `No work during this period: the Provider does not start before the 14 days have passed, unless the Client expressly asks for it in writing.`,
          `Refund: all sums paid are refunded no later than 14 days after the withdrawal is received, by the same means of payment unless the Client agrees otherwise. If the Client expressly asked for an early start, only the amount for work already provided, in proportion to the agreed price, remains due. Without that express request, nothing is due.`,
          `The right ends if the service is fully performed before the period expires, with the Client's express agreement and their acknowledgement that they lose this right.`,
          `Model form: “To ${EDITOR}, ${CONTACT_EMAIL}. I hereby withdraw from the contract for the following service: … Ordered on: … Order or quote number: … Name: … Address: … Date: … Signature (paper form only): …”`,
          `Articles 7 and 8 apply outside this right and never reduce it.`,
        ],
      },
      {
        h: "7. Cancellation before work starts",
        p: [
          `Start of work: the date stated on the quote or, failing that, the date the Provider confirms to the Client in writing before beginning the design.`,
          `No agreement on the final quote: if the Client paid a deposit online and the parties do not agree on the final quote, either may withdraw and the deposit is refunded in full.`,
          `Cancellation by the Client after accepting the quote: it is made in writing. Sums paid are refunded, except for non-recoverable external costs already incurred with their written agreement (such as a domain name registered in their name), on proof.`,
          `Cancellation by the Provider: all sums paid are refunded without deduction. The Client keeps the right to claim compensation for their loss.`,
        ],
      },
      {
        h: "8. Cancellation after work starts",
        p: [
          `Cancellation by the Client: it is made in writing and takes effect on receipt. The Client pays for the work actually done by that date, according to the stages and prices in the quote, plus external costs incurred with their agreement. The Provider supplies a detailed statement. The total cannot exceed the quoted price and no penalty is added.`,
          `If the deposit exceeds this amount, the difference is refunded. If it is lower, the balance is invoiced. Paid items are handed over to the Client as they stand.`,
          `Cancellation by the Provider without fault of the Client: the Provider refunds all sums paid, except the share for finished items the Client chooses to keep. The Client keeps the right to claim compensation for their loss.`,
          `Delay or non-performance: if the Provider does not deliver on the agreed date, the Client may give formal notice to deliver within a reasonable additional period, then end the contract if delivery still does not occur. Consumer Clients are then refunded all sums paid within 14 days.`,
          `Stalled project: if the Client does not supply essential items despite two written reminders 15 days apart, the Provider may suspend the project. After 60 days of suspension and a final written notice left unanswered for 15 days, the Provider may end the contract, with the same statement as for a cancellation by the Client.`,
        ],
      },
      {
        h: "9. Deposits and refunds",
        p: [
          `Sums paid before delivery are part-payments (“acomptes”), not forfeitable deposits (“arrhes”): they are deducted from the final price. A deposit is never kept automatically; what happens to it depends on when and why the contract ends.`,
          `Statutory withdrawal: full refund, less work provided at the Client's express request (article 6).`,
          `No agreement on the final quote: full refund (article 7).`,
          `Cancellation by the Client before work starts: refund, less agreed and proven external costs (article 7).`,
          `Cancellation by the Client after work starts: refund of the share exceeding the work done and agreed costs (article 8).`,
          `Cancellation or failure by the Provider: refund under articles 7 and 8, with no deduction for unusable work.`,
          `Double payment or wrong amount: full refund of the excess as soon as it is noticed.`,
          `Timing: refunds are issued no later than 14 days after the withdrawal, cancellation or agreement on the statement, by the same means of payment. The Client's bank may add a few days.`,
        ],
      },
      {
        h: "10. Ownership",
        p: ["Usage rights to the delivered website are transferred to the Client upon full payment. The Provider may feature the project in their portfolio unless the Client objects in writing."],
      },
      {
        h: "11. Liability",
        p: ["The Client is responsible for the content they supply (text, images, trademarks) and warrants that they hold the rights to use it."],
      },
      {
        h: "12. Disputes",
        p: [
          "These terms are governed by French law. An amicable solution will be sought first.",
          MEDIATOR ? `Consumer clients may use the following consumer mediation service free of charge: ${MEDIATOR}.` : "Consumer clients may use a consumer mediation service free of charge; its details will be published here once the business is registered.",
        ],
      },
    ],
  },
};

export function getDraft(lang: string, page: LegalPageKey): LegalDoc {
  return (lang === "fr" ? fr : en)[page];
}
