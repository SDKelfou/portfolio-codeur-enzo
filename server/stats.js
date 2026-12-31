import { sql } from "./db.js";
import { Refus, isKey } from "./http.js";

/* Lectures du site : seulement des mots connus et des nombres, jamais un nom, une adresse IP ou un texte écrit. */
export const ARRIVALS = `(select day, live, max(n)::int as n from (select day, live, n from visits union all select (at at time zone 'Europe/Paris')::date, live, count(distinct sid) from views group by 1, 2) x group by day, live)`;
const MORE = { no: 500, again: 1, gap: 999, taps: 999, rage: 99, dead: 99, back: 1, turns: 99, zoom: 1, err: 99, load: 60000, lag: 10000, shift: 10000 };
const KEY = /^[a-z0-9.-]{1,40}$/;
const count = (v, max) => (Number.isFinite(v) ? Math.max(0, Math.min(max, Math.round(v))) : 0);
/* une liste fermée : un faux nom de robot ne remplit pas la base */
const ROBOTS = ["Googlebot", "Google-InspectionTool", "Bingbot", "GPTBot", "ChatGPT", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Applebot", "Facebook", "Twitterbot", "LinkedInBot", "WhatsApp", "AhrefsBot", "SemrushBot", "Bytespider", "YandexBot", "Lighthouse", "Headless", "Vercel"];
export const countRobot = (agent, live) =>
  sql("insert into robots (day, live, name) values ((now() at time zone 'Europe/Paris')::date, $1, $2) on conflict (day, live, name) do update set n = robots.n + 1", [live, agent === null ? "vous" : ROBOTS.find((r) => agent.toLowerCase().includes(r.toLowerCase())) ?? "autre"]);
export async function keepView(x, live, place = "") {
  if (!isKey(x.id) || !isKey(x.sid) || typeof x.page !== "string" || !/^\/[a-z0-9/-]{0,60}$/.test(x.page) || !/^[a-z]{2}$/.test(x.lang) || !["telephone", "tablette", "ordinateur"].includes(x.device)) throw new Refus(400, "invalid");
  const parts = Object.fromEntries(Object.entries(x.parts && typeof x.parts === "object" ? x.parts : {}).filter(([k]) => KEY.test(k)).slice(0, 30).map(([k, v]) => [k, count(v, 3600)]));
  const more = Object.fromEntries(Object.entries(MORE).map(([k, max]) => [k, count(x.more?.[k], max)]).filter(([, n]) => n));
  const counts = (o) => Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).filter(([k]) => KEY.test(k)).slice(0, 30).map(([k, v]) => [k, count(v, 99)]));
  const hot = counts(x.hot);
  const eyed = counts(x.eyed);
  const acts = (Array.isArray(x.acts) ? x.acts : []).filter((k) => typeof k === "string" && KEY.test(k)).slice(0, 20);
  const trace = (Array.isArray(x.trace) ? x.trace : []).slice(0, 80).filter((e) => Array.isArray(e) && Number.isFinite(e[0]) && /^[paicxhv]$/.test(e[1]) && (e[2] === "" || (typeof e[2] === "string" && KEY.test(e[2])))).map(([t, b, k]) => [count(t, 864e5), b, k]);
  await sql(
    `insert into views (id, sid, live, page, lang, device, source, secs, depth, parts, acts, more, hot, eyed, place, stop, ms, trace) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
     on conflict (id) do update set secs = greatest(views.secs, excluded.secs), depth = greatest(views.depth, excluded.depth), parts = excluded.parts, acts = excluded.acts, more = excluded.more, hot = excluded.hot, eyed = excluded.eyed, stop = excluded.stop, ms = greatest(views.ms, excluded.ms), trace = excluded.trace, last = now()
     where views.sid = excluded.sid and excluded.secs >= views.secs`,
    [x.id, x.sid, live, x.page, x.lang, x.device, typeof x.source === "string" && KEY.test(x.source) ? x.source : "", count(x.secs, 3600), count(x.depth, 100), JSON.stringify(parts), JSON.stringify(acts), JSON.stringify(more), JSON.stringify(hot), JSON.stringify(eyed), place, typeof x.stop === "string" && KEY.test(x.stop) ? x.stop : "", count(x.ms, 864e5), JSON.stringify(trace)]
  );
}

/* Des signes, pas des preuves. Les seuils de vitesse sont ceux de Google : « mauvais » au-delà. */
const SIGNS = {
  rage: (m) => m.rage > 0,
  dead: (m) => m.dead > 1,
  back: (m) => m.back > 0,
  turns: (m) => m.turns > 5,
  zoom: (m) => m.zoom > 0,
  err: (m) => m.err > 0,
  load: (m) => m.load > 4000,
  lag: (m) => m.lag > 500,
  shift: (m) => m.shift > 250,
};
const paris = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", weekday: "short", hourCycle: "h23" });
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
/* lu jusqu'au bout : le bas de la page atteint, et au moins dix secondes dessus */
const read = (v) => v.depth >= 90 && v.secs >= 10;
const mean = (l) => (l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : 0);
const part = (n, all) => (all ? Math.round((n / all) * 100) : 0);
const tally = (list) => {
  const m = new Map();
  for (const k of list) m.set(k, (m.get(k) ?? 0) + 1);
  return [...m].map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n);
};

/* Combien de temps ils restent. La médiane d'abord : une seule visite très longue ne la fausse pas. */
const SPREAD = [["10", 0, 10], ["30", 10, 30], ["60", 30, 60], ["180", 60, 180], ["plus", 180, Infinity]];
const half = (l) => {
  const s = [...l].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length ? Math.round(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0;
};
function lasting(all) {
  const long = all.map((t) => ({ t, s: t.reduce((n, v) => n + v.secs, 0) }));
  const by = (f) => [...Map.groupBy(long, f)].map(([k, l]) => ({ k, n: l.length, secs: half(l.map((x) => x.s)) })).sort((a, b) => b.n - a.n).slice(0, 8);
  const shows = Map.groupBy(all.flatMap((t) => t.flatMap((v) => Object.entries(v.parts).filter(([k]) => k.startsWith("exemple-")))), ([k]) => k);
  return {
    half: half(long.map((x) => x.s)),
    longest: Math.max(0, ...long.map((x) => x.s)),
    spread: SPREAD.map(([k, a, b]) => ({ k, n: long.filter((x) => x.s >= a && x.s < b).length })),
    held: { source: by((x) => x.t[0].source || "direct"), device: by((x) => x.t[0].device), again: by((x) => (x.t[0].more.again ? "revenus" : "nouveaux")) },
    /* temps passé dans chaque exemple ouvert */
    shows: [...shows].map(([k, l]) => ({ k, n: l.length, secs: half(l.map(([, s]) => s)) })).sort((a, b) => b.n * b.secs - a.n * a.secs),
    /* durée d'une visite qui finit par une demande */
    ready: half(long.filter((x) => x.t.some((v) => v.acts.includes("demande"))).map((x) => x.s)),
  };
}

/* Une visite, du début à la fin. Aucun numéro ne sort d'ici : la même personne n'est pas reliée d'un jour à l'autre. */
function journey(t) {
  const end = t.at(-1).trace.at(-1)?.[1] ?? "";
  const left = t.at(-1).trace.findLast((e) => e[1] === "a")?.[2] ?? "";
  return {
    at: t[0].at,
    place: t[0].place,
    source: t[0].source || "direct",
    device: t[0].device,
    lang: t[0].lang,
    again: Boolean(t[0].more.again),
    ms: t.reduce((n, v) => n + (v.ms || v.secs * 1000), 0),
    sent: t.some((v) => v.acts.includes("demande")),
    up: Object.entries(SIGNS).filter(([, f]) => t.some((v) => f(v.more))).map(([k]) => k),
    end: ["email", "telephone", "lien-externe"].includes(left) && /[hx]/.test(end) ? left : end,
    steps: t.map((v) => ({ page: v.page, ms: v.ms || v.secs * 1000, depth: v.depth, trace: v.trace })),
  };
}

export function sum(rows) {
  const trips = Map.groupBy(rows, (v) => v.sid);
  const all = [...trips.values()].map((l) => l.sort((a, b) => (a.more.no ?? 0) - (b.more.no ?? 0) || a.at - b.at));
  /* pour chaque page : d'où l'on y vient, où l'on va ensuite ("" : la personne part) */
  const from = new Map();
  const next = new Map();
  const put = (m, page, k) => m.set(page, [...(m.get(page) ?? []), k]);
  for (const t of all)
    t.forEach((v, i) => {
      put(from, v.page, i ? t[i - 1].page : v.source || "direct");
      put(next, v.page, t[i + 1]?.page ?? "");
    });
  const ends = all.map((t) => t.at(-1));
  const pages = [...Map.groupBy(rows, (v) => v.page)].map(([page, l]) => {
    const keys = [...new Set(l.flatMap((v) => Object.keys(v.parts)))];
    return {
      page,
      n: l.length,
      secs: mean(l.map((v) => v.secs)),
      read: part(l.filter(read).length, l.length),
      depth: mean(l.map((v) => v.depth)),
      out: part(all.filter((t) => t.at(-1).page === page).length, new Set(l.map((v) => v.sid)).size),
      up: part(l.filter((v) => Object.values(SIGNS).some((f) => f(v.more))).length, l.length),
      /* après cette page, la personne avance vers une demande */
      lead: part(all.filter((t) => t.some((v, i) => v.page === page && t.slice(i).some((w) => w.acts.includes("demande") || (w.page === "/configurateur" && page !== w.page)))).length, all.filter((t) => t.some((v) => v.page === page)).length),
      from: tally(from.get(page)).slice(0, 4),
      next: tally(next.get(page)).slice(0, 4),
      acts: tally(l.flatMap((v) => v.acts)).slice(0, 4),
      parts: keys
        .map((k) => {
          const on = l.filter((v) => v.parts[k]);
          /* stop : part de ceux qui l'ont vue et qui ont quitté le site là */
          return { k, seen: part(on.length, l.length), secs: mean(on.map((v) => v.parts[k])), stop: part(on.filter((v) => v.stop === k && ends.includes(v)).length, on.length), hot: part(on.filter((v) => v.hot[k]).length, on.length) };
        })
        .sort((a, b) => b.seen - a.seen || b.secs - a.secs),
    };
  });
  const hours = Array(24).fill(0);
  const week = Array(7).fill(0);
  const grid = Array.from({ length: 7 }, () => Array(24).fill(0));
  for (const t of all) {
    const p = Object.fromEntries(paris.formatToParts(t[0].at).map((x) => [x.type, x.value]));
    hours[Number(p.hour)]++;
    week[WEEK.indexOf(p.weekday)]++;
    grid[WEEK.indexOf(p.weekday)][Number(p.hour)]++;
  }
  const signs = Object.entries(SIGNS)
    .map(([k, f]) => ({ k, n: all.filter((t) => t.some((v) => f(v.more))).length }))
    .filter((x) => x.n)
    .sort((a, b) => b.n - a.n);
  const spots = new Map();
  for (const v of rows) for (const [k, n] of Object.entries(v.hot)) spots.set(`${v.page} ${k}`, (spots.get(`${v.page} ${k}`) ?? 0) + n);
  const loads = rows.map((v) => v.more.load).filter(Boolean).sort((a, b) => a - b);
  return {
    hours,
    week,
    grid,
    signs,
    upset: part(all.filter((t) => t.some((v) => Object.values(SIGNS).some((f) => f(v.more)))).length, all.length),
    spots: [...spots].map(([k, n]) => ({ page: k.split(" ")[0], k: k.split(" ")[1], n })).sort((a, b) => b.n - a.n).slice(0, 8),
    taps: all.length ? Math.round((rows.reduce((n, v) => n + (v.more.taps ?? 0), 0) / all.length) * 10) / 10 : 0,
    again: part(all.filter((t) => t[0].more.again).length, all.length),
    /* trois visites sur quatre font mieux : la mesure retenue par Google */
    load: loads.length ? loads[Math.floor((loads.length - 1) * 0.75)] : 0,
    entries: tally(all.map((t) => t[0].page)).slice(0, 8),
    trail: [...all].sort((a, b) => b[0].at - a[0].at).slice(0, 100).map(journey),
    leaves: tally(ends.map((v) => v.page)).slice(0, 8),
    /* temps total passé sur chaque page, en secondes */
    stay: pages.map((p) => ({ k: p.page, n: rows.reduce((n, v) => n + (v.page === p.page ? v.secs : 0), 0) })).filter((x) => x.n).sort((a, b) => b.n - a.n),
    flows: tally(all.flatMap((t) => [...new Set(t.slice(1).map((v, i) => `${t[i].page} ${v.page}`).filter((k) => k.split(" ")[0] !== k.split(" ")[1]))])).slice(0, 10).map((x) => ({ from: x.k.split(" ")[0], to: x.k.split(" ")[1], n: x.n })),
    /* revenus après une semaine ou plus */
    later: part(all.filter((t) => t[0].more.gap >= 7).length, all.length),
    places: tally(all.map((t) => t[0].place).filter(Boolean)).slice(0, 12),
    eyed: tally(all.flatMap((t) => [...new Set(t.flatMap((v) => Object.keys(v.eyed)))])).slice(0, 8),
    /* la demande de site, du premier écran à l'envoi */
    ask: [
      ["open", (t) => t.some((v) => v.page === "/configurateur")],
      ["start", (t) => t.some((v) => v.page === "/configurateur" && Object.keys(v.parts).some((k) => k !== "accueil"))],
      ["recap", (t) => t.some((v) => v.parts.recap)],
      ["sent", (t) => t.some((v) => v.acts.includes("demande"))],
    ].map(([k, f]) => ({ k, n: all.filter(f).length })),
    ...lasting(all),
    trips: all.length,
    secs: mean(all.map((t) => t.reduce((n, v) => n + v.secs, 0))),
    pagesPer: all.length ? Math.round((rows.length / all.length) * 10) / 10 : 0,
    read: part(rows.filter(read).length, rows.length),
    /* repartis en moins de dix secondes, après une seule page */
    quick: part(all.filter((t) => t.length === 1 && t[0].secs < 10).length, all.length),
    pages: pages.sort((a, b) => b.n - a.n),
    sources: tally(all.map((t) => t[0].source || "direct")).slice(0, 12),
    devices: tally(all.map((t) => t[0].device)),
    langs: tally(all.map((t) => t[0].lang)),
    acts: tally(all.flatMap((t) => [...new Set(t.flatMap((v) => v.acts))])).slice(0, 20),
  };
}

const dayOf = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" });
/* sommes par jour : l'écran les regroupe et en tire les moyennes */
function daily(visits, rows) {
  const by = Map.groupBy(rows, (v) => dayOf.format(v.at));
  return visits.map(({ day }) => {
    const l = by.get(day) ?? [];
    const trips = Map.groupBy(l, (v) => v.sid);
    return { trips: trips.size, secs: l.reduce((n, v) => n + v.secs, 0), views: l.length, read: l.filter(read).length, taps: l.reduce((n, v) => n + (v.more.taps ?? 0), 0), upset: [...trips.values()].filter((t) => t.some((v) => Object.values(SIGNS).some((f) => f(v.more)))).length };
  });
}

export async function statsOf(span, live, paying) {
  /* « tout » : depuis la toute première visite comptée */
  const [first] = await sql("select greatest(7, (now() at time zone 'Europe/Paris')::date - min(day) + 1)::int as n from " + ARRIVALS + " v where live = $1", [live]);
  const days = span || first.n || 7;
  const since = `date_trunc('day', now() at time zone 'Europe/Paris') - ($1::int - 1) * interval '1 day'`;
  const [visits, old, rows, [money], [asks], [now], robots, [was]] = await Promise.all([
    sql(`select to_char(d, 'YYYY-MM-DD') as day, coalesce(v.n, 0)::int as n from generate_series(${since}, now() at time zone 'Europe/Paris', interval '1 day') d left join ${ARRIVALS} v on v.day = d::date and v.live = $2 order by d`, [days, live]),
    sql(`select coalesce(v.n, 0)::int as n from generate_series(${since} - $1::int * interval '1 day', ${since} - interval '1 day', interval '1 day') d left join ${ARRIVALS} v on v.day = d::date and v.live = $2 order by d`, [days, live]),
    sql(`select sid, at, page, lang, device, source, secs, depth, parts, acts, more, hot, eyed, place, stop, ms, trace from views where live = $2 and at >= (${since}) at time zone 'Europe/Paris' order by at desc limit 50000`, [days, live]),
    sql(`select count(*) filter (where stage is not null)::int as n, coalesce(sum(amount - refunded), 0)::int as total from orders where status in ('paid','refunded') and live = $2 and paid_at >= (${since}) at time zone 'Europe/Paris'`, [days, paying]),
    sql(`select count(*)::int as n from leads where created_at >= (${since}) at time zone 'Europe/Paris'`, [days]),
    /* quelqu'un qui lit envoie un signe toutes les vingt secondes */
    sql("select count(distinct sid)::int as n from views where live = $1 and last > now() - interval '45 seconds'", [live]),
    sql(`select name as k, sum(n)::int as n from robots where live = $2 and day >= (${since})::date group by name order by n desc`, [days, live]),
    /* la même durée, juste avant : pour savoir si l'on reste plus longtemps */
    sql(`select count(distinct sid)::int as trips, coalesce(sum(secs), 0)::int as secs from views where live = $2 and at < (${since}) at time zone 'Europe/Paris' and at >= (${since} - $1::int * interval '1 day') at time zone 'Europe/Paris'`, [days, live]),
  ]);
  return { days, since: first.n || 0, visits, total: visits.reduce((n, v) => n + v.n, 0), before: old.reduce((n, v) => n + v.n, 0), past: old.map((v) => v.n), now: now.n, robots, made: new Date().toISOString(), wasTrips: was.trips, wasSecs: was.trips ? Math.round(was.secs / was.trips) : 0, daily: daily(visits, rows), asks: asks.n, clients: money.n, money: money.total / 100, ...sum(rows) };
}
