import { welcome } from "../server/client.js";
import { LANGS, config } from "../server/config.js";
import { tx } from "../server/db.js";
import { Refus, body, ip, isKey, isMail, isPhone, json, limit, line, route, sameOrigin, text } from "../server/http.js";
import { flush, mailReady, queue } from "../server/mails.js";
import { newCode } from "../server/orders.js";
import { ring } from "../server/push.js";
import { needDoor } from "../server/site.js";
import { calmName } from "../server/shield.js";
import { WANTS } from "../server/track.js";
import { clientMail } from "../server/words.js";

/* Demande de devis : enregistrée d'abord, envoyée par e-mail ensuite. */
export const POST = route("demande", async (request) => {
  const c = config();
  await needDoor();
  sameOrigin(request);
  const i = await body(request);
  /* champ caché aux humains : seuls les robots le remplissent */
  if (i.site) return json({ ok: true });
  const contact = line(i.contact, 160);
  const mail = isMail(contact);
  const said = line(i.name, 80);
  const name = said && calmName(said);
  if (!isKey(i.key) || !name || !(mail || isPhone(contact))) throw new Refus(400, "invalid");
  await limit(ip(request), "demande", 6, 30);
  const lang = LANGS.includes(i.lang) ? i.lang : "fr";
  const v = { trade: line(i.trade, 80), goals: line(i.goals, 300), offer: line(i.offer, 80), care: i.care === true, when: line(i.when, 60), current: line(i.current, 200), message: text(i.message, 3000), want: Object.hasOwn(WANTS, i.want) ? i.want : "" };
  /* une confirmation par jour et par adresse, comptée seulement si la demande est vraiment nouvelle */
  let greet = false;
  /* cet appareil retrouve sa demande et peut écrire tout de suite */
  const { who, headers } = await welcome(request);
  const d = await tx(async (q) => {
    const [made] = await q(
      `insert into leads (code, attempt_key, name, contact, trade, goals, offer, care, deadline, site, message, lang, marks, want) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       on conflict (attempt_key) do nothing returning id, code`,
      [newCode("R"), i.key, name, contact, v.trade, v.goals, v.offer, v.care, v.when, v.current, i.talk === true ? "" : v.message, lang, [who.client || who.mark], v.want]
    );
    /* sans formulaire : le premier mot ouvre la conversation */
    if (made && i.talk === true && v.message) await q("insert into steps (lead_id, by, stage, version, word) values ($1, 'client', '', 0, $2)", [made.id, v.message]);
    if (!made) return (await q("select id, code from leads where attempt_key = $1", [i.key]))[0];
    greet = mail && (await limit(contact.toLowerCase(), "accuse", 1, 1440, q).then(() => true, (e) => (e instanceof Refus ? false : Promise.reject(e))));
    if (mailReady()) await queue(q, {
      key: `lead-owner-${made.id}`,
      to: c.owner,
      replyTo: mail ? contact : null,
      subject: `Demande de devis : ${name}${v.trade ? `, ${v.trade}` : ""}`,
      body: `${name}\n${contact}\n\nDemande : ${made.code}\nMétier : ${v.trade || "?"}\nBesoins : ${v.goals || "?"}\nPour quand : ${v.when || "?"}\nSite actuel : ${v.current || "aucun indiqué"}\nFormule : ${v.offer || "?"}\nHébergement et domaine : ${v.care ? "oui" : "non"}\nLangue : ${lang}\n\n${v.message || "(pas de message)"}`,
    });
    /* le message libre n'est pas recopié : la confirmation ne peut pas servir à envoyer de la publicité */
    if (greet && mailReady()) await queue(q, { key: `lead-client-${made.id}`, to: contact, replyTo: c.owner, ...clientMail("lead", lang, { ref: made.code, recap: [v.trade, v.goals, v.when, v.offer].filter((x) => x && !/https?:|www\./i.test(x)).map((x) => `- ${x}`).join("\n") || "-" }) });
    return { ...made, fresh: true };
  });
  await Promise.all([flush(), d.fresh && ring()]);
  return json({ ok: true, ref: d.code, mailed: Boolean(greet && mailReady()) }, 200, headers);
});
