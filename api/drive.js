import { config } from "../server/config.js";
import { DRIVE, clean, cleanUrl } from "../server/brief/catalog.js";
import { sql } from "../server/db.js";
import { openPass } from "../server/files.js";
import { Refus, body, ip, json, limit, route, sameOrigin, text } from "../server/http.js";
import { ring } from "../server/push.js";

/* Le client donne le lien du dossier où il a réuni ses fichiers. Rien n'est lu ni téléchargé ici. */
export const POST = route("dossier", async (request) => {
  if (!config().leads) throw new Refus(503, "not_ready");
  sameOrigin(request);
  const i = await body(request);
  if (i.site) return json({ ok: true });
  const url = cleanUrl(i.url, DRIVE);
  if (!url) throw new Refus(400, "link");
  await limit(ip(request), "dossier", 12, 30);
  const lead = openPass(i.pass, "dossier:");
  const v = { url, assets: clean({ assets: i.assets }).assets ?? [], note: text(i.note, 2000), at: new Date().toISOString() };
  const [l] = await sql("update leads set drive = $2 where id = $1 returning id", [lead, JSON.stringify(v)]);
  if (!l) throw new Refus(403, "pass");
  await ring();
  return json({ ok: true });
});
