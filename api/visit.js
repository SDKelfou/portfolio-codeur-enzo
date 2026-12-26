import { config } from "../server/config.js";
import { sql } from "../server/db.js";
import { ip, json, limit, route, sameOrigin } from "../server/http.js";
import { token } from "../server/session.js";

/* Compte les arrivées sur le site, jour par jour. Un nombre, rien d'autre : ni page, ni appareil, ni adresse. */
export const POST = route("visite", async (request) => {
  const c = config();
  const robot = /bot|crawl|spider|preview|headless|lighthouse|monitor|curl|python|^$/i.test(request.headers.get("user-agent") || "");
  /* sans base, un robot, ou Enzo connecté à sa gestion : rien à compter */
  if (!c.db || robot || token(request)) return json({ ok: true });
  sameOrigin(request);
  await limit(ip(request), "visite", 30, 10);
  await sql("insert into visits (day, live) values ((now() at time zone 'Europe/Paris')::date, $1) on conflict (day, live) do update set n = visits.n + 1", [c.prod]);
  /* les empreintes contre les abus s'effacent même sans la vérification quotidienne */
  if (Math.random() < 0.05) await sql("delete from hits where at < now() - interval '2 days'");
  return json({ ok: true });
});
