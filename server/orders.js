import crypto from "node:crypto";
import { MAX, MIN, OFFERS, TERMS_VERSION, config, pagePath } from "./config.js";
import { sql, tx } from "./db.js";
import { Refus } from "./http.js";
import { ensureHook, stripe } from "./stripe.js";
import { clientLabel } from "./words.js";
import { moveTalk } from "./client.js";
import { depositFor } from "./live.js";
import { contentSet } from "./site.js";
import { alertMail, orderRef, paidMails, refundMails } from "./mails.js";

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const newCode = (letter = "D") => `${letter}-${Array.from({ length: 10 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join("").replace(/(.{5})/, "$1-")}`;
export const cleanCode = (v) => {
  const c = String(v ?? "").toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/^D/, "");
  return c.length === 10 ? `D-${c.slice(0, 5)}-${c.slice(5)}` : "";
};

/* Un devis n'existe que s'il a été créé dans la gestion. Le montant vient d'ici, jamais du navigateur. */
export async function findQuote(code, q = sql, lock = "") {
  const c = cleanCode(code);
  if (!c) throw new Refus(404, "quote_unknown");
  const [d] = await q(`select *, valid_until < (now() at time zone 'Europe/Paris')::date as late from quotes where code = $1 and live = $2 ${lock}`, [c, config().live]);
  if (!d) throw new Refus(404, "quote_unknown");
  const [o] = await q("select id, status from orders where quote_id = $1 and status in ('pending','processing','paid','refunded')", [d.id]);
  const state = o && ["paid", "refunded", "processing"].includes(o.status) ? "paid" : d.cancelled_at || d.late ? "closed" : "open";
  return { ...d, state, order: o };
}

export async function createQuote({ title, detail, clientName, clientEmail, amount, days, leadId = null, orderId = null, lang = "fr" }, q = sql) {
  const cents = Math.round(Number(amount) * 100);
  if (title.length < 3 || !(cents >= MIN && cents <= MAX) || !(Number.isInteger(days) && days >= 1 && days <= 90)) throw new Refus(400, "invalid");
  const [d] = await q(
    `insert into quotes (code, title, detail, client_name, client_email, amount, valid_until, live, lead_id, lang, order_id)
     values ($1,$2,$3,$4,$5,$6,(now() at time zone 'Europe/Paris')::date + $7::int,$8,$9,$10,$11) returning *`,
    [newCode(), title, detail, clientName, clientEmail, cents, days, config().live, leadId, lang, orderId]
  );
  return d;
}

/* Virement, espèces, chèque : Enzo confirme lui-même avoir été payé, et le suivi du client s'ouvre. */
export async function paidByHand(id) {
  return tx(async (q) => {
    const [d] = await q("select * from quotes where id = $1 and cancelled_at is null and live = $2 for update", [id, config().live]);
    if (!d) throw new Refus(404, "unknown");
    if (!d.client_email) throw new Refus(400, "email");
    /* une page de paiement est peut-être ouverte chez le client : il ne doit pas payer deux fois */
    const [o] = await q("select status from orders where quote_id = $1 and status in ('pending','processing','paid','refunded')", [id]);
    if (o) throw new Refus(409, "busy");
    const first = !d.order_id;
    const [p] = await q(
      `insert into orders (live, kind, quote_id, label, amount, care, lang, terms_version, status, paid_at, customer_name, customer_email, stage, lead_id, client_id)
       values ($1,'quote',$2,$3,$4,false,$5,'hors ligne','paid',now(),$6,$7,$8,$9,(select client_id from orders where id = $10)) returning *`,
      [d.live, d.id, `Devis ${d.code} : ${d.title}`.slice(0, 200), d.amount, d.lang, d.client_name || null, d.client_email.toLowerCase(), first ? "learn" : null, first ? d.lead_id : null, d.order_id]
    );
    if (first && d.lead_id) await q("update leads set status = 'won' where id = $1", [d.lead_id]);
    if (first) await moveTalk(q, d.lead_id, p.id);
    if (!first) await q("insert into steps (order_id, by, stage) values ($1, 'me', 'balance')", [d.order_id]);
    return p;
  });
}

function wanted(input, quote, prices) {
  if (quote) return { kind: "quote", offer: null, quote_id: quote.id, label: `Devis ${quote.code} : ${quote.title}`.slice(0, 200), amount: quote.amount, care: false };
  const o = OFFERS[input.offer];
  const total = prices ? prices[input.offer] : o.total / 100;
  return { kind: "offer", offer: input.offer, quote_id: null, label: `${o.name}, acompte`, amount: depositFor(total) * 100, total: total * 100, care: input.care === true };
}

const drop = (id, status, q = sql) => q("update orders set status = $2, attempt_key = null, updated_at = now() where id = $1 and status = 'pending'", [id, status]);

/* Reprend la commande en cours plutôt que d'en créer une deuxième. */
async function reuse(o, w) {
  if (o.status === "paid" || o.status === "processing" || o.status === "refunded") return { order: o.id, paid: true };
  if (o.status !== "pending") return null;
  if (!o.session_id) return { resume: o };
  const s = await stripe(`checkout/sessions/${o.session_id}`);
  if (s.status === "complete") {
    await settle(s);
    return { order: o.id, paid: true };
  }
  const match = o.kind === w.kind && o.offer === w.offer && o.quote_id === w.quote_id && o.care === w.care && o.amount === w.amount;
  if (s.status === "open" && match) return { order: o.id, url: s.url };
  if (s.status === "open") {
    /* choix changé : l'ancienne page de paiement est fermée avant d'en ouvrir une autre */
    try {
      await stripe(`checkout/sessions/${o.session_id}/expire`, {});
    } catch {
      const again = await stripe(`checkout/sessions/${o.session_id}`);
      if (again.status === "complete") {
        await settle(again);
        return { order: o.id, paid: true };
      }
      if (again.status === "open") throw new Error("session_ouverte");
    }
  }
  await drop(o.id, "expired");
  return null;
}

export async function checkout(input, { key, lang, origin, who = null }) {
  const isOffer = input.kind === "offer" && Number.isInteger(input.offer) && Object.hasOwn(OFFERS, input.offer);
  if (!isOffer && input.kind !== "quote") throw new Refus(400, "invalid");
  if (input.terms !== true) throw new Refus(400, "terms");

  const prices = isOffer ? (await contentSet())?.prices : null;
  for (let i = 0; i < 3; i++) {
    const found = await tx(async (q) => {
      const quote = isOffer ? null : await findQuote(input.code, q, "for update");
      if (quote?.state === "closed") throw new Refus(410, "quote_closed");
      const w = wanted(input, quote, prices);
      const [prev] = await q("select * from orders where attempt_key = $1 or ($2::uuid is not null and id = $2) order by ($2::uuid is not null and id = $2) desc limit 1", [key, quote?.order?.id ?? null]);
      if (prev) {
        /* un devis ouvert sur l'ordinateur puis payé au téléphone : le suivi s'ouvre là où on paie */
        if (who) await q("update orders set buyer = $2, client_id = $3 where id = $1 and status = 'pending'", [prev.id, who.mark, who.client]);
        return { prev, w };
      }
      const [o] = await q(
        `insert into orders (live, kind, offer, quote_id, label, amount, care, lang, attempt_key, terms_version, buyer, client_id, total)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) on conflict do nothing returning *`,
        [config().live, w.kind, w.offer, w.quote_id, w.label, w.amount, w.care, lang, key, TERMS_VERSION, who?.mark ?? null, who?.client ?? null, w.total ?? null]
      );
      return o ? { made: o, w } : {};
    });
    if (!found.w) continue;
    let o = found.made;
    if (!o) {
      const r = await reuse(found.prev, found.w);
      if (!r) continue;
      if (!r.resume) return r;
      o = r.resume;
    }
    return openSession(o, origin);
  }
  throw new Error("commande_occupee");
}

async function openSession(o, origin) {
  const page = `${origin}${pagePath(o.lang, "/paiement")}`;
  const back = o.kind === "offer" ? `formule=${o.offer}${o.care ? "&option=1" : ""}` : `devis=${o.label.slice(6, 19)}`;
  const params = {
    mode: "payment",
    locale: o.lang,
    client_reference_id: o.id,
    success_url: `${page}?commande=${o.id}`,
    cancel_url: `${page}?${back}`,
    expires_at: String(Math.floor(new Date(o.created_at).getTime() / 1000) + 2 * 3600),
    "payment_method_types[0]": "card",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "eur",
    "line_items[0][price_data][unit_amount]": String(o.amount),
    "line_items[0][price_data][product_data][name]": clientLabel(o),
    "phone_number_collection[enabled]": "true",
    billing_address_collection: "required",
    "metadata[commande]": o.id,
    "metadata[numero]": orderRef(o.number),
    "metadata[cgv]": o.terms_version,
    "payment_intent_data[description]": `${orderRef(o.number)} ${o.label}`,
    "payment_intent_data[metadata][commande]": o.id,
  };
  let s;
  try {
    /* l'abonnement aux avis ne bloque jamais un paiement : la page de retour et l'entretien quotidien rattrapent */
    [s] = await Promise.all([stripe("checkout/sessions", params, `commande-${o.id}`), ensureHook().catch((e) => console.error("webhook", e.message))]);
  } catch (e) {
    /* deux clics au même instant : le premier s'en occupe */
    if (e.stripe !== 409) await drop(o.id, "failed");
    throw e;
  }
  await sql("update orders set session_id = $2, session_url = $3, updated_at = now() where id = $1", [o.id, s.id, s.url]);
  return { order: o.id, url: s.url };
}

/* Enregistre l'état réel d'un paiement. Peut être appelé dix fois sans rien changer de plus. */
export async function settle(s, run) {
  const work = async (q) => {
    const id = s.metadata?.commande;
    if (!/^[0-9a-f-]{36}$/.test(id || "")) return null;
    const [o] = await q("select * from orders where id = $1 for update", [id]);
    if (!o || o.live !== Boolean(s.livemode)) return null;
    const who = s.customer_details || {};
    const [k] = await q(
      `update orders set customer_name = coalesce($2, customer_name), customer_email = coalesce($3, customer_email), customer_phone = coalesce($4, customer_phone),
       payment_intent = coalesce($5, payment_intent), session_id = coalesce(session_id, $6), updated_at = now() where id = $1 returning *`,
      [id, who.name || null, who.email || null, who.phone || null, typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id || null, s.id]
    );
    const waiting = ["pending", "processing", "failed", "expired"].includes(o.status);
    if (s.payment_status === "paid" && waiting) {
      if (s.amount_total !== o.amount || s.currency !== "eur") {
        await q("update orders set status = 'processing', flag = 'montant différent' where id = $1", [id]);
        await alertMail(q, `amount-${id}`, `À vérifier : ${orderRef(o.number)}`, `Le montant payé (${s.amount_total / 100} ${s.currency}) ne correspond pas à la commande (${o.amount / 100} eur). Ouvrez Stripe avant de commencer.`);
        return id;
      }
      const [twin] = k.customer_email
        ? await q("select number from orders where id <> $1 and live = $2 and status = 'paid' and kind = 'offer' and $3 = 'offer' and offer = $4 and lower(customer_email) = lower($5) and paid_at > now() - interval '7 days' limit 1", [id, o.live, o.kind, o.offer, k.customer_email])
        : [];
      const [p] = await q("update orders set status = 'paid', paid_at = now(), flag = coalesce(flag, $2) where id = $1 returning *", [id, twin ? `doublon possible de ${orderRef(twin.number)}` : null]);
      const [d] = o.quote_id ? await q("select lead_id, order_id from quotes where id = $1", [o.quote_id]) : [];
      if (d?.lead_id) await q("update leads set status = 'won' where id = $1", [d.lead_id]);
      if (d?.order_id) {
        /* solde : il rejoint le suivi du site, il n'en ouvre pas un autre */
        await q("update orders set client_id = coalesce((select client_id from orders where id = $2), client_id) where id = $1", [id, d.order_id]);
        await q("insert into steps (order_id, by, stage) values ($1, 'client', 'balance')", [d.order_id]);
      } else {
        await q("update orders set stage = 'learn', lead_id = $2 where id = $1", [id, d?.lead_id ?? null]);
        await moveTalk(q, d?.lead_id, id);
        p.stage = "learn";
      }
      await paidMails(q, p);
    } else if (s.payment_status !== "paid" && s.status === "complete" && o.status === "pending") {
      await q("update orders set status = 'processing' where id = $1", [id]);
    } else if (s.status === "expired" && o.status === "pending") {
      await q("update orders set status = 'expired', attempt_key = null where id = $1", [id]);
    }
    return id;
  };
  return run ? work(run) : tx(work);
}

export async function onEvent(event) {
  return tx(async (q) => {
    const [fresh] = await q("insert into stripe_events (id, type) values ($1,$2) on conflict do nothing returning id", [event.id, event.type]);
    if (!fresh) return "déjà vu";
    const x = event.data?.object || {};
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
      case "checkout.session.expired":
        await settle(x, q);
        break;
      case "checkout.session.async_payment_failed":
        await q("update orders set status = 'failed', attempt_key = null, updated_at = now() where id::text = $1 and status in ('pending','processing')", [x.metadata?.commande || ""]);
        break;
      case "charge.refunded": {
        const [o] = await q(
          `update orders set refunded = greatest(refunded, $3), status = case when $3 >= amount then 'refunded' else status end, updated_at = now()
           where (payment_intent = $1 or id::text = $2) and live = $4 and refunded < $3 returning *`,
          [x.payment_intent || "", x.metadata?.commande || "", Math.min(x.amount_refunded || 0, 2147483647), Boolean(x.livemode)]
        );
        if (o) await refundMails(q, o);
        break;
      }
      case "charge.dispute.created": {
        const [o] = await q("update orders set flag = 'litige bancaire', updated_at = now() where payment_intent = $1 returning *", [x.payment_intent || ""]);
        if (o) await alertMail(q, `dispute-${x.id}`, `Litige bancaire : ${orderRef(o.number)}`, "Un client conteste ce paiement auprès de sa banque. Répondez dans Stripe avant la date limite.");
        break;
      }
    }
    return "ok";
  });
}

/* Filet de sécurité : si l'avis de Stripe s'est perdu, on lui demande directement. */
export async function refresh(o) {
  if (!["pending", "processing"].includes(o.status) || !o.session_id || o.live !== config().live || !config().allowed) return o;
  await settle(await stripe(`checkout/sessions/${o.session_id}`));
  return (await sql("select * from orders where id = $1", [o.id]))[0];
}

export async function refreshAll(max = 20) {
  const wait = await sql("select * from orders where status in ('pending','processing') and session_id is not null and live = $1 and created_at < now() - interval '2 minutes' order by created_at desc limit $2", [config().live, max]);
  await Promise.all(wait.map((o) => refresh(o).catch((e) => console.error("verif", e.message))));
  return wait.length;
}
