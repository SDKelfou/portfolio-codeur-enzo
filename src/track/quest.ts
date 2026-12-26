import { chosen, shown } from "../../server/brief/prompts.js";
import type { Answers } from "../brief/model";
import { PLUGS, guess } from "./plugs";
import type { Plug } from "./plugs";
import type { Stage, Step } from "./types";

/* Ce qu'Enzo a coché : étape faite, maquette choisie de vive voix, branchement ajouté ou retiré (« +pay »). */
export type Path = Record<string, boolean | number>;
export interface Work {
  id: string;
  name: string;
  stage: Stage;
  version: number;
  steps: Step[];
  lang: string;
  rest: number | null;
  /* commande payée, ou demande reçue */
  at: string;
  /* devis ou solde en attente de paiement */
  bill?: { code: string; link: string; amount: number };
  /* devis parti par e-mail */
  quoted?: boolean;
  path: Path;
  brief: Answers | null;
  info?: Record<string, unknown>;
  /* sans projet dessiné : ce que la personne a dit */
  facts: [string, string][];
}
export interface Stop {
  k: string;
  title: string;
  done: boolean;
  /* c'est au client de jouer */
  wait?: boolean;
  plug?: Plug;
  /* prêt trop tôt : l'heure conseillée pour l'envoyer */
  hold?: number;
  /* le client attend depuis trop longtemps, en jours */
  late?: number;
}

/* Le bon rythme, en heures : ni bâclé, ni oublié. C'est un conseil, jamais un message automatique. */
const PACE: Record<string, [number, number]> = { send: [24, 72], news: [24, 72], show: [96, 240], fix: [24, 72], online: [24, 72] };
/* jamais tard le soir ni tôt le matin */
const daytime = (t: number) => {
  const d = new Date(t);
  if (d.getHours() >= 19) d.setDate(d.getDate() + 1);
  if (d.getHours() >= 19 || d.getHours() < 9) d.setHours(10, 0, 0, 0);
  return d.getTime();
};
function pace(x: Work, k: string): { hold?: number; late?: number } {
  if (!PACE[k]) return {};
  const last = (by: Step["by"], stage: string) => x.steps.findLast((s) => s.by === by && s.stage === stage)?.at;
  const from = k === "send" ? (x.steps.find((s) => s.by === "me")?.at ?? x.at) : k === "fix" ? last("client", "fix") : k === "online" ? last("client", "launch") : (last("me", "build") ?? (k === "show" ? x.at : undefined));
  if (!from) return {};
  const t = +new Date(from);
  const at = daytime(t + PACE[k][0] * 36e5);
  const wait = Date.now() - t;
  return at > Date.now() ? { hold: at } : wait > PACE[k][1] * 36e5 ? { late: Math.floor(wait / 864e5) } : {};
}
/* le client a reçu un message qui parle de ce devis */
export const told = (x: Work) => Boolean(x.quoted || (x.bill && x.steps.some((s) => s.by === "me" && s.word.includes(x.bill!.code))));

export const plugsOf = (x: Work) => {
  const on = guess(x.brief, x.facts);
  return PLUGS.filter((p) => x.path[`+${p.k}`] ?? on.includes(p.k));
};
export const pickOf = (x: Work) => (typeof x.path.pick === "number" ? x.path.pick : 0) || chosen(x.steps);

/* Le parcours de ce client, du bonjour à la mise en ligne. */
export function questOf(x: Work): { list: Stop[]; now: number } {
  const lead = x.stage === "ask";
  const live = x.stage === "online";
  const past = (...s: Stage[]) => live || s.includes(x.stage);
  const seen = x.version > 0 || past("review", "fix", "launch");
  const picked = seen || Boolean(pickOf(x) || x.path.pick);
  const sent = picked || shown(x.steps).length > 0 || Boolean(x.path.send);
  /* une nouvelle donnée depuis le début du travail */
  const from = x.steps.findLastIndex((s) => s.by === "me" && s.stage === "build");
  const begun = from >= 0 && x.steps.slice(from + 1).some((s) => s.by === "me");
  const fixed = x.stage === "fix" && x.path.fix === x.version;
  const plugs = plugsOf(x).map((p): Stop => ({ k: p.k, title: p.title, done: live || (seen && p.when === "before") || Boolean(x.path[p.k]), plug: p }));
  const last = plugs.filter((p) => p.k === "domain");
  const after = plugs.filter((p) => p.plug!.when === "after" && p.k !== "domain");
  const scope = plugs.filter((p) => p.k === "scope");
  const before = plugs.filter((p) => p.plug!.when === "before" && p.k !== "scope");
  const list: Stop[] = [
    { k: "hello", title: "Dire bonjour", done: sent || x.steps.some((s) => s.by === "me") || Boolean(x.path.hello) },
    { k: "price", title: "Annoncer un prix", done: sent || !lead || Boolean(x.path.price) },
    ...scope,
    { k: "ask", title: "Créer 3 maquettes", done: sent || Boolean(x.path.ask) },
    { k: "send", title: "Lui montrer les maquettes", done: sent },
    { k: "pick", title: "Attendre son choix", done: picked, wait: true },
    { k: "deal", title: "Recevoir l'acompte", done: !lead || Boolean(x.path.deal), wait: told(x) },
    ...before,
    { k: "start", title: "Annoncer le début", done: seen || x.stage === "build" || Boolean(x.path.start) },
    { k: "build", title: "Créer le site complet", done: seen || Boolean(x.path.build) },
    ...after,
    { k: "news", title: "Donner des nouvelles", done: seen || begun || Boolean(x.path.news) },
    { k: "show", title: "Montrer la première version", done: seen },
    { k: "fix", title: x.stage === "review" ? "Attendre son avis" : fixed ? "Montrer les changements" : "Faire ses changements", done: past("launch"), wait: x.stage === "review" },
    ...last,
    { k: "balance", title: "Recevoir le solde", done: live || Boolean(x.path.balance) || x.steps.some((s) => s.stage === "balance"), wait: !lead && told(x) },
    { k: "online", title: "Mettre en ligne", done: live },
  ];
  /* une correction demandée passe avant tout le reste */
  const now = x.stage === "fix" ? list.findIndex((s) => s.k === "fix") : list.findIndex((s) => !s.done);
  const on = list[now];
  if (on) {
    Object.assign(on, pace(x, on.k));
    /* les changements se font tout de suite ; seul l'envoi attend */
    if (on.hold && (on.k !== "fix" || fixed)) on.wait = true;
  }
  return { list, now: now < 0 ? list.length : now };
}
