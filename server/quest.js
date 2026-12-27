import { chosen, shown } from "./brief/prompts.js";
import { PLUGS, guess } from "./plugs.js";

/* Le parcours d'un client, partagé entre l'écran d'Enzo et l'accès de Claude : les deux disent toujours la même chose. */

/* Le bon rythme, en heures : ni bâclé, ni oublié. C'est un conseil, jamais un message automatique. */
const PACE = { send: [24, 72], news: [24, 72], show: [96, 240], fix: [24, 72], online: [24, 72] };
/* jamais tard le soir ni tôt le matin, à l'heure de Paris : le serveur, lui, vit ailleurs */
const daytime = (t) => {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Europe/Paris" }).format(t)) % 24;
  const wait = h >= 19 ? 34 - h : h < 9 ? 10 - h : 0;
  return wait ? Math.floor(t / 36e5) * 36e5 + wait * 36e5 : t;
};
function pace(x, k) {
  if (!PACE[k]) return {};
  const last = (by, stage) => x.steps.findLast((s) => s.by === by && s.stage === stage)?.at;
  const from = k === "send" ? (x.steps.find((s) => s.by === "me")?.at ?? x.at) : k === "fix" ? last("client", "fix") : k === "online" ? last("client", "launch") : (last("me", "build") ?? (k === "show" ? x.at : undefined));
  if (!from) return {};
  const t = +new Date(from);
  const at = daytime(t + PACE[k][0] * 36e5);
  const wait = Date.now() - t;
  return at > Date.now() ? { hold: at } : wait > PACE[k][1] * 36e5 ? { late: Math.floor(wait / 864e5) } : {};
}
/* le client a reçu un message qui parle de ce devis */
export const told = (x) => Boolean(x.quoted || (x.bill && x.steps.some((s) => s.by === "me" && s.word.includes(x.bill.code))));

export const plugsOf = (x) => {
  const on = guess(x.brief, x.facts);
  return PLUGS.filter((p) => x.path[`+${p.k}`] ?? on.includes(p.k));
};
export const pickOf = (x) => (typeof x.path.pick === "number" ? x.path.pick : 0) || chosen(x.steps);

/* Le parcours de ce client, du bonjour à la mise en ligne. */
export function questOf(x) {
  const lead = x.stage === "ask";
  const live = x.stage === "online";
  const past = (...s) => live || s.includes(x.stage);
  const seen = x.version > 0 || past("review", "fix", "launch");
  const picked = seen || Boolean(pickOf(x) || x.path.pick);
  const sent = picked || shown(x.steps).length > 0 || Boolean(x.path.send);
  /* une nouvelle donnée depuis le début du travail */
  const from = x.steps.findLastIndex((s) => s.by === "me" && s.stage === "build");
  const begun = from >= 0 && x.steps.slice(from + 1).some((s) => s.by === "me");
  const fixed = x.stage === "fix" && x.path.fix === x.version;
  const plugs = plugsOf(x).map((p) => ({ k: p.k, title: p.title, done: live || (seen && p.when === "before") || Boolean(x.path[p.k]), plug: p }));
  const last = plugs.filter((p) => p.k === "domain");
  const after = plugs.filter((p) => p.plug.when === "after" && p.k !== "domain");
  const scope = plugs.filter((p) => p.k === "scope");
  const before = plugs.filter((p) => p.plug.when === "before" && p.k !== "scope");
  const list = [
    { k: "hello", title: "Dire bonjour", done: sent || x.steps.some((s) => s.by === "me") || Boolean(x.path.hello) },
    { k: "price", title: "Annoncer un prix", done: sent || !lead || Boolean(x.path.price) },
    ...scope,
    { k: "ask", title: "Créer 3 maquettes", done: sent || Boolean(x.path.ask) },
    { k: "send", title: "Lui montrer les maquettes", done: sent },
    { k: "pick", title: "Attendre son choix", done: picked, wait: true },
    { k: "deal", title: "Recevoir l'acompte", done: !lead || Boolean(x.path.deal), wait: told(x) },
    ...before,
    { k: "start", title: "Annoncer le début", done: seen || x.stage === "build" || Boolean(x.path.start) },
    { k: "build", title: "Créer le site complet", done: seen || Boolean(x.path.build) },
    ...after,
    { k: "news", title: "Donner des nouvelles", done: seen || begun || Boolean(x.path.news) },
    { k: "show", title: "Montrer la première version", done: seen },
    { k: "fix", title: x.stage === "review" ? "Attendre son avis" : fixed ? "Montrer les changements" : "Faire ses changements", done: past("launch"), wait: x.stage === "review" },
    ...last,
    { k: "balance", title: "Recevoir le solde", done: live || Boolean(x.path.balance) || x.steps.some((s) => s.stage === "balance"), wait: !lead && told(x) },
    { k: "online", title: "Mettre en ligne", done: live },
  ];
  /* une correction demandée passe avant tout le reste */
  const now = x.stage === "fix" ? list.findIndex((s) => s.k === "fix") : list.findIndex((s) => !s.done);
  const on = list[now];
  if (on) {
    Object.assign(on, pace(x, on.k));
    /* les changements se font tout de suite ; seul l'envoi attend */
    if (on.hold && (on.k !== "fix" || fixed)) on.wait = true;
  }
  return { list, now: now < 0 ? list.length : now };
}

/* De quoi tracer le parcours et écrire les consignes pour Claude : la fiche complète, sinon ce que la personne a dit. */
const sheet = (l) => {
  const drive = l?.drive;
  return {
    brief: l?.brief ? { ...l.brief, ...(drive ? { drive: drive.url, ...(drive.assets.length ? { assets: drive.assets } : {}) } : {}) } : null,
    info: l ? { ref: l.code, at: l.created_at, lang: l.lang, received: (l.files ?? []).map((f) => f.key) } : undefined,
    facts: l ? [["Métier", l.trade], ["Besoins", l.goals], ["Formule", l.offer], ["Pour quand", l.deadline], ["Site actuel", l.site], ["Message", l.message]] : [],
  };
};
export const leadWork = (l, bills = []) => ({ id: l.id, name: l.name, stage: "ask", at: l.created_at, bill: bills.find((b) => b.lead === l.id && !b.order && b.state === "open"), version: 0, steps: l.steps, lang: l.lang, rest: null, quoted: l.status === "sent", path: l.path ?? {}, ...sheet(l) });
/* ce qui était coché avant le paiement reste coché */
export const orderWork = (o, l, bills = []) => {
  const x = sheet(l);
  return { id: o.id, name: o.name || o.email || o.ref, at: o.at, bill: bills.find((b) => b.order === o.id && b.state === "open"), stage: o.stage, version: o.version, steps: o.steps, lang: o.lang, rest: o.rest, path: { ...l?.path, ...o.path }, ...x, facts: [...x.facts, ["Formule", o.label]] };
};

/* Tous les clients en cours, et l'ordre dans lequel s'en occuper : répondre d'abord, avancer ensuite. */
export const ended = (o) => o.archived || o.stage === "online" || o.status === "refunded";
export function agenda({ orders, leads, quotes }) {
  const clients = orders.filter((o) => o.stage && (o.status === "paid" || o.status === "refunded"));
  const running = [
    ...clients.filter((o) => !ended(o) && !o.paused).map((o) => orderWork(o, leads.find((l) => l.id === o.lead), quotes)),
    ...leads.filter((l) => !["won", "lost"].includes(l.status) && !clients.some((o) => o.lead === l.id)).map((l) => leadWork(l, quotes)),
  ];
  const works = running.map((x) => {
    const { list, now } = questOf(x);
    const last = x.steps.at(-1);
    const talk = last?.by === "client" && !last.mock && !last.stage;
    return { id: x.id, name: x.name, k: list[now]?.k ?? "", title: talk ? "Répondre à son message" : (list[now]?.title ?? ""), talk, wait: !talk && (!list[now] || Boolean(list[now].wait)), hold: talk ? 0 : (list[now]?.hold ?? 0), late: list[now]?.late ?? 0, at: last?.at ?? "", n: now, total: list.length };
  });
  const todo = works.filter((x) => !x.wait).sort((x, y) => Number(y.talk) - Number(x.talk) || y.late - x.late || x.at.localeCompare(y.at));
  const later = works.filter((x) => x.wait && x.hold).sort((x, y) => x.hold - y.hold);
  return { running, works, todo, later, waiting: works.filter((x) => x.wait && !x.hold && x.title) };
}
