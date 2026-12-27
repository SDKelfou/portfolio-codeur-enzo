import crypto from "node:crypto";
import { promisify } from "node:util";
import { cleanUrl, transferUrl } from "./brief/catalog.js";
import { config, pagePath } from "./config.js";
import { sql, tx } from "./db.js";
import { attach, dropPass, filesOf, sniff, withFiles } from "./files.js";
import { Refus, ip, isKey, isMail, isPhone, limit, line, text } from "./http.js";
import { siteLink } from "./link.js";
import { alertMail, flush, mailReady, orderRef, queue } from "./mails.js";
import { goodEndpoint, publicKey, ring, ringClient } from "./push.js";
import { nameOf } from "./track.js";
import { goodName, weak } from "./shield.js";
import { siteSet } from "./site.js";
import { clientLabel, clientMail } from "./words.js";

/* Espace du client. L'appareil qui paie voit son suivi tout de suite ; un mot de passe le rend disponible partout. */
const COOKIE = "__Host-client";
const DAYS = 90;
const scrypt = promisify(crypto.scrypt);
const cookie = (v, age) => ({ "Set-Cookie": `${COOKIE}=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict` });
const token = (request) => (request.headers.get("cookie") || "").split(/;\s*/).find((x) => x.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) || "";
const mark = (t) => crypto.createHash("sha256").update(`client:${t}`).digest("hex");

export async function visitor(request) {
  const t = token(request);
  if (!/^[\w-]{43}$/.test(t)) return null;
  const [s] = await sql("select s.mark, s.client_id as client, c.email, c.name, c.face from client_sessions s left join clients c on c.id = s.client_id where s.mark = $1 and s.expires_at > now()", [mark(t)]);
  return s ?? null;
}

async function open(client, q = sql) {
  const t = crypto.randomBytes(32).toString("base64url");
  await q("insert into client_sessions (mark, client_id, expires_at) values ($1, $2, now() + $3 * interval '1 day')", [mark(t), client, DAYS]);
  return { who: { mark: mark(t), client }, headers: cookie(t, DAYS * 86400) };
}
/* Au moment de payer : l'appareil reçoit de quoi retrouver sa commande. */
export async function welcome(request) {
  const who = await visitor(request);
  return who ? { who, headers: {} } : open(null);
}

const MINE = "(o.client_id = $1 or (o.client_id is null and o.buyer = $2))";
const owned = (who) => [who.client, who.mark];
export const isMine = (who, o) => Boolean(who && (o.client_id ? o.client_id === who.client : o.buyer && o.buyer === who.mark));

/* Une demande appartient aux appareils et aux comptes qui l'ont ouverte. */
const asks = (who, marks) => Boolean(who && marks?.some((m) => m === who.mark || (who.client && m === who.client)));

/* Projet dessiné après le paiement : il rejoint la commande de ce client. */
export async function attachLead(q, who, lead) {
  if (!who) return;
  const [o] = await q(`update orders set lead_id = $3 where id = (select o.id from orders o where ${MINE} and o.stage is not null and o.lead_id is null and o.status = 'paid' order by o.paid_at desc limit 1) returning id`, [...owned(who), lead]);
  if (o) await moveTalk(q, lead, o.id);
}

/* Ce qu'il faut pour dessiner l'aperçu, rien d'autre. */
const SHOWN = ["name", "sector", "sectorText", "goal", "site", "styles", "palette", "colors", "font", "render", "pages", "features", "langs"];

export const faceUrl = (id, mark) => (id && mark ? `/api/file?visage=${id}&v=${mark}` : null);

export async function space(who) {
  const set = await siteSet();
  const base = { mail: mailReady(), email: who?.email ?? null, name: who?.name || null, face: faceUrl(who?.client, who?.face), enzo: faceUrl("enzo", set.face), away: set.away };
  if (!who) return { ...base, projects: [] };
  const list = await sql(
    `select o.*, to_char(o.due, 'YYYY-MM-DD') as day, l.brief from orders o left join leads l on l.id = o.lead_id
     where ${MINE} and o.stage is not null and o.status in ('paid','refunded') order by o.paid_at desc limit 20`,
    owned(who)
  );
  const ids = list.map((o) => o.id);
  /* demandes sans commande : la conversation est déjà ouverte */
  const waiting = await sql(
    `select l.id, l.code, l.contact, l.trade, l.goals, l.brief, l.created_at, l.lang, l.status, l.seen_at, l.told_at from leads l where l.marks && $1 and l.created_at > now() - interval '1 year'
     and not exists (select 1 from orders o where o.lead_id = l.id and o.stage is not null and o.status in ('paid','refunded')) order by l.created_at desc limit 10`,
    [[who.mark, who.client].filter(Boolean)]
  );
  const [steps, rests, dues] = await Promise.all([
    sql("select id, order_id, lead_id, stage, version, mock, by, word, link, at from steps where order_id = any($1) or lead_id = any($2) order by id", [ids, waiting.map((l) => l.id)]),
    sql("select o.*, d.order_id as parent from orders o join quotes d on d.id = o.quote_id where d.order_id = any($1) and o.status in ('paid','refunded') order by o.paid_at", [ids]),
    sql(
      `select d.order_id, d.code, d.amount from quotes d where d.order_id = any($1) and d.cancelled_at is null and d.valid_until >= (now() at time zone 'Europe/Paris')::date
       and not exists (select 1 from orders o where o.quote_id = d.id and o.status in ('processing','paid','refunded')) order by d.created_at desc`,
      [ids]
    ),
  ]);
  const offers = waiting.length
    ? await sql(
        `select d.lead_id, d.code, d.amount from quotes d where d.lead_id = any($1) and d.order_id is null and d.cancelled_at is null and d.live = $2 and d.valid_until >= (now() at time zone 'Europe/Paris')::date
         and not exists (select 1 from orders o where o.quote_id = d.id and o.status in ('processing','paid','refunded')) order by d.created_at desc`,
        [waiting.map((l) => l.id), config().live]
      )
    : [];
  const all = withFiles(steps, await filesOf(steps));
  const talk = (key, id) => all.filter((s) => s[key] === id).map(({ order_id: _o, lead_id: _l, id: _i, ...s }) => s);
  const drawn = (b) => (b ? Object.fromEntries(SHOWN.filter((k) => b[k]).map((k) => [k, b[k]])) : null);
  const pay = (o) => ({ ref: orderRef(o.number), label: clientLabel(o), amount: o.amount / 100, refunded: o.refunded / 100, at: o.paid_at });
  return {
    ...base,
    /* l'adresse donnée au paiement devient l'identifiant */
    suggest: who.client ? null : (list.find((o) => o.customer_email)?.customer_email ?? null),
    hint: who.client ? null : (waiting.find((l) => isMail(l.contact))?.contact ?? null),
    projects: [...list.map((o) => {
      const due = dues.find((d) => d.order_id === o.id);
      return {
        id: o.id,
        ref: orderRef(o.number),
        label: clientLabel(o),
        status: o.status,
        test: !o.live,
        at: o.paid_at,
        stage: o.stage,
        version: o.version,
        due: o.day,
        paused: o.paused,
        seen: o.seen_at,
        read: o.told_at,
        steps: talk("order_id", o.id),
        pays: [pay(o), ...rests.filter((r) => r.parent === o.id).map(pay)],
        rest: due && o.status === "paid" ? { code: due.code, amount: due.amount / 100 } : null,
        brief: drawn(o.brief),
        files: o.lead_id ? `/fichiers#${dropPass(o.lead_id)}` : null,
      };
    }),
    ...waiting.map((l) => {
      const due = offers.find((d) => d.lead_id === l.id);
      return {
        id: l.id,
        ref: l.code,
        label: l.brief?.name || l.trade || l.goals,
        status: "paid",
        test: false,
        at: l.created_at,
        stage: "ask",
        /* la réponse d'Enzo, dès qu'il l'a donnée */
        verdict: ["quoting", "sent", "won"].includes(l.status) ? "yes" : l.status === "lost" ? "no" : null,
        version: 0,
        due: null,
        paused: false,
        seen: l.seen_at,
        read: l.told_at,
        steps: talk("lead_id", l.id),
        pays: [],
        rest: due && l.status !== "lost" ? { code: due.code, amount: due.amount / 100 } : null,
        brief: drawn(l.brief),
        files: null,
        link: askLink(l),
      };
    })],
  };
}

/* Mots de passe : seule une empreinte lente est gardée. */
async function seal(password) {
  const salt = crypto.randomBytes(16);
  return `${salt.toString("base64url")}.${(await scrypt(password, salt, 32, HARD)).toString("base64url")}.2`;
}
const HARD = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const NONE = `${Buffer.alloc(16).toString("base64url")}.${Buffer.alloc(32).toString("base64url")}.2`;
const dated = (secret) => !secret.endsWith(".2");
async function fits(password, secret) {
  const [salt, good, kind] = (secret || NONE).split(".");
  const got = await scrypt(password, Buffer.from(salt, "base64url"), 32, kind === "2" ? HARD : {});
  return crypto.timingSafeEqual(got, Buffer.from(good, "base64url")) && Boolean(secret);
}
const good = (p) => typeof p === "string" && p.length >= 8 && p.length <= 200;

/* Lien d'accès : 30 jours, et il ne sert qu'une fois, car il dépend du mot de passe en place. Il part d'une commande, ou d'un compte sans commande. */
const sign = (id, until, secret) => crypto.createHmac("sha256", `espace:${config().db}`).update(`${id}.${until}.${secret || ""}`).digest("base64url");
const holder = async (id, q = sql, lock = "") => (await q(`select id as client_id, null as id, email as customer_email, 'fr' as lang, secret, email from clients where id = $1 ${lock && "for update"}`, [id]))[0] ?? (await q(`select o.id, o.customer_email, o.client_id, o.lang, c.secret, c.email from orders o left join clients c on c.id = o.client_id where o.id = $1 and o.stage is not null and o.status in ('paid','refunded') ${lock && "for update of o"}`, [id]))[0];
export async function accessLink(id, q = sql) {
  const o = await holder(id, q);
  if (!o) throw new Refus(404, "unknown");
  const until = Date.now() + 30 * 864e5;
  return siteLink(`${pagePath(o.lang, "/suivi")}#${id}.${until}.${sign(id, until, o.secret)}`);
}
async function openLink(pass, q = sql, lock = "") {
  const [id, until, sig] = String(pass || "").split(".");
  const o = /^[0-9a-f-]{36}$/.test(id || "") && Number(until) > Date.now() ? await holder(id, q, lock) : null;
  const want = o && sign(id, until, o.secret);
  if (!want || !sig || sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) throw new Refus(403, "link");
  return o;
}

/* L'ancien laissez-passer de l'appareil est remplacé, ses commandes suivent le compte. */
async function enter(q, client, before) {
  if (before && !before.client) {
    await q("update orders set client_id = $1 where buyer = $2 and client_id is null", [client, before.mark]);
    /* la demande devient celle du compte : les appareils qui l'avaient ouverte par un lien la perdent */
    await q("update leads set marks = array[$1::text] where $2 = any(marks) and not exists (select 1 from clients c where c.id::text = any(marks) and c.id::text <> $1)", [client, before.mark]);
  }
  if (before) await q("delete from client_sessions where mark = $1", [before.mark]);
  return (await open(client, q)).headers;
}

export async function login(request, i) {
  const email = line(i.email, 160).toLowerCase();
  await limit(ip(request), "espace", 10, 15);
  if (!isMail(email) || typeof i.password !== "string" || i.password.length > 200) throw new Refus(401, "login");
  await limit(email, "espace-adresse", 20, 15);
  const [c] = await sql("select id, secret from clients where email = $1", [email]);
  if (!(await fits(i.password, c?.secret))) throw new Refus(401, "login");
  const before = await visitor(request);
  const fresh = dated(c.secret) ? await seal(i.password) : null;
  return tx(async (q) => {
    if (fresh) await q("update clients set secret = $2 where id = $1 and secret = $3", [c.id, fresh, c.secret]);
    return enter(q, c.id, before);
  });
}

export async function changeSecret(request, i) {
  await limit(ip(request), "espace", 10, 15);
  const who = await visitor(request);
  if (!who?.client) throw new Refus(401, "session");
  await limit(who.client, "secret", 8, 60);
  if (!good(i.password)) throw new Refus(400, "short");
  const [c] = await sql("select id, email, name, secret from clients where id = $1", [who.client]);
  if (typeof i.old !== "string" || i.old.length > 200 || !(await fits(i.old, c?.secret))) throw new Refus(401, "login");
  if (weak(i.password, c.email, c.name)) throw new Refus(400, "weak");
  const secret = await seal(i.password);
  return tx(async (q) => {
    const [done] = await q("update clients set secret = $2 where id = $1 and secret = $3 returning id", [c.id, secret, c.secret]);
    if (!done) throw new Refus(409, "busy");
    await q("delete from client_sessions where client_id = $1", [c.id]);
    return (await open(c.id, q)).headers;
  });
}

export async function logout(request) {
  const who = await visitor(request);
  if (who) await sql("delete from client_sessions where mark = $1", [who.mark]);
  return cookie("", 0);
}

export async function peek(request, i) {
  await limit(ip(request), "espace", 20, 15);
  const o = await openLink(i.pass);
  const [name, host] = String(o.email || o.customer_email).split("@");
  return { email: `${name.slice(0, 1)}***@${host}` };
}

/* Première fois, ou mot de passe oublié. Sans lien, seul l'appareil qui a payé peut le faire, et jamais sur un compte existant. */
export async function join(request, i) {
  await limit(ip(request), "espace", 10, 15);
  if (!good(i.password)) throw new Refus(400, "short");
  const secret = await seal(i.password);
  const before = await visitor(request);
  return tx(async (q) => {
    let o, email;
    if (i.pass) {
      o = await openLink(i.pass, q, "lock");
      email = o.email || o.customer_email?.toLowerCase();
      /* un lien transmis ne suffit pas : il faut aussi connaître l'adresse du compte */
      if (line(i.email, 160).toLowerCase() !== email?.toLowerCase()) throw new Refus(403, "contact");
    } else {
      if (!before || before.client) throw new Refus(401, "login");
      [o] = await q("select id, customer_email from orders where buyer = $1 and client_id is null and stage is not null and status = 'paid' and customer_email is not null order by paid_at desc limit 1", [before.mark]);
      if (!o) throw new Refus(401, "login");
      email = o.customer_email.toLowerCase();
    }
    if (!email) throw new Refus(400, "email");
    if (weak(i.password, email)) throw new Refus(400, "weak");
    const [c] = await q(
      `insert into clients (email, secret) values ($1, $2) on conflict (email) do ${i.pass ? "update set secret = excluded.secret" : "nothing"} returning id`,
      [email, secret]
    );
    if (!c) throw new Refus(409, "exists");
    if (i.pass) {
      await q("delete from client_sessions where client_id = $1", [c.id]);
      if (o.id) await q("update orders set client_id = $1 where id = $2 and client_id is null", [c.id, o.id]);
    }
    return enter(q, c.id, before?.client && before.client !== c.id ? null : before);
  });
}

/* Compte ouvert à tous, avant toute demande. L'adresse n'est pas vérifiée : elle n'ouvre donc que ce qui a été fait depuis cet appareil ou ce compte, jamais ce qui porte la même adresse. */
export async function signup(request, i) {
  /* champ caché aux humains : seuls les robots le remplissent */
  if (i.site) return {};
  await limit(ip(request), "espace", 10, 15);
  const email = line(i.email, 160).toLowerCase();
  if (!isMail(email)) throw new Refus(400, "email");
  if (!good(i.password)) throw new Refus(400, "short");
  const name = line(i.name, 40);
  if (name.length < 2 || !goodName(name)) throw new Refus(400, "name");
  if (weak(i.password, email, name)) throw new Refus(400, "weak");
  const before = await visitor(request);
  if (before?.client) throw new Refus(409, "exists");
  await limit(ip(request), "compte", 5, 60);
  const secret = await seal(i.password);
  const headers = await tx(async (q) => {
    const [c] = await q("insert into clients (email, secret, name) values ($1, $2, $3) on conflict (email) do nothing returning id", [email, secret, name]);
    if (!c) throw new Refus(409, "exists");
    return enter(q, c.id, before);
  });
  await ring();
  return headers;
}

/* Le pseudo se change des deux côtés, et suit partout : compte, demandes, conversations. Le nom d'une commande payée ne bouge pas, il sert à la facture. */
export async function rename(id, v) {
  const name = line(v, 40);
  if (name.length < 2) throw new Refus(400, "name");
  await tx(async (q) => {
    const [c] = await q("update clients set name = $2 where id = $1 returning id", [id, name]);
    if (!c) throw new Refus(404, "unknown");
    await q("update leads set name = $2 where $1 = any(marks)", [id, name]);
  });
  return name;
}
export async function callMe(request, i) {
  const who = await visitor(request);
  if (!who?.client) throw new Refus(401, "login");
  await limit(who.client, "pseudo", 10, 30);
  if (!goodName(line(i.name, 40))) throw new Refus(400, "name");
  await rename(who.client, i.name);
}

/* Les comptes, pour Enzo : ce qui s'y rattache, et ceux qui n'ont encore rien demandé. */
export const accounts = () =>
  sql(`select c.id, c.email, c.name, c.face, c.created_at as at,
       coalesce((select array_agg(l.id) from leads l where c.id::text = any(l.marks)), '{}') as leads,
       coalesce((select array_agg(o.id) from orders o where o.client_id = c.id and o.stage is not null), '{}') as orders
       from clients c order by c.created_at desc limit 200`);
/* Compte effacé : les demandes et les commandes restent, sans accès. */
export async function dropAccount(id) {
  const [c] = await sql("delete from clients where id = $1 returning id", [id]);
  if (!c) throw new Refus(404, "unknown");
  await sql("update leads set marks = array_remove(marks, $1) where $1 = any(marks)", [id]);
}
/* Photo de profil : petite, carrée, sans lieu ni date de prise de vue. Vide : retirée. */
const MAX_FACE = 300 * 1024;
function cleanFace(bytes) {
  if (!bytes.length) return null;
  if (bytes.length > MAX_FACE) throw new Refus(413, "too_big");
  if (sniff(bytes) !== "image/jpeg") throw new Refus(415, "type");
  /* lieu, date, appareil : ces morceaux du fichier sont retirés avant d'être gardés */
  const keep = [bytes.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= bytes.length && bytes[i] === 0xff && bytes[i + 1] !== 0xda) {
    const end = i + 2 + bytes.readUInt16BE(i + 2);
    if (!((bytes[i + 1] > 0xe0 && bytes[i + 1] <= 0xef) || bytes[i + 1] === 0xfe)) keep.push(bytes.subarray(i, end));
    i = end;
  }
  if (bytes[i] !== 0xff) throw new Refus(415, "type");
  return { mark: crypto.randomBytes(6).toString("hex"), bytes: Buffer.concat([...keep, bytes.subarray(i)]) };
}
export async function setFace(request, bytes) {
  const who = await visitor(request);
  if (!who?.client) throw new Refus(401, "login");
  await limit(who.client, "photo", 15, 30);
  const f = cleanFace(bytes);
  await sql("update clients set face = $2, face_data = $3 where id = $1", [who.client, f?.mark ?? null, f?.bytes ?? null]);
  return { face: faceUrl(who.client, f?.mark) };
}
/* Celle d'Enzo, posée depuis la gestion : ses clients la voient dans la conversation. */
export async function setOwnFace(bytes) {
  const f = cleanFace(bytes);
  await tx(async (q) => {
    const put = (name, value) => q("insert into settings (name, value) values ($1, $2) on conflict (name) do update set value = settings.value || excluded.value", [name, JSON.stringify(value)]);
    await put("visage", { data: f?.bytes.toString("base64") ?? "" });
    await put("site", { face: f?.mark ?? null });
  });
  return { face: faceUrl("enzo", f?.mark) };
}
export async function faceOf(id) {
  if (id === "enzo") {
    const [r] = await sql("select value from settings where name = 'visage'");
    return r?.value?.data ? Buffer.from(r.value.data, "base64") : null;
  }
  return (await sql("select face_data from clients where id = $1", [id]))[0]?.face_data ?? null;
}

/* Une demande disparaît avec tout ce qui la suit, copies d'e-mails comprises. */
export async function wipeLead(q, id) {
  await q("delete from step_files where room = $1", [id]);
  await q("delete from bells where room = $1", [id]);
  await q("delete from todos where room = $1", [id]);
  await q("delete from mails where key = any($1) or key like $2 or key like $3", [[`lead-owner-${id}`, `lead-client-${id}`, `remind-${id}`], `step-${id}-%`, `answer-${id}-%`]);
  return (await q("delete from leads where id = $1 returning code, marks", [id]))[0];
}
const PAID = "exists (select 1 from orders o where o.lead_id = l.id and o.status in ('processing','paid','refunded'))";
const dropBills = (q, ids) => q("update quotes d set cancelled_at = coalesce(cancelled_at, now()), client_name = '', client_email = '' where lead_id = any($1) and not exists (select 1 from orders o where o.quote_id = d.id and o.status in ('processing','paid','refunded'))", [ids]);

/* Le client efface lui-même sa demande, tant que rien n'est payé. */
export async function dropAsk(request, i) {
  const who = await visitor(request);
  await limit(ip(request), "effacer", 10, 30);
  await tx(async (q) => {
    const [l] = await q(`select l.id, l.marks, ${PAID} as paid from leads l where l.id = $1 for update of l`, [i.id]);
    if (!l || !asks(who, l.marks)) throw new Refus(404, "unknown");
    if (l.paid) throw new Refus(409, "stage");
    await dropBills(q, [l.id]);
    const { code } = await wipeLead(q, l.id);
    await q("insert into journal (what) values ($1)", [`Demande ${code} effacée par le client`]);
  });
}

/* Le client efface son compte, avec son mot de passe : photo, demandes, messages et fichiers partent tout de suite. Une commande payée reste chez Enzo, sans accès : la loi l'oblige à garder la preuve du paiement et du travail. */
export async function leave(request, i) {
  await limit(ip(request), "espace", 10, 15);
  const who = await visitor(request);
  if (!who?.client) throw new Refus(401, "session");
  await limit(who.client, "partir", 8, 60);
  const kept = await tx(async (q) => {
    const [c] = await q("select id, email, secret from clients where id = $1 for update", [who.client]);
    if (typeof i.password !== "string" || i.password.length > 200 || !(await fits(i.password, c?.secret))) throw new Refus(401, "login");
    const gone = (await q(`select l.id from leads l where $1 = any(l.marks) and not ${PAID}`, [c.id])).map((l) => l.id);
    await dropBills(q, gone);
    for (const id of gone) await wipeLead(q, id);
    await q("update leads set marks = array_remove(marks, $1) where $1 = any(marks)", [c.id]);
    const day = new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
    const left = await q("update orders set client_id = null, buyer = null, note = concat_ws(E'\n', nullif(note, ''), $2::text), updated_at = now() where client_id = $1 returning id, number", [c.id, `Compte supprimé par le client le ${day}.`]);
    await q("delete from bells where room = any($1)", [left.map((o) => o.id)]);
    await q("delete from mails where key like any($1)", [[c.id, ...left.map((o) => o.id)].map((id) => `access-${id}-%`)]);
    await q("delete from clients where id = $1", [c.id]);
    await q("insert into journal (what) values ($1)", [`Compte supprimé par le client${left.length ? `, commande gardée : ${left.map((o) => orderRef(o.number)).join(", ")}` : ""}`]);
    return left.length;
  });
  if (kept) await ring();
  return cookie("", 0);
}
/* Avec la dernière demande effacée, le compte part aussi. */
export const dropIdle = (q, marks) =>
  q("delete from clients c where c.id::text = any($1) and not exists (select 1 from orders o where o.client_id = c.id and o.stage is not null) and not exists (select 1 from leads l where c.id::text = any(l.marks))", [marks]);

/* La réponse est la même que l'adresse existe ou non. */
export async function forgot(request, i) {
  const email = line(i.email, 160).toLowerCase();
  await limit(ip(request), "oubli", 5, 30);
  if (!isMail(email)) throw new Refus(400, "email");
  if (!mailReady()) return { mail: false };
  await limit(email, "oubli-adresse", 3, 60);
  const [o] = await sql(
    `select o.id, o.lang from orders o left join clients c on c.id = o.client_id
     where o.stage is not null and o.status in ('paid','refunded') and coalesce(c.email, lower(o.customer_email)) = $1 order by o.paid_at desc limit 1`,
    [email]
  );
  const [c] = o ? [] : await sql("select id from clients where email = $1", [email]);
  const to = o ?? c;
  if (to) {
    const link = await accessLink(to.id);
    await tx((q) => queue(q, { key: `access-${to.id}-${Date.now()}`, to: email, replyTo: config().owner, ...clientMail("access", o?.lang ?? "fr", { link }) }));
    await flush();
  }
  return { mail: true };
}

const TOLD = { ok: "V{x} validée", fix: "Changements demandés sur la V{x}", say: "Message du client", pick: "Maquette choisie" };
/* Salon : une commande payée, ou une demande qui attend sa réponse. */
const ROOM = "select o.*, 'order' as room from orders o where o.id = $1 and o.stage is not null";
async function roomRow(id, q = sql, lock = "") {
  const [o] = await q(`${ROOM} ${lock && "for update"}`, [id]);
  if (o) return { kind: "order", id, row: o };
  const [l] = await q(`select * from leads where id = $1 ${lock && "for update"}`, [id]);
  return l ? { kind: "lead", id, row: l } : null;
}
const holds = (who, r) => (r.kind === "order" ? isMine(who, r.row) : asks(who, r.row.marks));
export async function roomFor(request, id, enzo) {
  const r = await roomRow(id);
  if (!r || (!enzo && !holds(await visitor(request), r)) || (r.kind === "order" && r.row.status !== "paid")) throw new Refus(404, "unknown");
  return { kind: r.kind, id };
}
/* Un fichier pas encore envoyé n'est vu que de son auteur, dans sa page : il ne se lit pas ici. */
export const canSee = async (request, f) => {
  if (!f.step_id) return false;
  const who = await visitor(request);
  return f.marks ? asks(who, f.marks) : isMine(who, f);
};
const picked = (v) => {
  const ids = Array.isArray(v) ? [...new Set(v)] : [];
  if (ids.length > 40 || !ids.every(isKey)) throw new Refus(400, "files");
  return ids;
};

/* La demande devient une commande : la conversation la suit. */
export async function moveTalk(q, lead, order) {
  if (!lead || !order) return;
  await q("update step_files set room = $2 where room = $1", [lead, order]);
  await q("update steps set order_id = $2, lead_id = null where lead_id = $1", [lead, order]);
  /* ce qui était lu le reste */
  await q("update orders o set seen_at = coalesce(o.seen_at, l.seen_at), read_at = coalesce(o.read_at, l.read_at), told_at = coalesce(o.told_at, l.told_at), tell = o.tell or l.tell, hush = o.hush or l.hush from leads l where l.id = $1 and o.id = $2", [lead, order]);
}

/* Lien pour rouvrir une demande depuis un autre appareil. Seul, il n'ouvre rien : avec un compte, il faut entrer ; sans compte, redonner l'e-mail ou le téléphone de la demande. */
const sameContact = (a, b) => (isMail(b) ? a.toLowerCase() === b.toLowerCase() : a.replace(/\D/g, "").length >= 8 && a.replace(/\D/g, "").slice(-9) === b.replace(/\D/g, "").slice(-9));
const signAsk = (id, until) => crypto.createHmac("sha256", `demande:${config().db}`).update(`${id}.${until}`).digest("base64url");
export function askLink(l) {
  const until = Date.now() + 30 * 864e5;
  return siteLink(`${pagePath(l.lang, "/suivi")}#demande.${l.id}.${until}.${signAsk(l.id, until)}`);
}
export async function openAsk(request, i) {
  await limit(ip(request), "espace", 20, 15);
  const [, id, until, sig] = String(i.pass || "").split(".");
  const want = signAsk(id, until);
  if (!isKey(id) || !(Number(until) > Date.now()) || !sig || sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) throw new Refus(403, "link");
  const [l] = await sql("select contact, marks, exists (select 1 from clients c where c.id::text = any(l.marks)) as kept from leads l where id = $1", [id]);
  if (!l) throw new Refus(403, "link");
  if (asks(await visitor(request), l.marks)) return {};
  if (l.kept) throw new Refus(403, "account");
  if (!i.contact) throw new Refus(403, "check");
  await limit(id, "lien", 8, 60);
  if (!sameContact(line(i.contact, 160), l.contact)) throw new Refus(403, "contact");
  const { who, headers } = await welcome(request);
  await sql("update leads set marks = (array_remove(marks, $2) || $2::text)[greatest(1, cardinality(array_remove(marks, $2)) - 3):] where id = $1", [id, who.client || who.mark]);
  return headers;
}

/* Réponses du client : valider, demander des changements, écrire. */
export async function answer(request, i) {
  const who = await visitor(request);
  if (!who) throw new Refus(401, "login");
  await limit(who.mark, "reponse", 40, 30);
  const word = text(i.word, 4000);
  const files = i.do === "ok" ? [] : picked(i.files);
  const link = i.do === "say" && i.link ? transferUrl(i.link) : "";
  if (i.do === "say" && i.link && !link) throw new Refus(400, "link");
  if (!["ok", "pick"].includes(i.do) && !word && !files.length && !link) throw new Refus(400, "empty");
  const loud = await tx(async (q) => {
    const r = await roomRow(i.id, q, "lock");
    if (!r || !holds(who, r)) throw new Refus(404, "unknown");
    const o = r.row;
    if (r.kind === "order" ? o.status !== "paid" : o.status === "lost" || !["say", "pick"].includes(i.do)) throw new Refus(409, "stage");
    /* un écran resté ouvert ne valide pas une autre version que celle affichée */
    if (["ok", "fix"].includes(i.do) && (o.stage !== "review" || i.version !== o.version)) throw new Refus(409, "stage");
    if (i.do === "pick") {
      /* une maquette se choisit parmi celles montrées, avant la construction du site */
      const [m] = Number.isInteger(i.mock) && i.mock > 0 ? await q(`select 1 from steps where ${r.kind}_id = $1 and by = 'me' and mock = $2`, [o.id, i.mock]) : [];
      if (!m || (r.kind === "order" && !["learn", "sketch", "build"].includes(o.stage))) throw new Refus(409, "stage");
    }
    const stage = { ok: "launch", fix: "fix" }[i.do] ?? "";
    if (stage) await q("update orders set stage = $2, due = null, updated_at = now() where id = $1", [o.id, stage]);
    const [s] = await q(`insert into steps (${r.kind}_id, by, stage, version, word, mock, link) values ($1, 'client', $2, $3, $4, $5, $6) returning id`, [o.id, stage, o.version ?? 0, i.do === "ok" ? "" : word, i.do === "pick" ? i.mock : 0, link]);
    await attach(q, files, o.id, "client", s.id);
    const what = TOLD[i.do].replace("{x}", o.version);
    const more = files.length ? `\n\n${files.length} fichier${files.length > 1 ? "s" : ""}, à voir dans la gestion : ${siteLink("/gestion")}` : link ? `\n\nSes fichiers : ${link}` : "";
    /* en silencieux, un message attend dans la gestion. Une validation, un changement ou un choix préviennent toujours. */
    if (o.hush && i.do === "say") return false;
    if (mailReady()) await alertMail(q, `answer-${o.id}-${s.id}`, `${what} : ${r.kind === "order" ? orderRef(o.number) : o.code}`, `${o.customer_name || o.name || "Client"}, ${o.label || o.trade || "demande"}\n\n${i.do === "ok" ? "Vous pouvez préparer la mise en ligne." : i.do === "pick" ? `Maquette ${i.mock}.` : word}${more}`);
    return true;
  });
  await Promise.all([flush(), loud && ring()]);
}

/* « Vu » ne se dit que si tout ce qui est arrivé était à l'écran : un message reçu entre-temps annule, la page se remet à jour et recommence. */
async function look(kind, id, col, by, at) {
  const upto = typeof at === "string" && !Number.isNaN(Date.parse(at)) ? new Date(at) : null;
  const [r] = await sql(
    `update ${kind}s set ${col} = now()${col === "read_at" ? ", told_at = case when tell then now() else told_at end" : ""} where id = $1 and ($3::timestamptz is null or not exists (select 1 from steps where ${kind}_id = $1 and by = $2 and date_trunc('milliseconds', at) > $3)) returning ${col} as at`,
    [id, by, upto]
  );
  return r?.at ?? null;
}
/* Enzo choisit, client par client, s'il montre qu'il a lu et si ses messages sonnent. Un « vu » déjà montré n'est pas repris. */
export async function quiet(i) {
  const r = await roomRow(i.id);
  if (!r) throw new Refus(404, "unknown");
  if (typeof i.tell !== "boolean" && typeof i.hush !== "boolean") throw new Refus(400, "invalid");
  await sql(`update ${r.kind}s set told_at = case when $2 then coalesce(read_at, told_at) else told_at end, tell = coalesce($2, tell), hush = coalesce($3, hush) where id = $1`, [i.id, i.tell ?? null, i.hush ?? null]);
}
/* Enzo a ouvert la conversation. */
export async function readBy(id, at) {
  const r = await roomRow(id);
  if (!r) throw new Refus(404, "unknown");
  return look(r.kind, id, "read_at", "client", at);
}

/* Le client a les messages sous les yeux : Enzo le voit, et le compteur retombe. */
export async function seen(request, i) {
  const who = await visitor(request);
  const r = who && (await roomRow(i.id));
  if (!r || !holds(who, r)) throw new Refus(who ? 404 : 401, who ? "unknown" : "login");
  await look(r.kind, i.id, "seen_at", "me", i.at);
}

/* Le client demande à être prévenu sur cet appareil, pour ses conversations. */
export async function bell(request, i) {
  const who = await visitor(request);
  if (!who) throw new Refus(401, "login");
  await limit(who.mark, "sonnette", 20, 30);
  if (i.do === "bell.key") return { key: await publicKey() };
  if (typeof i.endpoint !== "string" || !goodEndpoint(i.endpoint)) throw new Refus(400, "endpoint");
  if (i.do === "bell.off") {
    await sql("delete from bells where endpoint = $1", [i.endpoint]);
    return { ok: true };
  }
  const { projects } = await space(who);
  for (const p of projects) {
    await sql("insert into bells (endpoint, room) values ($1, $2) on conflict do nothing", [i.endpoint, p.id]);
    /* quatre appareils au plus par conversation */
    await sql("delete from bells where room = $1 and endpoint not in (select endpoint from bells where room = $1 order by created_at desc limit 4)", [p.id]);
  }
  return { ok: true };
}

/* Une étape cochée dans le parcours. Le client ne le voit pas. */
export async function setPath(id, path) {
  const list = path && typeof path === "object" && !Array.isArray(path) ? Object.entries(path) : [];
  const good = ([k, v]) => /^\+?[a-z]{2,12}$/.test(k) && (typeof v === "boolean" || (Number.isInteger(v) && v > 0 && v < 2147483648));
  if (!list.length || list.length > 10 || !list.every(good)) throw new Refus(400, "invalid");
  const r = await roomRow(id);
  if (!r) throw new Refus(404, "unknown");
  await sql(`update ${r.kind}s set path = path || $2::jsonb where id = $1`, [id, JSON.stringify(Object.fromEntries(list))]);
}

/* Fiche d'un client, tenue par Enzo : ses coordonnées, une note, la pause, le rangement. */
export async function manage(i) {
  const set = {};
  if (i.name !== undefined) set.customer_name = line(i.name, 80) || null;
  if (i.phone !== undefined) {
    set.customer_phone = line(i.phone, 24) || null;
    if (set.customer_phone && !isPhone(set.customer_phone)) throw new Refus(400, "phone");
  }
  if (i.email !== undefined) {
    set.customer_email = line(i.email, 160).toLowerCase() || null;
    if (set.customer_email && !isMail(set.customer_email)) throw new Refus(400, "contact");
  }
  if (i.note !== undefined) set.note = text(i.note, 4000);
  if (typeof i.paused === "boolean") set.paused = i.paused;
  if (typeof i.archived === "boolean") set.archived_at = i.archived ? new Date() : null;
  const keys = Object.keys(set);
  if (!keys.length) throw new Refus(400, "invalid");
  const [o] = await sql(`update orders set ${keys.map((k, n) => `${k} = $${n + 2}`).join(", ")}, updated_at = now() where id = $1 and stage is not null returning number`, [i.id, ...Object.values(set)]);
  if (!o) throw new Refus(404, "unknown");
  return orderRef(o.number);
}

/* Un message d'Enzo parti trop vite. Ceux du client et les étapes restent. */
export async function unsay(id, step) {
  return tx(async (q) => {
    /* ses fichiers partent avec lui */
    const [s] = Number.isSafeInteger(step) ? await q("delete from steps where id = $1 and (order_id = $2 or lead_id = $2) and by = 'me' and stage = '' returning id", [step, id]) : [];
    if (!s) throw new Refus(404, "unknown");
  });
}

/* Messages, images et accès effacés. Le paiement reste : la loi demande de le garder. */
export async function forget(id) {
  return tx(async (q) => {
    const [o] = await q("select number, client_id from orders where id = $1 and stage is not null for update", [id]);
    if (!o) throw new Refus(404, "unknown");
    await q("delete from steps where order_id = $1", [id]);
    await q("delete from step_files where room = $1", [id]);
    await q("delete from bells where room = $1 or room = (select lead_id from orders where id = $1)", [id]);
    await q("delete from mails where key like $1 or key like $2 or key like $3", [`step-${id}-%`, `answer-${id}-%`, `access-${id}-%`]);
    await q("update orders set client_id = null, buyer = null, seen_at = null, read_at = null, told_at = null, note = '', paused = false, archived_at = coalesce(archived_at, now()), updated_at = now() where id = $1", [id]);
    /* un autre site en cours garde son accès */
    if (o.client_id) await dropIdle(q, [o.client_id]);
    return orderRef(o.number);
  });
}

/* Deux ou trois maquettes montrées d'un coup : un lien ou une image chacune. Tout part, ou rien. */
export async function showMocks(i) {
  if (!Array.isArray(i.list) || !i.list.length || i.list.length > 3) throw new Refus(400, "empty");
  const list = i.list.map((x) => {
    const link = cleanUrl(x?.link, 800);
    if (x?.link && !link) throw new Refus(400, "link");
    const files = picked(x?.file ? [x.file] : []);
    if (!link && !files.length) throw new Refus(400, "empty");
    return { link, files };
  });
  const word = text(i.word, 4000);
  const out = await tx(async (q) => {
    const r = await roomRow(i.id, q, "lock");
    if (!r || (r.kind === "order" && r.row.status !== "paid")) throw new Refus(404, "unknown");
    const o = r.row;
    if (r.kind === "order" && !["learn", "sketch", "build"].includes(o.stage)) throw new Refus(409, "stage");
    const lead = r.kind === "lead";
    const [{ n }] = await q(`select coalesce(max(mock), 0)::int as n from steps where ${r.kind}_id = $1 and by = 'me'`, [o.id]);
    let last;
    /* les maquettes font avancer le suivi du client */
    const stage = !lead && o.stage === "learn" ? "sketch" : "";
    if (stage) await q("update orders set stage = $2, updated_at = now() where id = $1", [o.id, stage]);
    for (const [k, x] of list.entries()) {
      [last] = await q(`insert into steps (${r.kind}_id, by, version, word, link, mock, stage) values ($1, 'me', $2, $3, $4, $5, $6) returning id`, [o.id, o.version ?? 0, k ? "" : word, x.link, n + k + 1, k ? "" : stage]);
      await attach(q, x.files, o.id, "me", last.id);
    }
    const to = lead ? (isMail(o.contact) ? o.contact : "") : o.customer_email;
    if (to && mailReady())
      await queue(q, { key: `${lead ? "talk" : "step"}-${o.id}-${last.id}`, to, replyTo: config().owner, ...clientMail("talk", o.lang, { ref: lead ? o.code : orderRef(o.number), word: word ? `\n${word}\n` : "", link: lead ? askLink(o) : siteLink(pagePath(o.lang, "/suivi")) }) });
    return { ref: lead ? o.code : orderRef(o.number), n: list.length, rooms: [o.id, o.lead_id] };
  });
  await Promise.all([flush(), ringClient(out.rooms)]);
  return out;
}

/* Avancée annoncée depuis la gestion. */
export async function advance(i, stages) {
  const word = text(i.word, 4000);
  const link = cleanUrl(i.link, 800);
  if (i.link && !link) throw new Refus(400, "link");
  if (i.stage && !stages.includes(i.stage)) throw new Refus(400, "invalid");
  const files = picked(i.files);
  if (!i.stage && !word && !link && !files.length) throw new Refus(400, "empty");
  if (i.stage === "review" && !link) throw new Refus(400, "need_link");
  if (i.due && (!/^\d{4}-\d{2}-\d{2}$/.test(i.due) || Number.isNaN(Date.parse(i.due)))) throw new Refus(400, "invalid");
  const out = await tx(async (q) => {
    const r = await roomRow(i.id, q, "lock");
    if (!r || (r.kind === "order" ? r.row.status !== "paid" : i.stage)) throw new Refus(404, "unknown");
    const o = r.row;
    if (r.kind === "lead") {
      const [s] = await q("insert into steps (lead_id, by, word, link) values ($1, 'me', $2, $3) returning id", [o.id, word, link]);
      await attach(q, files, o.id, "me", s.id);
      if (isMail(o.contact) && mailReady()) await queue(q, { key: `talk-${o.id}-${s.id}`, to: o.contact, replyTo: config().owner, ...clientMail("talk", o.lang, { ref: o.code, word: word ? `\n${word}\n` : "", link: askLink(o) }) });
      return { ref: o.code, title: "", stage: false, rooms: [o.id] };
    }
    const version = o.version + (i.stage === "review" ? 1 : 0);
    await q("update orders set stage = coalesce($2, stage), version = $3, due = case when $5 then $4::date else due end, updated_at = now() where id = $1", [o.id, i.stage || null, version, i.due || null, Boolean(i.stage) || Boolean(i.due)]);
    const [s] = await q("insert into steps (order_id, by, stage, version, word, link) values ($1, 'me', $2, $3, $4, $5) returning id", [o.id, i.stage || "", version, word, link]);
    await attach(q, files, o.id, "me", s.id);
    const title = nameOf(o.lang, i.stage || o.stage, version);
    /* sans service d'e-mails, rien ne s'entasse : le suivi suffit */
    if (o.customer_email && mailReady())
      await queue(q, {
        key: `step-${o.id}-${s.id}`,
        to: o.customer_email,
        replyTo: config().owner,
        ...clientMail("step", o.lang, { ref: orderRef(o.number), title, word: word ? `\n${word}\n` : "", link: siteLink(pagePath(o.lang, "/suivi")) }),
      });
    return { ref: orderRef(o.number), title: nameOf("fr", i.stage || o.stage, version), stage: Boolean(i.stage), rooms: [o.id, o.lead_id] };
  });
  await Promise.all([flush(), ringClient(out.rooms)]);
  return out;
}
