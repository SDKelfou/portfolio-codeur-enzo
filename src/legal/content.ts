import { ADDRESS, CONTACT_EMAIL, DATA_HOSTS, LEGAL_NAME, MEDIATOR, OWNER_NAME, PHONE, SIRET, SITE_URL, VAT } from "../lib/site";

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
          "Les projets « Bullo », « Écume Studio », « Calanque Piscines », « Maison Ferrand », « Soleiade », « Café Mistral », « Atelier Lune », « Aurèle », « Dévers », « Grésil », « Galerie du Quai », « Tapage » et « Longjour » sont des exemples fictifs réalisés pour illustrer mon savoir-faire : toute ressemblance avec des établissements existants serait fortuite.",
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
          "Demandes de contact et de devis : votre nom, votre e-mail ou téléphone, votre métier, vos besoins et votre message, reçus par le formulaire ou par e-mail. Base légale : mesures précontractuelles prises à votre demande. Durée de conservation : 3 ans après notre dernier échange, ou la durée légale de conservation des documents comptables si nous travaillons ensemble.",
          "Facturation : si nous travaillons ensemble, les informations nécessaires à la facture (nom, adresse, montant) sont transmises à Impérial Boutique, qui émet les factures pour le compte du Prestataire.",
          "Commandes et paiement en ligne : votre nom, votre e-mail, votre téléphone, l'objet, le montant et l'état du paiement sont enregistrés pour exécuter le contrat, et conservés 10 ans au titre des obligations comptables. Le paiement est traité par Stripe : je ne reçois ni ne stocke vos données bancaires. Voir stripe.com/fr/privacy.",
          "Rétractation : votre nom, votre e-mail, le numéro de commande et la date de votre déclaration sont conservés 5 ans, comme preuve.",
          "Protection contre les abus : votre adresse IP est transformée en une empreinte, effacée après 2 à 3 jours.",
          "Hébergement : Vercel enregistre des journaux techniques (adresse IP, navigateur) nécessaires à la sécurité et au bon fonctionnement du site.",
          "Mesure d'audience (uniquement si vous l'acceptez) : Vercel Web Analytics produit des statistiques de visite agrégées et anonymes, sans cookie publicitaire et sans suivi d'un site à l'autre.",
          DATA_HOSTS && `Services qui stockent ces données pour mon compte : ${DATA_HOSTS}.`
        ),
      },
      {
        id: "cookies",
        h: "Cookies et stockage local",
        p: [
          "Essentiels (toujours actifs, sans consentement requis) : mémorisation de votre langue, de votre thème clair/sombre, de votre couleur, de vos choix de cookies et, si vous commandez, du numéro de votre tentative pour éviter un double paiement, dans le stockage local de votre navigateur.",
          "Mesure d'audience (optionnelle) : chargée uniquement après votre accord. Votre choix est conservé 6 mois, puis vous sera redemandé.",
          "Vous pouvez modifier votre choix à tout moment via le lien « Gérer les cookies » en bas de chaque page.",
        ],
      },
      {
        h: "Transferts hors de l'Union européenne",
        p: [
          "Vercel et Stripe sont des sociétés américaines. Les transferts de données sont encadrés par le EU-U.S. Data Privacy Framework et/ou les clauses contractuelles types de la Commission européenne.",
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
          "Les délais sont indicatifs et dépendent de la remise par le Client des contenus nécessaires (textes, images, accès). Les retouches prévues au devis sont incluses ; les demandes supplémentaires font l'objet d'un devis complémentaire.",
        ],
      },
      {
        h: "6. Droit de rétractation (particuliers)",
        p: [
          "Le Client consommateur dispose d'un délai de 14 jours à compter de la conclusion du contrat (acceptation du devis ou commande en ligne) pour se rétracter, sans justification et sans frais.",
          `Il peut le faire en ligne, avec le lien « Renoncer au contrat » en bas de chaque page, ou par toute déclaration claire envoyée à ${CONTACT_EMAIL}.`,
          "Toutes les sommes versées sont remboursées au plus tard 14 jours après la réception de la rétractation, par le même moyen de paiement. Si le Client a demandé expressément le démarrage de la prestation avant la fin du délai, il reste redevable du travail déjà réalisé, en proportion du prix convenu.",
          `Modèle de formulaire : « À l'attention de ${EDITOR}, ${CONTACT_EMAIL}. Je vous notifie ma rétractation du contrat portant sur la prestation suivante : … Commandée le : … Numéro de commande ou de devis : … Nom : … Adresse : … Date : … Signature (si le formulaire est sur papier) : … »`,
        ],
      },
      {
        h: "6 bis. Annulation et remboursement",
        p: [
          "Si le Client et le Prestataire ne se mettent pas d'accord sur le devis final après une commande en ligne, l'acompte est remboursé en totalité, tant que le travail n'a pas commencé.",
          "Si le Prestataire ne peut pas réaliser la prestation, toutes les sommes versées sont remboursées.",
          "Un paiement effectué deux fois par erreur est remboursé dès qu'il est constaté.",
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
          "“Bullo”, “Écume Studio”, “Calanque Piscines”, “Maison Ferrand”, “Soleiade”, “Café Mistral”, “Atelier Lune”, “Aurèle”, “Dévers”, “Grésil”, “Galerie du Quai”, “Tapage” and “Longjour” are fictional examples created to showcase my work; any resemblance to existing businesses is coincidental.",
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
          "Contact and quote requests: your name, email or phone, trade, needs and message, received through the form or by email. Legal basis: pre-contractual steps taken at your request. Retention: 3 years after our last exchange, or the legal retention period for accounting records if we work together.",
          "Invoicing: if we work together, the details needed for the invoice (name, address, amount) are shared with Impérial Boutique, which issues invoices on the Provider's behalf.",
          "Orders and online payment: your name, email, phone, the item, amount and payment status are stored to perform the contract, and kept for 10 years under accounting obligations. Payment is processed by Stripe: I never receive or store your card details. See stripe.com/privacy.",
          "Withdrawal: your name, email, order number and the date of your statement are kept for 5 years as proof.",
          "Abuse protection: your IP address is turned into a fingerprint, erased after 2 to 3 days.",
          "Hosting: Vercel keeps technical logs (IP address, browser) required for security and operation of the site.",
          "Audience measurement (only if you accept): Vercel Web Analytics produces aggregated, anonymous visit statistics, with no advertising cookies and no cross-site tracking.",
          DATA_HOSTS && `Services storing this data on my behalf: ${DATA_HOSTS}.`
        ),
      },
      {
        id: "cookies",
        h: "Cookies and local storage",
        p: [
          "Essential (always on, no consent required): your language, light/dark theme, accent colour, cookie choices and, if you order, your attempt number to prevent double payment, are remembered in your browser's local storage.",
          "Audience measurement (optional): loaded only after your consent. Your choice is kept for 6 months, then asked again.",
          "You can change your choice at any time with the “Manage cookies” link at the bottom of every page.",
        ],
      },
      {
        h: "Transfers outside the EU",
        p: [
          "Vercel and Stripe are US companies. Transfers are covered by the EU-U.S. Data Privacy Framework and/or the European Commission's standard contractual clauses.",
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
        p: ["Timelines are indicative and depend on the Client providing the required content (text, images, access). Revisions included in the quote are free; additional requests are quoted separately."],
      },
      {
        h: "6. Right of withdrawal (consumers)",
        p: [
          "Consumer clients have 14 days from the conclusion of the contract (accepted quote or online order) to withdraw, without giving a reason and at no cost.",
          `They can do so online, with the “Withdraw from contract” link at the bottom of every page, or by any clear statement sent to ${CONTACT_EMAIL}.`,
          "All sums paid are refunded no later than 14 days after the withdrawal is received, by the same means of payment. If the Client expressly asked for work to start before the period ends, they remain liable for work already done, in proportion to the agreed price.",
          `Model form: “To ${EDITOR}, ${CONTACT_EMAIL}. I hereby withdraw from the contract for the following service: … Ordered on: … Order or quote number: … Name: … Address: … Date: … Signature (paper form only): …”`,
        ],
      },
      {
        h: "6a. Cancellation and refunds",
        p: [
          "If the Client and the Provider do not agree on the final quote after an online order, the deposit is refunded in full, as long as work has not started.",
          "If the Provider cannot carry out the service, all sums paid are refunded.",
          "A payment made twice by mistake is refunded as soon as it is noticed.",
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
          "These terms are governed by French law. An amicable solution will be sought first.",
          MEDIATOR ? `Consumer clients may use the following consumer mediation service free of charge: ${MEDIATOR}.` : "Consumer clients may use a consumer mediation service free of charge; its details will be published here once the business is registered.",
        ],
      },
    ],
  },
};

export function getLegal(lang: string, page: LegalPageKey): LegalDoc {
  return (lang === "fr" ? fr : en)[page];
}
