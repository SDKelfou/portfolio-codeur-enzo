import crypto from "node:crypto";
import { promisify } from "node:util";
import { cleanUrl } from "./brief/catalog.js";
import { config, pagePath } from "./config.js";
import { sql, tx } from "./db.js";
import { dropPass } from "./files.js";
import { Refus, ip, isKey, isMail, isPhone, limit, line, text } from "./http.js";
import { siteLink } from "./link.js";
import { alertMail, flush, mailReady, orderRef, queue } from "./mails.js";
import { ring } from "./push.js";
import { nameOf } from "./track.js";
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
  const [s] = await sql("select s.mark, s.client_id as client, c.email from client_sessions s left join clients c on c.id = s.client_id where s.mark = $1 and s.expires_at > now()", [mark(t)]);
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

/* Projet dessiné après le paiement : il rejoint la commande de ce client. */
export async function attachLead(q, who, lead) {
  if (!who) return;
  await q(`update orders set lead_id = $3 where id = (select o.id from orders o where ${MINE} and o.stage is not null and o.lead_id is null and o.status = 'paid' order by o.paid_at desc limit 1)`, [...owned(who), lead]);
}

/* Ce qu'il faut pour dessiner l'aperçu, rien d'autre. */
const SHOWN = ["name", "sector", "sectorText", "goal", "site", "styles", "palette", "colors", "font", "render", "pages", "features", "langs"];

export async function space(who) {
  const base = { mail: mailReady(), email: who?.email ?? null, away: (await siteSet()).away };
  if (!who) return { ...base, projects: [] };
  const list = await sql(
    `select o.*, to_char(o.due, 'YYYY-MM-DD') as day, l.brief from orders o left join leads l on l.id = o.lead_id
     where ${MINE} and o.stage is not null and o.status in ('paid','refunded') order by o.paid_at desc limit 20`,
    owned(who)
  );
  const ids = list.map((o) => o.id);
  const [steps, rests, dues] = await Promise.all([
    sql("select order_id, stage, version, by, word, link, pic, at from steps where order_id = any($1) order by id", [ids]),
    sql("select o.*, d.order_id as parent from orders o join quotes d on d.id = o.quote_id where d.order_id = any($1) and o.status in ('paid','refunded') order by o.paid_at", [ids]),
    sql(
      `select d.order_id, d.code, d.amount from quotes d where d.order_id = any($1) and d.cancelled_at is null and d.valid_until >= (now() at time zone 'Europe/Paris')::date
       and not exists (select 1 from orders o where o.quote_id = d.id and o.status in ('processing','paid','refunded')) order by d.created_at desc`,
      [ids]
    ),
  ]);
  const pay = (o) => ({ ref: orderRef(o.number), label: clientLabel(o), amount: o.amount / 100, refunded: o.refunded / 100, at: o.paid_at });
  return {
    ...base,
    /* l'adresse donnée au paiement devient l'identifiant */
    suggest: who.client ? null : (list.find((o) => o.customer_email)?.customer_email ?? null),
    projects: list.map((o) => {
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
        steps: steps.filter((s) => s.order_id === o.id).map(({ order_id: _o, ...s }) => s),
        pays: [pay(o), ...rests.filter((r) => r.parent === o.id).map(pay)],
        rest: due && o.status === "paid" ? { code: due.code, amount: due.amount / 100 } : null,
        brief: o.brief ? Object.fromEntries(SHOWN.filter((k) => o.brief[k]).map((k) => [k, o.brief[k]])) : null,
        files: o.lead_id ? `/fichiers#${dropPass(o.lead_id)}` : null,
      };
    }),
  };
}

/* Mots de passe : seule une empreinte lente est gardée. */
async function seal(password) {
  const salt = crypto.randomBytes(16);
  return `${salt.toString("base64url")}.${(await scrypt(password, salt, 32)).toString("base64url")}`;
}
const NONE = `${Buffer.alloc(16).toString("base64url")}.${Buffer.alloc(32).toString("base64url")}`;
async function fits(password, secret) {
  const [salt, good] = (secret || NONE).split(".").map((x) => Buffer.from(x, "base64url"));
  return crypto.timingSafeEqual(await scrypt(password, salt, 32), good) && Boolean(secret);
}
const good = (p) => typeof p === "string" && p.length >= 8 && p.length <= 200;

/* Lien d'accès : 30 jours, et il ne sert qu'une fois, car il dépend du mot de passe en place. */
const sign = (id, until, secret) => crypto.createHmac("sha256", `espace:${config().db}`).update(`${id}.${until}.${secret || ""}`).digest("base64url");
const holder = async (id, q = sql, lock = "") => (await q(`select o.id, o.customer_email, o.client_id, o.lang, c.secret, c.email from orders o left join clients c on c.id = o.client_id where o.id = $1 and o.stage is not null and o.status in ('paid','refunded') ${lock}`, [id]))[0];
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
  return tx((q) => enter(q, c.id, before));
}

export async function logout(request) {
  const who = await visitor(request);
  if (who) await sql("delete from client_sessions where mark = $1", [who.mark]);
  return cookie("", 0);
}

export async function peek(request, i) {
  await limit(ip(request), "espace", 20, 15);
  const o = await openLink(i.pass);
  return { email: o.email || o.customer_email };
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
      o = await openLink(i.pass, q, "for update of o");
      email = o.email || o.customer_email?.toLowerCase();
    } else {
      if (!before || before.client) throw new Refus(401, "login");
      [o] = await q("select id, customer_email from orders where buyer = $1 and client_id is null and stage is not null and status = 'paid' and customer_email is not null order by paid_at desc limit 1", [before.mark]);
      if (!o) throw new Refus(401, "login");
      email = o.customer_email.toLowerCase();
    }
    if (!email) throw new Refus(400, "email");
    const [c] = await q(
      `insert into clients (email, secret) values ($1, $2) on conflict (email) do ${i.pass ? "update set secret = excluded.secret" : "nothing"} returning id`,
      [email, secret]
    );
    if (!c) throw new Refus(409, "exists");
    if (i.pass) {
      await q("delete from client_sessions where client_id = $1", [c.id]);
      await q("update orders set client_id = $1 where id = $2 and client_id is null", [c.id, o.id]);
    }
    return enter(q, c.id, before?.client && before.client !== c.id ? null : before);
  });
}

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
  if (o) {
    const link = await accessLink(o.id);
    await tx((q) => queue(q, { key: `access-${o.id}-${Date.now()}`, to: email, replyTo: config().owner, ...clientMail("access", o.lang, { link }) }));
    await flush();
  }
  return { mail: true };
}

const TOLD = { ok: "V{x} validée", fix: "Changements demandés sur la V{x}", say: "Message du client" };
/* Une image ne sert qu'à celui qui l'a envoyée, dans la commande où il l'a mise. */
async function ownPic(q, pic, order, by) {
  if (!pic) return null;
  const [f] = isKey(pic) ? await q("select id from step_files where id = $1 and order_id = $2 and by = $3", [pic, order, by]) : [];
  if (!f) throw new Refus(400, "pic");
  return f.id;
}

/* Commande de ce client, pour y joindre une image. */
export async function mine(request, id) {
  const who = await visitor(request);
  const [o] = who ? await sql(`select o.id from orders o where ${MINE} and o.id = $3 and o.stage is not null and o.status = 'paid'`, [...owned(who), id]) : [];
  if (!o) throw new Refus(404, "unknown");
  return o.id;
}

/* Réponses du client : valider, demander des changements, écrire. */
export async function answer(request, i) {
  const who = await visitor(request);
  if (!who) throw new Refus(401, "login");
  await limit(who.mark, "reponse", 20, 30);
  const word = text(i.word, 4000);
  if (i.do !== "ok" && !word && !(i.do === "say" && i.pic)) throw new Refus(400, "empty");
  await tx(async (q) => {
    const [o] = await q(`select o.* from orders o where ${MINE} and o.id = $3 and o.stage is not null for update`, [...owned(who), i.id]);
    if (!o) throw new Refus(404, "unknown");
    if (o.status !== "paid") throw new Refus(409, "stage");
    /* un écran resté ouvert ne valide pas une autre version que celle affichée */
    if (i.do !== "say" && (o.stage !== "review" || i.version !== o.version)) throw new Refus(409, "stage");
    const stage = { ok: "launch", fix: "fix", say: "" }[i.do];
    if (stage) await q("update orders set stage = $2, due = null, updated_at = now() where id = $1", [o.id, stage]);
    const [s] = await q("insert into steps (order_id, by, stage, version, word, pic) values ($1, 'client', $2, $3, $4, $5) returning id", [o.id, stage, o.version, i.do === "ok" ? "" : word, i.do === "ok" ? null : await ownPic(q, i.pic, o.id, "client")]);
    const what = TOLD[i.do].replace("{x}", o.version);
    if (mailReady()) await alertMail(q, `answer-${o.id}-${s.id}`, `${what} : ${orderRef(o.number)}`, `${o.customer_name || "Client"}, ${o.label}\n\n${i.do === "ok" ? "Vous pouvez préparer la mise en ligne." : word || "Une image, à voir dans la gestion."}`);
  });
  await Promise.all([flush(), ring()]);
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
    const [s] = Number.isSafeInteger(step) ? await q("delete from steps where id = $1 and order_id = $2 and by = 'me' and stage = '' returning pic", [step, id]) : [];
    if (!s) throw new Refus(404, "unknown");
    if (s.pic) await q("delete from step_files where id = $1", [s.pic]);
  });
}

/* Messages, images et accès effacés. Le paiement reste : la loi demande de le garder. */
export async function forget(id) {
  return tx(async (q) => {
    const [o] = await q("select number, client_id from orders where id = $1 and stage is not null for update", [id]);
    if (!o) throw new Refus(404, "unknown");
    await q("delete from steps where order_id = $1", [id]);
    await q("delete from step_files where order_id = $1", [id]);
    await q("delete from mails where key like $1 or key like $2 or key like $3", [`step-${id}-%`, `answer-${id}-%`, `access-${id}-%`]);
    await q("update orders set client_id = null, buyer = null, note = '', paused = false, archived_at = coalesce(archived_at, now()), updated_at = now() where id = $1", [id]);
    /* un autre site en cours garde son accès */
    if (o.client_id) await q("delete from clients c where id = $1 and not exists (select 1 from orders o where o.client_id = c.id and o.stage is not null)", [o.client_id]);
    return orderRef(o.number);
  });
}

/* Avancée annoncée depuis la gestion. */
export async function advance(i, stages) {
  const word = text(i.word, 4000);
  const link = cleanUrl(i.link, 800);
  if (i.link && !link) throw new Refus(400, "link");
  if (i.stage && !stages.includes(i.stage)) throw new Refus(400, "invalid");
  if (!i.stage && !word && !link && !i.pic) throw new Refus(400, "empty");
  if (i.stage === "review" && !link) throw new Refus(400, "need_link");
  if (i.due && (!/^\d{4}-\d{2}-\d{2}$/.test(i.due) || Number.isNaN(Date.parse(i.due)))) throw new Refus(400, "invalid");
  const out = await tx(async (q) => {
    const [o] = await q("select * from orders where id = $1 and stage is not null and status = 'paid' for update", [i.id]);
    if (!o) throw new Refus(404, "unknown");
    const version = o.version + (i.stage === "review" ? 1 : 0);
    await q("update orders set stage = coalesce($2, stage), version = $3, due = case when $5 then $4::date else due end, updated_at = now() where id = $1", [o.id, i.stage || null, version, i.due || null, Boolean(i.stage) || Boolean(i.due)]);
    const [s] = await q("insert into steps (order_id, by, stage, version, word, link, pic) values ($1, 'me', $2, $3, $4, $5, $6) returning id", [o.id, i.stage || "", version, word, link, await ownPic(q, i.pic, o.id, "me")]);
    const title = nameOf(o.lang, i.stage || o.stage, version);
    /* sans service d'e-mails, rien ne s'entasse : le suivi suffit */
    if (o.customer_email && mailReady())
      await queue(q, {
        key: `step-${o.id}-${s.id}`,
        to: o.customer_email,
        replyTo: config().owner,
        ...clientMail("step", o.lang, { ref: orderRef(o.number), title, word: word ? `\n${word}\n` : "", link: siteLink(pagePath(o.lang, "/suivi")) }),
      });
    return { ref: orderRef(o.number), title: nameOf("fr", i.stage || o.stage, version), stage: Boolean(i.stage) };
  });
  await flush();
  return out;
}
