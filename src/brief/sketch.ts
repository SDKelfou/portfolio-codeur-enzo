import { previewHome, previewPages } from "../../server/brief/catalog.js";
import { lookOf } from "./Live";
import { label, str } from "./model";
import type { Answers } from "./model";
import { FONTS, bright } from "./parts";
import type { Words } from "./words";
import "./brief.css";

/* L'aperçu vu par le client, dessiné en image pour le dossier : ordinateur à gauche, téléphone à droite. */
const W = 1500;
/* la feuille du PDF : au-delà, la page est coupée comme sur un écran */
const TALL = 1950;

export async function sketch(a: Answers, w: Words): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = TALL;
  const x = canvas.getContext("2d");
  if (!x) return null;
  const l = lookOf(a);
  const [bg, ink, main, second, third] = l.c;
  const f = FONTS[l.f] ?? FONTS.wide;
  const family = f.fontFamily === "var(--font-display)" ? getComputedStyle(document.documentElement).getPropertyValue("--font-display") || "sans-serif" : `${f.fontFamily}, sans-serif`;
  const face = (px: number) => `${f.fontWeight} ${px}px ${family}`;
  await document.fonts.load(face(40)).catch(() => {});
  const upper = f.textTransform === "uppercase";
  /* mélange de deux couleurs, lisible par tous les navigateurs */
  const mix = (part: number) => {
    const at = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
    return `rgb(${[0, 1, 2].map((i) => Math.round(at(bg, i) + ((at(ink, i) - at(bg, i)) * part) / 100)).join(",")})`;
  };

  const box = (px: number, py: number, pw: number, ph: number, r: number, c: string) => {
    x.fillStyle = c;
    x.beginPath();
    x.roundRect(px, py, pw, ph, Math.min(r, pw / 2, ph / 2));
    x.fill();
  };
  const words = (s: string, px: number, py: number, max: number, size: number, c: string, own = true) => {
    let n = size;
    const t = own && upper ? s.toUpperCase() : s;
    const set = () => (x.font = own ? face(n) : `600 ${n}px ${getComputedStyle(document.body).fontFamily}`);
    set();
    const cut = () => {
      const out: string[] = [];
      for (const word of t.split(" ")) {
        const last = out.at(-1);
        if (last && x.measureText(`${last} ${word}`).width <= max) out[out.length - 1] = `${last} ${word}`;
        else out.push(word);
      }
      return out;
    };
    let rows = cut();
    while (n > 9 && (rows.length > 3 || rows.some((r) => x.measureText(r).width > max))) {
      n -= 1;
      set();
      rows = cut();
    }
    x.fillStyle = c;
    x.textBaseline = "top";
    rows.forEach((r, i) => x.fillText(r, px, py + i * n * 1.05));
    return py + rows.length * n * 1.05;
  };
  const shape = (px: number, py: number, pw: number, ph: number, r: number, n = 0) => {
    x.save();
    x.beginPath();
    x.roundRect(px, py, pw, ph, r);
    x.clip();
    const g = x.createLinearGradient(px, py, px + pw, py + ph);
    g.addColorStop(0, n % 2 ? third : second);
    g.addColorStop(1, n % 2 ? second : third);
    x.fillStyle = g;
    x.fillRect(px, py, pw, ph);
    x.fillStyle = main;
    x.globalAlpha = 0.85;
    x.beginPath();
    x.arc(px + pw * (0.7 - (n % 3) * 0.2), py + ph * 0.95, Math.min(pw, ph) * 0.42, 0, 7);
    x.fill();
    x.restore();
  };

  const draw = (left: number, top: number, width: number, height: number, tel: boolean) => {
    const u = tel ? width / 39 : width / 128;
    const r = l.r * 10 * u * 0.1;
    const pad = (tel ? 2 : 6) * u;
    const inner = width - pad * 2;
    x.save();
    x.shadowColor = "rgba(0,0,0,.28)";
    x.shadowBlur = 40;
    x.shadowOffsetY = 18;
    box(left, top, width, height, tel ? 26 : 12, bg);
    x.restore();
    x.save();
    x.beginPath();
    x.roundRect(left, top, width, height, tel ? 26 : 12);
    x.clip();
    let y = top + 2 * u;
    const name = str(a, "name") || w.ui.sample;
    words(name, left + pad, y, inner * (tel ? 0.75 : 0.3), 2 * u, ink);
    if (tel) for (const i of [0, 1, 2]) box(left + width - pad - 2.4 * u, y + i * 0.8 * u, 2.4 * u, 0.3 * u, 0, ink);
    else
      previewPages(a)
        .filter((p: string) => !["home", "product", "cart", "checkout"].includes(p))
        .slice(0, 5)
        .reverse()
        .reduce((end: number, p: string) => {
          x.font = `600 ${1.35 * u}px ${getComputedStyle(document.body).fontFamily}`;
          const t = label(w, "pages", p);
          const at = end - x.measureText(t).width;
          words(t, at, y + 0.3 * u, 999, 1.35 * u, ink, false);
          return at - 2.4 * u;
        }, left + width - pad);
    y += 5 * u;
    /* accroche */
    const sector = str(a, "sector");
    const say = sector ? (w.live.say as Record<string, string>)[sector] : w.ui.hello;
    const cta = (w.live.cta as Record<string, string>)[str(a, "goal") || "unsure"];
    const button = (px: number, py: number) => {
      x.font = `700 ${1.5 * u}px ${getComputedStyle(document.body).fontFamily}`;
      const bw = x.measureText(cta).width + 4 * u;
      box(px, py, bw, 4.4 * u, r, main);
      words(cta, px + 2 * u, py + 1.4 * u, 999, 1.5 * u, bright(main) ? "#111" : "#fff", false);
    };
    const about = str(a, "sectorText");
    const under = (px: number, py: number, pw: number) => (about ? words(about, px, py, pw, 1.7 * u, ink, false) : lines(px, py, pw, 2));
    const lines = (px: number, py: number, pw: number, n: number) => {
      for (let i = 0; i < n; i++) box(px, py + i * 1.7 * u, pw * [1, 0.86, 0.94, 0.6, 0.8][i % 5], 0.7 * u, 9, mix(24));
      return py + n * 1.7 * u;
    };
    const big = (tel ? 5 : 7) * u;
    if (l.hero === "cover") {
      const hh = (tel ? 46 : 44) * u;
      shape(left, y, width, hh, 0, 1);
      x.fillStyle = `${bg}b8`;
      x.fillRect(left, y, width, hh);
      const e = words(say, left + pad, y + (tel ? 14 : 9) * u, inner * (tel ? 1 : 0.62), big, ink);
      const e2 = under(left + pad, e + 2 * u, inner * (tel ? 0.8 : 0.4));
      button(left + pad, e2 + 2 * u);
      y += hh;
    } else if (l.hero === "type" || tel) {
      const e = words(say, left + pad, y + 2 * u, inner, big * (l.hero === "type" ? 1.15 : 1), ink);
      const e2 = under(left + pad, e + 1.6 * u, inner * (tel ? 0.9 : 0.4));
      button(left + pad, e2 + 1.5 * u);
      shape(left + pad, e2 + 8 * u, inner, (tel ? 24 : 26) * u, r, 1);
      y = e2 + (tel ? 33 : 35) * u;
    } else {
      const e = words(say, left + pad, y + 7 * u, inner * 0.46, big, ink);
      const e2 = under(left + pad, e + 2 * u, inner * 0.38);
      button(left + pad, e2 + 2 * u);
      shape(left + pad + inner * 0.52, y, inner * 0.48, 38 * u, r, 1);
      y += 40 * u;
    }
    /* rubriques */
    previewHome(a).forEach((id: string, k: number) => {
      if (y > top + height) return;
      y += 4 * u;
      /* chaque rubrique peint jusqu'en bas, la suivante recouvre */
      x.fillStyle = k % 2 ? mix(6) : bg;
      x.fillRect(left, y - 2.4 * u, width, height);
      y = words(id === "reviews" ? label(w, "features", id) : label(w, "pages", id), left + pad, y, inner, (tel ? 2.8 : 3.4) * u, ink) + 1.8 * u;
      const cols = tel ? 2 : 4;
      const gap = 1.6 * u;
      const cw = (inner - gap * (cols - 1)) / cols;
      if (["shop", "portfolio", "blog"].includes(id)) {
        for (let i = 0; i < cols; i++) {
          shape(left + pad + i * (cw + gap), y, cw, cw * 0.85, r, i);
          if (id !== "portfolio") lines(left + pad + i * (cw + gap), y + cw * 0.85 + u, cw * 0.8, 2);
        }
        y += cw * 0.85 + (id === "portfolio" ? u : 5 * u);
      } else if (id === "booking") {
        const c = inner * (tel ? 1 : 0.5) / 7;
        for (let i = 0; i < 21; i++) box(left + pad + (i % 7) * c, y + Math.floor(i / 7) * 3.6 * u, c * 0.86, 3 * u, r / 2, i === 9 ? main : mix(12));
        y += 12 * u;
      } else if (id === "dashboard") {
        [38, 55, 47, 70, 62, 88, 100].forEach((h, i) => box(left + pad + i * (inner / 14), y + (12 * u * (100 - h)) / 100, inner / 18, (12 * u * h) / 100, r / 3, i === 6 ? main : second));
        y += 14 * u;
      } else if (id === "contact") {
        const cwf = inner * (tel ? 1 : 0.46);
        [0, 1].forEach((i) => box(left + pad, y + i * 4.4 * u, cwf, 3.6 * u, r / 2, mix(10)));
        box(left + pad, y + 9 * u, cwf * 0.45, 4 * u, r, main);
        if (!tel) shape(left + pad + inner * 0.52, y, inner * 0.48, 13 * u, r, 2);
        y += 15 * u;
      } else if (id === "about") {
        shape(left + pad, y, inner * 0.44, 14 * u, r, 2);
        lines(left + pad + inner * 0.5, y + u, inner * 0.48, 5);
        y += 16 * u;
      } else {
        for (let i = 0; i < 3; i++) {
          box(left + pad, y, 2.6 * u, 2.6 * u, r / 2, main);
          lines(left + pad + 4.4 * u, y + 0.3 * u, inner * 0.55, 1);
          y += 4.4 * u;
        }
      }
    });
    y += 3 * u;
    box(left, y, width, 9 * u, 0, ink);
    words(name, left + pad, y + 2 * u, inner, 2.4 * u, bg);
    box(left + pad, y + 5.6 * u, inner * 0.3, 0.7 * u, 9, mix(60));
    x.restore();
    return Math.min(TALL - 50, y + 9 * u);
  };

  /* un premier tracé pour connaître la hauteur, le second est le bon */
  const desk = draw(50, 50, 1010, TALL - 100, false);
  const tel = draw(1110, 50, 340, TALL - 100, true);
  const H = Math.ceil(Math.max(desk, tel) + 50);
  canvas.height = H;
  x.fillStyle = "#eceae3";
  x.fillRect(0, 0, W, H);
  draw(50, 50, 1010, desk - 50, false);
  draw(1110, 50, 340, tel - 50, true);
  return new Promise((ok) => canvas.toBlob(ok, "image/jpeg", 0.88));
}
