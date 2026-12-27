import type { Answers } from "../brief/model";
import type { FileItem, Project, Space, Stage, Step } from "./types";

/* Commande inventée, gardée sur cet appareil : ce qu'on change dans la gestion se voit dans le suivi. Jamais incluse dans le site en ligne. */
const KEY = "enzo-demo-suivi-2";
export const MOCK: FileItem = { id: "/projets/cafe-mistral-hd.webp", name: "maquette-accueil.webp", type: "image/webp", size: 118000, thumb: false };
const LINK = "/exemples/cafe-mistral/";
const step = (stage: Step["stage"], by: Step["by"] = "me", x: Partial<Step> = {}): Step => ({ id: Date.now() + Math.floor(Math.random() * 1000), stage, by, version: 0, word: "", link: "", files: [], at: new Date().toISOString(), ...x });

const start = (): Project => ({
  id: "demo", ref: "C-00000", label: "Site Essentiel", status: "paid", test: true, at: new Date().toISOString(), stage: "learn", version: 0, due: null, steps: [],
  pays: [{ ref: "C-00000", label: "Site Essentiel", amount: 240, refunded: 0, at: new Date().toISOString() }], rest: null, files: null,
  brief: { name: "Café Exemple", sector: "food", goal: "present", styles: ["naturel"], palette: "green", font: "warm", render: "depth", pages: ["home", "menu", "gallery", "about", "contact"], features: ["booking", "map"] } as unknown as Answers,
});

export function readDemo(): Project {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "");
    if (p?.id === "demo") return p;
  } catch {
    /* rien de gardé */
  }
  return start();
}
const keep = (p: Project) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* navigation privée */
  }
  return p;
};
/* ce qu'Enzo pourrait écrire à chaque étape */
const SAYS: Partial<Record<Stage, Partial<Step>>> = {
  sketch: { word: "Bonjour ! Je commence par l'accueil et la carte. Je vous montre dès que c'est posé." },
  build: { word: "La page d'accueil prend forme. Dites-moi si l'ambiance vous plaît.", files: [MOCK] },
  review: { word: "Tout est là. Prenez votre temps pour regarder." },
  online: { word: "C'est ouvert. Bravo et merci !" },
};
export const resetDemo = () => keep(start());
export const demoSpace = (p: Project): Space => ({ mail: false, email: "client@example.com", projects: [p] });

export const demoMocks = (x: Record<string, unknown>, had: Step[]) => {
  const n = Math.max(0, ...had.map((s) => (s.by === "me" ? (s.mock ?? 0) : 0)));
  return (x.list as { link: string; file?: FileItem }[]).map((m, i) => step("", "me", { mock: n + i + 1, link: m.link, files: m.file ? [m.file] : [], word: i ? "" : String(x.word ?? "") }));
};

const NEXT: Record<Stage, Stage> = { ask: "learn", learn: "sketch", sketch: "build", build: "review", fix: "review", review: "review", launch: "online", online: "online" };
export function actDemo(x: Record<string, unknown>): Project {
  const p = readDemo();
  const word = String(x.word ?? "");
  const files = (x.files as FileItem[] | undefined) ?? [];
  const due = x.due ? String(x.due) : null;
  if (x.do === "next") {
    const stage = p.stage === "review" ? "online" : NEXT[p.stage];
    return actDemo({ do: "step", stage, ...SAYS[stage] });
  }
  if (x.do === "step") {
    const stage = (x.stage || "") as Stage | "";
    const version = p.version + (stage === "review" ? 1 : 0);
    const link = String(x.link || (stage === "review" || stage === "online" ? LINK : ""));
    return keep({ ...p, stage: stage || p.stage, version, due: stage || due ? due : p.due, steps: [...p.steps, step(stage, "me", { version, word, link, files })] });
  }
  if (x.do === "step.delete") return keep({ ...p, steps: p.steps.filter((s) => s.id !== x.step) });
  if (x.do === "client.forget") return keep({ ...p, steps: [] });
  if (x.do === "client") return keep({ ...p, paused: typeof x.paused === "boolean" ? x.paused : p.paused });
  if (x.do === "read") {
    const at = new Date().toISOString();
    return keep({ ...p, own: at, read: p.tell ? at : p.read });
  }
  if (x.do === "quiet") return keep({ ...p, tell: (x.tell as boolean) ?? p.tell, hush: (x.hush as boolean) ?? p.hush, read: x.tell ? (p.own ?? p.read) : p.read });
  if (x.do === "seen") return keep({ ...p, seen: new Date().toISOString() });
  if (x.do === "mocks") return keep({ ...p, stage: p.stage === "learn" ? "sketch" : p.stage, steps: [...p.steps, ...demoMocks(x, p.steps)] });
  if (x.do === "pick") return keep({ ...p, steps: [...p.steps, step("", "client", { mock: Number(x.mock) })] });
  if (x.do === "rest") return keep({ ...p, rest: { code: "demo", amount: Number(x.amount) } });
  const stage = x.do === "ok" ? "launch" : x.do === "fix" ? "fix" : "";
  return keep({ ...p, stage: stage || p.stage, due: stage ? null : p.due, steps: [...p.steps, step(stage, "client", { version: p.version, word, files })] });
}
