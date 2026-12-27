import { attachLead, welcome } from "../server/client.js";
import { LANGS, config } from "../server/config.js";
import { clean, planFor, relevant } from "../server/brief/catalog.js";
import { planName, shortBrief } from "../server/brief/write.js";
import T from "../server/brief/words-fr.js";
import { tx } from "../server/db.js";
import { dropPass, pass, received } from "../server/files.js";
import { Refus, body, ip, isKey, isMail, isPhone, json, limit, route, sameOrigin } from "../server/http.js";
import { siteLink } from "../server/link.js";
import { flush, mailReady, queue } from "../server/mails.js";
import { newCode } from "../server/orders.js";
import { ring } from "../server/push.js";
import { calmName } from "../server/shield.js";
import { contentSet, needDoor } from "../server/site.js";
import { clientMail } from "../server/words.js";

/* Projet dessiné dans le configurateur : une demande ordinaire, avec ses réponses en plus. */
export const POST = route("projet", async (request) => {
  const c = config();
  await needDoor();
  sameOrigin(request);
  const i = await body(request, 60000);
  if (i.site) return json({ ok: true });
  const a = relevant(clean(i.answers));
  if (a.contactName) a.contactName = calmName(a.contactName);
  const contact = a.contact || "";
  const mail = isMail(contact);
  if (!isKey(i.key) || !a.contactName || !(mail || isPhone(contact))) throw new Refus(400, "invalid");
  await limit(ip(request), "projet", 8, 30);
  await contentSet();
  const lang = LANGS.includes(i.lang) ? i.lang : "fr";
  const o = (k) => (a[k] && T.o[k][a[k]]) || "";
  const v = { trade: [o("sector"), a.sectorText].filter(Boolean).join(", "), goals: [o("goal"), a.name].filter(Boolean).join(", "), offer: planName(planFor(a)), when: o("deadline") };
  /* une confirmation par jour et par adresse, comptée seulement si la demande est vraiment nouvelle */
  let greet = false;
  const { who, headers } = await welcome(request);
  const d = await tx(async (q) => {
    /* même envoi répété après une coupure : le projet est mis à jour, jamais doublé */
    const [made] = await q(
      `insert into leads (code, attempt_key, name, contact, trade, goals, offer, deadline, site, message, lang, brief, marks) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       on conflict (attempt_key) do update set name = excluded.name, contact = excluded.contact, trade = excluded.trade, goals = excluded.goals, offer = excluded.offer, deadline = excluded.deadline, site = excluded.site, message = excluded.message, brief = excluded.brief
       where leads.brief is not null and leads.status = 'new' and leads.created_at > now() - interval '1 day'
       returning id, code, xmax = 0 as fresh`,
      [newCode("R"), i.key, a.contactName, contact, v.trade, v.goals, v.offer, v.when, a.current || "", a.message || "", lang, JSON.stringify(a), [who.client || who.mark]]
    );
    if (!made) throw new Refus(409, "closed");
    if (!made.fresh) {
      await q("delete from lead_files where lead_id = $1 and not key = any($2)", [made.id, (a.files ?? []).map((f) => f.key)]);
      return made;
    }
    await attachLead(q, who, made.id);
    greet = mail && (await limit(contact.toLowerCase(), "accuse", 1, 1440, q).then(() => true, (e) => (e instanceof Refus ? false : Promise.reject(e))));
    /* sans service d'e-mails, la demande est simplement dans la gestion : rien ne s'entasse */
    if (mailReady()) await queue(q, {
      key: `lead-owner-${made.id}`,
      to: c.owner,
      replyTo: mail ? contact : null,
      subject: `Nouveau projet : ${a.name || a.contactName}`,
      body: `${shortBrief(a, { ref: made.code, lang })}\nBrief complet et images : ${siteLink("/gestion")}`,
    });
    if (greet && mailReady()) await queue(q, { key: `lead-client-${made.id}`, to: contact, replyTo: c.owner, ...clientMail("lead", lang, { ref: made.code, recap: [a.name, ...(lang === "fr" ? [v.trade, o("goal"), v.when] : [])].filter((x) => x && !/https?:|www\./i.test(x)).map((x) => `- ${x}`).join("\n") || "-" }) });
    return made;
  });
  await Promise.all([flush(), d.fresh && ring()]);
  return json({ ok: true, ref: d.code, mailed: Boolean(greet && mailReady()), pass: pass(d.id), drop: dropPass(d.id), has: await received(d.id), account: Boolean(who.client) }, 200, headers);
});
