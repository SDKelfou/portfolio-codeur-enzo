import { change, setPrices } from "../../server/live.js";
import type { Content } from "../i18n";
import type { Todo } from "./Day";
import type { Numbers } from "./Stats";
import { MOCK, readDemo, actDemo, demoMocks } from "./demo";
import type { Order } from "./Client";
import type { Path } from "./quest";
import type { FileItem, Project, Step } from "./types";

/* Clients inventés pour essayer le panneau sur un site d'essai. Jamais inclus dans le site en ligne. */
type Row = Order & { refunded: number; care: boolean; flag: string | null; test: boolean };
interface Quote { id: string; lead: string | null; order?: string | null; link: string; code: string; title: string; client: string; amount: number; until: string; state: string; test: boolean }
interface Lead { id: string; status: string; note: string; steps: Step[]; path?: Path; joined: boolean; read?: string | null }
interface Some { orders: Row[]; quotes: Quote[]; leads: Lead[]; site: { hold: boolean; away: string | null; goal: number }; content: Content | null; todos: Todo[]; journal: { what: string; at: string }[]; month: { total: number; n: number } }

const ago = (h: number) => new Date(Date.now() - h * 36e5).toISOString();
let n = 1;
const say = (by: Step["by"], h: number, word: string, x: Partial<Step> = {}): Step => ({ id: n++, by, stage: "", version: 0, word, link: "", files: [], at: ago(h), ...x });
const row = (x: Partial<Row>): Row => ({ id: "", ref: "", label: "Site Essentiel, acompte", amount: 240, refunded: 0, status: "paid", care: false, name: null, email: null, phone: null, flag: null, test: true, at: ago(100), lang: "fr", lead: null, stage: "learn", version: 0, due: null, account: true, rest: 559, steps: [], note: "", paused: false, archived: false, ...x });

const mine = (p: Project, old?: Row): Row => ({ ...row({ name: "Client exemple", email: "client@example.com" }), ...old, id: p.id, ref: p.ref, stage: p.stage, version: p.version, due: p.due, steps: p.steps, seen: p.seen, read: p.own, tell: p.tell, hush: p.hush, paused: Boolean(p.paused), at: p.at });

export const demoOrders = (): Row[] => [
  mine(readDemo()),
  row({ id: "demo-2", ref: "C-00012", name: "Nour, fleuriste (exemple)", email: "nour@example.com", phone: "06 00 00 00 01", stage: "fix", version: 1, at: ago(190), note: "Préfère les SMS le matin.", steps: [say("me", 160, "Bonjour ! Je dessine les schémas.", { stage: "sketch" }), say("me", 60, "La première version est là.", { stage: "review", version: 1, link: "/exemples/cafe-mistral/" }), say("client", 3, "Très joli ! Je voudrais les horaires plus visibles.", { stage: "fix", version: 1 })] }),
  row({ id: "demo-3", ref: "C-00011", label: "Site Direction artistique, acompte", amount: 300, rest: 690, name: "Garage Ribeiro (exemple)", email: "garage@example.com", stage: "build", at: ago(260), seen: ago(20), steps: [say("me", 200, "", { stage: "sketch" }), say("me", 50, "Je construis la page des tarifs.", { stage: "build", files: [MOCK] })] }),
  row({ id: "demo-4", ref: "C-00009", name: "Salon Alix (exemple)", email: "alix@example.com", phone: "06 00 00 00 04", stage: "online", version: 2, at: ago(900), rest: null, archived: true, steps: [say("me", 500, "Votre site est ouvert. Merci !", { stage: "online", version: 2, link: "/exemples/cafe-mistral/" })] }),
];
export const demoQuotes = (): Quote[] => [{ id: "demo-q", lead: null, link: `${window.location.origin}/paiement`, code: "D-EXEMP-LE234", title: "Site du salon, solde", client: "Alix (exemple)", amount: 559, until: new Date(Date.now() + 20 * 864e5).toLocaleDateString("sv-SE"), state: "open", test: true }];

/* Chaque bouton agit vraiment, mais seulement en mémoire. */
export function demoAct<T extends Some>(d: T, x: Record<string, unknown>): T {
  const one = (change: (o: Row) => Row) => ({ ...d, orders: d.orders.map((o) => (o.id === x.id ? change(o) : o)) });
  const lead = (change: (l: Lead) => Lead) => ({ ...d, leads: d.leads.map((l) => (l.id === x.id ? change(l) : l)) });
  if (x.id === "demo" && ["step", "mocks", "step.delete", "client.forget", "read", "quiet"].includes(String(x.do))) {
    const p = actDemo(x);
    return one((o) => ({ ...mine(p, o), archived: x.do === "client.forget" || o.archived, note: x.do === "client.forget" ? "" : o.note }));
  }
  switch (x.do) {
    case "quiet": {
      const { do: _q, id: _r, ...set } = x;
      return d.leads.some((l) => l.id === x.id) ? lead((l) => ({ ...l, ...set })) : one((o) => ({ ...o, ...(set as Partial<Row>) }));
    }
    case "read":
      return d.leads.some((l) => l.id === x.id) ? lead((l) => ({ ...l, read: ago(0) })) : one((o) => ({ ...o, read: ago(0) }));
    case "step": {
      if (d.leads.some((l) => l.id === x.id)) return lead((l) => ({ ...l, steps: [...l.steps, say("me", 0, String(x.word ?? ""), { files: (x.files as FileItem[]) ?? [] })] }));
      const stage = (x.stage || "") as Step["stage"];
      return one((o) => {
        const version = o.version + (stage === "review" ? 1 : 0);
        return { ...o, stage: (stage || o.stage) as Row["stage"], version, due: stage || x.due ? String(x.due || "") || null : o.due, steps: [...o.steps, say("me", 0, String(x.word ?? ""), { stage, version, link: String(x.link || (stage === "review" ? "/exemples/cafe-mistral/" : "")), files: (x.files as FileItem[]) ?? [] })] };
      });
    }
    case "path":
      return d.leads.some((l) => l.id === x.id) ? lead((l) => ({ ...l, path: { ...l.path, ...(x.path as Path) } })) : one((o) => ({ ...o, path: { ...o.path, ...(x.path as Path) } }));
    case "mocks":
      return d.leads.some((l) => l.id === x.id) ? lead((l) => ({ ...l, steps: [...l.steps, ...demoMocks(x, l.steps)] })) : one((o) => ({ ...o, stage: o.stage === "learn" ? "sketch" : o.stage, steps: [...o.steps, ...demoMocks(x, o.steps)] }));
    case "step.delete":
      if (d.leads.some((l) => l.id === x.id)) return lead((l) => ({ ...l, steps: l.steps.filter((s) => s.id !== x.step) }));
      return one((o) => ({ ...o, steps: o.steps.filter((s) => s.id !== x.step) }));
    case "client.forget":
      return one((o) => ({ ...o, steps: [], note: "", archived: true, account: false }));
    case "client": {
      if (x.id === "demo") actDemo(x);
      const { do: _d, id: _i, ...set } = x;
      return one((o) => ({ ...o, ...(set as Partial<Row>) }));
    }
    case "rest":
      return { ...d, quotes: [{ ...demoQuotes()[0], id: `q${n++}`, order: String(x.id), code: `D-EXEMP-S${n}`, title: "Solde", client: d.orders.find((o) => o.id === x.id)?.name ?? "", amount: Number(x.amount) }, ...d.quotes] };
    case "quote":
      return { ...d, quotes: [{ ...demoQuotes()[0], id: `q${n++}`, lead: (x.leadId as string) || null, code: `D-EXEMP-A${n}`, title: String(x.title), client: String(x.clientName), amount: Number(x.amount) }, ...d.quotes] };
    case "quote.cancel":
      return { ...d, quotes: d.quotes.map((q) => (q.id === x.id ? { ...q, state: "cancelled" } : q)) };
    case "quote.paid": {
      const q = d.quotes.find((y) => y.id === x.id)!;
      return { ...d, quotes: d.quotes.map((y) => (y === q ? { ...y, state: "paid" } : y)), orders: [row({ id: `o${n++}`, ref: `C-000${20 + n}`, label: q.title, amount: q.amount, name: q.client || "Client exemple", at: ago(0), rest: null }), ...d.orders] };
    }
    case "todo.new":
      return { ...d, todos: [...d.todos, { id: `t${n++}`, word: String(x.word), day: (x.day as string) || null, room: null, by: "me", why: "", act: null, done: null }] };
    case "todo.done":
      return { ...d, todos: d.todos.map((t) => (t.id === x.id ? { ...t, done: x.done === false ? null : ago(0) } : t)) };
    case "todo.no":
      return { ...d, todos: d.todos.filter((t) => t.id !== x.id) };
    case "todo.yes": {
      const t = d.todos.find((y) => y.id === x.id);
      const rest = { ...d, todos: d.todos.filter((y) => y !== t) };
      return t?.act ? demoAct(rest, { ...t.act, ...(x.word ? { word: x.word } : {}), ...(x.at ? { at: x.at } : {}) }) : d;
    }
    case "content": {
      const next = change(d.content, x, new Date().toLocaleDateString("sv-SE"));
      if (next) setPrices(next.prices);
      return next ? { ...d, content: next } : d;
    }
    case "site":
      return { ...d, site: { ...d.site, ...("goal" in x ? { goal: Number(x.goal) } : "hold" in x ? { hold: Boolean(x.hold) } : { away: (x.away as string) || null }) } };
    case "lead.new":
      return { ...d, leads: [{ ...d.leads.at(-1)!, id: `l${n++}`, code: "EXEMPLE", name: x.name, contact: x.contact, trade: x.trade, message: x.message, goals: "", deadline: "", note: "", brief: null, drive: null, steps: [], joined: false, status: "study", created_at: ago(0) } as unknown as Lead, ...d.leads] };
    case "lead":
      return lead((l) => ({ ...l, status: String(x.status) }));
    case "lead.want":
      return lead((l) => ({ ...l, want: String(x.want) }));
    case "lead.note":
      return lead((l) => ({ ...l, note: String(x.note) }));
    case "lead.delete":
      return { ...d, leads: d.leads.filter((l) => l.id !== x.id) };
  }
  return d;
}

/* chiffres inventés, pour essayer l'écran */
export function demoStats(span: number): Numbers {
  const days = span || 120;
  const visits = Array.from({ length: days }, (_, i) => ({ day: new Date(Date.now() - (days - 1 - i) * 864e5).toLocaleDateString("sv-SE"), n: 6 + ((i * 7) % 11) + (i % 7 === 5 ? 6 : 0) }));
  const total = visits.reduce((n, v) => n + v.n, 0);
  const trips = Math.round(total * 0.4);
  const of = (p: number) => Math.round(trips * p);
  return {
    days, since: 120, made: new Date().toISOString(), half: 58, longest: 742, ready: 214, wasTrips: Math.round(trips * 0.8), wasSecs: 81,
    spread: [{ k: "10", n: of(0.22) }, { k: "30", n: of(0.16) }, { k: "60", n: of(0.14) }, { k: "180", n: of(0.33) }, { k: "plus", n: trips - of(0.22) - of(0.16) - of(0.14) - of(0.33) }],
    held: { source: [{ k: "instagram", n: of(0.45), secs: 49 }, { k: "direct", n: of(0.35), secs: 72 }, { k: "google.com", n: of(0.2), secs: 95 }], device: [{ k: "telephone", n: of(0.75), secs: 52 }, { k: "ordinateur", n: of(0.25), secs: 88 }], again: [{ k: "nouveaux", n: of(0.82), secs: 51 }, { k: "revenus", n: of(0.18), secs: 97 }] },
    shows: [{ k: "exemple-longjour", n: of(0.12), secs: 64 }, { k: "exemple-cafe-mistral", n: of(0.09), secs: 41 }],
    now: 2, past: visits.map((v, i) => Math.max(1, Math.round(v.n * 0.85) + ((i * 5) % 7) - 3)), daily: visits.map((v, i) => { const t = Math.max(1, Math.round(v.n * 0.4)); return { trips: t, secs: t * (80 + ((i * 13) % 40)), views: t * 2 + (i % 3), read: Math.round(t * (0.5 + (i % 4) * 0.1)), taps: t * (4 + (i % 3)), upset: i % 3 === 0 ? 1 : 0 }; }),
    grid: Array.from({ length: 7 }, (_, d) => Array.from({ length: 24 }, (_, h) => Math.max(0, Math.round((h > 8 && h < 14 ? 3 : h > 16 && h < 22 ? 5 : h < 7 ? 0 : 1) + ((d * 5 + h * 3) % 4) - 1 + (d === 5 ? 2 : 0))))), visits, upset: 14, taps: 5.2, again: 18, later: 6, places: [{ k: "Toulouse, FR", n: of(0.55) }, { k: "Paris, FR", n: of(0.2) }, { k: "Bruxelles, BE", n: of(0.05) }], eyed: [{ k: "tarifs", n: of(0.07) }], ask: [{ k: "open", n: of(0.2) }, { k: "start", n: of(0.14) }, { k: "recap", n: of(0.06) }, { k: "sent", n: of(0.05) }], load: 1900,
    hours: [1, 0, 0, 0, 0, 0, 1, 3, 6, 8, 9, 7, 12, 10, 6, 5, 7, 11, 16, 18, 14, 9, 5, 2], week: [18, 22, 20, 24, 21, 30, 15],
    signs: [{ k: "dead", n: of(0.08) }, { k: "back", n: of(0.05) }, { k: "rage", n: of(0.03) }], spots: [{ page: "/", k: "realisations", n: 6 }, { page: "/tarifs", k: "tarifs", n: 3 }],
    entries: [{ k: "/", n: of(0.82) }, { k: "/tarifs", n: of(0.18) }], flows: [{ from: "/", to: "/tarifs", n: of(0.4) }, { from: "/", to: "/projets", n: of(0.3) }, { from: "/tarifs", to: "/configurateur", n: of(0.15) }], total, before: Math.round(total * 0.85), asks: Math.max(2, Math.round(total / 40)), clients: Math.max(1, Math.round(total / 130)), money: 780, trips, secs: 96, pagesPer: 2.3, read: 34, quick: 22,
    pages: [
      { page: "/", n: of(0.9), secs: 41, read: 48, depth: 74, out: 31, up: 9, lead: 21, from: [{ k: "instagram", n: of(0.4) }, { k: "direct", n: of(0.25) }, { k: "/tarifs", n: of(0.08) }], next: [{ k: "/tarifs", n: of(0.4) }, { k: "", n: of(0.28) }, { k: "/projets", n: of(0.22) }], acts: [{ k: "tarifs", n: of(0.4) }, { k: "projets", n: of(0.22) }], parts: [{ k: "hero", seen: 100, secs: 9, stop: 14, hot: 0 }, { k: "realisations", seen: 81, secs: 21, stop: 6, hot: 8 }, { k: "etapes", seen: 55, secs: 3, stop: 4, hot: 0 }, { k: "outro", seen: 38, secs: 4, stop: 12, hot: 0 }] },
      { page: "/tarifs", n: of(0.55), secs: 58, read: 29, depth: 61, out: 42, up: 6, lead: 27, from: [{ k: "/", n: of(0.4) }, { k: "direct", n: of(0.15) }], next: [{ k: "", n: of(0.23) }, { k: "/configurateur", n: of(0.15) }, { k: "/", n: of(0.08) }], acts: [{ k: "configurateur", n: of(0.15) }], parts: [{ k: "tarifs", seen: 96, secs: 38, stop: 34, hot: 2 }, { k: "faq", seen: 33, secs: 19, stop: 9, hot: 0 }] },
      { page: "/projets", n: of(0.4), secs: 47, read: 26, depth: 58, out: 24, up: 4, lead: 12, from: [{ k: "/", n: of(0.3) }, { k: "instagram", n: of(0.1) }], next: [{ k: "/tarifs", n: of(0.2) }, { k: "", n: of(0.1) }], acts: [{ k: "exemple-longjour", n: of(0.12) }], parts: [{ k: "projets", seen: 90, secs: 40, stop: 11, hot: 1 }] },
      { page: "/configurateur", n: of(0.2), secs: 124, read: 20, depth: 80, out: 55, up: 7, lead: 25, from: [{ k: "/tarifs", n: of(0.15) }, { k: "/", n: of(0.05) }], next: [{ k: "", n: of(0.12) }, { k: "/", n: of(0.05) }], acts: [{ k: "demande", n: of(0.05) }], parts: [{ k: "accueil", seen: 100, secs: 8, stop: 10, hot: 0 }, { k: "sector", seen: 72, secs: 12, stop: 28, hot: 0 }, { k: "recap", seen: 24, secs: 50, stop: 8, hot: 0 }] },
    ],
    robots: [{ k: "Googlebot", n: 14 }, { k: "vous", n: 9 }, { k: "autre", n: 3 }],
    trail: Array.from({ length: 9 }, (_, i) => {
      const home = 14210 + i * 3127;
      const price = 31874 + ((i * 7919) % 20000);
      return {
        at: new Date(Date.now() - i * 57e5 - 6e5).toISOString(), place: ["Toulouse, FR", "Paris, FR", ""][i % 3], source: ["instagram", "direct", "google.com"][i % 3], device: i % 4 ? "telephone" : "ordinateur", lang: "fr", again: i % 5 === 1, ms: home + price, sent: i === 2, up: i === 3 ? ["dead"] : [], end: ["x", "h", "x", "i"][i % 4],
        steps: [
          { page: "/", ms: home, depth: 74, trace: [[112, "p", "hero"], [4380 + i * 211, "p", "realisations"], ...(i === 3 ? [[7902, "c", "realisations"] as [number, string, string]] : []), [home - 40, "a", "tarifs"]] as [number, string, string][] },
          { page: "/tarifs", ms: price, depth: 61, trace: [[96, "p", "tarifs"], [18450, "p", "faq"], [price, ["x", "h", "x", "i"][i % 4], ""]] as [number, string, string][] },
        ],
      };
    }),
    leaves: [{ k: "/tarifs", n: of(0.38) }, { k: "/", n: of(0.33) }, { k: "/configurateur", n: of(0.17) }, { k: "/projets", n: of(0.12) }],
    stay: [{ k: "/", n: of(0.9) * 41 }, { k: "/tarifs", n: of(0.55) * 58 }, { k: "/configurateur", n: of(0.2) * 124 }, { k: "/projets", n: of(0.4) * 47 }].sort((a, b) => b.n - a.n),
    sources: [{ k: "instagram", n: of(0.5) }, { k: "direct", n: of(0.35) }, { k: "google.com", n: of(0.15) }],
    devices: [{ k: "telephone", n: of(0.8) }, { k: "ordinateur", n: of(0.2) }],
    langs: [{ k: "fr", n: trips }],
    acts: [{ k: "tarifs", n: of(0.45) }, { k: "projets", n: of(0.3) }, { k: "configurateur", n: of(0.2) }, { k: "demande", n: of(0.05) }],
  };
}
export const demoCash = [0, 0, 240, 0, 480, 240, 990, 540, 0, 1290, 799, 780].map((total, i) => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 11 + i);
  return { month: d.toLocaleDateString("sv-SE").slice(0, 7), total };
});
/* anciens devis, pour le graphique */
export const demoPast = (): Quote[] => (["paid", "paid", "paid", "late", "cancelled"] as const).map((state, i) => ({ ...demoQuotes()[0], id: `demo-p${i}`, code: `D-EXEMP-P${i}`, title: "Site vitrine", client: `Exemple ${i + 1}`, amount: 480, state }));

const inDays = (k: number) => new Date(Date.now() + k * 864e5).toLocaleDateString("sv-SE");
export const demoTodos = (): Todo[] => [
  { id: "t-idee", word: "Donner des nouvelles au garage", day: null, room: "demo-3", by: "claude", why: "Rien envoyé depuis plusieurs jours, et il a lu votre dernier message.", act: { do: "step", id: "demo-3", word: "Bonjour, votre site avance bien : la page d'accueil est prête. Je vous montre une première version cette semaine." }, done: null },
  { id: "t-1", word: "Prendre des photos au salon", day: inDays(0), room: null, by: "me", why: "", act: null, done: null },
  { id: "t-2", word: "Relancer la boulangerie", day: inDays(3), room: null, by: "claude", why: "", act: null, done: null },
];
