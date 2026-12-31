import crypto from "node:crypto";
import { checkAll } from "../server/check.js";
import { accessLink, accounts, advance, askLink, dropAccount, dropIdle, forget, manage, rename, unsay, setPath, faceUrl, wipeLead, showMocks, quiet, readBy } from "../server/client.js";
import { LANGS, OFFERS, config } from "../server/config.js";
import { sql, tx } from "../server/db.js";
import { MAX_ALL, usedSpace, dropPass, filesOf, list, withFiles } from "../server/files.js";
import { Refus, body, ip, isKey, isMail, isPhone, json, limit, line, route, same, sameOrigin, text } from "../server/http.js";
import { siteLink } from "../server/link.js";
import { alertMail, flush, mailReady, orderRef, queue } from "../server/mails.js";
import { goodEndpoint, publicKey, ring, ringClient } from "../server/push.js";
import { addTodo, answer, claudeKey, claudeOff, claudeSet, isClaude, talk as claudeTalk, tick, todoList, withdraw } from "../server/claude.js";
import { createQuote, newCode, refreshAll, paidByHand } from "../server/orders.js";
import { HOURS, cookie, guard, mark, ready, token } from "../server/session.js";
import { TERMS_VALIDATED } from "../server/terms.js";
import { contentSet, doorOpen, saveContent, saveSite, siteSet } from "../server/site.js";
import { ARRIVALS, statsOf } from "../server/stats.js";
import { STAGES, WANTS, wantOf } from "../server/track.js";
import { clientMail, dateIn, eur, restTitle } from "../server/words.js";

/* Gestion : réservée à Enzo, protégée par ADMIN_PASSWORD. */
const STATES = { new: "nouvelle demande", study: "à étudier", quoting: "devis en préparation", sent: "devis envoyé", won: "acceptée", lost: "refusée" };
const note = (what, q = sql) => q("insert into journal (what) values ($1)", [what]);

async function login(request, password) {
  ready();
  try {
    await limit(ip(request), "gestion", 6, 15);
  } catch (e) {
    if (e.status === 429) {
      const day = new Date().toISOString().slice(0, 10);
      await tx((q) => alertMail(q, `login-${day}`, "Essais de connexion bloqués", "Quelqu'un a tapé plusieurs mauvais mots de passe sur la page de gestion. Il est bloqué 15 minutes.\nSi ce n'est pas vous, rien à faire : votre mot de passe n'a pas été trouvé."));
      await flush();
    }
    throw e;
  }
  if (!same(typeof password === "string" ? password : "", config().admin)) {
    await note("Mot de passe refusé");
    throw new Refus(401, "login");
  }
  const t = crypto.randomBytes(32).toString("base64url");
  await sql("insert into sessions (mark, expires_at) values ($1, now() + $2 * interval '1 hour')", [mark(t), HOURS]);
  await note("Connexion");
  return json({ ok: true }, 200, cookie(t, HOURS * 3600));
}

/* Une cellule qui commence par = + - @ serait lue comme une formule par Excel. */
const cell = (v) => {
  const s = v instanceof Date ? v.toISOString().slice(0, 16).replace("T", " ") : String(v ?? "");
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`;
};
const csv = (head, rows) => `\uFEFF${[head, ...rows].map((r) => r.map(cell).join(";")).join("\r\n")}\r\n`;
const euros = (c) => (c / 100).toFixed(2).replace(".", ",");

async function exportOf(what) {
  if (what === "leads") {
    const l = await sql("select * from leads order by created_at desc");
    return csv(["Demande", "Date", "État", "Nom", "Contact", "Veut", "Métier", "Besoins", "Pour quand", "Site actuel", "Formule", "Hébergement", "Message", "Note", "Langue", "Configurateur"], l.map((x) => [x.code, x.created_at, STATES[x.status], x.name, x.contact, WANTS[wantOf(x)] ?? "", x.trade, x.goals, x.deadline, x.site, x.offer, x.care ? "oui" : "non", x.message, x.note, x.lang, x.brief ? "oui" : "non"]));
  }
  if (what === "orders") {
    const o = await sql("select * from orders where status in ('paid','refunded') order by paid_at desc");
    return csv(["Commande", "Payée le", "Objet", "Montant", "Remboursé", "Client", "E-mail", "Téléphone", "Mode"], o.map((x) => [orderRef(x.number), x.paid_at, x.label, euros(x.amount), euros(x.refunded), x.customer_name, x.customer_email, x.customer_phone, x.live ? "réel" : "essai"]));
  }
  throw new Refus(400, "invalid");
}

/* Tout ce que la gestion montre. Claude lit exactement la même chose. */
async function panel() {
  const c = config();
  await refreshAll();
  await flush();
  const [orders, quotes, leads, withdrawals, late, journal, sessions, sums, files, steps, site, used, visits, cash, content, todos, claude, people, [ever], [best]] = await Promise.all([
    sql("select * from orders where status <> 'expired' and not (status = 'pending' and created_at < now() - interval '1 day') order by created_at desc limit 200"),
    sql(`select q.*, to_char(q.valid_until, 'YYYY-MM-DD') as until, q.valid_until < (now() at time zone 'Europe/Paris')::date as late,
         exists (select 1 from orders o where o.quote_id = q.id and o.status in ('paid','refunded')) as paid
         from quotes q order by created_at desc limit 200`),
    sql("select * from leads order by (status in ('new','study')) desc, created_at desc limit 300"),
    sql("select * from withdrawals order by (done_at is null) desc, created_at desc limit 50"),
    sql("select count(*)::int as n, count(*) filter (where tries >= 12)::int as dead, max(error) as error from mails where sent_at is null"),
    sql("select what, at from journal order by id desc limit 30"),
    sql("select count(*)::int as n from sessions where expires_at > now()"),
    sql("select coalesce(sum(amount - refunded), 0)::int as total, count(*)::int as n from orders where status in ('paid','refunded') and live = $1 and paid_at >= date_trunc('month', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris'", [c.live]),
    list(),
    sql("select id, order_id, lead_id, stage, version, mock, by, word, link, at from steps order by id desc limit 1000"),
    siteSet(),
    usedSpace(),
    sql(`select to_char(d, 'YYYY-MM-DD') as day, coalesce(v.n, 0)::int as n from generate_series(date_trunc('month', now() at time zone 'Europe/Paris') - interval '6 days', now() at time zone 'Europe/Paris', interval '1 day') d
         left join ${ARRIVALS} v on v.day = d::date and v.live = $1 order by d`, [c.prod]),
    sql(`select to_char(m, 'YYYY-MM') as month, coalesce(sum(o.amount - o.refunded), 0)::int as total from generate_series(date_trunc('month', now() at time zone 'Europe/Paris') - interval '11 months', now() at time zone 'Europe/Paris', interval '1 month') m
         left join orders o on o.status in ('paid','refunded') and o.live = $1 and date_trunc('month', o.paid_at at time zone 'Europe/Paris') = m group by m order by m`, [c.live]),
    contentSet(),
    todoList(),
    claudeSet(),
    accounts(),
    sql(`select coalesce(sum(n), 0)::int as total, to_char(min(day), 'YYYY-MM-DD') as since from ${ARRIVALS} v where live = $1`, [c.prod]),
    sql(`select to_char(day, 'YYYY-MM-DD') as day, n from ${ARRIVALS} v where live = $1 order by n desc, day desc limit 1`, [c.prod]),
  ]);
  const all = withFiles(steps, await filesOf(steps)).reverse();
  const faces = Object.fromEntries(people.map((c) => [c.id, faceUrl(c.id, c.face)]));
  const said = (key, id) => all.filter((s) => s[key] === id).map(({ order_id: _o, lead_id: _l, ...s }) => ({ ...s, id: Number(s.id) }));
  return {
    orders: orders.map((o) => ({ id: o.id, ref: orderRef(o.number), label: o.label, amount: o.amount / 100, refunded: o.refunded / 100, status: o.status, care: o.care, name: o.customer_name, email: o.customer_email, phone: o.customer_phone, flag: o.flag, test: !o.live, at: o.paid_at || o.created_at, lang: o.lang, lead: o.lead_id, stage: o.stage, version: o.version, due: o.due ? new Date(o.due).toLocaleDateString("sv-SE") : null, account: Boolean(o.client_id), face: faces[o.client_id] ?? null, rest: o.offer === null ? null : ((o.total ?? OFFERS[o.offer].total) - o.amount) / 100, steps: said("order_id", o.id), seen: o.seen_at, read: o.read_at, tell: o.tell, hush: o.hush, path: o.path, note: o.note, paused: o.paused, archived: Boolean(o.archived_at) })),
    quotes: quotes.map((d) => ({ id: d.id, lead: d.lead_id, order: d.order_id, code: d.code, title: d.title, client: d.client_name, amount: d.amount / 100, until: d.until, link: siteLink(`/paiement?devis=${d.code}`), state: d.paid ? "paid" : d.cancelled_at ? "cancelled" : d.late ? "late" : "open", test: !d.live })),
    leads: leads.map(({ attempt_key: _k, marks, seen_at, read_at, told_at: _t, ...l }) => ({ ...l, want: wantOf(l), face: marks.map((m) => faces[m]).find(Boolean) ?? null, seen: seen_at, read: read_at, joined: marks.length > 0, steps: said("lead_id", l.id), ask: siteLink(`${l.lang === "fr" ? "" : `/${l.lang}`}/fichiers#${dropPass(l.id)}`), files: files.filter((f) => f.lead_id === l.id).map(({ lead_id: _l, ...f }) => f) })),
    withdrawals: withdrawals.map(({ attempt_key: _k, ...w }) => w),
    mails: late[0],
    site: { ...site, face: faceUrl("enzo", site.face) },
    space: { used, max: MAX_ALL },
    journal,
    sessions: sessions[0].n,
    visits: { week: visits.slice(-7), month: visits.slice(6).reduce((n, v) => n + v.n, 0), total: ever.total, since: ever.since, best: best ?? null },
    content,
    todos,
    claude,
    accounts: people.map((c) => ({ ...c, face: faces[c.id] })),
    cash: cash.map((x) => ({ month: x.month, total: x.total / 100 })),
    month: { total: sums[0].total / 100, n: sums[0].n },
    setup: { stripe: c.live ? "live" : c.test ? "test" : "none", webhook: c.allowed, pay: c.pay, prod: c.prod, opened: c.opened, legal: TERMS_VALIDATED, door: doorOpen(site, c), mail: mailReady(), cron: Boolean(c.cron) },
  };
}

export const GET = route("gestion", async (request) => {
  /* le connecteur de Claude n'écoute pas : il appelle */
  if (isClaude(request)) return new Response(null, { status: 405, headers: { Allow: "POST" } });
  await guard(request);
  const c = config();
  const days = new URL(request.url).searchParams.get("stats");
  if (days !== null) {
    if (!["0", "7", "28", "84"].includes(days)) throw new Refus(400, "invalid");
    return json(await statsOf(Number(days), c.prod, c.live));
  }
  return json(await panel());
});

async function makeQuote(i) {
  const email = line(i.clientEmail, 160);
  if (email && !isMail(email)) throw new Refus(400, "email");
  const leadId = isKey(i.leadId) ? i.leadId : null;
  const lang = LANGS.includes(i.lang) ? i.lang : "fr";
  const d = await createQuote({ title: line(i.title, 120), detail: text(i.detail, 1500), clientName: line(i.clientName, 80), clientEmail: email, amount: i.amount, days: Number(i.days), leadId, lang });
  const link = siteLink(`${lang === "fr" ? "" : `/${lang}`}/paiement?devis=${d.code}`);
  const send = Boolean(email && i.send === true);
  await tx(async (q) => {
    if (leadId) await q("update leads set status = $2 where id = $1 and status in ('new','study','quoting')", [leadId, send ? "sent" : "quoting"]);
    await note(`Devis ${d.code} créé, ${eur(d.amount)}`, q);
    if (send)
      await queue(q, {
        key: `quote-client-${d.id}`,
        to: email,
        replyTo: config().owner,
        ...clientMail("offer", lang, { greet: d.client_name, ref: d.code, label: d.title, detail: d.detail ? `\n${d.detail}\n` : "", amount: eur(d.amount, lang), date: dateIn(d.valid_until, lang), link }),
      });
  });
  await Promise.all([send && flush(), leadId && ringClient([leadId])]);
  return { code: d.code, link };
}

export const POST = route("gestion", async (request) => {
  if (isClaude(request)) return claudeTalk(request, { panel: async () => JSON.parse(JSON.stringify(await panel())), stats: (days) => statsOf(days, config().prod, config().live), note });
  sameOrigin(request);
  const i = await body(request);
  if (i.do === "login") return login(request, i.password);
  if (i.do === "logout") {
    if (config().db) await sql("delete from sessions where mark = $1", [mark(token(request))]);
    return json({ ok: true }, 200, cookie("", 0));
  }
  await guard(request);
  return perform(i);
});

/* Un geste d'Enzo. Une proposition de Claude acceptée passe par ici aussi, avec les mêmes contrôles. */
async function perform(i) {
  switch (i.do) {
    case "logout.all":
      await sql("delete from sessions");
      await note("Tous les appareils déconnectés");
      return json({ ok: true }, 200, cookie("", 0));
    case "quote":
      return json(await makeQuote(i));
    case "claude.key": {
      const key = await claudeKey();
      await note("Accès de Claude créé");
      return json({ key });
    }
    case "claude.off":
      await claudeOff();
      await note("Accès de Claude coupé");
      return json({ ok: true });
    case "todo.new":
      return json({ id: await addTodo({ word: i.word, day: i.day, room: i.room }) });
    case "content": {
      /* prix, annonce ou phrase du site : visible tout de suite */
      const c = await saveContent(i);
      if (!c) throw new Refus(400, "content");
      await note(i.prices !== undefined ? (c.prices ? `Prix du site : ${c.prices.join(", ")} €` : "Prix d'origine remis") : i.note !== undefined ? (c.note ? "Annonce affichée sur le site" : "Annonce retirée") : i.text === null ? "Phrase d'origine remise" : "Phrase du site changée");
      return json({ ok: true });
    }
    case "site": {
      const set = {};
      if (typeof i.hold === "boolean") set.hold = i.hold;
      if (typeof i.open === "boolean") set.open = i.open;
      if (i.away !== undefined) {
        const away = i.away || null;
        if (away && (!/^\d{4}-\d{2}-\d{2}$/.test(away) || Number.isNaN(Date.parse(away)))) throw new Refus(400, "invalid");
        set.away = away;
      }
      if (i.goal !== undefined) {
        const goal = Number(i.goal);
        if (!Number.isInteger(goal) || goal < 0 || goal > 1000000) throw new Refus(400, "invalid");
        set.goal = goal;
      }
      if (!Object.keys(set).length) throw new Refus(400, "invalid");
      await saveSite(set);
      await note(set.open !== undefined ? (set.open ? "Espace client ouvert" : "Espace client fermé") : set.goal !== undefined ? "Objectif du mois changé" : set.hold === undefined ? (set.away ? `Absence jusqu'au ${set.away}` : "Fin de l'absence") : set.hold ? "Nouvelles commandes suspendues" : "Nouvelles commandes ouvertes");
      return json({ ok: true });
    }
    case "lead.new": {
      /* quelqu'un rencontré en vrai ou au téléphone */
      const name = line(i.name, 80);
      const contact = line(i.contact, 160);
      if (name.length < 2 || !(isMail(contact) || isPhone(contact))) throw new Refus(400, "contact");
      const code = newCode("R");
      await sql("insert into leads (code, attempt_key, name, contact, trade, message, status, lang) values ($1, gen_random_uuid()::text, $2, $3, $4, $5, 'study', $6)", [code, name, contact, line(i.trade, 120), text(i.message, 2000), LANGS.includes(i.lang) ? i.lang : "fr"]);
      await note(`Demande ${code} ajoutée à la main`);
      return json({ code });
    }
    case "check":
      await limit("gestion", "essai", 10, 10);
      return json({ checks: await checkAll() });
    case "push.key":
      return json({ key: await publicKey() });
    case "push.on": {
      if (typeof i.endpoint !== "string" || !goodEndpoint(i.endpoint)) throw new Refus(400, "endpoint");
      await sql("insert into devices (endpoint) values ($1) on conflict (endpoint) do nothing", [i.endpoint]);
      /* les dix derniers appareils suffisent */
      await sql("delete from devices where id not in (select id from devices order by created_at desc limit 10)");
      await note("Notifications activées sur un appareil");
      return json({ ok: true });
    }
    case "push.off":
      await sql("delete from devices where endpoint = $1", [String(i.endpoint)]);
      return json({ ok: true });
    case "push.test":
      await limit("gestion", "sonnerie", 10, 10);
      return json({ sent: await ring() });
    case "export": {
      const file = await exportOf(i.what);
      await note(i.what === "leads" ? "Demandes exportées" : "Commandes exportées");
      return json({ file });
    }
  }
  if (!isKey(i.id)) throw new Refus(400, "invalid");
  if (i.do === "todo.done") {
    await tick(i.id, i.done !== false);
  } else if (i.do === "todo.no") {
    await withdraw(i.id);
  } else if (i.do === "todo.yes") {
    await answer(i.id, i, perform);
  } else if (i.do === "quote.cancel") {
    const [d] = await sql("update quotes set cancelled_at = now() where id = $1 and cancelled_at is null returning code", [i.id]);
    if (d) await note(`Devis ${d.code} annulé`);
  } else if (i.do === "quote.paid") {
    const o = await paidByHand(i.id);
    await note(`${orderRef(o.number)} payée hors ligne, ${eur(o.amount)}`);
  } else if (i.do === "step") {
    const s = await advance(i, STAGES);
    await note(`${s.ref} : ${s.stage ? s.title : "message envoyé"}`);
  } else if (i.do === "quiet") {
    await quiet(i);
  } else if (i.do === "read") {
    return json({ at: await readBy(i.id, i.at) });
  } else if (i.do === "path") {
    await setPath(i.id, i.path);
  } else if (i.do === "mocks") {
    const s = await showMocks(i);
    await note(`${s.ref} : ${s.n} maquette${s.n > 1 ? "s" : ""} envoyée${s.n > 1 ? "s" : ""}`);
  } else if (i.do === "client") {
    const ref = await manage(i);
    await note(`${ref} : ${typeof i.paused === "boolean" ? (i.paused ? "en pause" : "reprise") : typeof i.archived === "boolean" ? (i.archived ? "rangée" : "ressortie") : i.note !== undefined ? "note modifiée" : "coordonnées modifiées"}`);
  } else if (i.do === "step.delete") {
    await unsay(i.id, i.step);
    await note("Message retiré du suivi");
  } else if (i.do === "client.forget") {
    const ref = await forget(i.id);
    await sql("delete from todos where room = $1", [i.id]);
    await note(`${ref} : messages et accès effacés`);
  } else if (i.do === "access") {
    /* une demande s'ouvre par son propre lien, une commande par un mot de passe */
    const [l] = await sql("select id, lang from leads where id = $1", [i.id]);
    const link = l ? askLink(l) : await accessLink(i.id);
    await note("Lien d'accès client créé");
    return json({ link });
  } else if (i.do === "account.name") {
    await rename(i.id, i.name);
    await note("Pseudo d'un compte modifié");
  } else if (i.do === "account.drop") {
    await dropAccount(i.id);
    await note("Compte client effacé");
  } else if (i.do === "rest") {
    const d = await tx(async (q) => {
      const [o] = await q("select * from orders where id = $1 and stage is not null and status = 'paid' for update", [i.id]);
      if (!o) throw new Refus(404, "unknown");
      /* un seul solde à la fois, et jamais pendant qu'un paiement est en cours */
      const [busy] = await q("select 1 from orders o join quotes d on d.id = o.quote_id where d.order_id = $1 and o.status = 'processing'", [o.id]);
      if (busy) throw new Refus(409, "busy");
      await q("update quotes d set cancelled_at = now() where order_id = $1 and cancelled_at is null and not exists (select 1 from orders o where o.quote_id = d.id and o.status in ('paid','refunded'))", [o.id]);
      const made = await createQuote({ title: restTitle(o.lang, orderRef(o.number)), detail: "", clientName: o.customer_name || "", clientEmail: o.customer_email || "", amount: i.amount, days: 60, orderId: o.id, lang: o.lang }, q);
      await note(`Solde demandé, ${orderRef(o.number)}, ${eur(made.amount)}`, q);
      return made;
    });
    return json({ code: d.code });
  } else if (i.do === "lead" && Object.hasOwn(STATES, i.status)) {
    const [l] = await sql("update leads set status = $2 where id = $1 returning code", [i.id, i.status]);
    if (l) await note(`Demande ${l.code} : ${STATES[i.status]}`);
  } else if (i.do === "lead.want" && (i.want === "" || Object.hasOwn(WANTS, i.want))) await sql("update leads set want = $2 where id = $1", [i.id, i.want]);
  else if (i.do === "lead.note") await sql("update leads set note = $2 where id = $1", [i.id, text(i.note, 2000)]);
  else if (i.do === "lead.delete") {
    /* le client disparaît aussi des e-mails gardés en copie */
    await tx(async (q) => {
      const l = await wipeLead(q, i.id);
      if (l) await dropIdle(q, l.marks);
      if (l) await note(`Demande ${l.code} supprimée`, q);
    });
  } else if (i.do === "withdraw.done") {
    const [w] = await sql("update withdrawals set done_at = now() where id = $1 and done_at is null returning order_ref", [i.id]);
    if (w) await note(`Rétractation ${w.order_ref} traitée`);
  } else throw new Refus(400, "invalid");
  return json({ ok: true });
}
