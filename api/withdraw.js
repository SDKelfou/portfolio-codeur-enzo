import { LANGS, config } from "../server/config.js";
import { tx } from "../server/db.js";
import { Refus, body, ip, isKey, isMail, json, limit, line, route, sameOrigin } from "../server/http.js";
import { clientMail, dateIn } from "../server/words.js";
import { flush, mailReady, queue } from "../server/mails.js";
import { ring } from "../server/push.js";
import { needDoor } from "../server/site.js";

/* Rétractation en ligne : déclaration datée, puis accusé de réception par e-mail. */
export const POST = route("retractation", async (request) => {
  const c = config();
  await needDoor();
  sameOrigin(request);
  const i = await body(request);
  const name = line(i.name, 80);
  const email = line(i.email, 160);
  const ref = line(i.ref, 40);
  const plain = /^[\p{L}\p{M}\p{N} .'’,-]+$/u;
  if (!isKey(i.key) || !plain.test(name) || !isMail(email) || !plain.test(ref)) throw new Refus(400, "invalid");
  await limit(ip(request), "retractation", 5, 60);
  const lang = LANGS.includes(i.lang) ? i.lang : "fr";
  const at = await tx(async (q) => {
    const [made] = await q("insert into withdrawals (attempt_key, order_ref, name, email, lang) values ($1,$2,$3,$4,$5) on conflict (attempt_key) do nothing returning *", [i.key, ref, name, email, lang]);
    const [w] = made ? [made] : await q("select * from withdrawals where attempt_key = $1", [i.key]);
    if (made) {
      const when = dateIn(made.created_at, "fr", true);
      await queue(q, { key: `withdraw-owner-${made.id}`, to: c.owner, replyTo: email, subject: `Rétractation : ${ref}`, body: `${name} (${email}) renonce au contrat : ${ref}\nReçu le ${when}, heure de Paris.\n\nVérifiez la commande, puis remboursez dans Stripe sous 14 jours si le délai est respecté.` });
      await queue(q, {
        key: `withdraw-client-${made.id}`,
        to: email,
        replyTo: c.owner,
        ...clientMail("withdraw", lang, { ref, name, email, date: dateIn(made.created_at, lang, true) }),
      });
    }
    return w.created_at;
  });
  await Promise.all([flush(), ring()]);
  return json({ ok: true, at, mailed: mailReady() });
});
