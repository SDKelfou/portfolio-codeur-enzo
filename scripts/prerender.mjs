import { transform } from "lightningcss";
import { minifySync } from "rolldown/utils";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import crypto from "node:crypto";

const SITE = "https://portfolio-codeur-enzo.vercel.app";
const DIST = path.resolve("dist");
const ROUTES = ["/", "/projets", "/tarifs", "/offres/essentiel", "/offres/direction-artistique", "/offres/creation-totale", "/paiement", "/retractation", "/gestion", "/configurateur", "/fichiers", "/suivi", "/mentions-legales", "/confidentialite", "/cgv"];
const EMAIL = "enzo.entreprise@hotmail.com";

const fontFile = fs.readdirSync(path.join(DIST, "assets")).find((f) => /^archivo-latin-wdth-normal-.*\.woff2$/.test(f));
const template = fs
  .readFileSync(path.join(DIST, "index.html"), "utf8")
  .replace("<!--head-extra-->", `${fontFile ? `<link rel="preload" href="/assets/${fontFile}" as="font" type="font/woff2" crossorigin />
    ` : ""}<!--head-extra-->`);

const inline = template.match(/<script>([\s\S]*?)<\/script>/);
const hash = inline ? `'sha256-${crypto.createHash("sha256").update(inline[1]).digest("base64")}'` : "";
if (inline && !fs.readFileSync("vercel.json", "utf8").includes(hash)) {
  throw new Error(`vercel.json CSP must allow the inline theme script: ${hash}`);
}
const mod = await import(pathToFileURL(path.resolve("dist-ssr/entry-server.js")).href);
const { render, DICTS, WORDS, LANGS, OFFERS, PROJECTS, TRADES, TRADE_FAQ, METIERS, PRICES, localizedPath } = mod;
ROUTES.splice(6, 0, ...TRADES.map((x) => x.path));
/* Utiles aux clients, inutiles dans Google */
const HIDDEN = ["/paiement", "/retractation", "/gestion", "/fichiers", "/suivi"];
/* En français seulement : la page privée et les pages par métier */
const FR_ONLY = ["/gestion", ...TRADES.map((x) => x.path)];
const tradeOf = (route) => TRADES.findIndex((x) => x.path === route);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const abs = (p) => `${SITE}${p === "/" ? "" : p}` || SITE;

function fileFor(url) {
  if (url === "/") return path.join(DIST, "index.html");
  return path.join(DIST, `${url.slice(1)}.html`);
}

function jsonLd(lang, route, t) {
  const blocks = [];
  if (route === "/") {
    blocks.push({
      "@context": "https://schema.org",
      "@type": "ProfessionalService",
      name: "enzo.dev",
      founder: { "@type": "Person", name: "Enzo", jobTitle: t.hero.role },
      description: t.meta.description,
      url: abs(localizedPath(lang, "/")),
      email: EMAIL,
      image: `${SITE}/og.png?v=2`,
      areaServed: ["FR", "BE", "CH", "LU", "ES", "DE", "IT", "PT", "NL"],
      availableLanguage: LANGS.map((l) => l.code),
      makesOffer: [
        ...t.offers.items.map((o) => ({
          "@type": "Offer",
          name: o.name,
          description: o.text,
          ...(o.price ? { priceSpecification: { "@type": "PriceSpecification", minPrice: o.price.replace(/[^\d]/g, ""), priceCurrency: "EUR" } } : {}),
        })),
        { "@type": "Offer", name: t.care.name, description: t.care.text, price: String(PRICES[4]), priceCurrency: "EUR" },
      ],
    });
  }
  if (route === "/") blocks.push({ "@context": "https://schema.org", "@type": "WebSite", name: "enzo.dev", url: abs(localizedPath(lang, "/")), inLanguage: lang });
  if (route === "/projets") {
    blocks.push({
      "@context": "https://schema.org",
      "@type": "ItemList",
      itemListElement: PROJECTS.map((p, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "CreativeWork", name: p.name, url: p.external ? p.href : `${SITE}${p.href}`, image: `${SITE}${p.image}`, creator: { "@type": "Person", name: "Enzo" } } })),
    });
  }
  const n = OFFERS.findIndex((o) => route === `/offres/${o.slug}`);
  if (n >= 0) {
    const o = t.offers.items[n];
    blocks.push({
      "@context": "https://schema.org",
      "@type": "Service",
      name: o.name,
      serviceType: t.simple.needs[n],
      description: t.formula.items[n].desc,
      url: abs(localizedPath(lang, route)),
      provider: { "@type": "ProfessionalService", name: "enzo.dev", url: SITE, image: `${SITE}/og.png?v=2` },
      ...(o.price ? { offers: { "@type": "Offer", priceCurrency: "EUR", priceSpecification: { "@type": "PriceSpecification", minPrice: o.price.replace(/[^\d]/g, ""), priceCurrency: "EUR" } } } : {}),
    });
  }
  const job = TRADES[tradeOf(route)];
  if (job)
    blocks.push({
      "@context": "https://schema.org",
      "@type": "Service",
      name: job.title.replace(/ dès .*| \| .*/, ""),
      serviceType: job.link,
      description: job.desc,
      url: abs(route),
      ...(job.area ? { areaServed: job.area.map((name) => ({ "@type": "City", name })) } : {}),
      provider: { "@type": "ProfessionalService", name: "enzo.dev", url: SITE, image: `${SITE}/og.png?v=2` },
      offers: { "@type": "Offer", priceCurrency: "EUR", priceSpecification: { "@type": "PriceSpecification", minPrice: String(PRICES[0]), priceCurrency: "EUR" } },
    });
  const crumb = job ? job.link : n >= 0 ? t.offers.items[n].name : { "/projets": t.nav.work, "/tarifs": t.nav.pricing, "/configurateur": WORDS[lang].intro.h1.replace(/\.$/, "") }[route];
  if (crumb) {
    blocks.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: t.nav.home, item: abs(localizedPath(lang, "/")) },
        ...(n >= 0 ? [{ "@type": "ListItem", position: 2, name: t.nav.pricing, item: abs(localizedPath(lang, "/tarifs")) }] : []),
        { "@type": "ListItem", position: n >= 0 ? 3 : 2, name: crumb, item: abs(localizedPath(lang, route)) },
      ],
    });
  }
  const faqPick = job ? TRADE_FAQ : n >= 0 ? OFFERS[n].faq : { "/tarifs": [3, 5, 4, 6, 7] }[route];
  if (faqPick) {
    blocks.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqPick.map((i) => t.faq.items[i]).map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    });
  }
  return blocks.map((b) => `<script type="application/ld+json">${JSON.stringify(b).replace(/</g, "\\u003c")}</script>`).join("\n    ");
}

/* Les morceaux dont la page a besoin partent en même temps que le script principal. */
const assets = fs.readdirSync(path.join(DIST, "assets"));
const chunk = (name, ext) => assets.find((f) => f.startsWith(`${name}-`) && f.endsWith(ext) && f.length === name.length + 9 + ext.length);
const PAGE = { "/": "Home", "/projets": "Catalogue", "/tarifs": "PricingPage", "/configurateur": "Brief", "/fichiers": "Files", "/suivi": "Track", "/paiement": "Pay", "/retractation": "Withdraw", "/mentions-legales": "Legal", "/confidentialite": "Legal", "/cgv": "Legal", "/404": "NotFound" };
/* une feuille se reconnaît à une règle qu'elle est seule à définir : son nom change avec le découpage */
const sheet = (rule) => assets.find((f) => f.endsWith(".css") && !f.startsWith("index-") && fs.readFileSync(path.join(DIST, "assets", f), "utf8").includes(`${rule}{`));
const SHEETS = { Brief: [".bf-field"], Files: [".bf-field"], Track: [".bf-field", ".tk-line"], Pay: [".tk-line"] };
/* les morceaux dont un morceau a besoin : annoncés d'avance, ils évitent un aller-retour avant que la page réponde */
const needs = (js, seen = new Set()) => {
  for (const [, f] of fs.readFileSync(path.join(DIST, "assets", js), "utf8").matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g))
    if (!f.startsWith("index-") && !seen.has(f)) needs(f, seen.add(f));
  return seen;
};
function preloads(lang, route) {
  const need = [lang, route === "/gestion" ? null : PAGE[route] ?? (tradeOf(route) < 0 ? "Offer" : "Trade"), route === "/gestion" ? null : "Layout", ["/configurateur", "/fichiers", "/suivi"].includes(route) ? `words-${lang}` : null].filter(Boolean);
  const more = new Set();
  const tags = need.flatMap((n) => {
    const js = chunk(n, ".js");
    if (!js) throw new Error(`Morceau introuvable : ${n}`);
    needs(js, more);
    /* la feuille de style propre à la page doit arriver avant le premier affichage */
    const css = (SHEETS[n] ?? []).map(sheet);
    if (css.includes(undefined)) throw new Error(`Feuille de style introuvable : ${n}`);
    if (!SHEETS[n] && chunk(n, ".css")) css.push(chunk(n, ".css"));
    return [...css.map((c) => `<link rel="stylesheet" crossorigin href="/assets/${c}" />`), `<link rel="modulepreload" crossorigin href="/assets/${js}" />`];
  });
  /* un morceau partagé, comme la démonstration de l'accueil, apporte aussi sa feuille : sans elle, la page saute en s'ouvrant */
  for (const f of more) {
    const css = chunk(f.slice(0, -12), ".css");
    const tag = css && `<link rel="stylesheet" crossorigin href="/assets/${css}" />`;
    if (tag && !tags.includes(tag)) tags.unshift(tag);
  }
  return [...tags, ...[...more].map((f) => `<link rel="modulepreload" crossorigin href="/assets/${f}" />`).filter((x) => !tags.includes(x))];
}

/* textes légaux : écrits en français et en anglais. Les autres langues montrent l'anglais, qui reste la seule adresse à référencer. */
const LEGAL = ["/mentions-legales", "/confidentialite", "/cgv"];
const official = (lang, route) => (LEGAL.includes(route) && lang !== "fr" ? "en" : lang);
const versions = (route) => LANGS.filter((l) => official(l.code, route) === l.code && (l.code === "fr" || !FR_ONLY.includes(route)));

function page(lang, route, { html, head }, { noindex = false } = {}) {
  const t = DICTS[lang];
  const url = localizedPath(lang, route);
  const alternates = noindex
    ? ""
    : [
        ...versions(route).map((l) => `<link rel="alternate" hreflang="${l.code}" href="${abs(localizedPath(l.code, route))}" />`),
        `<link rel="alternate" hreflang="x-default" href="${abs(localizedPath("fr", route))}" />`,
      ].join("\n    ");
  const shot = METIERS[route === "/" || TRADES[tradeOf(route)]?.demo === "all" ? 0 : tradeOf(route)]?.photo;
  const extra = [
    ...preloads(lang, route),
    ...(shot
      ? [
          `<link rel="preload" as="image" href="/vitrine/${shot}-m.webp" media="(max-width: 700px)" fetchpriority="high" />`,
          `<link rel="preload" as="image" href="/vitrine/${shot}.webp" media="(min-width: 700.02px)" fetchpriority="high" />`,
        ]
      : []),
    noindex ? `<meta name="robots" content="noindex" />` : `<link rel="canonical" href="${abs(localizedPath(official(lang, route), route))}" />`,
    alternates,
    `<meta property="og:url" content="${abs(url)}" />`,
    `<meta property="og:locale" content="${t.meta.locale}" />`,
    noindex ? "" : jsonLd(lang, route, t),
  ]
    .filter(Boolean)
    .join("\n    ");

  return template
    .replace('<html lang="fr"', `<html lang="${lang}"`)
    .replace(/<title>.*?<\/title>/, `<title>${esc(head.title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*"/, `$1${esc(head.description)}"`)
    .replace(/(<meta property="og:title" content=")[^"]*"/, `$1${esc(head.title)}"`)
    .replace(/(<meta property="og:description" content=")[^"]*"/, `$1${esc(head.description)}"`)
    .replace('<link rel="manifest" href="/manifest.webmanifest" />', (m) => (route === "/gestion" ? '<link rel="manifest" href="/gestion.webmanifest" crossorigin="use-credentials" />' : m))
    .replace("<!--head-extra-->", extra)
    .replace("<!--app-->", html);
}

let count = 0;
const sitemap = [];
const TODAY = new Date().toISOString().slice(0, 10);
for (const { code } of LANGS) {
  for (const route of ROUTES) {
    if (FR_ONLY.includes(route) && code !== "fr") continue;
    const url = localizedPath(code, route);
    const out = fileFor(url);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const rendered = render(url);
    if (!rendered.head.title || !rendered.html.includes("<h1")) throw new Error(`Page vide au prérendu : ${url}`);
    fs.writeFileSync(out, page(code, route, rendered, { noindex: HIDDEN.includes(route) }));
    count++;
    if (HIDDEN.includes(route) || official(code, route) !== code) continue;
    const links = versions(route).map((l) => `<xhtml:link rel="alternate" hreflang="${l.code}" href="${abs(localizedPath(l.code, route))}"/>`).join("");
    sitemap.push(`<url><loc>${abs(url)}</loc><lastmod>${TODAY}</lastmod>${links}</url>`);
  }
}

fs.writeFileSync(path.join(DIST, "404.html"), page("fr", "/404", render("/__introuvable"), { noindex: true }));

/* Chaque exemple reçoit son adresse officielle et un vrai aperçu quand on partage le lien. */
const lean = (html) => html.replace(/<!--(?!\[if)[\s\S]*?-->\s*/g, "");
const EXEMPLES = path.join(DIST, "exemples");
for (const dir of fs.readdirSync(EXEMPLES)) {
  const folder = path.join(EXEMPLES, dir);
  if (!fs.existsSync(path.join(folder, "index.html"))) continue;
  if (!fs.existsSync(path.join(DIST, "projets/og", `${dir}.jpg`))) throw new Error(`Aperçu de partage manquant : ${dir}.jpg`);
  for (const file of fs.readdirSync(folder).filter((f) => f.endsWith(".html"))) {
    const full = path.join(folder, file);
    const doc = fs.readFileSync(full, "utf8");
    const title = doc.match(/<title>(.*?)<\/title>/)?.[1] ?? dir;
    const desc = doc.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "";
    const url = `${SITE}/exemples/${dir}/${file === "index.html" ? "" : file.replace(/\.html$/, "")}`;
    const tags = [
      `<link rel="canonical" href="${url}">`,
      /* commerces fictifs : visibles depuis le portfolio, pas dans Google */
      `<meta name="robots" content="noindex, follow">`,
      `<meta property="og:type" content="website">`,
      `<meta property="og:locale" content="fr_FR">`,
      `<meta property="og:url" content="${url}">`,
      `<meta property="og:title" content="${title.replace(/"/g, "&quot;")}">`,
      `<meta property="og:description" content="${desc}">`,
      `<meta property="og:image" content="${SITE}/projets/og/${dir}.jpg">`,
      `<meta property="og:image:width" content="1200">`,
      `<meta property="og:image:height" content="630">`,
      `<meta name="twitter:card" content="summary_large_image">`,
    ].join("\n");
    fs.writeFileSync(full, lean(doc.replace("</title>", `</title>\n${tags}`)));
  }
}

/* Styles et scripts des exemples : allégés à la publication, noms inchangés. */
for (const f of fs.readdirSync(EXEMPLES, { recursive: true })) {
  const full = path.join(EXEMPLES, String(f));
  if (!/\.(css|js)$/.test(full) || full.includes("vendor") || full.endsWith(".min.js")) continue;
  const code = fs.readFileSync(full, "utf8");
  if (full.endsWith(".css")) {
    fs.writeFileSync(full, transform({ filename: full, code: Buffer.from(code), minify: true }).code);
    continue;
  }
  const out = minifySync(full, code, { compress: false, mangle: false, codegen: { removeWhitespace: true } });
  if (out.errors?.length) throw new Error(`${f} : ${out.errors[0].message}`);
  fs.writeFileSync(full, out.code);
}

fs.writeFileSync(
  path.join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${[...sitemap].join("\n")}\n</urlset>\n`
);

const fr = DICTS.fr;
const en = DICTS.en;
const offersLine = (t) => t.offers.items.map((o) => `- ${o.name}: ${o.price ? `${t.offers.from} ${o.price}` : t.offers.onQuote}. ${o.text}`).join("\n");
fs.writeFileSync(
  path.join(DIST, "llms.txt"),
  `# enzo.dev — Enzo, ${fr.hero.role}

> ${fr.meta.description}

${fr.hero.sub}

## Offres / Offers
${offersLine(fr)}
- ${fr.care.name}: ${fr.care.price} ${fr.care.period}. ${fr.care.text}

${fr.offers.note}

## Réalisations / Work
- LEOS Export Consulting (${fr.work.inProgress}) — ${fr.work.leos.text} (https://leos-export-consulting.vercel.app/)
- NEXUS — ${fr.work.items[0].text} (https://nexus-multitools.nexus-multitools.workers.dev/)
- Café Mistral — ${fr.work.items[1].text} (${SITE}/exemples/cafe-mistral/)
- Atelier Lune — ${fr.work.items[2].text} (${SITE}/exemples/atelier-lune/)
- Bullo — ${fr.work.items[3].text} (${SITE}/exemples/bullo/)
- Écume Studio — ${fr.work.items[4].text} (${SITE}/exemples/ecume/)
- Maison Ferrand — ${fr.work.items[5].text} (${SITE}/exemples/boucherie-ferrand/)
- Soleiade — ${fr.work.items[6].text} (${SITE}/exemples/soleiade/)
- Calanque Piscines — ${fr.work.items[7].text} (${SITE}/exemples/calanque/)
- Aurèle — ${fr.work.items[8].text} (${SITE}/exemples/montre-rose/)
- Dévers — ${fr.work.items[11].text} (${SITE}/exemples/escalade/)
- Grésil 94.6 — ${fr.work.items[9].text} (${SITE}/exemples/radio/)
- Dix œuvres rouges — ${fr.work.items[10].text} (${SITE}/exemples/oeuvres-rouges/)
- Tapage — ${fr.work.items[12].text} (${SITE}/exemples/tapage/)
- Longjour — ${fr.work.items[13].text} (${SITE}/exemples/longjour/)
- Tantine — ${fr.work.items[14].text} (${SITE}/exemples/tantine/)
- Vesprée — ${fr.work.items[15].text} (${SITE}/exemples/vespree/)
- Nadir — ${fr.work.items[16].text} (${SITE}/exemples/nadir/)

## Contact
- E-mail: ${EMAIL}
- ${fr.hero.reply}. ${fr.hero.based}.
- Devis / quote: ${SITE}/configurateur

## Pages
${ROUTES.filter((r) => !HIDDEN.includes(r)).map((r) => `- ${SITE}${r === "/" ? "" : r}`).join("\n")}
- English: ${SITE}/en — Español: ${SITE}/es — Deutsch: ${SITE}/de — Italiano: ${SITE}/it — Português: ${SITE}/pt — Nederlands: ${SITE}/nl

## English summary
${en.meta.description}
${offersLine(en)}
`
);

/* un nom de domaine relié dans Vercel est repris partout : liens, plan du site, partage */
const real = process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL;
if (real && `https://${real}` !== SITE)
  for (const f of fs.readdirSync(DIST, { recursive: true }))
    if (/\.(html|xml|txt|js|json|webmanifest)$/.test(f)) {
      const full = path.join(DIST, f);
      const was = fs.readFileSync(full, "utf8");
      if (was.includes(SITE)) fs.writeFileSync(full, was.replaceAll(SITE, `https://${real}`));
    }

console.log(`prerendered ${count} pages + 404, sitemap.xml, llms.txt`);

/* Bing et les autres moteurs d'IndexNow apprennent chaque mise en ligne. La clé est publique : elle prouve seulement que le site est le nôtre.
   Un refus ou une panne n'arrête jamais la mise en ligne. */
if (process.env.VERCEL && real) {
  const key = "562ed9e4e3fcbc89716640edd97fc71b";
  const urlList = [...fs.readFileSync(path.join(DIST, "sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)/g)].map((m) => m[1]);
  await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: real, key, keyLocation: `https://${real}/${key}.txt`, urlList }),
    signal: AbortSignal.timeout(8000),
  }).then(
    (r) => console.log(`IndexNow : ${urlList.length} pages, réponse ${r.status}`),
    (e) => console.log(`IndexNow : non envoyé (${e.name})`)
  );
}
