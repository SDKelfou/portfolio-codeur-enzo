import { START } from "./brief/catalog.js";

/* Ce qu'Enzo change sur son site depuis la gestion : prix, annonce, phrases. Sans dépendance : le site, la gestion et le serveur s'en servent. */

/* Essentiel, direction artistique, boutique, application, hébergement par mois. Le code et les textes sont écrits avec ces prix. */
export const BASE = [799, 990, 2490, 4900, 30];
const FROM = [1, 1, 1, 1, 1];
const TO = [20000, 20000, 50000, 100000, 500];
export const TEXT_MAX = 80;
export const NOTE_MAX = 110;

export const depositFor = (n) => Math.round((n * 0.3) / 10) * 10;
const table = (prices) => new Map([...BASE.map((n, i) => [n, prices[i]]), ...[0, 1].map((i) => [depositFor(BASE[i]), depositFor(prices[i])])]);

let now = BASE;
export const pricesNow = () => now;
/* une seule liste pour tout le code : elle change sur place */
export function setPrices(prices) {
  now = prices ?? BASE;
  now.slice(0, 4).forEach((n, i) => (START[i] = n));
}

const swap = (text, map) =>
  text.replace(/(€\s?)?(\d{1,3}(?:[\u00a0\u202f .,]\d{3})+(?!\d)|\d+)(\s?€)?/g, (all, a, n, b) => {
    if (!a && !b) return all;
    const to = map.get(Number(n.replace(/\D/g, "")));
    if (to === undefined) return all;
    const cut = n.match(/\D/)?.[0] ?? (a ? "," : "\u00a0");
    return `${a ?? ""}${String(to).replace(/\B(?=(\d{3})+$)/g, cut)}${b ?? ""}`;
  });
export const rate = (text, prices = now) => (prices === BASE ? text : swap(text, table(prices)));
/* une phrase écrite avec les prix du jour se garde avec ceux du code : elle suivra le prochain changement */
export const unrate = (text, prices) => (prices ? swap(text, new Map([...table(prices)].map(([a, b]) => [b, a]))) : text);

const walk = (x, f, at = "") => (typeof x === "string" ? f(x, at) : Array.isArray(x) ? x.map((v, i) => walk(v, f, `${at}.${i}`)) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, walk(v, f, at ? `${at}.${k}` : k)])) : x);
/* Une phrase changée ne s'applique que si l'originale n'a pas bougé dans le code depuis. */
export function live(dict, content, lang) {
  const texts = (lang === "fr" && content?.texts) || {};
  const prices = content?.prices ?? BASE;
  if (prices === BASE && !Object.keys(texts).length) return dict;
  return walk(dict, (s, at) => rate(Object.hasOwn(texts, at) && texts[at][0] === s ? texts[at][1] : s, prices));
}

/* Les phrases qu'on peut changer : ni les textes légaux, ni le paiement, ni l'accord sur la mesure. */
const LOCKED = /^(meta|pages|skip|viewer|withdraw|pay|cookies|legalPage)\b|^formula\.items\.\d+\.(title|desc)$|^nav\.homeLabel$/;
export function phrases(dict) {
  const out = [];
  walk(dict, (s, at) => (!LOCKED.test(at) && /\p{L}{2}/u.test(s) && out.push([at, s]), s));
  return out;
}
const holes = (s) => (s.match(/\{\w+\}|\n/g) ?? []).sort().join();
export const roomFor = (was) => Math.max(Math.round(was.length * 1.25), was.length + 8);

/* Applique un changement, ou renvoie null s'il ne tient pas. */
export function change(old, x, today) {
  const c = { prices: old?.prices ?? null, note: old?.note ?? null, texts: { ...old?.texts } };
  if (x.prices !== undefined) {
    if (x.prices !== null && !(Array.isArray(x.prices) && x.prices.length === 5 && x.prices.every((n, i) => Number.isInteger(n) && n >= FROM[i] && n <= TO[i]) && x.prices[0] <= x.prices[1])) return null;
    c.prices = x.prices && String(x.prices) !== String(BASE) ? x.prices : null;
    return c;
  }
  if (x.note !== undefined) {
    const text = String(x.note?.text ?? "").replace(/\s+/g, " ").trim();
    const until = x.note?.until || null;
    if (x.note && (!text || text.length > NOTE_MAX || (until && !(/^\d{4}-\d{2}-\d{2}$/.test(until) && !Number.isNaN(Date.parse(until)) && until >= today)))) return null;
    c.note = x.note ? { text, until } : null;
    return c;
  }
  const { at, was, text } = x;
  if (typeof at !== "string" || !/^[a-zA-Z]+(\.\w+){0,7}$/.test(at) || LOCKED.test(at)) return null;
  if (text === null) {
    delete c.texts[at];
    return c;
  }
  if (typeof was !== "string" || typeof text !== "string" || was.length > 1500 || !text.trim() || text.length > roomFor(was) || holes(was) !== holes(text)) return null;
  if (text === was) delete c.texts[at];
  else Object.defineProperty(c.texts, at, { value: [was, text], enumerable: true, configurable: true, writable: true });
  return Object.keys(c.texts).length > TEXT_MAX ? null : c;
}
