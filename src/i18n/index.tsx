import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { Dict } from "./fr";
import { live, rate, setPrices } from "../../server/live.js";
import { siteState } from "../lib/pay";

export const LANGS = [
  { code: "fr", label: "Français" },
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "de", label: "Deutsch" },
  { code: "it", label: "Italiano" },
  { code: "pt", label: "Português" },
  { code: "nl", label: "Nederlands" },
] as const;

export type Lang = (typeof LANGS)[number]["code"];

const LOADERS: Record<Lang, () => Promise<{ default: Dict }>> = {
  fr: () => import("./fr"),
  en: () => import("./en"),
  es: () => import("./es"),
  de: () => import("./de"),
  it: () => import("./it"),
  pt: () => import("./pt"),
  nl: () => import("./nl"),
};
const cache: Partial<Record<Lang, Dict>> = {};

export function registerDict(lang: Lang, dict: Dict) {
  cache[lang] = dict;
}

export async function loadDict(lang: Lang) {
  if (!cache[lang]) cache[lang] = (await LOADERS[lang]()).default;
  return cache[lang]!;
}

export function isLang(v: unknown): v is Lang {
  return typeof v === "string" && LANGS.some((l) => l.code === v);
}

export function splitPath(fullPath: string): { lang: Lang; rest: string } {
  const m = fullPath.match(/^\/([a-z]{2})(\/.*)?$/);
  if (m && isLang(m[1]) && m[1] !== "fr") return { lang: m[1], rest: m[2] || "/" };
  return { lang: "fr", rest: fullPath || "/" };
}

export function langBase(lang: Lang) {
  return lang === "fr" ? "" : `/${lang}`;
}

export function localizedPath(lang: Lang, rest: string) {
  const base = langBase(lang);
  if (rest === "/" || rest === "") return base || "/";
  return `${base}${rest}`;
}

/* Ce qu'Enzo a changé depuis la gestion. */
export interface Content {
  prices: number[] | null;
  note: { text: string; until: string | null } | null;
  texts: Record<string, [string, string]>;
}
type Shown = Pick<Content, "prices" | "texts"> & { note?: string | null };
declare const __LIVE__: Shown | null;
/* pris à la publication : la page arrive déjà juste, et Google la lit ainsi */
export const BAKED = __LIVE__;
setPrices(BAKED?.prices ?? null);
export const baked = (lang: Lang, dict: Dict): Dict => live(dict, BAKED, lang);

interface I18nApi {
  lang: Lang;
  t: Dict;
  note: string | null;
  /* les prix du jour dans un texte rangé ailleurs que dans le dictionnaire */
  priced: <T>(x: T) => T;
}

const I18nCtx = createContext<I18nApi | null>(null);

export function I18nProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const [now, setNow] = useState<Shown | null>(BAKED);
  useEffect(() => {
    siteState().then((s) => {
      if (s.content === undefined || JSON.stringify(s.content) === JSON.stringify(BAKED)) return;
      setPrices(s.content?.prices ?? null);
      setNow(s.content);
    });
  }, []);
  const value = useMemo<I18nApi>(() => {
    const only = now && { prices: now.prices, texts: {} };
    return { lang, t: live((cache[lang] ?? cache.fr)!, now, lang), note: (lang === "fr" && now?.note) || null, priced: (x) => (typeof x === "string" ? (rate(x, now?.prices ?? undefined) as typeof x) : live(x, only, lang)) };
  }, [lang, now]);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem("enzo-dev-lang", lang);
    } catch {
    }
  }, [lang]);

  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nCtx);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
