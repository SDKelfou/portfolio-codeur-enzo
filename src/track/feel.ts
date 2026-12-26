let hand: [number, number] | null = null;
/* Chaque geste répond : l'onde part du doigt, puis le bouton reprend sa forme. */
export function press(e: { target: EventTarget; clientX?: number; clientY?: number; detail?: number }) {
  const el = (e.target as Element).closest?.<HTMLElement>("button, .btn, summary, .tk-file");
  if (!el || (el as HTMLButtonElement).disabled) return;
  const r = el.getBoundingClientRect();
  const at = e.clientX || e.clientY ? [e.clientX! - r.left, e.clientY! - r.top] : [r.width / 2, r.height / 2];
  hand = [r.left + at[0], r.top + at[1]];
  el.style.setProperty("--x", `${at[0]}px`);
  el.style.setProperty("--y", `${at[1]}px`);
  el.removeAttribute("data-tap");
  void el.offsetWidth;
  el.setAttribute("data-tap", "");
  window.setTimeout(() => el.removeAttribute("data-tap"), 460);
}

/* C'est fait : des gouttes partent de l'endroit touché. Du décor, donc rien si les animations sont réduites. */
export function splash() {
  if (!hand || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = document.createElement("div");
  box.className = "gx-splash";
  box.setAttribute("aria-hidden", "true");
  box.style.left = `${hand[0]}px`;
  box.style.top = `${hand[1]}px`;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3;
    const far = 46 + (i % 3) * 20;
    const d = document.createElement("i");
    d.style.setProperty("--dx", `${Math.cos(a) * far}px`);
    d.style.setProperty("--dy", `${Math.sin(a) * far - 24}px`);
    d.style.setProperty("--s", String(0.6 + (i % 3) * 0.35));
    box.append(d);
  }
  (document.querySelector(".gx") ?? document.body).append(box);
  window.setTimeout(() => box.remove(), 800);
}

const DONE: Record<string, string> = {
  mocks: "Maquettes envoyées", quote: "Devis créé", "quote.cancel": "Devis annulé", "quote.paid": "Paiement noté", rest: "Solde préparé",
  lead: "État changé", "lead.new": "Client ajouté", "lead.note": "Note gardée", "lead.delete": "Demande supprimée",
  client: "Fiche à jour", "client.forget": "Messages effacés", "step.delete": "Message retiré", "withdraw.done": "Rétractation traitée", site: "Réglage gardé",
};
/* Ce qui vient vraiment de se passer. « Envoyé » seulement si le client peut le lire. */
export function doneWord(x: Record<string, unknown>, closed: boolean, joined: boolean): string {
  if (x.do === "path") {
    const [[k, v] = ["", true]] = Object.entries((x.path as Record<string, unknown>) ?? {});
    return k === "out" ? "C'est noté : envoyé" : k[0] === "+" ? "Parcours adapté" : v === false ? "Remis à faire" : k === "pick" ? "Choix noté" : "Étape validée";
  }
  if (x.do === "step" || x.do === "mocks") {
    if (closed) return "Noté. Il reste à l'envoyer";
    if (!joined) return "Déposé dans son espace. Envoyez-lui son lien";
    return x.do === "mocks" ? DONE.mocks : x.stage === "review" ? "Version montrée au client" : x.stage === "online" ? "Ouverture annoncée" : x.stage && !x.word ? "Suivi mis à jour" : "Message envoyé";
  }
  return DONE[String(x.do)] ?? "";
}
