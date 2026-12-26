import { config } from "./config.js";
import { sql } from "./db.js";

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

const eur = (cents, fr) => (fr ? `${(cents / 100).toFixed(2).replace(".", ",")} €` : `€${(cents / 100).toFixed(2)}`);
export const orderRef = (n) => `C-${String(n).padStart(5, "0")}`;

export async function paidMails(q, o) {
  const c = config();
  const ref = orderRef(o.number);
  const fr = o.lang === "fr";
  if (o.customer_email)
    await queue(q, {
      key: `paid-client-${o.id}`,
      to: o.customer_email,
      replyTo: c.owner,
      subject: fr ? `Commande ${ref} confirmée` : `Order ${ref} confirmed`,
      body: fr
        ? `Bonjour,\n\nVotre paiement de ${eur(o.amount, true)} est bien reçu.\n\nCommande : ${ref}\nObjet : ${o.label}\nDate : ${new Date(o.paid_at).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}\n\nLa suite : je vous écris sous 48 h pour préparer votre site.\n\nParticulier : vous avez 14 jours pour renoncer au contrat, sur ${siteLink("/retractation")}\nConditions de vente : ${siteLink("/cgv")}\n\nEnzo\n${c.owner}`
        : `Hello,\n\nYour payment of ${eur(o.amount, false)} has been received.\n\nOrder: ${ref}\nItem: ${o.label}\n\nNext: I will write to you within 48 hours to prepare your website.\n\nConsumers have 14 days to withdraw from the contract: ${siteLink(`/${o.lang}/retractation`)}\nTerms of sale: ${siteLink(`/${o.lang}/cgv`)}\n\nEnzo\n${c.owner}`,
    });
  await queue(q, {
    key: `paid-owner-${o.id}`,
    to: c.owner,
    replyTo: o.customer_email,
    subject: `Payé : ${eur(o.amount, true)}, ${ref}`,
    body: `${o.flag ? `À VÉRIFIER : ${o.flag}\n\n` : ""}Commande ${ref}\n${o.label}\n${eur(o.amount, true)}\nHébergement et domaine souhaités : ${o.care ? "oui" : "non"}\n\nClient : ${o.customer_name || "?"}\nE-mail : ${o.customer_email || "?"}\nTéléphone : ${o.customer_phone || "?"}\n\nÀ faire : lui écrire sous 48 h.`,
  });
}

export async function refundMails(q, o) {
  const c = config();
  const ref = orderRef(o.number);
  const fr = o.lang === "fr";
  if (o.customer_email)
    await queue(q, {
      key: `refund-client-${o.id}-${o.refunded}`,
      to: o.customer_email,
      replyTo: c.owner,
      subject: fr ? `Remboursement, commande ${ref}` : `Refund, order ${ref}`,
      body: fr
        ? `Bonjour,\n\nUn remboursement a été lancé sur votre commande ${ref}. Total remboursé : ${eur(o.refunded, true)}.\nIl apparaît en général sur votre compte sous 5 à 10 jours ouvrés.\n\nEnzo\n${c.owner}`
        : `Hello,\n\nA refund has been issued on your order ${ref}. Total refunded: ${eur(o.refunded, false)}.\nIt usually reaches your account within 5 to 10 business days.\n\nEnzo\n${c.owner}`,
    });
}

export async function alertMail(q, key, subject, body) {
  await queue(q, { key, to: config().owner, subject, body });
}

export function siteLink(path) {
  const h = process.env.VERCEL_ENV === "production" ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL;
  return `https://${h || "portfolio-codeur-enzo.vercel.app"}${path}`;
}
export { eur };
