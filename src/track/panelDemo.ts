import { MOCK, readDemo, actDemo, demoMocks } from "./demo";
import type { Order } from "./Client";
import type { Path } from "./quest";
import type { FileItem, Project, Step } from "./types";

/* Clients inventés pour essayer le panneau sur un site d'essai. Jamais inclus dans le site en ligne. */
type Row = Order & { refunded: number; care: boolean; flag: string | null; test: boolean };
interface Quote { id: string; lead: string | null; link: string; code: string; title: string; client: string; amount: number; until: string; state: string; test: boolean }
interface Lead { id: string; status: string; note: string; steps: Step[]; path?: Path; joined: boolean }
interface Some { orders: Row[]; quotes: Quote[]; leads: Lead[]; site: { hold: boolean; away: string | null; goal: number }; journal: { what: string; at: string }[]; month: { total: number; n: number } }

const ago = (h: number) => new Date(Date.now() - h * 36e5).toISOString();
let n = 1;
const say = (by: Step["by"], h: number, word: string, x: Partial<Step> = {}): Step => ({ id: n++, by, stage: "", version: 0, word, link: "", files: [], at: ago(h), ...x });
const row = (x: Partial<Row>): Row => ({ id: "", ref: "", label: "Site Essentiel, acompte", amount: 240, refunded: 0, status: "paid", care: false, name: null, email: null, phone: null, flag: null, test: true, at: ago(100), lang: "fr", lead: null, stage: "learn", version: 0, due: null, account: true, rest: 559, steps: [], note: "", paused: false, archived: false, ...x });

const mine = (p: Project, old?: Row): Row => ({ ...row({ name: "Client exemple", email: "client@example.com" }), ...old, id: p.id, ref: p.ref, stage: p.stage, version: p.version, due: p.due, steps: p.steps, seen: p.seen, paused: Boolean(p.paused), at: p.at });

export const demoOrders = (): Row[] => [
  mine(readDemo()),
  row({ id: "demo-2", ref: "C-00012", name: "Nour, fleuriste (exemple)", email: "nour@example.com", phone: "06 00 00 00 01", stage: "fix", version: 1, at: ago(190), note: "Préfère les SMS le matin.", steps: [say("me", 160, "Bonjour ! Je dessine les schémas.", { stage: "sketch" }), say("me", 60, "La première version est là.", { stage: "review", version: 1, link: "/exemples/cafe-mistral/" }), say("client", 3, "Très joli ! Je voudrais les horaires plus visibles.", { stage: "fix", version: 1 })] }),
  row({ id: "demo-3", ref: "C-00011", label: "Site Direction artistique, acompte", amount: 300, rest: 690, name: "Garage Ribeiro (exemple)", email: "garage@example.com", stage: "build", at: ago(260), steps: [say("me", 200, "", { stage: "sketch" }), say("me", 50, "Je construis la page des tarifs.", { stage: "build", files: [MOCK] })] }),
  row({ id: "demo-4", ref: "C-00009", name: "Salon Alix (exemple)", email: "alix@example.com", phone: "06 00 00 00 04", stage: "online", version: 2, at: ago(900), rest: null, archived: true, steps: [say("me", 500, "Votre site est ouvert. Merci !", { stage: "online", version: 2, link: "/exemples/cafe-mistral/" })] }),
];
export const demoQuotes = (): Quote[] => [{ id: "demo-q", lead: null, link: `${window.location.origin}/paiement`, code: "D-EXEMP-LE234", title: "Site du salon, solde", client: "Alix (exemple)", amount: 559, until: new Date(Date.now() + 20 * 864e5).toLocaleDateString("sv-SE"), state: "open", test: true }];

/* Chaque bouton agit vraiment, mais seulement en mémoire. */
export function demoAct<T extends Some>(d: T, x: Record<string, unknown>): T {
  const one = (change: (o: Row) => Row) => ({ ...d, orders: d.orders.map((o) => (o.id === x.id ? change(o) : o)) });
  const lead = (change: (l: Lead) => Lead) => ({ ...d, leads: d.leads.map((l) => (l.id === x.id ? change(l) : l)) });
  if (x.id === "demo" && ["step", "mocks", "step.delete", "client.forget"].includes(String(x.do))) {
    const p = actDemo(x);
    return one((o) => ({ ...mine(p, o), archived: x.do === "client.forget" || o.archived, note: x.do === "client.forget" ? "" : o.note }));
  }
  switch (x.do) {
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
      return { ...d, quotes: [{ ...demoQuotes()[0], id: `q${n++}`, title: "Solde", client: d.orders.find((o) => o.id === x.id)?.name ?? "", amount: Number(x.amount) }, ...d.quotes] };
    case "quote":
      return { ...d, quotes: [{ ...demoQuotes()[0], id: `q${n++}`, title: String(x.title), client: String(x.clientName), amount: Number(x.amount) }, ...d.quotes] };
    case "quote.cancel":
      return { ...d, quotes: d.quotes.map((q) => (q.id === x.id ? { ...q, state: "cancelled" } : q)) };
    case "quote.paid": {
      const q = d.quotes.find((y) => y.id === x.id)!;
      return { ...d, quotes: d.quotes.map((y) => (y === q ? { ...y, state: "paid" } : y)), orders: [row({ id: `o${n++}`, ref: `C-000${20 + n}`, label: q.title, amount: q.amount, name: q.client || "Client exemple", at: ago(0), rest: null }), ...d.orders] };
    }
    case "site":
      return { ...d, site: { ...d.site, ...("goal" in x ? { goal: Number(x.goal) } : "hold" in x ? { hold: Boolean(x.hold) } : { away: (x.away as string) || null }) } };
    case "lead.new":
      return { ...d, leads: [{ ...d.leads.at(-1)!, id: `l${n++}`, code: "EXEMPLE", name: x.name, contact: x.contact, trade: x.trade, message: x.message, goals: "", deadline: "", note: "", brief: null, drive: null, steps: [], joined: false, status: "study", created_at: ago(0) } as unknown as Lead, ...d.leads] };
    case "lead":
      return lead((l) => ({ ...l, status: String(x.status) }));
    case "lead.note":
      return lead((l) => ({ ...l, note: String(x.note) }));
    case "lead.delete":
      return { ...d, leads: d.leads.filter((l) => l.id !== x.id) };
  }
  return d;
}
