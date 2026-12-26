import { config } from "../server/config.js";
import { sql } from "../server/db.js";
import { Refus, ip, isKey, json, limit, route } from "../server/http.js";
import { flush, orderRef } from "../server/mails.js";
import { refresh } from "../server/orders.js";

/* État d'une commande pour la page de confirmation : aucune donnée personnelle. */
export const GET = route("suivi", async (request) => {
  if (!config().leads) throw new Refus(503, "not_ready");
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!isKey(id)) throw new Refus(404, "unknown");
  await limit(ip(request), "suivi", 60, 10);
  const [found] = await sql("select * from orders where id = $1", [id]);
  if (!found) throw new Refus(404, "unknown");
  const o = await refresh(found).catch(() => found);
  if (o.status !== found.status) await flush();
  return json({ status: o.status, ref: orderRef(o.number), amount: o.amount / 100, label: o.label, test: !o.live });
});
