/* Étapes d'un site, du paiement à la mise en ligne. Partagé entre l'écran, le serveur et les e-mails. */
export const STAGES = ["learn", "sketch", "build", "review", "fix", "launch", "online"];
/* Ce qu'Enzo peut annoncer. « fix » et « launch » viennent des réponses du client, mais restent corrigeables. */
export const NEXT = { ask: "learn", learn: "sketch", sketch: "build", build: "review", fix: "review", review: "review", launch: "online", online: "online" };
/* Les cinq repères de la ligne de progression. */
export const LINE = ["learn", "sketch", "build", "review", "online"];
export const placeOf = (stage) => (stage === "fix" ? 3 : stage === "launch" ? 4 : LINE.indexOf(stage));

/* {x} : numéro de la version à valider */
export const NAMES = {
  fr: { ask: "Votre demande est arrivée", paid: "Commande payée", learn: "Je m'informe sur votre projet", sketch: "Je dessine les schémas", build: "Je crée votre site", review: "Votre V{x} est prête", fix: "Je fais vos changements", launch: "Validé, je prépare la mise en ligne", online: "Votre site est en ligne", balance: "Solde réglé" },
  en: { ask: "Your request has arrived", paid: "Order paid", learn: "I'm learning about your project", sketch: "I'm drawing the layouts", build: "I'm building your website", review: "Your V{x} is ready", fix: "I'm making your changes", launch: "Approved, I'm preparing the launch", online: "Your website is live", balance: "Balance paid" },
  es: { ask: "Su solicitud ha llegado", paid: "Pedido pagado", learn: "Me informo sobre su proyecto", sketch: "Dibujo los esquemas", build: "Creo su web", review: "Su V{x} está lista", fix: "Hago sus cambios", launch: "Aprobada, preparo la publicación", online: "Su web está en línea", balance: "Saldo pagado" },
  de: { ask: "Ihre Anfrage ist angekommen", paid: "Bestellung bezahlt", learn: "Ich lerne Ihr Projekt kennen", sketch: "Ich zeichne die Entwürfe", build: "Ich baue Ihre Website", review: "Ihre V{x} ist fertig", fix: "Ich setze Ihre Änderungen um", launch: "Freigegeben, ich bereite den Start vor", online: "Ihre Website ist online", balance: "Restbetrag bezahlt" },
  it: { ask: "La Sua richiesta è arrivata", paid: "Ordine pagato", learn: "Mi informo sul Suo progetto", sketch: "Disegno gli schemi", build: "Creo il Suo sito", review: "La Sua V{x} è pronta", fix: "Faccio le Sue modifiche", launch: "Approvata, preparo la messa online", online: "Il Suo sito è online", balance: "Saldo pagato" },
  pt: { ask: "O seu pedido chegou", paid: "Encomenda paga", learn: "Informo-me sobre o seu projeto", sketch: "Desenho os esquemas", build: "Crio o seu site", review: "A sua V{x} está pronta", fix: "Faço as suas alterações", launch: "Aprovada, preparo a publicação", online: "O seu site está online", balance: "Saldo pago" },
  nl: { ask: "Uw aanvraag is aangekomen", paid: "Bestelling betaald", learn: "Ik verdiep me in uw project", sketch: "Ik teken de schetsen", build: "Ik bouw uw website", review: "Uw V{x} is klaar", fix: "Ik voer uw wijzigingen door", launch: "Goedgekeurd, ik bereid de lancering voor", online: "Uw website staat online", balance: "Restbedrag betaald" },
};
export const nameOf = (lang, stage, version = 1) => (NAMES[lang] ?? NAMES.fr)[stage]?.replace("{x}", String(Math.max(1, version))) ?? "";

/* Ce qu'une personne vient demander. Dit par elle, corrigé par Enzo, sinon déduit de son projet dessiné. */
export const WANTS = { new: "Nouveau site", update: "Mise à jour d'un site", shop: "Boutique en ligne", care: "Hébergement, entretien", question: "Question" };
export const wantOf = (l) => l.want || (l.brief ? (l.brief.current || l.site ? "update" : l.brief.site === "shop" ? "shop" : "new") : l.site ? "update" : "");
