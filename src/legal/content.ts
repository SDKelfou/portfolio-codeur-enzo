import { CONTACT_EMAIL, OWNER_NAME, SIRET, SITE_URL } from "../lib/site";

export interface LegalSection {
  id?: string;
  h: string;
  p: string[];
}
export interface LegalDoc {
  title: string;
  sections: LegalSection[];
}
export type LegalPageKey = "notice" | "privacy" | "terms";

const HOST_FR = "Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis — vercel.com";
const HOST_EN = "Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, United States — vercel.com";

const fr: Record<LegalPageKey, LegalDoc> = {
  notice: {
    title: "Mentions légales",
    sections: [
      {
        h: "Éditeur du site",
        p: [
          `Le site ${SITE_URL} est édité par ${OWNER_NAME}, développeur web indépendant.`,
          SIRET ? `SIRET : ${SIRET}` : "Activité en cours d'immatriculation : le numéro SIRET sera publié ici dès son obtention.",
          `Contact : ${CONTACT_EMAIL}`,
          `Directeur de la publication : ${OWNER_NAME}.`,
        ],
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
        p: [
          "Demandes de contact et de devis : votre nom, votre e-mail ou téléphone, votre métier, vos besoins, votre délai, l'adresse de votre site actuel et votre message, reçus par le formulaire ou par e-mail. Base légale : mesures précontractuelles prises à votre demande. Durée de conservation : 3 ans après notre dernier échange, ou la durée légale de conservation des documents comptables si nous travaillons ensemble.",
          "Projet dessiné en ligne : vos choix, vos textes, vos liens et les images ou PDF que vous ajoutez, pour préparer votre devis. Les images sont allégées et leur position GPS est retirée sur votre appareil avant l'envoi. Même durée de conservation, effacés avec votre demande. Votre cahier des charges et vos images, sans votre nom ni votre contact, peuvent être lus par un outil d'intelligence artificielle (Claude, d'Anthropic) qui m'aide à construire le site.",
          "Dictée vocale : si vous touchez « Parler », votre navigateur transforme votre voix en texte, parfois avec les serveurs de son éditeur (Google ou Apple, par exemple). Ce site ne reçoit et ne garde que le texte, jamais le son. Dossier partagé : si vous donnez un lien Google Drive, SwissTransfer ou autre, je garde ce lien avec votre demande et je copie les fichiers utiles à votre site. Ces services appliquent leurs propres règles. Entreprise : si vous donnez votre SIRET, il sert à retrouver votre entreprise dans l'annuaire public et à écrire les mentions légales de votre site.",
          "Conversation et suivi : dès votre demande, vos messages, les fichiers que vous envoyez (photos, vidéos, messages vocaux, documents) et vos validations sont gardés avec votre demande, puis avec votre commande. L'heure de votre dernière lecture est gardée et je la vois. Je peux choisir de vous montrer la mienne (« vu »). Seuls vous et moi pouvons les voir, ainsi que toute personne à qui vous donnez à la fois votre lien personnel et votre mot de passe, ou les coordonnées de votre demande si vous n'avez pas de compte. Les fichiers sont conservés tels quels, pour garder leur qualité : une photo peut contenir sa date et son lieu de prise de vue. Un message envoyé par erreur peut être retiré, et ses fichiers avec. Si vos fichiers sont trop lourds, vous pouvez me donner un lien de transfert (SwissTransfer par exemple) : le lien est gardé avec vos messages, et les fichiers restent chez le service que vous avez choisi, selon ses propres règles. L'assistant automatique donne des réponses écrites d'avance : il ne transmet rien à une intelligence artificielle. Si vous créez un compte, votre pseudo, votre e-mail et une empreinte de votre mot de passe sont enregistrés, jamais le mot de passe lui-même. Si vous ajoutez une photo de profil, elle est réduite sur votre appareil, gardée sans sa date ni son lieu de prise de vue, et vue par vous et moi seulement. Vous pouvez supprimer votre compte vous-même, dans « Mon compte », quand vous voulez : photo, demandes, messages et fichiers sont effacés tout de suite. Une commande payée reste, avec ses messages, comme preuve du contrat et du paiement. Sinon, le compte est effacé avec votre dernière demande, ou 3 ans après la dernière activité.",
          "Notifications (seulement si vous les activez) : l'adresse technique donnée par votre navigateur est gardée pour vous prévenir d'un nouveau message. Elle est effacée quand vous les désactivez, ou avec votre conversation. La notification ne contient aucun message.",
          "Protection contre les abus : votre adresse IP est transformée en une empreinte, effacée après 2 à 3 jours.",
          "Base de données : vos demandes, messages et fichiers sont gardés chez Neon, un service de la société américaine Databricks.",
          "Facturation : si nous travaillons ensemble, les informations nécessaires à la facture (nom, adresse, montant) sont transmises à Impérial Boutique, qui émet les factures pour le compte du Prestataire.",
          "Paiement en ligne : les paiements sont traités par Stripe. Je ne reçois ni ne stocke vos données bancaires. Voir stripe.com/fr/privacy.",
          "Hébergement : Vercel enregistre des journaux techniques (adresse IP, navigateur) nécessaires à la sécurité et au bon fonctionnement du site.",
          "Nombre de visites : le site compte ses arrivées, jour par jour. C'est un simple total : aucune page, aucun appareil et aucune personne n'y sont associés. Pour éviter les abus, votre adresse IP est transformée en une empreinte, effacée après quelques jours.",
          "Mesure de lecture (uniquement si vous l'acceptez) : pages lues et ordre de lecture, jour et heure, temps passé, parties regardées et dernière partie vue, nombre de clics et liens touchés, langue, type d'appareil, site d'où vous venez, liens survolés à la souris et ville approximative (déduite de votre adresse IP, qui n'est pas gardée), ainsi que les signes de difficulté (clics répétés ou sans effet, retour aussitôt en arrière, défilement répété, zoom, erreurs, lenteurs). Un numéro tiré au hasard relie les pages d'une même visite ; il n'est pas gardé sur votre appareil et change à chaque visite. Votre appareil retient seulement le jour de votre dernière visite, sans numéro, jusqu'à ce que vous retiriez votre accord. Ni votre nom, ni votre adresse IP, ni ce que vous écrivez n'y figurent. Base légale : votre consentement. Durée de conservation : 25 mois. Chaque visite acceptée est suivie de l'arrivée au départ, geste par geste et à la milliseconde, et je peux la consulter une par une. Des totaux et des déroulés de visite, sans nom, ville ni date, peuvent être analysés avec l'assistant Claude (Anthropic). Les passages de robots sont comptés à part.",
        ],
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
          "Chaque prestation fait l'objet d'un devis gratuit et détaillé, valable 30 jours. La commande est ferme dès l'acceptation écrite du devis (par e-mail) et/ou le paiement de l'acompte.",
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
          "Les délais sont indicatifs et dépendent de la remise par le Client des contenus nécessaires (textes, images, accès). Les retouches prévues au devis sont incluses ; les demandes supplémentaires font l'objet d'un devis complémentaire.",
        ],
      },
      {
        h: "6. Droit de rétractation (particuliers)",
        p: [
          "Le Client consommateur dispose d'un délai de 14 jours à compter de l'acceptation du devis pour se rétracter, sans justification, par simple e-mail. S'il demande expressément le démarrage de la prestation avant la fin de ce délai, il reste redevable du travail déjà réalisé. Ce droit ne s'applique pas aux clients professionnels.",
        ],
      },
      {
        h: "7. Propriété du site",
        p: [
          "Les droits d'exploitation du site livré sont cédés au Client après paiement intégral. Le Prestataire peut mentionner la réalisation dans son portfolio, sauf refus écrit du Client.",
        ],
      },
      {
        h: "8. Responsabilité",
        p: [
          "Le Client est responsable des contenus qu'il fournit (textes, images, marques) et garantit disposer des droits nécessaires à leur utilisation.",
        ],
      },
      {
        h: "9. Litiges",
        p: [
          "Les présentes conditions sont soumises au droit français. En cas de litige, une solution amiable sera recherchée en priorité. Le Client consommateur peut recourir gratuitement à un médiateur de la consommation, dont les coordonnées seront précisées ici dès l'immatriculation de l'activité.",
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
        p: [
          `${SITE_URL} is published by ${OWNER_NAME}, independent web developer.`,
          SIRET ? `SIRET: ${SIRET}` : "Business registration in progress: the SIRET number will be published here once issued.",
          `Contact: ${CONTACT_EMAIL}`,
          `Publication director: ${OWNER_NAME}.`,
        ],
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
        p: [
          "Contact and quote requests: your name, email or phone, trade, needs, deadline, current website address and message, received through the form or by email. Legal basis: pre-contractual steps taken at your request. Retention: 3 years after our last exchange, or the legal retention period for accounting records if we work together.",
          "Project designed online: your choices, texts, links and the images or PDFs you add, to prepare your quote. Images are made lighter and their GPS position is removed on your device before sending. Same retention period, deleted with your request. Your specification and images, without your name or contact details, may be read by an artificial intelligence tool (Claude, by Anthropic) that helps me build the site.",
          "Voice dictation: if you tap “Speak”, your browser turns your voice into text, sometimes using its publisher's servers (Google or Apple, for example). This site only receives and keeps the text, never the sound. Shared folder: if you give a Google Drive, SwissTransfer or other link, I keep that link with your request and copy the files your site needs. Those services apply their own rules. Business: if you give your company number, I use it to find your business in the public register and to write your site's legal notice.",
          "Conversation and tracking: from your first request, your messages, the files you send (photos, videos, voice messages, documents) and your approvals are kept with your request, then with your order. The time you last read the conversation is kept and I can see it; I may choose to show you mine (\"seen\"). Only you and I can see them, along with anyone you give both your personal link and your password, or the contact details of your request if you have no account. Files are kept as they are to preserve their quality: a photo may contain the date and place it was taken. A message sent by mistake can be withdrawn, along with its files. If your files are too large, you can give me a transfer link (SwissTransfer for example): the link is kept with your messages, and the files stay with the service you chose, under its own rules. The automatic assistant gives pre-written answers: it sends nothing to an artificial intelligence. If you create an account, your display name, your email and a fingerprint of your password are stored, never the password itself. The account is erased with your last request, 3 years after the last activity, or earlier if you ask me.",
          "Notifications (only if you turn them on): the technical address given by your browser is kept to tell you about a new message. It is erased when you turn them off, or with your conversation. The notification contains no message.",
          "Abuse protection: your IP address is turned into a fingerprint, erased after 2 to 3 days.",
          "Database: your requests, messages and files are stored with Neon, a service of the US company Databricks.",
          "Invoicing: if we work together, the details needed for the invoice (name, address, amount) are shared with Impérial Boutique, which issues invoices on the Provider's behalf.",
          "Online payments are processed by Stripe. I never receive or store your card details. See stripe.com/privacy.",
          "Hosting: Vercel keeps technical logs (IP address, browser) required for security and operation of the site.",
          "Number of visits: the site counts arrivals, day by day. It is a plain total: no page, device or person is linked to it. To prevent abuse, your IP address is turned into a fingerprint, erased after a few days.",
          "Reading measurement (only if you accept): pages read and their order, day and time, time spent, parts viewed and last part seen, number of clicks and links tapped, language, type of device, the site you came from, links hovered with a mouse and approximate city (derived from your IP address, which is not kept), along with signs of difficulty (repeated or ineffective clicks, going straight back, repeated scrolling, zooming, errors, slowness). A random number links the pages of a single visit; it is not kept on your device and changes with every visit. Your device only remembers the day of your last visit, with no number, until you withdraw your consent. It never includes your name, your IP address or anything you write. Legal basis: your consent. Retention: 25 months. Each accepted visit is followed from arrival to departure, action by action and to the millisecond, and I can view it individually. Totals and visit timelines, with no name, city or date, may be analysed with the assistant Claude (Anthropic). Robot visits are counted separately.",
        ],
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
        p: ["Every service is subject to a free, detailed quote valid for 30 days. The order is confirmed once the quote is accepted in writing (email) and/or the deposit is paid."],
      },
      {
        h: "3. Prices",
        p: ["Prices are in euros. The Essential offer starts at €799; a lower price is possible for a shorter site, provided the Client supplies their brand guidelines (fonts, colours, shapes). The Art Direction offer starts at €990; Full Creation is quoted individually. Any quote may cost less or more depending on the project. Applicable VAT is stated on the quote."],
      },
      {
        h: "4. Payment",
        p: [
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
        p: ["Timelines are indicative and depend on the Client providing the required content (text, images, access). Revisions included in the quote are free; additional requests are quoted separately."],
      },
      {
        h: "6. Right of withdrawal (consumers)",
        p: [
          "Consumer clients have 14 days from accepting the quote to withdraw, without giving a reason, by simple email. If they expressly ask for work to start before this period ends, they remain liable for work already done. This right does not apply to business clients.",
        ],
      },
      {
        h: "7. Ownership",
        p: ["Usage rights to the delivered website are transferred to the Client upon full payment. The Provider may feature the project in their portfolio unless the Client objects in writing."],
      },
      {
        h: "8. Liability",
        p: ["The Client is responsible for the content they supply (text, images, trademarks) and warrants that they hold the rights to use it."],
      },
      {
        h: "9. Disputes",
        p: [
          "These terms are governed by French law. An amicable solution will be sought first. Consumer clients may use a consumer mediation service free of charge; its details will be published here once the business is registered.",
        ],
      },
    ],
  },
};

export function getLegal(lang: string, page: LegalPageKey): LegalDoc {
  return (lang === "fr" ? fr : en)[page];
}
