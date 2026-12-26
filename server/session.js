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

export async function guard(request) {
  if (!config().db || !strong()) throw new Refus(503, "not_ready");
  const t = token(request);
  if (!/^[\w-]{43}$/.test(t)) throw new Refus(401, "login");
  const [s] = await sql("select mark from sessions where mark = $1 and expires_at > now()", [mark(t)]);
  if (!s) throw new Refus(401, "login");
}
