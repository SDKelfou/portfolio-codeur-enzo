/* Chaque geste répond : une onde discrète part du doigt. */
export function press(e: { target: EventTarget; clientX?: number; clientY?: number; detail?: number }) {
  const el = (e.target as Element).closest?.<HTMLElement>("button, .btn, summary, .tk-file");
  if (!el || (el as HTMLButtonElement).disabled) return;
  const r = el.getBoundingClientRect();
  const at = e.clientX || e.clientY ? [e.clientX! - r.left, e.clientY! - r.top] : [r.width / 2, r.height / 2];
  el.style.setProperty("--x", `${at[0]}px`);
  el.style.setProperty("--y", `${at[1]}px`);
  el.removeAttribute("data-tap");
  void el.offsetWidth;
  el.setAttribute("data-tap", "");
  window.setTimeout(() => el.removeAttribute("data-tap"), 460);
}

const DONE: Record<string, string> = {
  mocks: "Maquettes envoyées", quote: "Devis créé", "quote.cancel": "Devis annulé", "quote.paid": "Paiement noté", rest: "Solde préparé",
  lead: "État changé", "lead.want": "Noté", "lead.new": "Client ajouté", "lead.note": "Note gardée", "lead.delete": "Demande supprimée",
  client: "Fiche à jour", "client.forget": "Messages effacés", "step.delete": "Message retiré", "withdraw.done": "Rétractation traitée", site: "Réglage gardé",
  "claude.off": "Accès coupé", "todo.new": "Ajouté", "todo.yes": "C'est fait", "todo.no": "Écarté",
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
  if (x.do === "quiet") return x.tell === undefined ? (x.hush ? "Silencieux pour ce client" : "Ses messages sonnent") : x.tell ? "Il verra quand vous lisez" : "Vos lectures restent cachées";
  if (x.do === "todo.done") return x.done === false ? "Remis à faire" : "Fait";
  if (x.do === "lead" && x.status === "quoting") return closed || !joined ? "Demande acceptée" : "Acceptée, le client le voit";
  if (x.do === "lead" && x.status === "lost") return "Demande refusée";
  if (x.do === "content") return x.prices !== undefined ? "Prix changés sur le site" : x.note === null ? "Annonce retirée" : x.note ? "Annonce affichée" : x.text === null ? "Phrase d'origine remise" : "Phrase changée";
  return DONE[String(x.do)] ?? "";
}
