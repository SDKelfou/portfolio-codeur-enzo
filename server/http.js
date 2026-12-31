import crypto from "node:crypto";
import { sql } from "./db.js";
import { config } from "./config.js";

export class Refus extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}

export const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });

/* Erreurs : un code court au visiteur, jamais le détail technique. */
export const route = (name, work) => async (request) => {
  try {
    return await work(request);
  } catch (e) {
    if (e instanceof Refus) return json({ error: e.message }, e.status);
    console.error(name, e?.code || e?.message || "erreur");
    return json({ error: "server" }, 502);
  }
};

export function sameOrigin(request) {
  const o = request.headers.get("origin");
  let host = "";
  try {
    host = new URL(o).host;
  } catch {
    /* origine absente ou illisible */
  }
  if (!host || host !== request.headers.get("host")) throw new Refus(403, "origin");
}

export async function body(request, max = 12000, blank = false) {
  const raw = await request.text();
  if (blank && !raw) return {};
  if (raw.length > max) throw new Refus(413, "too_big");
  try {
    const v = JSON.parse(raw);
    if (v && typeof v === "object" && !Array.isArray(v)) return v;
  } catch {
    /* refusé juste après */
  }
  throw new Refus(400, "invalid");
}

/* Au plus `max` essais par période. L'adresse IP est transformée, jamais gardée en clair. */
export async function limit(who, name, max, minutes, q = sql) {
  const salt = config().admin || config().key || config().db;
  const key = `${name}:${crypto.createHmac("sha256", salt).update(who).digest("hex").slice(0, 24)}`;
  const slot = Math.floor(Date.now() / (minutes * 60000));
  const [r] = await q("insert into hits (key, slot) values ($1,$2) on conflict (key, slot) do update set n = hits.n + 1 returning n", [key, slot]);
  if (r.n > max) throw new Refus(429, "slow_down");
}

export const ip = (request) => request.headers.get("x-real-ip") || "local";

/* Une ligne de texte propre, sans caractères invisibles. */
export const line = (v, max) => (typeof v === "string" ? v.replace(/[\p{Cc}\p{Cf}]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");
export const text = (v, max) => (typeof v === "string" ? v.replace(/\r\n?/g, "\n").replace(/[^\P{C}\n]/gu, "").trim().slice(0, max) : "");
export const isMail = (v) => v.length <= 160 && /^[^\s@<>"',;:]+@[^\s@<>"',;:]+\.[a-z]{2,24}$/i.test(v);
export const isPhone = (v) => /^\+?[\d .()-]{8,20}$/.test(v) && v.replace(/\D/g, "").length >= 8;
export const isKey = (v) => typeof v === "string" && /^[0-9a-f-]{36}$/.test(v);

export function same(a, b) {
  const h = (x) => crypto.createHash("sha256").update(String(x)).digest();
  return crypto.timingSafeEqual(h(a), h(b));
}
