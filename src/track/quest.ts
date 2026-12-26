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
  /* devis déjà envoyé */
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
}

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
  const plugs = plugsOf(x).map((p): Stop => ({ k: p.k, title: p.title, done: live || (seen && p.when === "before") || Boolean(x.path[p.k]), plug: p }));
  const last = plugs.filter((p) => p.k === "domain");
  const after = plugs.filter((p) => p.plug!.when === "after" && p.k !== "domain");
  const scope = plugs.filter((p) => p.k === "scope");
  const before = plugs.filter((p) => p.plug!.when === "before" && p.k !== "scope");
  const list: Stop[] = [
    { k: "hello", title: "Dire bonjour", done: sent || x.steps.some((s) => s.by === "me") || Boolean(x.path.hello) },
    ...scope,
    { k: "ask", title: "Créer 3 maquettes", done: sent || Boolean(x.path.ask) },
    { k: "send", title: "Lui montrer les maquettes", done: sent },
    { k: "pick", title: "Attendre son choix", done: picked, wait: true },
    { k: "deal", title: "Faire accepter le devis", done: !lead || Boolean(x.path.deal), wait: x.quoted },
    ...before,
    { k: "build", title: "Créer le site complet", done: seen || Boolean(x.path.build) },
    ...after,
    { k: "show", title: "Montrer la première version", done: seen },
    { k: "fix", title: x.stage === "review" ? "Attendre son avis" : "Faire ses changements", done: past("launch"), wait: x.stage === "review" },
    ...last,
    { k: "online", title: "Mettre en ligne", done: live },
  ];
  /* une correction demandée passe avant tout le reste */
  const now = x.stage === "fix" ? list.findIndex((s) => s.k === "fix") : list.findIndex((s) => !s.done);
  return { list, now: now < 0 ? list.length : now };
}
