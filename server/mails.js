import { config, pagePath } from "./config.js";
import { siteLink } from "./link.js";
import { sql } from "./db.js";
import { clientLabel, clientMail, dateIn, eur } from "./words.js";

/* File d'attente : l'e-mail est enregistré avec la commande, puis envoyé. S'il échoue, il repart plus tard. */
export async function queue(q, { key, to, replyTo = null, subject, body }) {
  const c = config();
  const mark = c.prod ? "" : "[TEST] ";
  await q("insert into mails (key, recipient, reply_to, subject, body) values ($1,$2,$3,$4,$5) on conflict (key) do nothing", [key, to, replyTo, mark + subject, body]);
}

export const mailReady = () => Boolean(config().mailKey && config().mailFrom);

export async function flush(max = 6) {
  if (!mailReady()) return 0;
  const c = config();
  let sent = 0;
  try {
    const due = await sql(
      `update mails set tries = tries + 1, next_at = now() + interval '5 minutes' * (tries + 1)
       where id in (select id from mails where sent_at is null and next_at <= now() and tries < 12 order by created_at limit $1 for update skip locked)
       returning *`,
      [max]
    );
    await Promise.all(
      due.map(async (m) => {
        try {
          const r = await fetch(`${c.mailApi}/emails`, {
            method: "POST",
            headers: { Authorization: `Bearer ${c.mailKey}`, "Content-Type": "application/json", "Idempotency-Key": m.key },
            body: JSON.stringify({ from: c.mailFrom, to: [m.recipient], subject: m.subject, text: m.body, ...(m.reply_to ? { reply_to: m.reply_to } : {}) }),
            signal: AbortSignal.timeout(5000),
          });
          if (!r.ok) throw new Error(`http_${r.status}`);
          await sql("update mails set sent_at = now(), error = null where id = $1", [m.id]);
          sent++;
        } catch (e) {
          await sql("update mails set error = $2 where id = $1", [m.id, String(e.message).slice(0, 80)]);
        }
      })
    );
  } catch (e) {
    /* un e-mail en panne ne doit jamais faire échouer une commande */
    console.error("mails", e?.code || e?.message);
  }
  return sent;
}

export const orderRef = (n) => `C-${String(n).padStart(5, "0")}`;

export async function paidMails(q, o) {
  const c = config();
  const ref = orderRef(o.number);
  if (o.customer_email)
    await queue(q, {
      key: `paid-client-${o.id}`,
      to: o.customer_email,
      replyTo: c.owner,
      ...clientMail("paid", o.lang, { ref, amount: eur(o.amount, o.lang), label: clientLabel(o), date: dateIn(o.paid_at, o.lang), track: siteLink(pagePath(o.lang, "/suivi")) }),
    });
  await queue(q, {
    key: `paid-owner-${o.id}`,
    to: c.owner,
    replyTo: o.customer_email,
    subject: `Payé : ${eur(o.amount)}, ${ref}`,
    body: `${o.flag ? `À VÉRIFIER : ${o.flag}\n\n` : ""}Commande ${ref}\n${o.label}\n${eur(o.amount)}\nHébergement et domaine souhaités : ${o.care ? "oui" : "non"}\n\nClient : ${o.customer_name || "?"}\nE-mail : ${o.customer_email || "?"}\nTéléphone : ${o.customer_phone || "?"}\nLangue : ${o.lang}\n\nÀ faire : lui écrire sous 48 h, puis faire avancer son suivi dans la gestion, onglet Commandes.`,
  });
}

export async function refundMails(q, o) {
  if (o.customer_email)
    await queue(q, {
      key: `refund-client-${o.id}-${o.refunded}`,
      to: o.customer_email,
      replyTo: config().owner,
      ...clientMail("refund", o.lang, { ref: orderRef(o.number), amount: eur(o.refunded, o.lang) }),
    });
}

export async function alertMail(q, key, subject, body) {
  await queue(q, { key, to: config().owner, subject, body });
}
