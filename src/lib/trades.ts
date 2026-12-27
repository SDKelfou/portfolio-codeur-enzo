/* Une page par métier, en français : ce que ses clients cherchent, son aperçu, un exemple. Les quatre premières suivent l'ordre de METIERS. */
export interface Trade {
  path: string;
  /* lien court, dans le bas de page */
  link: string;
  title: string;
  desc: string;
  h1: string;
  leadT: string;
  points: [string, string][];
  /* le titre au-dessus de l'exemple, s'il change */
  likeT?: string;
  like: string;
  /* "job" : l'aperçu du métier. "all" : l'aperçu avec le choix du métier. "none" : pas d'aperçu */
  demo: "job" | "all" | "none";
  /* villes desservies, pour la page locale */
  area?: string[];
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
    demo: "job",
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
    demo: "job",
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
    demo: "job",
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
    demo: "job",
    like: "soleiade",
    priceT: "Et le prix ?",
    price: "Une page complète avec vos produits, vos marchés et un formulaire correspond à la formule Essentiel, dès 799\u00a0€. La vente en ligne avec paiement est une boutique : elle se chiffre à part, sur devis.",
  },
  {
    path: "/site-internet-artisan",
    link: "Site d'artisan",
    title: "Site internet pour artisan dès 799\u00a0€ | Enzo",
    desc: "Un site d'artisan clair : vos métiers, vos chantiers en photos, votre zone et une demande de devis simple. Prêt en 1 à 3 semaines, dès 799\u00a0€.",
    h1: "Le site internet de votre entreprise d'artisan.",
    leadT: "Ce que vos clients vérifient avant d'appeler",
    points: [
      ["Ce que vous faites", "Dépannage, pose, rénovation : chaque service dit avec les mots de vos clients, pas ceux du métier."],
      ["Vos chantiers en photos", "Avant, après. Des photos prises au téléphone suffisent, si elles sont nettes."],
      ["Où vous intervenez", "Les villes et la distance, pour recevoir les bonnes demandes et pas les autres."],
      ["Demander un devis", "Quelques questions simples et un bouton d'appel toujours sous le pouce."],
      ["Ce qui rassure", "Votre assurance, vos labels et vos avis, seulement s'ils sont vrais et vérifiables."],
    ],
    demo: "none",
    like: "calanque",
    priceT: "Et le prix ?",
    price: "Une page complète avec vos services, vos photos et une demande de devis correspond à la formule Essentiel, dès 799\u00a0€. Une page pour chacun de vos services demande un site de plusieurs pages, dès 990\u00a0€.",
  },
  {
    path: "/developpeur-web-freelance",
    link: "Développeur web freelance",
    title: "Développeur web freelance pour commerces et artisans | Enzo",
    desc: "Vous cherchez un développeur web ou un codeur pour votre site ? Un seul interlocuteur, du code sur mesure, des prix affichés dès 799\u00a0€. Devis gratuit sous 48\u00a0h.",
    h1: "Développeur web freelance.",
    leadT: "Travailler avec un développeur, simplement",
    points: [
      ["Une seule personne", "Vous parlez à la personne qui code votre site. Pas d'intermédiaire, pas de message perdu."],
      ["Un prix avant de commencer", "Les tarifs sont affichés, et le devis est gratuit. Rien ne démarre sans votre accord."],
      ["Du code écrit pour vous", "Pas de modèle acheté : votre site a son propre dessin, et il reste rapide sur téléphone."],
      ["Visible sur Google", "Titres, textes, vitesse et plan du site sont préparés. La première place, elle, ne se promet pas."],
      ["Toujours là après", "Une panne, une nouvelle photo, une idée : vous écrivez à la même personne."],
    ],
    demo: "all",
    likeT: "Un site réalisé pour un client",
    like: "leos-export",
    priceT: "Combien coûte un développeur web ?",
    price: "Ici, vous payez un site et non des journées. Un site vitrine commence à 799\u00a0€, un site avec sa propre identité visuelle à 990\u00a0€. Une boutique ou un outil sur mesure se chiffre sur devis.",
  },
  {
    path: "/creation-site-internet-pierrelatte",
    link: "Pierrelatte, Drôme provençale",
    title: "Création de site internet à Pierrelatte et Saint-Paul-Trois-Châteaux",
    desc: "Site internet pour commerces et artisans de Pierrelatte, Saint-Paul-Trois-Châteaux et Drôme provençale. Dès 799\u00a0€, prêt en 1 à 3 semaines, devis gratuit.",
    h1: "Votre site internet à Pierrelatte et autour.",
    leadT: "Être trouvé près de chez vous",
    points: [
      ["Votre ville écrite clairement", "« Boucherie à Pierrelatte », « coiffeur à Saint-Paul-Trois-Châteaux » : votre site reprend les mots que vos clients tapent."],
      ["Votre fiche Google et votre site, d'accord entre eux", "Même nom, même adresse, mêmes horaires des deux côtés. Je vous montre quoi vérifier."],
      ["Jours de marché et saison d'été", "Horaires d'été, fermeture annuelle, jours de marché : une information qui change se corrige vite."],
      ["Les clients de passage", "L'itinéraire s'ouvre dans le téléphone, et le site peut exister en plusieurs langues pour les vacanciers."],
      ["Les villes voisines aussi", "Montélimar, Bollène, Donzère, Suze-la-Rousse, Grignan. Tout se fait à distance, donc partout ailleurs en France également."],
    ],
    demo: "all",
    like: "cafe-mistral",
    area: ["Pierrelatte", "Saint-Paul-Trois-Châteaux", "Montélimar", "Bollène", "Donzère", "Suze-la-Rousse", "Grignan"],
    priceT: "Et le prix ?",
    price: "Le même que partout : dès 799\u00a0€ pour une page complète avec vos horaires, vos photos et vos contacts. Un site plus petit peut coûter moins, le devis est gratuit.",
  },
];
export const TRADE_FAQ = [3, 5, 6, 8, 10];

/* Le lien que l'on envoie à un commerce : la page de son métier, avec son nom déjà écrit dans l'aperçu. */
export const NAME_MAX = 24;
export const linkFor = (origin: string, trade: number, name: string) => {
  const q = new URLSearchParams();
  const n = name.trim().slice(0, NAME_MAX);
  if (n && TRADES[trade]?.demo === "job") q.set("nom", n);
  q.set("utm_source", "message");
  return `${origin}${TRADES[trade]?.path ?? "/projets"}?${q}`;
};
