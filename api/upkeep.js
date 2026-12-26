import { config } from "../server/config.js";
import { sql } from "../server/db.js";
import { Refus, json, route, same } from "../server/http.js";
import { flush } from "../server/mails.js";
import { refreshAll } from "../server/orders.js";

/* Une fois par jour : paiements oubliés, e-mails en retard, données trop anciennes. */
export const GET = route("entretien", async (request) => {
  const c = config();
  if (!c.cron || !same(request.headers.get("authorization") || "", `Bearer ${c.cron}`)) throw new Refus(401, "auth");
  if (!c.db) throw new Refus(503, "not_ready");
  const checked = await refreshAll(50);
  const sent = await flush(20);
  await sql("delete from hits where at < now() - interval '2 days'");
  await sql("delete from stripe_events where received_at < now() - interval '90 days'");
  await sql("delete from leads where created_at < now() - interval '3 years'");
  await sql("delete from withdrawals where created_at < now() - interval '5 years'");
  await sql("delete from orders where created_at < now() - interval '11 years'");
  await sql("delete from mails where sent_at < now() - interval '1 year'");
  return json({ checked, sent });
});
