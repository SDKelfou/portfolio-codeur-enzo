import crypto from "node:crypto";
import { config } from "../server/config.js";
import { TERMS_VALIDATED } from "../server/terms.js";
import { sql, tx } from "../server/db.js";
import { Refus, body, ip, isKey, isMail, json, limit, line, route, same, sameOrigin, text } from "../server/http.js";
import { eur, flush, mailReady, orderRef, queue, siteLink } from "../server/mails.js";
import { createQuote, refreshAll } from "../server/orders.js";

/* Gestion : réservée à Enzo, protégée par ADMIN_PASSWORD. */
const COOKIE = "__Host-gestion";
const HOURS = 12;
const validatedTexts = TERMS_VALIDATED;
const strong = () => config().admin.length >= 14;
const seal = (until) => crypto.createHmac("sha256", `gestion:${config().admin}`).update(String(until)).digest("hex");
const cookie = (v, age) => ({ "Set-Cookie": `${COOKIE}=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict` });

function guard(request) {
  const c = config();
  if (!c.db || !strong()) throw new Refus(503, "not_ready");
  const v = (request.headers.get("cookie") || "").split(/;\s*/).find((x) => x.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) || "";
  const [until, mark] = v.split(".");
  if (!/^\d+$/.test(until || "") || Number(until) < Date.now() || !same(mark || "", seal(until))) throw new Refus(401, "login");
}

export const GET = route("gestion", async (request) => {
  guard(request);
  const c = config();
  await refreshAll();
  await flush();
  const [orders, quotes, leads, withdrawals, late] = await Promise.all([
    sql("select * from orders where status <> 'expired' and not (status = 'pending' and created_at < now() - interval '1 day') order by created_at desc limit 100"),
    sql(`select q.*, q.valid_until < (now() at time zone 'Europe/Paris')::date as late,
         exists (select 1 from orders o where o.quote_id = q.id and o.status in ('paid','refunded')) as paid
         from quotes q order by created_at desc limit 100`),
    sql("select * from leads order by (status = 'new') desc, created_at desc limit 100"),
    sql("select * from withdrawals order by (done_at is null) desc, created_at desc limit 50"),
    sql("select count(*)::int as n from mails where sent_at is null"),
  ]);
  return json({
    orders: orders.map((o) => ({ id: o.id, ref: orderRef(o.number), label: o.label, amount: o.amount / 100, refunded: o.refunded / 100, status: o.status, care: o.care, name: o.customer_name, email: o.customer_email, phone: o.customer_phone, flag: o.flag, test: !o.live, at: o.paid_at || o.created_at })),
    quotes: quotes.map((d) => ({ id: d.id, code: d.code, title: d.title, client: d.client_name, amount: d.amount / 100, until: d.valid_until.toLocaleDateString("sv-SE"), state: d.paid ? "paid" : d.cancelled_at ? "cancelled" : d.late ? "late" : "open", test: !d.live })),
    leads: leads.map(({ attempt_key: _k, ...l }) => l),
    withdrawals: withdrawals.map(({ attempt_key: _k, ...w }) => w),
    mailsWaiting: late[0].n,
    setup: { stripe: c.live ? "live" : c.test ? "test" : "none", webhook: Boolean(c.hook), pay: c.pay, prod: c.prod, opened: c.opened, legal: validatedTexts, mail: mailReady(), cron: Boolean(c.cron) },
  });
});

export const POST = route("gestion", async (request) => {
  sameOrigin(request);
  const i = await body(request);
  if (i.do === "login") {
    if (!config().db || !strong()) throw new Refus(503, "not_ready");
    await limit(ip(request), "gestion", 6, 15);
    if (!same(typeof i.password === "string" ? i.password : "", config().admin)) throw new Refus(401, "login");
    const until = Date.now() + HOURS * 3600000;
    return json({ ok: true }, 200, cookie(`${until}.${seal(until)}`, HOURS * 3600));
  }
  if (i.do === "logout") return json({ ok: true }, 200, cookie("", 0));
  guard(request);
  if (i.do === "quote") {
    const email = line(i.clientEmail, 160);
    if (email && !isMail(email)) throw new Refus(400, "email");
    const d = await createQuote({ title: line(i.title, 120), detail: text(i.detail, 1500), clientName: line(i.clientName, 80), clientEmail: email, amount: i.amount, days: Number(i.days) });
    const link = siteLink(`/paiement?devis=${d.code}`);
    if (email && i.send === true) {
      await tx((q) =>
        queue(q, {
          key: `quote-client-${d.id}`,
          to: email,
          replyTo: config().owner,
          subject: `Votre devis ${d.code}`,
          body: `Bonjour${d.client_name ? ` ${d.client_name}` : ""},\n\nVoici votre devis : ${d.title}\n${d.detail ? `\n${d.detail}\n` : ""}\nÀ régler : ${eur(d.amount, true)}\nValable jusqu'au ${d.valid_until.toLocaleDateString("fr-FR")}\n\nLe consulter et le régler : ${link}\n\nEnzo\n${config().owner}`,
        })
      );
      await flush();
    }
    return json({ code: d.code, link });
  }
  if (!isKey(i.id)) throw new Refus(400, "invalid");
  if (i.do === "quote.cancel") await sql("update quotes set cancelled_at = coalesce(cancelled_at, now()) where id = $1", [i.id]);
  else if (i.do === "lead" && ["new", "answered", "closed"].includes(i.status)) await sql("update leads set status = $2 where id = $1", [i.id, i.status]);
  else if (i.do === "lead.delete") await sql("delete from leads where id = $1", [i.id]);
  else if (i.do === "withdraw.done") await sql("update withdrawals set done_at = coalesce(done_at, now()) where id = $1", [i.id]);
  else throw new Refus(400, "invalid");
  return json({ ok: true });
});
