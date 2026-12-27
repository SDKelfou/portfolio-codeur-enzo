import { useCallback, useEffect, useRef } from "react";
import { CHOICES, clean } from "../../server/brief/catalog.js";
import { newKey } from "../lib/pay";
import type { Words } from "./words";

export interface LinkRef {
  url: string;
  like: string;
}
export interface FileRef {
  key: string;
  name: string;
  like: string;
}
export interface Colors {
  main: string;
  second: string;
  third: string;
}
/* Réponses du client. Les choix sont des identifiants du catalogue. */
export interface Answers {
  colors?: Colors;
  links?: LinkRef[];
  files?: FileRef[];
  [k: string]: string | string[] | Colors | LinkRef[] | FileRef[] | undefined;
}
export type ChoiceKey = keyof typeof CHOICES;
export const maxOf = (k: ChoiceKey) => CHOICES[k].max;
export const idsOf = (k: ChoiceKey): string[] => CHOICES[k].ids;
export const picked = (a: Answers, k: string) => [a[k] ?? []].flat() as string[];
export const str = (a: Answers, k: string) => (typeof a[k] === "string" ? (a[k] as string) : "");
export const label = (w: Words, k: string, id: string) => (w.o as Record<string, Record<string, string>>)[k][id];

/* Brouillon gardé sur l'appareil pendant 30 jours. Le nom et le contact n'y sont jamais écrits. */
const PLACE = "enzo-projet";
const DAYS = 30;
export interface Draft {
  key: string;
  at: number;
  step: string;
  answers: Answers;
  /* parcours court : l'essentiel seulement */
  quick?: boolean;
  /* aperçu masqué par le client */
  hide?: boolean;
  /* projet déjà reçu, il reste des images à faire passer */
  sent?: { ref: string; pass: string; mailed: boolean; drop?: string; left: string[]; account?: boolean };
}

export function readDraft(): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(PLACE) ?? "null") as Draft | null;
    if (!d?.answers || !d.key || Date.now() - d.at > DAYS * 864e5) return null;
    return { ...d, answers: clean(d.answers) as unknown as Answers };
  } catch {
    return null;
  }
}
/* Renvoie faux si le navigateur refuse : l'écran le dit au client. */
export function writeDraft(d: Draft | null) {
  try {
    if (!d) localStorage.removeItem(PLACE);
    else {
      const { contactName: _n, contact: _c, ...answers } = d.answers;
      localStorage.setItem(PLACE, JSON.stringify({ ...d, answers, at: Date.now() }));
    }
    return true;
  } catch {
    return false;
  }
}
export const freshDraft = (quick = false): Draft => ({ quick, key: newKey(), at: Date.now(), step: "sector", answers: {} });

/* Une fenêtre ouverte se ferme avec le geste retour du téléphone, sans quitter la page. */
export function useBackClose(open: boolean, close: () => void) {
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  });
  /* les fenêtres peuvent se superposer : le retour ne ferme que celle du dessus */
  const depth = useRef(0);
  useEffect(() => {
    if (!open) return;
    const mine = (history.state?.over ?? 0) + 1;
    depth.current = mine;
    history.pushState({ ...history.state, over: mine }, "");
    const pop = () => {
      if ((history.state?.over ?? 0) < mine) latest.current();
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, [open]);
  return useCallback(() => {
    if (history.state?.over === depth.current) history.back();
    else latest.current();
  }, []);
}
