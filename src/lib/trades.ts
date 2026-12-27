/* Une page par métier, en français : ce que ses clients cherchent, son aperçu, un exemple. Même ordre que METIERS. */
export interface Trade {
  path: string;
  /* lien court, dans le bas de page */
  link: string;
  title: string;
  desc: string;
  h1: string;
  leadT: string;
  points: [string, string][];
  like: string;
  priceT: string;
  price: string;
}

export const TRADES: Trade[] = [
  {
    path: "/site-internet-restaurant",
    link: "Site de restaurant",
    title: "Site internet pour restaurant dès 799\u00a0€ | Enzo",
    desc: "Un site de restaurant clair sur téléphone : carte, horaires, réservation et itinéraire. Écrivez le nom du vôtre et voyez l'aperçu. Dès 799\u00a0€.",
    h1: "Le site internet de votre restaurant.",
    leadT: "Ce que vos clients cherchent",
    points: [
      ["La carte, sans rien télécharger", "Vos plats et vos prix se lisent directement sur le téléphone. Un PDF, lui, oblige à zoomer."],
      ["Ouvert ou fermé ?", "Vos horaires et vos jours de fermeture se voient tout de suite, service du midi et du soir compris."],
      ["Réserver en un geste", "Un bouton pour appeler, ou un lien vers l'outil de réservation que vous utilisez déjà."],
      ["Venir chez vous", "L'adresse ouvre l'itinéraire dans le téléphone de vos clients."],
    ],
    like: "cafe-mistral",
    priceT: "Et le prix ?",
    price: "Une page complète avec votre carte et vos contacts correspond à la formule Essentiel, dès 799\u00a0€. Une réservation faite sur mesure, directement dans votre site, se chiffre à part, sur devis.",
  },
  {
    path: "/site-internet-coiffeur",
    link: "Site de coiffeur",
    title: "Site internet pour salon de coiffure dès 799\u00a0€ | Enzo",
    desc: "Un site de coiffeur qui montre vos prestations, vos prix et vos réalisations, avec la prise de rendez-vous. Voyez l'aperçu à votre nom. Dès 799\u00a0€.",
    h1: "Le site internet de votre salon de coiffure.",
    leadT: "Ce que vos clients regardent avant de venir",
    points: [
      ["Vos prix, clairement", "Coupe, couleur, coiffage : chacun sait à quoi s'attendre avant de pousser la porte."],
      ["Votre travail en photos", "Vos vraies coiffures, en grand. Vos plus belles photos Instagram conviennent très bien."],
      ["Prendre rendez-vous", "Un bouton pour appeler, ou un lien vers votre agenda en ligne si vous en avez un."],
      ["L'ambiance du salon", "Le lieu, l'équipe, votre façon de travailler : ce qui fait choisir un salon plutôt qu'un autre."],
    ],
    like: "atelier-lune",
    priceT: "Et le prix ?",
    price: "Une page complète avec vos prestations, vos photos et vos contacts correspond à la formule Essentiel, dès 799\u00a0€. Une prise de rendez-vous faite sur mesure, directement dans votre site, se chiffre à part, sur devis.",
  },
  {
    path: "/site-internet-boucherie",
    link: "Site de boucherie",
    title: "Site internet pour boucherie dès 799\u00a0€ | Enzo",
    desc: "Un site de boucherie qui présente vos viandes, vos origines et vos commandes de fêtes. Écrivez le nom de la vôtre et voyez l'aperçu. Dès 799\u00a0€.",
    h1: "Le site internet de votre boucherie.",
    leadT: "Ce que vos clients veulent savoir",
    points: [
      ["D'où vient la viande", "Vos éleveurs, vos races, vos labels si vous en avez : votre vraie différence avec le supermarché."],
      ["Ce que vous préparez", "Rôtis, brochettes, plats du jour, plateaux : ce que l'on ne devine pas depuis la rue."],
      ["Commander pour les fêtes", "Un formulaire ou un bouton d'appel pour réserver à l'avance, sans faire la queue pour demander."],
      ["Vos horaires", "Avec la pause de midi et le jour de fermeture, pour ne jamais trouver porte close."],
    ],
    like: "boucherie-ferrand",
    priceT: "Et le prix ?",
    price: "Une page complète avec vos produits, vos horaires et un formulaire correspond à la formule Essentiel, dès 799\u00a0€. La vente en ligne avec paiement est une boutique : elle se chiffre à part, sur devis.",
  },
  {
    path: "/site-internet-primeur",
    link: "Site de primeur",
    title: "Site internet pour primeur et épicerie dès 799\u00a0€ | Enzo",
    desc: "Un site de primeur qui montre les produits de saison, vos paniers et vos jours de marché. Écrivez le nom du vôtre et voyez l'aperçu. Dès 799\u00a0€.",
    h1: "Le site internet de votre primeur.",
    leadT: "Ce que vos clients aiment trouver",
    points: [
      ["Les produits du moment", "Fraises, tomates, courges : la saison donne envie de passer vous voir."],
      ["Vos producteurs", "Qui cultive, et à quelle distance. C'est souvent pour cela que l'on vient chez vous."],
      ["Préparer un panier", "Un formulaire ou un bouton d'appel pour demander un panier et passer le prendre."],
      ["Où vous trouver", "La boutique, les marchés, les jours et les heures, réunis au même endroit."],
    ],
    like: "soleiade",
    priceT: "Et le prix ?",
    price: "Une page complète avec vos produits, vos marchés et un formulaire correspond à la formule Essentiel, dès 799\u00a0€. La vente en ligne avec paiement est une boutique : elle se chiffre à part, sur devis.",
  },
];
export const TRADE_FAQ = [3, 5, 6, 8];

/* Le lien que l'on envoie à un commerce : la page de son métier, avec son nom déjà écrit dans l'aperçu. */
export const NAME_MAX = 24;
export const linkFor = (origin: string, trade: number, name: string) => {
  const q = new URLSearchParams();
  const n = name.trim().slice(0, NAME_MAX);
  if (n && TRADES[trade]) q.set("nom", n);
  q.set("utm_source", "message");
  return `${origin}${TRADES[trade]?.path ?? "/projets"}?${q}`;
};
