import crypto from "node:crypto";
import { config } from "./config.js";
import { sql } from "./db.js";
import { Refus } from "./http.js";

/* Accès à la gestion : un cookie, dont la base ne garde qu'une empreinte. */
const COOKIE = "__Host-gestion";
export const HOURS = 12;
export const strong = () => config().admin.length >= 14;
export const cookie = (v, age) => ({ "Set-Cookie": `${COOKIE}=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict` });
export const token = (request) => (request.headers.get("cookie") || "").split(/;\s*/).find((x) => x.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) || "";
/* Changer le mot de passe ferme toutes les sessions. */
export const mark = (t) => crypto.createHmac("sha256", `gestion:${config().admin}`).update(t).digest("hex");

/* Dit ce qui manque, sans jamais rien montrer de la valeur. */
export function ready() {
  const c = config();
  if (!c.db) throw new Refus(503, c.admin ? "need_base" : "need_all");
  if (!/^postgres(ql)?:\/\//.test(c.db)) throw new Refus(503, "bad_base");
  if (!strong()) throw new Refus(503, c.admin ? "short_pass" : "need_pass");
}

export async function guard(request) {
  ready();
  const t = token(request);
  try {
    await sql("select 1");
  } catch (e) {
    console.error("base", e?.code || e?.message);
    throw new Refus(502, "base_down");
  }
  if (!/^[\w-]{43}$/.test(t)) throw new Refus(401, "login");
  const [s] = await sql("select mark from sessions where mark = $1 and expires_at > now()", [mark(t)]);
  if (!s) throw new Refus(401, "login");
}
