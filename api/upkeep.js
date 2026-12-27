import { config } from "../server/config.js";
import { sql, tx } from "../server/db.js";
import { Refus, json, route, same } from "../server/http.js";
import { siteLink } from "../server/link.js";
import { alertMail, flush, mailReady, orderRef } from "../server/mails.js";
import { refreshAll } from "../server/orders.js";
import { ring } from "../server/push.js";

/* Une fois par jour : paiements oubliés, e-mails en retard, données trop anciennes. */
export const GET = route("entretien", async (request) => {
  const c = config();
  if (!c.cron || !same(request.headers.get("authorization") || "", `Bearer ${c.cron}`)) throw new Refus(401, "auth");
  if (!c.db) throw new Refus(503, "not_ready");
  const checked = await refreshAll(50);
  /* réponse promise sous 48 h : un rappel au bout de 24 h */
  const late = await sql("select id, code, name, contact from leads where status in ('new','study') and created_at < now() - interval '1 day' and created_at > now() - interval '10 days'");
  await tx(async (q) => {
    for (const l of late) await alertMail(q, `remind-${l.id}`, `À répondre : ${l.name}`, `La demande ${l.code} attend une réponse depuis plus de 24 h.\n${l.name}\n${l.contact}`);
  });
  /* un client en cours sans nouvelle depuis la veille : le téléphone d'Enzo sonne */
  const quiet = await sql(`select o.number from orders o where o.status = 'paid' and not o.paused and o.archived_at is null and o.stage in ('learn','sketch','build','fix','launch')
    and coalesce((select max(at) from steps s where s.order_id = o.id and s.by = 'me'), o.paid_at) < now() - interval '20 hours' order by o.number`);
  if (quiet.length) {
    await ring();
    if (mailReady()) await tx((q) => alertMail(q, `news-${new Date().toISOString().slice(0, 10)}`, `${quiet.length} client${quiet.length > 1 ? "s" : ""} à tenir au courant`, `Sans nouvelle depuis hier : ${quiet.map((o) => orderRef(o.number)).join(", ")}.\nUne photo ou une phrase suffit : ${siteLink("/gestion")}`));
  }
  const sent = await flush(20);
  await sql("delete from hits where at < now() - interval '2 days'");
  await sql("delete from views where at < now() - interval '25 months'");
  await sql("delete from stripe_events where received_at < now() - interval '90 days'");
  await sql("delete from sessions where expires_at < now()");
  await sql("delete from client_sessions where expires_at < now()");
  await sql("delete from clients c where created_at < now() - interval '3 years' and not exists (select 1 from orders o where o.client_id = c.id and o.updated_at > now() - interval '3 years') and not exists (select 1 from leads l where c.id::text = any(l.marks))");
  await sql("delete from step_files where step_id is null and created_at < now() - interval '1 day'");
  await sql("delete from bells b where not exists (select 1 from orders o where o.id = b.room and o.stage is not null) and not exists (select 1 from leads l where l.id = b.room)");
  await sql("delete from journal where at < now() - interval '1 year'");
  await sql("delete from mails where split_part(key, '-', 1) in ('lead','remind','news') and created_at < now() - interval '1 year'");
  await sql("delete from leads where created_at < now() - interval '3 years'");
  await sql("delete from withdrawals where created_at < now() - interval '5 years'");
  await sql("delete from orders where created_at < now() - interval '11 years'");
  await sql("delete from mails where sent_at < now() - interval '1 year'");
  return json({ checked, sent, quiet: quiet.length });
});
