/* Le configurateur : questions, choix possibles et règles. Partagé entre le site et le serveur. */

/* Choix proposés. `max` : nombre de réponses acceptées. */
export const CHOICES = {
  sector: { max: 1, ids: ["food", "beauty", "shop", "craft", "health", "advice", "culture", "sport", "tech", "home", "club", "other"] },
  site: { max: 1, ids: ["showcase", "shop", "app", "unsure"] },
  goal: { max: 1, ids: ["present", "sell", "book", "leads", "showcase", "gather", "publish", "unsure"] },
  audience: { max: 7, ids: ["locals", "families", "young", "seniors", "pros", "tourists", "all"] },
  styles: { max: 4, ids: ["minimaliste", "moderne", "premium", "gaming", "futuriste", "corporate", "brutaliste", "artistique", "editorial", "ecommerce", "cartoon", "tech", "dark", "colore", "naturel"] },
  styleMore: { max: 3, ids: ["unsure", "mix", "other"] },
  render: { max: 1, ids: ["flat", "depth", "illus3d", "object3d", "world3d", "unsure"] },
  what3d: { max: 4, ids: ["product", "place", "character", "abstract"] },
  how3d: { max: 1, ids: ["look", "turn", "explore", "unsure"] },
  effects: { max: 5, ids: ["animations", "parallax", "scroll", "transitions", "interactive"] },
  motion: { max: 1, ids: ["discreet", "moderate", "strong"] },
  palette: { max: 1, ids: ["bw", "violet", "blue", "pink", "cream", "green", "red", "pastel", "vivid", "custom", "unsure"] },
  font: { max: 1, ids: ["wide", "clean", "fashion", "fine", "warm", "round", "poster", "machine", "hand", "unsure"] },
  scope: { max: 1, ids: ["simple", "full", "unsure"] },
  pages: { max: 15, ids: ["home", "about", "services", "contact", "shop", "product", "cart", "checkout", "portfolio", "blog", "faq", "booking", "account", "dashboard", "other"] },
  features: { max: 18, ids: ["shop", "pay", "booking", "forms", "login", "members", "accounts", "blog", "comments", "reviews", "gallery", "langs", "search", "filters", "notifs", "dashboard", "cms", "custom"] },
  shopKind: { max: 3, ids: ["physical", "digital", "service"] },
  shopCount: { max: 1, ids: ["few", "some", "many", "unsure"] },
  shopShip: { max: 4, ids: ["post", "pickup", "local", "none"] },
  bookWhat: { max: 5, ids: ["appointment", "table", "room", "course", "rental"] },
  bookHow: { max: 1, ids: ["auto", "manual", "unsure"] },
  worksCount: { max: 1, ids: ["few", "some", "many"] },
  worksKind: { max: 4, ids: ["photos", "videos", "before", "stories"] },
  memberWhat: { max: 5, ids: ["orders", "documents", "courses", "exclusive", "messages"] },
  cmsWho: { max: 1, ids: ["self", "enzo", "unsure"] },
  langs: { max: 9, ids: ["fr", "en", "es", "de", "it", "pt", "nl", "ar", "other"] },
  logo: { max: 1, ids: ["yes", "redo", "no"] },
  texts: { max: 1, ids: ["yes", "part", "no"] },
  photos: { max: 1, ids: ["yes", "part", "no"] },
  domain: { max: 1, ids: ["yes", "no", "unsure"] },
  assets: { max: 8, ids: ["logo", "photos", "videos", "texts", "docs", "brand", "mockups", "diagrams"] },
  company: { max: 1, ids: ["company", "soon", "assoc", "none"] },
  legalHave: { max: 6, ids: ["vat", "terms", "mediator", "insurance", "order", "privacy"] },
  budget: { max: 1, ids: ["b1", "b2", "b3", "b4", "b5", "unsure"] },
  deadline: { max: 1, ids: ["asap", "month", "quarter", "relaxed", "unsure"] },
  priorities: { max: 3, ids: ["beauty", "speed", "google", "easy", "sell", "autonomy", "price", "delay"] },
};

/* Réponses libres : longueur maximale. */
export const TEXTS = { sectorText: 120, goalText: 400, audienceText: 300, name: 80, styleText: 600, text3d: 400, pagesText: 300, featuresText: 800, shopText: 400, bookText: 300, worksText: 400, memberText: 400, langsText: 120, contentText: 400, current: 200, tools: 400, avoid: 600, priorityText: 400, contactName: 80, contact: 160, message: 2000, story: 8000, siret: 40, legalText: 500 };
export const LINKS = 6;
export const FILES = 20;
/* Les liens de partage sont parfois très longs. */
export const DRIVE = 800;

/* Couleurs de chaque palette : fond, texte, principale, secondaires. */
export const PALETTES = {
  bw: ["#ffffff", "#0d0d0d", "#0d0d0d", "#8a8a8a", "#e4e4e4"],
  violet: ["#120b1f", "#f3edff", "#8b3dff", "#4a1d8f", "#c9a6ff"],
  blue: ["#ffffff", "#0b2447", "#1c64f2", "#a9ccff", "#e8f1ff"],
  pink: ["#fff3f9", "#3a1145", "#e6409a", "#8b4fe0", "#ffc4e1"],
  cream: ["#f6efe3", "#3d2f22", "#a7784a", "#d8c3a2", "#ebdcc4"],
  green: ["#f1f3e9", "#22301c", "#4f7a3a", "#a9bf8d", "#d8b46a"],
  red: ["#111011", "#fbf1ef", "#e0202c", "#7a1118", "#4a4647"],
  pastel: ["#fffaf5", "#4a4260", "#a99bea", "#ffc9d6", "#bfe8d9"],
  vivid: ["#fff8d6", "#1a1036", "#ff3d6e", "#ffc800", "#2b5cff"],
};

const has = (a, k, ...ids) => ids.some((x) => [a[k] ?? []].flat().includes(x));
export const is3d = (a) => has(a, "render", "illus3d", "object3d", "world3d");
export const hasShop = (a) => has(a, "site", "shop") || has(a, "features", "shop", "pay") || has(a, "pages", "shop", "product", "cart", "checkout");
export const hasBooking = (a) => has(a, "features", "booking") || has(a, "pages", "booking");
export const hasWorks = (a) => has(a, "goal", "showcase") || has(a, "features", "gallery") || has(a, "pages", "portfolio");
export const hasMembers = (a) => has(a, "site", "app") || has(a, "features", "login", "members", "accounts") || has(a, "pages", "account");
export const hasEditing = (a) => has(a, "features", "cms", "blog") || has(a, "pages", "blog");

/* Une question par écran. `keys` : réponses attendues. `when` : posée seulement si elle sert. */
export const STEPS = [
  { id: "sector", chapter: 0, keys: ["sector", "sectorText", "name"] },
  { id: "site", chapter: 0, keys: ["site"] },
  { id: "goal", chapter: 0, keys: ["goal", "goalText"] },
  { id: "audience", chapter: 0, keys: ["audience", "audienceText"] },
  { id: "styles", chapter: 1, keys: ["styles", "styleMore", "styleText"] },
  { id: "render", chapter: 1, keys: ["render"] },
  { id: "space", chapter: 1, keys: ["what3d", "how3d", "text3d"], when: is3d },
  { id: "effects", chapter: 1, keys: ["effects", "motion"] },
  { id: "palette", chapter: 1, keys: ["palette", "colors"] },
  { id: "font", chapter: 1, keys: ["font"] },
  { id: "pages", chapter: 2, keys: ["scope", "pages", "pagesText"] },
  { id: "features", chapter: 2, keys: ["features", "featuresText"] },
  { id: "shop", chapter: 2, keys: ["shopKind", "shopCount", "shopShip", "shopText"], when: hasShop },
  { id: "booking", chapter: 2, keys: ["bookWhat", "bookHow", "bookText"], when: hasBooking },
  { id: "works", chapter: 2, keys: ["worksCount", "worksKind", "worksText"], when: hasWorks },
  { id: "members", chapter: 2, keys: ["memberWhat", "memberText"], when: hasMembers },
  { id: "editing", chapter: 2, keys: ["cmsWho"], when: hasEditing },
  { id: "langs", chapter: 2, keys: ["langs", "langsText"], when: (a) => has(a, "features", "langs") },
  { id: "content", chapter: 3, keys: ["logo", "texts", "photos", "domain", "current", "tools", "contentText"] },
  { id: "refs", chapter: 3, keys: ["links", "files", "avoid"] },
  { id: "story", chapter: 3, keys: ["story"] },
  { id: "media", chapter: 3, keys: ["assets", "drive"] },
  { id: "legal", chapter: 3, keys: ["company", "siret", "legalHave", "legalText"] },
  { id: "budget", chapter: 4, keys: ["budget", "deadline", "launch", "priorities", "priorityText"] },
  { id: "contact", chapter: 4, keys: ["contactName", "contact", "message"] },
];
export const stepsFor = (a) => STEPS.filter((s) => !s.when || s.when(a));
/* Le parcours : tout ce qu'il faut pour chiffrer et créer le site. Le reste est facultatif, depuis la relecture. */
export const QUICK = ["sector", "site", "goal", "audience", "styles", "palette", "pages", "features", "shop", "booking", "langs", "content", "story", "legal", "budget", "contact"];
/* Réponses obligatoires de ce parcours. Chaque choix a une issue pour qui hésite. Le contact est vérifié à part. */
const MUST = { sector: ["sector", "name"], site: ["site"], goal: ["goal"], audience: ["audience"], styles: ["styles"], palette: ["palette", "colors"], pages: ["pages"], shop: ["shopKind", "shopCount", "shopShip"], booking: ["bookWhat", "bookHow"], langs: ["langs"], content: ["logo", "texts", "photos", "domain"], story: ["story"], legal: ["company"], budget: ["budget", "deadline"] };
export const STORY_MIN = 20;

/* Une question précise à l'intérieur d'un écran peut dépendre d'une réponse. */
export const asks = (a, key) => {
  if (key === "shopShip") return has(a, "shopKind", "physical");
  if (key === "motion") return Boolean(a.effects?.length);
  if (key === "colors") return has(a, "palette", "custom");
  if (key === "featuresText") return has(a, "features", "custom");
  if (key === "pagesText") return has(a, "pages", "other");
  if (key === "langsText") return has(a, "langs", "other");
  if (key === "siret") return has(a, "company", "company", "assoc");
  if (key === "legalHave" || key === "legalText") return has(a, "company", "company", "soon", "assoc");
  if (key === "sectorText") return Boolean(a.sector);
  return true;
};

export const filled = (v) => (Array.isArray(v) ? v.length > 0 : v && typeof v === "object" ? Object.values(v).some(Boolean) : Boolean(v));

export const mustOf = (a, id) => (MUST[id] ?? []).filter((k) => asks(a, k));
export const missing = (a, id) =>
  mustOf(a, id).filter((k) => {
    if (k === "styles") return !filled(a.styles) && !filled(a.styleMore);
    if (k === "story") return String(a.story ?? "").trim().length < STORY_MIN;
    return !filled(typeof a[k] === "string" ? a[k].trim() : a[k]);
  });

/* Coche ce qui va de soi. Le client reste libre de tout changer. */
const PAGES_BY_GOAL = { sell: ["shop", "product", "cart", "checkout"], book: ["services", "booking"], showcase: ["portfolio"], publish: ["blog"], leads: ["services", "faq"], present: ["about", "services"], gather: ["about", "account"] };
const PAGES_BY_SITE = { shop: ["shop", "product", "cart", "checkout"], app: ["services", "account", "dashboard"] };
const pagesFor = (a) => (a.goal === "sell" && ["showcase", "app"].includes(a.site) ? "leads" : a.goal);
export const suggestPages = (a) => [...new Set(["home", ...(PAGES_BY_SITE[a.site] ?? []), ...(PAGES_BY_GOAL[pagesFor(a)] ?? ["about"]), "contact"])];
export const suggestFeatures = (a) => {
  const p = a.pages ?? [];
  const from = { shop: ["shop"], checkout: ["pay"], booking: ["booking"], contact: ["forms"], portfolio: ["gallery"], blog: ["blog"], account: ["login", "members"], dashboard: ["dashboard"] };
  return CHOICES.features.ids.filter((f) => p.some((x) => from[x]?.includes(f)));
};

/* Ce que montre l'aperçu : les pages choisies ou, avant cela, celles que les réponses laissent deviner. */
export const previewPages = (a) => (a.pages?.length ? a.pages.filter((p) => p !== "other") : a.site || a.goal ? suggestPages(a) : ["home"]);
/* Rubriques de la page d'accueil, dans l'ordre. */
export function previewHome(a) {
  const p = previewPages(a);
  const f = a.features ?? [];
  const out = p.filter((x) => !["home", "product", "cart", "checkout", "contact"].includes(x));
  const add = (id, on) => on && !out.includes(id) && out.push(id);
  add("shop", f.includes("shop") || f.includes("pay") || a.site === "shop");
  add("booking", f.includes("booking"));
  add("portfolio", f.includes("gallery"));
  add("blog", f.includes("blog"));
  add("account", f.includes("login") || f.includes("members"));
  add("dashboard", f.includes("dashboard"));
  add("reviews", f.includes("reviews"));
  if (p.includes("contact") || f.includes("forms")) out.push("contact");
  return out;
}

/* Points légaux proposés selon l'activité : inutile de parler de médiateur à un artiste sans boutique. */
export const legalAsk = (a) => ["vat", ...(hasShop(a) ? ["terms"] : []), ...(hasShop(a) || !has(a, "sector", "club", "tech") ? ["mediator"] : []), ...(has(a, "sector", "craft", "home", "health", "advice", "sport") ? ["insurance"] : []), ...(has(a, "sector", "health", "advice", "home") ? ["order"] : []), "privacy"];
/* 14 chiffres et clé de contrôle : une faute de frappe se voit tout de suite. */
export function goodSiret(v) {
  const d = String(v ?? "").replace(/\D/g, "");
  if (d.length !== 14) return false;
  /* les bureaux de La Poste ont leur propre règle */
  if (d.startsWith("356000000")) return true;
  return [...d].reverse().reduce((s, x, i) => s + (i % 2 ? (x * 2 > 9 ? x * 2 - 9 : x * 2) : +x), 0) % 10 === 0;
}

/* Prix de départ, en euros. Une boutique ou une application demande bien plus de travail qu'une vitrine. */
export const START = [799, 990, 2490, 4900, 0];
/* Formule la plus proche, à titre indicatif : 0 Essentiel, 1 Direction artistique, 2 Boutique, 3 Application, 4 Sur devis. */
const HEAVY = ["booking", "login", "members", "accounts", "comments", "search", "filters", "notifs", "dashboard", "cms", "blog", "custom"];
export function planFor(a) {
  const f = a.features ?? [];
  const p = a.pages ?? [];
  if (a.site === "app") return 3;
  if (hasShop(a)) return 2;
  if (f.includes("accounts") || f.includes("dashboard") || p.includes("dashboard")) return 3;
  if (f.some((x) => HEAVY.includes(x)) || p.some((x) => ["booking", "account", "blog"].includes(x)) || has(a, "render", "object3d", "world3d") || (a.langs?.length ?? 0) > 2) return 4;
  if (p.length > 5 || a.scope === "full" || has(a, "render", "depth", "illus3d") || a.motion === "strong" || has(a, "styles", "premium", "futuriste", "gaming", "cartoon", "artistique")) return 1;
  return 0;
}

const line = (v, max) => (typeof v === "string" ? v.replace(/[\p{Cc}\p{Cf}]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, max) : "");
const long = (v, max) => (typeof v === "string" ? v.replace(/\r\n?/g, "\n").replace(/[^\P{C}\n]/gu, "").trim().slice(0, max) : "");
const LONG = new Set(["message", "styleText", "featuresText", "avoid", "goalText", "tools", "story"]);
const hex = (v) => (/^#[0-9a-f]{6}$/i.test(v || "") ? v.toLowerCase() : "");

/* Seul un lien web ordinaire est gardé : jamais javascript: ni data: */
export function cleanUrl(v, max = 300) {
  const s = line(v, max + 1);
  /* une adresse coupée ne marcherait plus : trop longue, elle est refusée */
  if (!s || s.length > max || /\s/.test(s)) return "";
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    return /^https?:$/.test(u.protocol) && !u.username && /\.[a-z]{2,}$/i.test(u.hostname) ? u.href : "";
  } catch {
    return "";
  }
}

const TRANSFER = /(^|\.)(swisstransfer\.com|wetransfer\.com|we\.tl|drive\.google\.com|docs\.google\.com|photos\.app\.goo\.gl|photos\.google\.com|dropbox\.com|1drv\.ms|onedrive\.live\.com|icloud\.com|fromsmash\.com|grosfichiers\.com)$/i;
export function transferUrl(v) {
  const u = cleanUrl(v, 800);
  if (!u) return "";
  const { protocol, hostname, port, pathname } = new URL(u);
  return protocol === "https:" && !port && pathname.length > 1 && TRANSFER.test(hostname) ? u : "";
}

/* Ne garde que ce qui est prévu. Rien de ce que le navigateur ajoute d'autre ne passe. */
export function clean(raw) {
  const a = {};
  if (!raw || typeof raw !== "object") return a;
  for (const [k, c] of Object.entries(CHOICES)) {
    const v = [...new Set([raw[k] ?? []].flat().filter((x) => c.ids.includes(x)))].slice(0, c.max);
    if (v.length) a[k] = c.max === 1 ? v[0] : v;
  }
  for (const [k, max] of Object.entries(TEXTS)) {
    const v = (LONG.has(k) ? long : line)(raw[k], max);
    if (v) a[k] = v;
  }
  if (raw.colors && typeof raw.colors === "object") {
    const c = { main: hex(raw.colors.main), second: hex(raw.colors.second), third: hex(raw.colors.third) };
    if (Object.values(c).some(Boolean)) a.colors = c;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw.launch || "") && !Number.isNaN(Date.parse(raw.launch))) a.launch = raw.launch;
  const drive = cleanUrl(raw.drive, DRIVE);
  if (drive) a.drive = drive;
  const links = (Array.isArray(raw.links) ? raw.links : []).slice(0, LINKS).map((l) => ({ url: cleanUrl(l?.url), like: line(l?.like, 300) })).filter((l) => l.url);
  if (links.length) a.links = links;
  const files = (Array.isArray(raw.files) ? raw.files : [])
    .filter((f) => /^[0-9a-f-]{36}$/.test(f?.key || ""))
    .slice(0, FILES)
    .map((f) => ({ key: f.key, name: line(f.name, 80) || "image", like: line(f.like, 300) }));
  if (files.length) a.files = files;
  return a;
}

/* Réponses à des questions qui ne se posent plus : gardées à l'écran, retirées du brief envoyé. */
export function relevant(a) {
  const keep = new Set(stepsFor(a).flatMap((s) => s.keys).filter((k) => asks(a, k)));
  return Object.fromEntries(Object.entries(a).filter(([k]) => keep.has(k)));
}
