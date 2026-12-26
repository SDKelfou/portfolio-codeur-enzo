import type fr from "../../server/brief/words-fr.js";
import type { Lang } from "../i18n";

/* Textes du configurateur : chargés seulement quand on l'ouvre. */
export type Words = typeof fr;
const LOADERS: Record<Lang, () => Promise<{ default: Words }>> = {
  fr: () => import("../../server/brief/words-fr.js"),
  en: () => import("./i18n/words-en"),
  es: () => import("./i18n/words-es"),
  de: () => import("./i18n/words-de"),
  it: () => import("./i18n/words-it"),
  pt: () => import("./i18n/words-pt"),
  nl: () => import("./i18n/words-nl"),
};
const cache: Partial<Record<Lang, Words>> = {};

export const registerWords = (lang: Lang, w: Words) => {
  cache[lang] = w;
};
export const readWords = (lang: Lang) => cache[lang]!;
export async function loadWords(lang: Lang) {
  cache[lang] ??= (await LOADERS[lang]()).default;
}
