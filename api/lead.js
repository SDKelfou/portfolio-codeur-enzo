import { LANGS, config } from "../server/config.js";
import { tx } from "../server/db.js";
import { Refus, body, ip, isKey, isMail, isPhone, json, limit, line, route, sameOrigin, text } from "../server/http.js";
import { flush, queue } from "../server/mails.js";

/* Demande de devis : enregistrée d'abord, envoyée par e-mail ensuite. */
export const POST = route("demande", async (request) => {
  const c = config();
  if (!c.leads) throw new Refus(503, "not_ready");
  sameOrigin(request);
  const i = await body(request);
  /* champ caché aux humains : seuls les robots le remplissent */
  if (i.site) return json({ ok: true });
  const contact = line(i.contact, 160);
  const mail = isMail(contact);
  const name = line(i.name, 80);
  if (!isKey(i.key) || !name || !(mail || isPhone(contact))) throw new Refus(400, "invalid");
  await limit(ip(request), "demande", 6, 30);
  const lang = LANGS.includes(i.lang) ? i.lang : "fr";
  const v = { trade: line(i.trade, 80), goals: line(i.goals, 300), offer: line(i.offer, 80), care: i.care === true, message: text(i.message, 3000) };
  const greet = mail && (await limit(contact.toLowerCase(), "accuse", 1, 1440).then(() => true, () => false));
  await tx(async (q) => {
    const [d] = await q(
      `insert into leads (attempt_key, name, contact, trade, goals, offer, care, message, lang) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       on conflict (attempt_key) do nothing returning id`,
      [i.key, name, contact, v.trade, v.goals, v.offer, v.care, v.message, lang]
    );
    if (!d) return;
    await queue(q, {
      key: `lead-owner-${d.id}`,
      to: c.owner,
      replyTo: mail ? contact : null,
      subject: `Demande de devis : ${name}${v.trade ? `, ${v.trade}` : ""}`,
      body: `${name}\n${contact}\n\nMétier : ${v.trade || "?"}\nBesoins : ${v.goals || "?"}\nFormule : ${v.offer || "?"}\nHébergement et domaine : ${v.care ? "oui" : "non"}\nLangue : ${lang}\n\n${v.message || "(pas de message)"}`,
    });
    if (greet)
      await queue(q, {
        key: `lead-client-${d.id}`,
        to: contact,
        replyTo: c.owner,
        subject: lang === "fr" ? "Votre demande est bien reçue" : "Your request has been received",
        body:
          lang === "fr"
            ? `Bonjour,\n\nVotre demande de devis est bien arrivée. Je vous réponds sous 48 h.\n\nSi vous n'êtes pas à l'origine de ce message, ignorez-le.\n\nEnzo\n${c.owner}`
            : `Hello,\n\nYour quote request has arrived. I will reply within 48 hours.\n\nIf you did not send it, please ignore this message.\n\nEnzo\n${c.owner}`,
      });
  });
  await flush();
  return json({ ok: true });
});
