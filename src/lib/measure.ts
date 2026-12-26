/* Mesure de lecture, seulement après accord. Le numéro de visite vit en mémoire et disparaît avec la page.
   Sur l'appareil, une seule chose : le jour de la dernière visite, sans numéro, effacé si l'accord est retiré.
   Toute nouvelle page est suivie d'office. Une section est suivie si elle a un id, un aria-labelledby ou un data-measure. */
const PRIVATE = /^\/(gestion|suivi|fichiers|paiement|retractation)/;
export const PARTS = "main section[id], main section[aria-labelledby], main [data-measure], main .bf-in[data-step], footer[data-measure]";
const IDLE = 60000;

interface View {
  id: string;
  page: string;
  lang: string;
  secs: number;
  depth: number;
  parts: Record<string, number>;
  /* dernière partie vue : l'endroit où la lecture s'arrête */
  stop: string;
  acts: string[];
  /* temps d'attention réel, en millisecondes */
  ms: number;
  /* le fil de la page : [millisecondes depuis l'ouverture, geste, partie ou lien] */
  trace: [number, Beat, string][];
  /* nombres simples : clics, signes d'agacement, vitesse ressentie */
  more: Partial<Record<Sign, number>>;
  /* où les gens s'agacent : partie de la page, nombre de fois */
  hot: Record<string, number>;
  /* liens regardés à la souris plus d'une demi-seconde, sans clic */
  eyed: Record<string, number>;
}
/* p partie vue, a lien touché, c clic sans effet, i plus aucun geste, h page masquée, v page revenue, x page fermée */
type Beat = "p" | "a" | "c" | "i" | "h" | "v" | "x";
type Sign = "no" | "again" | "gap" | "taps" | "rage" | "dead" | "back" | "turns" | "zoom" | "err" | "load" | "lag" | "shift";
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9.-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
export const partOf = (e: Element) => slug(e.getAttribute("data-step") || e.getAttribute("data-measure") || e.id || (e.getAttribute("aria-labelledby") ?? "").replace(/-heading$/, ""));

/* D'où vient la visite : un lien de publicité (?utm_source=…), sinon le nom du site précédent. */
function sourceOf() {
  const q = new URLSearchParams(window.location.search);
  const ad = slug(q.get("utm_source") ?? "") || (q.has("fbclid") ? "facebook" : q.has("gclid") ? "google-pub" : "");
  if (ad) return ad;
  try {
    const h = new URL(document.referrer).hostname.replace(/^www\./, "");
    return h === window.location.hostname ? "" : slug(h);
  } catch {
    return "";
  }
}
/* ce qui compte pour la suite : les pas vers une demande, jamais ce qui est écrit */
export function actOf(href: string, page: string) {
  if (href.startsWith("mailto:")) return page === "/configurateur" ? "demande" : "email";
  if (href.startsWith("tel:")) return "telephone";
  let u: URL;
  try {
    u = new URL(href, window.location.origin);
  } catch {
    return "";
  }
  if (u.origin !== window.location.origin) return "lien-externe";
  const path = u.pathname.replace(/^\/[a-z]{2}(?=\/|$)/, "").replace(/\/$/, "");
  const [, a, b] = path.split("/");
  return a ? slug(a === "exemples" ? `exemple-${b}` : a === "offres" ? `offre-${b}` : a) : "";
}

const CAME = "enzo-dev-came";
let again = 0;
let gap = 0;
function returning() {
  try {
    const day = Math.floor(Date.now() / 864e5);
    const was = Number(localStorage.getItem(CAME));
    again = was ? 1 : 0;
    gap = was ? Math.max(0, day - was) : 0;
    localStorage.setItem(CAME, String(day));
  } catch {
    /* mémoire de l'appareil fermée */
  }
}
const more = (k: Sign, n = 1) => view && (view.more[k] = (view.more[k] ?? 0) + n);
const most = (k: Sign, n: number) => view && (view.more[k] = Math.max(view.more[k] ?? 0, Math.round(n)));
let born = 0;
let mark = 0;
let shown = true;
let still = false;
function clock() {
  const t = performance.now();
  if (view && shown && Date.now() - last < IDLE) view.ms = Math.round(view.ms + t - mark);
  mark = t;
}
function note(kind: Beat, k = "") {
  if (!view) return;
  /* fil plein : seule la fin compte encore */
  if (view.trace.length > 78) view.trace.length = 78;
  view.trace.push([Math.round(performance.now() - born), kind, k]);
}
function annoyed(k: "rage" | "dead", e: Element) {
  more(k);
  const p = e.closest(PARTS);
  const name = (p && partOf(p)) || (e.closest("header, nav") ? "menu" : "ailleurs");
  note("c", name);
  if (view) view.hot[name] = (view.hot[name] ?? 0) + 1;
}

const sid = () => (session ||= crypto.randomUUID());
let session = "";
let source: string | null = null;
let view: View | null = null;
let sent = "";
let last = 0;
let tick = 0;
let beats = 0;

function push() {
  clock();
  if (!view || (view.secs < 1 && !view.acts.length)) return;
  const body = JSON.stringify({ sid: sid(), device: window.innerWidth < 700 ? "telephone" : window.innerWidth < 1100 ? "tablette" : "ordinateur", source, ...view });
  if (body === sent) return;
  sent = body;
  void fetch("/api/visit", { method: "POST", keepalive: true, body }).catch(() => {});
}
/* la partie au milieu de l'écran ; un exemple ouvert passe devant la page */
function here() {
  const mid = window.innerHeight / 2;
  const over = document.querySelector("[data-over]");
  const on = over ?? [...document.querySelectorAll(PARTS)].findLast((e) => {
    const r = e.getBoundingClientRect();
    return r.height > 0 && r.top <= mid && r.bottom >= mid;
  });
  const k = over ? slug(over.getAttribute("data-over")!) : on && partOf(on);
  if (view && k && k !== view.stop) {
    view.stop = k;
    note("p", k);
  }
  return k;
}
function look() {
  clock();
  if (view && shown && !still && Date.now() - last > IDLE) {
    still = true;
    note("i");
  }
  if (!view || document.visibilityState !== "visible" || Date.now() - last > IDLE) return;
  view.secs++;
  const all = document.documentElement.scrollHeight;
  view.depth = Math.max(view.depth, Math.min(100, Math.round(((window.scrollY + window.innerHeight) / all) * 100)));
  const k = here();
  if (k && (view.parts[k] || Object.keys(view.parts).length < 30)) view.parts[k] = (view.parts[k] ?? 0) + 1;
  /* un envoi de temps en temps : un téléphone peut fermer la page sans prévenir */
  if (++beats % 20 === 0 || view.secs === 5) push();
}
export const awake = () => {
  if (Date.now() - last > IDLE) mark = performance.now();
  last = Date.now();
  still = false;
};
let eye: { e: Element; t: number } | null = null;
const over = (e: PointerEvent) => {
  if (e.pointerType !== "mouse") return;
  const a = (e.target as Element).closest?.("a[href], button") ?? null;
  if (a === eye?.e) return;
  if (view && eye && Date.now() - eye.t > 500) {
    const k = eye.e instanceof HTMLAnchorElement ? actOf(eye.e.getAttribute("href")!, view.page) : slug(eye.e.textContent ?? "");
    if (k && (view.eyed[k] || Object.keys(view.eyed).length < 30)) view.eyed[k] = (view.eyed[k] ?? 0) + 1;
  }
  eye = a && { e: a, t: Date.now() };
};
/* monter et descendre sans cesse : la personne cherche quelque chose */
let turn = 0;
let way = 0;
let seen = 0;
const scroll = () => {
  awake();
  if (performance.now() - seen > 200) {
    seen = performance.now();
    here();
  }
  const d = window.scrollY - turn;
  if (Math.sign(d) === way) turn = window.scrollY;
  else if (Math.abs(d) > 300) {
    if (way) more("turns");
    way = Math.sign(d);
    turn = window.scrollY;
  }
};
const zoomed = () => (window.visualViewport?.scale ?? 1) > 1.2 && most("zoom", 1);
const broke = () => void more("err");
const eyes: PerformanceObserver[] = [];
type Shift = PerformanceEntry & { value: number; hadRecentInput: boolean };
/* attente avant l'image principale, réponse aux gestes, éléments qui bougent tout seuls */
function speed() {
  const see = (type: string, f: (e: PerformanceEntry) => void, o = {}) => {
    try {
      const p = new PerformanceObserver((l) => l.getEntries().forEach(f));
      p.observe({ type, buffered: true, ...o });
      eyes.push(p);
    } catch {
      /* mesure absente de ce navigateur */
    }
  };
  if (view) see("largest-contentful-paint", (e) => view?.more.no === 1 && most("load", e.startTime));
  see("event", (e) => most("lag", e.duration), { buffered: false, durationThreshold: 200 });
  see("layout-shift", (e) => !(e as Shift).hadRecentInput && more("shift", (e as Shift).value * 1000));
}
const hide = () => {
  const now = document.visibilityState === "visible";
  if (now === shown) return;
  clock();
  shown = now;
  note(now ? "v" : "h");
  if (!now) push();
};
const leave = () => {
  note("x");
  push();
};
export function act(k: string) {
  if (k) note("a", k);
  if (!view || !k || view.acts.includes(k) || view.acts.length > 19) return;
  view.acts.push(k);
}
const TOUCH = "a, button, input, select, textarea, label, summary, video, audio, [role=button], [tabindex=\"0\"]";
let taps: { t: number; x: number; y: number }[] = [];
const click = (e: MouseEvent) => {
  const at = e.target as Element;
  eye = null;
  /* detail vaut 0 au clavier */
  if (view && e.detail && at.closest) {
    more("taps");
    const near = { t: Date.now(), x: e.clientX, y: e.clientY };
    taps = [...taps.filter((p) => near.t - p.t < 1000 && Math.hypot(p.x - near.x, p.y - near.y) < 30), near];
    if (taps.length === 3) annoyed("rage", at);
    else if (taps.length === 1 && !at.closest(TOUCH) && at.closest("img, svg, figure, h2, h3, li, b, strong") && getComputedStyle(at).cursor !== "pointer") annoyed("dead", at);
  }
  const a = at.closest?.<HTMLAnchorElement>("a[href]");
  if (!a || !view || a.closest("[role=dialog]")) return;
  act(actOf(a.getAttribute("href")!, view.page));
  push();
};

const WAKE = ["pointerdown", "pointermove", "keydown", "touchmove"] as const;
let trail: string[] = [];
let count = 0;
export function watch(page: string, lang: string) {
  /* revenu aussitôt à la page d'avant : ce n'était pas ce qu'il cherchait */
  if (view && view.secs < 8 && trail.at(-2) === page) most("back", 1);
  push();
  view = null;
  if (PRIVATE.test(page)) return;
  source ??= sourceOf();
  if (!count) returning();
  view = { id: crypto.randomUUID(), page: page.replace(/\/+$/, "") || "/", lang, secs: 0, depth: 0, parts: {}, stop: "", ms: 0, trace: [], acts: [], more: { no: ++count, again }, hot: {}, eyed: {} };
  if (view.more.no === 1 && gap) view.more.gap = gap;
  trail = [...trail.slice(-1), page];
  taps = [];
  way = 0;
  turn = window.scrollY;
  born = mark = performance.now();
  shown = document.visibilityState === "visible";
  awake();
  window.setTimeout(here, 150);
  if (tick) return;
  tick = window.setInterval(look, 1000);
  for (const w of WAKE) window.addEventListener(w, awake, { passive: true });
  speed();
  window.addEventListener("scroll", scroll, { passive: true });
  window.addEventListener("pointerover", over, { passive: true });
  window.visualViewport?.addEventListener("resize", zoomed);
  window.addEventListener("error", broke);
  window.addEventListener("unhandledrejection", broke);
  document.addEventListener("visibilitychange", hide);
  window.addEventListener("pagehide", leave);
  document.addEventListener("click", click, true);
}
/* accord retiré : tout s'arrête aussitôt */
export function unwatch() {
  try {
    localStorage.removeItem(CAME);
  } catch {
    /* rien à effacer */
  }
  for (const p of eyes.splice(0)) p.disconnect();
  window.removeEventListener("scroll", scroll);
  window.removeEventListener("pointerover", over);
  window.visualViewport?.removeEventListener("resize", zoomed);
  window.removeEventListener("error", broke);
  window.removeEventListener("unhandledrejection", broke);
  count = 0;
  trail = [];
  window.clearInterval(tick);
  tick = 0;
  view = null;
  session = "";
  for (const w of WAKE) window.removeEventListener(w, awake);
  document.removeEventListener("visibilitychange", hide);
  window.removeEventListener("pagehide", leave);
  document.removeEventListener("click", click, true);
}
