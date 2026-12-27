import type { ComponentType } from "react";
import { splitPath } from "../i18n";
import { loadWords } from "../brief/words";
import { TRADES } from "../lib/trades";

/* Chaque page se charge quand on en a besoin ; le serveur, lui, les connaît toutes. */
type Mod = { default: ComponentType<never> };
const LOADERS = {
  home: () => import("./Home"),
  work: () => import("./Catalogue"),
  pricing: () => import("./PricingPage"),
  offer: () => import("./Offer"),
  trade: () => import("./Trade"),
  brief: () => Promise.all([import("./Brief"), loadWords(splitPath(window.location.pathname).lang)]).then(([m]) => m),
  files: () => Promise.all([import("./Files"), loadWords(splitPath(window.location.pathname).lang)]).then(([m]) => m),
  track: () => Promise.all([import("./Track"), loadWords(splitPath(window.location.pathname).lang)]).then(([m]) => m),
  pay: () => import("./Pay"),
  withdraw: () => import("./Withdraw"),
  legal: () => import("./Legal"),
  lost: () => import("./NotFound"),
} satisfies Record<string, () => Promise<unknown>>;

export type PageKey = keyof typeof LOADERS;
const got: Partial<Record<PageKey, ComponentType<never>>> = {};
const coming: Partial<Record<PageKey, Promise<void>>> = {};

export const pageFor = (path: string): PageKey => {
  const p = path.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  const known: Record<string, PageKey> = { "/": "home", "/projets": "work", "/tarifs": "pricing", "/contact": "brief", "/configurateur": "brief", "/fichiers": "files", "/suivi": "track", "/paiement": "pay", "/retractation": "withdraw", "/mentions-legales": "legal", "/confidentialite": "legal", "/cgv": "legal" };
  return known[p] ?? (p.startsWith("/offres/") ? "offer" : TRADES.some((x) => x.path === p) ? "trade" : "lost");
};

export const setPage = (k: PageKey, c: ComponentType<never>) => {
  got[k] = c;
};
export const readPage = (k: PageKey) => got[k];

export function loadPage(k: PageKey): Promise<void> {
  if (got[k]) return Promise.resolve();
  coming[k] ??= (LOADERS[k] as () => Promise<Mod>)().then(
    (m) => setPage(k, m.default),
    (e) => {
      coming[k] = undefined;
      throw e;
    }
  );
  return coming[k]!;
}
