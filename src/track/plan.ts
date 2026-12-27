/* Le plan d'Enzo : la même route pour chaque projet, et quoi faire quand elle se complique. */
export interface Case {
  k: string;
  title: string;
  /* à faire maintenant, dans l'ordre */
  todo: string[];
  /* le message prêt ; ce qui est entre crochets reste à compléter */
  say?: string;
  /* si cela ne suffit pas */
  then: string;
  link?: { url: string; name: string };
}
export const GROUPS = ["Avant", "Pendant", "À la fin"];

export const CASES: Case[][] = [
  [
    {
      k: "silent",
      title: "Il ne répond plus",
      todo: ["Attendez trois jours, sans rien préparer de plus.", "Envoyez une seule relance, avec une question à laquelle on répond par oui ou non.", "Passez à un autre client en attendant."],
      say: "Bonjour, je reviens vers vous pour votre site. Est-ce toujours d'actualité ? Un simple oui ou non me suffit. Si ce n'est pas le bon moment, aucun souci : on en reparle quand vous voulez.",
      then: "Sans réponse au bout d'une semaine, classez la demande. S'il revient, vous reprenez où vous en étiez.",
    },
    {
      k: "price",
      title: "Il trouve ça trop cher",
      todo: ["Ne baissez jamais le prix tout de suite.", "Demandez à quoi il compare, et quel budget il avait en tête.", "Gardez le tarif et retirez des choses : moins de pages, une option plus tard."],
      say: "Je comprends, c'est un vrai budget. Quel montant aviez-vous en tête ? Je peux vous proposer une version plus simple, avec l'essentiel maintenant et le reste plus tard. Le prix baisse parce qu'il y a moins à faire, pas parce que le travail est moins soigné.",
      then: "Si son budget reste sous votre premier tarif, dites non poliment. Un projet mal payé prend la place d'un bon.",
    },
    {
      k: "free",
      title: "Il veut que je commence sans payer",
      todo: ["Montrez vos maquettes : elles sont déjà gratuites.", "Rappelez que l'acompte réserve votre temps.", "Ne construisez rien avant de l'avoir reçu."],
      say: "Vous avez déjà vu les maquettes, sans rien payer. Pour construire le site, je demande un acompte : il réserve mon temps pour vous. Le solde se règle seulement à la fin, quand le site vous convient.",
      then: "S'il refuse encore, arrêtez là. Quelqu'un qui refuse l'acompte paie rarement le solde.",
    },
    {
      k: "mocks",
      title: "Il n'aime aucune maquette",
      todo: ["Ne défendez pas votre travail : demandez ce qui le gêne.", "Demandez un site qu'il aime, et pourquoi.", "Refaites une seule maquette, dans cette direction."],
      say: "Merci pour votre franchise, c'est utile. Dites-moi ce qui vous gêne le plus : les couleurs, l'ambiance ou l'organisation ? Si vous avez un site que vous aimez, envoyez-moi le lien. Je vous refais une proposition dans cette direction.",
      then: "Après deux essais ratés, proposez dix minutes au téléphone. Le problème est souvent un mot mal compris.",
    },
    {
      k: "rush",
      title: "Il le veut pour demain",
      todo: ["Demandez ce qui se passe à cette date : ouverture, fête, publicité.", "Gardez la date et réduisez le site : une page bien faite suffit pour ouvrir.", "Ne promettez que ce que vous pouvez tenir."],
      say: "Quelle est la date importante pour vous ? Je peux vous proposer une première page simple et soignée pour ce jour-là, puis compléter le site ensuite. Je préfère vous promettre moins et tenir ma parole.",
      then: "Si même une page ne tient pas dans le délai, dites-le maintenant. Un non aujourd'hui vaut mieux qu'un retard demain.",
    },
  ],
  [
    {
      k: "content",
      title: "Il n'envoie pas ses textes ou ses photos",
      todo: ["Demandez une seule chose à la fois.", "Proposez des photos prises au téléphone, ou une réponse à la voix.", "Continuez avec des emplacements vides, bien visibles."],
      say: "Pour avancer, il me manque une seule chose aujourd'hui : trois photos de votre commerce. Prises au téléphone, c'est parfait. Vous pouvez aussi me parler dans un message vocal, j'écrirai les textes pour vous.",
      then: "Après deux relances, écrivez que la date de livraison recule d'autant de jours qu'il manque d'éléments.",
    },
    {
      k: "more",
      title: "Il demande toujours plus",
      todo: ["Relisez le devis : est-ce compris ?", "Si oui, faites-le. Si non, dites-le avec un prix.", "Notez les idées en plus pour après l'ouverture."],
      say: "Bonne idée. Elle n'est pas dans le devis de départ, donc deux choix : je l'ajoute maintenant avec un petit devis en plus, ou on la garde pour après l'ouverture. Que préférez-vous ?",
      then: "Une petite chose peut être offerte une fois, en le disant. À partir de la deuxième, un devis à chaque fois.",
    },
    {
      k: "change",
      title: "Il change d'avis sans arrêt",
      todo: ["Regroupez toutes ses remarques dans une seule liste.", "Faites valider la liste par écrit avant de toucher au site.", "Faites tout en une fois, puis montrez."],
      say: "Pour ne rien oublier, voici la liste de vos changements :\n1. [premier changement]\n2. [deuxième changement]\nEst-elle complète ? Dès que vous me dites oui, je fais tout en une seule fois et je vous montre le résultat.",
      then: "S'il revient sur un choix déjà validé, c'est un nouveau travail : proposez un devis en plus.",
    },
    {
      k: "many",
      title: "Plusieurs personnes ne sont pas d'accord",
      todo: ["Ne choisissez pas à leur place.", "Demandez une seule personne qui décide.", "Rappelez le but du site : c'est lui qui départage."],
      say: "Je vois plusieurs avis différents, c'est normal. Pour avancer, qui prend la décision finale ? Pour vous aider : le but du site est de faire venir des clients. Laquelle de ces idées y répond le mieux ?",
      then: "Sans décision, mettez le projet en pause et dites-le. Vous reprenez dès qu'une réponse arrive.",
    },
    {
      k: "rude",
      title: "Il me parle mal",
      todo: ["Ne répondez pas à chaud : attendez une heure.", "Répondez au problème, jamais au ton.", "Écrivez, plutôt que d'appeler : il en reste une trace."],
      say: "Je comprends que la situation vous agace, et je veux la régler. Voici ce que je propose : dites-moi le point le plus important pour vous, et je m'en occupe en premier. Je vous demande simplement que nos échanges restent respectueux.",
      then: "Si les insultes continuent, arrêtez de répondre et gardez tous les messages. Demandez conseil avant de rompre le contrat.",
    },
    {
      k: "late",
      title: "Je suis en retard",
      todo: ["Prévenez avant la date, pas après.", "Donnez une seule nouvelle date, avec un jour de marge.", "Montrez ce qui est déjà fait."],
      say: "Je préfère vous prévenir tout de suite : j'ai besoin de quelques jours de plus pour vous livrer un travail soigné. Nouvelle date : [jour]. En attendant, voici ce qui est déjà prêt : [lien].",
      then: "Si la nouvelle date est en danger, livrez une version plus simple à l'heure, et le reste ensuite.",
    },
    {
      k: "fake",
      title: "Il veut de faux avis ou copier un site",
      todo: ["Refusez : c'est interdit, et cela retombe sur vous deux.", "Proposez mieux : de vrais avis, demandés à ses clients contents.", "Pour un site qu'il aime, prenez l'idée, jamais les textes ni les images."],
      say: "Je ne peux pas publier de faux avis ni copier un autre site : c'est interdit, et cela pourrait vous coûter cher. En revanche, je peux vous préparer un petit message à envoyer à vos clients contents. Trois vrais avis valent mieux que vingt inventés.",
      then: "S'il insiste, refusez cette partie par écrit et continuez le reste.",
    },
  ],
  [
    {
      k: "unpaid",
      title: "Il ne paie pas",
      todo: ["Vérifiez dans Argent que rien n'est arrivé.", "Envoyez une relance polie, avec le montant et le numéro du devis.", "Ne mettez pas en ligne avant le solde."],
      say: "Votre site est prêt. Sauf erreur de ma part, je n'ai pas encore reçu le solde. Pouvez-vous me dire quand vous pensez le régler ? Dès qu'il arrive, je mets votre site en ligne.",
      then: "Après deux relances, envoyez une mise en demeure en recommandé. La page officielle explique comment faire, et la suite possible au tribunal.",
      link: { url: "https://entreprendre.service-public.gouv.fr/vosdroits/F38586", name: "Lire la page officielle" },
    },
    {
      k: "refund",
      title: "Il veut annuler ou être remboursé",
      todo: ["Ne dites ni oui ni non tout de suite.", "Demandez la raison : souvent, une correction suffit.", "Regardez la date de la commande et ce qu'il a signé, puis la partie Argent."],
      say: "J'ai bien reçu votre demande. Je regarde votre commande et je vous réponds par écrit très vite. Pouvez-vous me dire ce qui ne va pas ? Si quelque chose peut être corrigé, je préfère vous le proposer d'abord.",
      then: "Une loi peut lui donner 14 jours pour changer d'avis, surtout si c'est un particulier. En cas de doute, demandez conseil avant de refuser.",
    },
    {
      k: "broken",
      title: "Le site ne marche plus",
      todo: ["Ouvrez le site sur votre téléphone, sans le wifi, pour vérifier.", "Prévenez le client tout de suite, même sans solution.", "Remettez la version d'avant, puis cherchez la cause."],
      say: "J'ai vu le problème sur votre site et je m'en occupe maintenant. Je vous écris dès que c'est réglé. Pour vous aider : que voyez-vous à l'écran, et depuis quand ?",
      then: "Si la panne vient de l'hébergeur, dites-le et donnez l'heure de votre prochaine nouvelle.",
    },
    {
      k: "bad",
      title: "Il laisse un mauvais avis",
      todo: ["Ne répondez pas à chaud, et ne demandez pas de le supprimer en échange de quelque chose.", "Écrivez-lui en privé pour régler le problème.", "Répondez ensuite en public, en deux phrases calmes."],
      say: "J'ai lu votre avis et je regrette que le résultat ne vous plaise pas. J'aimerais régler ce qui ne va pas. Pouvez-vous me dire ce qui vous a le plus gêné ?",
      then: "Si l'avis est faux, signalez-le sur la plateforme avec vos preuves.",
    },
    {
      k: "after",
      title: "Tout va bien, le site est en ligne",
      todo: ["Demandez un avis dans la semaine, tant qu'il est content.", "Demandez s'il connaît un autre commerce que cela aiderait.", "Prenez des nouvelles un mois après, avec une seule idée utile."],
      say: "Votre site est en ligne, et j'ai aimé travailler avec vous. Auriez-vous une minute pour me laisser un avis ? Et si vous connaissez un commerce qui aurait besoin d'un site, vous pouvez lui donner mon contact.",
      then: "Sans réponse, relancez une fois, puis laissez. Il se souviendra surtout du bon travail.",
    },
  ],
];

/* Quatre méthodes connues, réduites à une phrase chacune. */
export const RULES: [string, string][] = [
  ["Partez du client de votre client. Qui ouvre le site, et pour faire quoi ?", "Amazon"],
  ["Cherchez large, puis choisissez une seule piste.", "Design Council"],
  ["Gardez la date, réduisez le contenu.", "Basecamp"],
  ["Séparez la personne du problème.", "Harvard"],
];

/* La route, en six temps. */
export const ROAD: [string, string][] = [
  ["Comprendre", "son besoin tient en une phrase"],
  ["Proposer", "il a choisi une maquette"],
  ["Signer", "l'acompte est reçu"],
  ["Construire", "le site marche sur votre téléphone"],
  ["Valider", "son oui est écrit et le solde est reçu"],
  ["Ouvrir", "le site est en ligne et l'avis est demandé"],
];

/* « C'est bon quand… » : le feu vert de chaque étape. */
export const DONE: Record<string, string> = {
  hello: "il sait que vous avez lu sa demande.",
  price: "il connaît le prix de départ et ne dit pas non.",
  ask: "vous avez trois idées vraiment différentes.",
  send: "il a reçu les maquettes et peut les ouvrir.",
  pick: "il a choisi une seule maquette.",
  deal: "l'acompte est reçu. Pas avant.",
  start: "il sait que le travail commence.",
  build: "toutes les pages marchent sur votre téléphone.",
  news: "il sait où vous en êtes.",
  show: "il a ouvert la première version.",
  fix: "il a dit oui par écrit.",
  balance: "le solde est reçu.",
  online: "la vraie adresse s'ouvre et le formulaire vous arrive.",
};
