import { config } from "../server/config.js";
import { sql } from "../server/db.js";
import { body, ip, json, limit, line, route, sameOrigin } from "../server/http.js";
import { token } from "../server/session.js";
import { countRobot, keepView } from "../server/stats.js";

/* La ville que Vercel devine, sans garder l'adresse IP. C'est approximatif, surtout sur un téléphone. */
function placeOf(request) {
  try {
    const city = line(decodeURIComponent(request.headers.get("x-vercel-ip-city") || ""), 60);
    const land = line(request.headers.get("x-vercel-ip-country") || "", 2);
    return [city, land].filter(Boolean).join(", ");
  } catch {
    return "";
  }
}

/* Sans corps : une arrivée, un simple nombre par jour. Avec : une page lue par quelqu'un qui a accepté la mesure. */
export const POST = route("visite", async (request) => {
  const c = config();
  const robot = /bot|crawl|spider|preview|headless|lighthouse|monitor|curl|python|^$/i.test(request.headers.get("user-agent") || "");
  if (!c.db) return json({ ok: true });
  /* un robot, ou Enzo connecté à sa gestion : un simple total, à part */
  if (robot || token(request)) {
    await limit(ip(request), "robot", 30, 10);
    await countRobot(robot ? request.headers.get("user-agent") || "" : null, c.prod);
    return json({ ok: true });
  }
  sameOrigin(request);
  const x = request.headers.get("content-length") === "0" || !request.body ? {} : await body(request, 12000);
  if (x.id !== undefined) {
    await limit(ip(request), "lecture", 200, 10);
    await keepView(x, c.prod, placeOf(request));
    return json({ ok: true });
  }
  await limit(ip(request), "visite", 30, 10);
  await sql("insert into visits (day, live) values ((now() at time zone 'Europe/Paris')::date, $1) on conflict (day, live) do update set n = visits.n + 1", [c.prod]);
  /* les empreintes contre les abus et les vieilles lectures s'effacent même sans la vérification quotidienne */
  if (Math.random() < 0.05) {
    await sql("delete from hits where at < now() - interval '2 days'");
    await sql("delete from views where at < now() - interval '25 months'");
  }
  return json({ ok: true });
});
