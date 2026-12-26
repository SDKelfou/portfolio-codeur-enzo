import { chemins } from "./chemin";
import type { Rue } from "./chemin";

type Donnees = { w: number; h: number; names: string[]; n: number[]; e: number[]; s: number[]; water: number[][]; parks: number[][] };
export type Couleurs = { rues: string[]; eau: string; parc: string; trait: string; bord: string };
export type Trajet = { metres: number; rue: string; x: number; y: number };

const COMMERCE = [2016, 2269];
const CENTRE = [1840, 1600];
const LARGEURS = [2.1, 1.3, 0.75];

const anneau = (d: number[]) => {
  const p = new Path2D();
  let x = 0;
  let y = 0;
  for (let i = 0; i < d.length; i += 2) {
    x += d[i];
    y += d[i + 1];
    if (i) p.lineTo(x, y);
    else p.moveTo(x, y);
  }
  p.closePath();
  return p;
};

export async function plan(hote: HTMLElement, calme: boolean, teinte: Couleurs, dire: (t: Trajet) => void) {
  const d: Donnees = await (await fetch("/carte/toulouse.json")).json();
  const px: number[] = [];
  const py: number[] = [];
  for (let i = 0, x = 0, y = 0; i < d.n.length; i += 2) {
    px.push((x += d.n[i]));
    py.push((y += d.n[i + 1]));
  }
  const rues: Rue[] = [];
  const traces: number[][] = [];
  const genre: number[] = [];
  const nom: number[] = [];
  for (let i = 0, a = 0, s = 0; i < d.e.length; i += 5) {
    a += d.e[i];
    const b = a + d.e[i + 1];
    const t = [px[a], py[a]];
    let metres = 0;
    const vers = (x: number, y: number) => {
      metres += Math.hypot(x - t[t.length - 2], y - t[t.length - 1]);
      t.push(x, y);
    };
    let x = px[a];
    let y = py[a];
    for (let k = 0; k < d.e[i + 4]; k++, s += 2) vers((x += d.s[s]), (y += d.s[s + 1]));
    vers(px[b], py[b]);
    rues.push({ id: rues.length, a, b, metres });
    traces.push(t);
    genre.push(d.e[i + 2]);
    nom.push(d.e[i + 3]);
  }
  const proche = (x: number, y: number) => {
    let m = 0;
    let best = Infinity;
    for (let i = 0; i < px.length; i++) {
      const q = (px[i] - x) ** 2 + (py[i] - y) ** 2;
      if (q < best) [best, m] = [q, i];
    }
    return m;
  };
  const commerce = proche(COMMERCE[0], COMMERCE[1]);
  const { distance, retour } = chemins(rues, px.length, commerce);
  const nomDe = px.map(() => 0);
  rues.forEach((r, i) => nom[i] && (nomDe[r.a] = nomDe[r.b] = nom[i]));
  const ordre = rues.map((r) => r.id).sort((i, j) => Math.min(distance[rues[i].a], distance[rues[i].b]) - Math.min(distance[rues[j].a], distance[rues[j].b]));
  const loin = ordre.map((i) => Math.min(distance[rues[i].a], distance[rues[i].b]));
  const eau = d.water.map(anneau);
  const parcs = d.parks.map(anneau);

  const [fond, dessus] = [0, 1].map(() => {
    const c = document.createElement("canvas");
    c.setAttribute("aria-hidden", "true");
    hote.prepend(c);
    return c.getContext("2d")!;
  }).reverse();
  const pins = Array.from(hote.querySelectorAll<HTMLElement>("[data-pin]"));
  let k = 1;
  let ox = 0;
  let oy = 0;
  let dpr = 1;
  let vus = 0;
  let depart = -1;
  let trait: number[] = [];
  let image = 0;

  const poser = (ctx: CanvasRenderingContext2D) => ctx.setTransform(k * dpr, 0, 0, k * dpr, ox * dpr, oy * dpr);
  const tracer = (ctx: CanvasRenderingContext2D, de: number, a: number, couleur?: string, largeur = 1) => {
    for (let g = 2; g >= 0; g--) {
      ctx.beginPath();
      for (let i = de; i < a; i++) {
        if (genre[ordre[i]] !== g) continue;
        const t = traces[ordre[i]];
        ctx.moveTo(t[0], t[1]);
        for (let j = 2; j < t.length; j += 2) ctx.lineTo(t[j], t[j + 1]);
      }
      ctx.lineWidth = (LARGEURS[g] * largeur) / k;
      ctx.strokeStyle = couleur ?? teinte.rues[g];
      ctx.stroke();
    }
  };
  const pin = (el: HTMLElement | undefined, i: number) => el && (el.style.transform = `translate(${px[i] * k + ox}px, ${py[i] * k + oy}px)`);

  const fil = (jusque: number) => {
    dessus.setTransform(1, 0, 0, 1, 0, 0);
    dessus.clearRect(0, 0, dessus.canvas.width, dessus.canvas.height);
    if (trait.length < 4) return;
    poser(dessus);
    dessus.lineCap = dessus.lineJoin = "round";
    const pas = new Path2D();
    pas.moveTo(trait[0], trait[1]);
    let reste = jusque;
    let bx = trait[0];
    let by = trait[1];
    for (let j = 2; j < trait.length && reste > 0; j += 2) {
      const l = Math.hypot(trait[j] - bx, trait[j + 1] - by) || 1;
      const f = Math.min(1, reste / l);
      const x = bx + (trait[j] - bx) * f;
      const y = by + (trait[j + 1] - by) * f;
      pas.lineTo(x, y);
      reste -= l;
      [bx, by] = f < 1 ? [x, y] : [trait[j], trait[j + 1]];
    }
    dessus.strokeStyle = teinte.bord;
    dessus.lineWidth = 10 / k;
    dessus.stroke(pas);
    dessus.strokeStyle = teinte.trait;
    dessus.lineWidth = 5 / k;
    dessus.stroke(pas);
  };

  const animer = (duree: number, f: (p: number) => void) => {
    cancelAnimationFrame(image);
    if (calme || !duree) return f(1);
    const debut = performance.now();
    const pas = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - debut) / duree));
      f(p);
      if (p < 1) image = requestAnimationFrame(pas);
    };
    image = requestAnimationFrame(pas);
  };
  const doux = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);

  const cadrer = () => {
    const { width: w, height: h } = hote.getBoundingClientRect();
    if (!w) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const c of [fond, dessus]) {
      c.canvas.width = w * dpr;
      c.canvas.height = h * dpr;
    }
    k = Math.max(w / d.w, h / d.h, Math.min(w, h) / 2450);
    ox = Math.min(0, Math.max(w - d.w * k, w / 2 - CENTRE[0] * k));
    oy = Math.min(0, Math.max(h - d.h * k, h / 2 - CENTRE[1] * k));
    poser(fond);
    fond.lineCap = fond.lineJoin = "round";
    fond.fillStyle = teinte.parc;
    parcs.forEach((p) => fond.fill(p));
    const riviere = new Path2D();
    eau.forEach((p) => riviere.addPath(p));
    fond.fillStyle = teinte.eau;
    fond.fill(riviere, "evenodd");
    tracer(fond, 0, vus);
    pin(pins[0], commerce);
    if (depart >= 0) {
      pin(pins[1], depart);
      fil(Infinity);
    }
  };

  const partir = (x: number, y: number, direct = false) => {
    const i = proche(x, y);
    if (i === depart || i === commerce) return;
    depart = i;
    trait = [px[i], py[i]];
    for (let ici = i; ici !== commerce; ) {
      const r = rues[retour[ici]];
      const t = traces[r.id];
      if (r.a === ici) for (let j = 2; j < t.length; j += 2) trait.push(t[j], t[j + 1]);
      else for (let j = t.length - 4; j >= 0; j -= 2) trait.push(t[j], t[j + 1]);
      ici = r.a === ici ? r.b : r.a;
    }
    pin(pins[1], i);
    dire({ metres: distance[i], rue: d.names[nomDe[i]], x: px[i], y: py[i] });
    animer(direct ? 0 : 1000, (p) => fil(p === 1 ? Infinity : distance[i] * doux(p)));
  };

  const ouvrir = (x: number, y: number) => {
    hote.dataset.pret = "true";
    vus = loin.length;
    cadrer();
    const max = loin[loin.length - 1];
    let a = 0;
    animer(1100, (p) => {
      if (p === 1) return partir(x, y);
      const r = max * p;
      while (a < loin.length && loin[a] <= r) a++;
      let b = a;
      while (b > 0 && loin[b - 1] > r - 260) b--;
      dessus.setTransform(1, 0, 0, 1, 0, 0);
      dessus.clearRect(0, 0, dessus.canvas.width, dessus.canvas.height);
      poser(dessus);
      dessus.globalAlpha = 1 - p;
      tracer(dessus, b, a, teinte.trait, 1.4);
      dessus.globalAlpha = 1;
    });
  };

  const lire = (e: PointerEvent) => {
    const r = hote.getBoundingClientRect();
    return [(e.clientX - r.left - ox) / k, (e.clientY - r.top - oy) / k] as const;
  };
  const lien = (e: Event) => !!(e.target as Element).closest("a");
  let tire = false;
  const bas = (e: PointerEvent) => {
    if (vus < loin.length || lien(e)) return;
    tire = e.pointerType === "mouse" || !!(e.target as Element).closest("[data-pin='depart']");
    if (tire) hote.setPointerCapture(e.pointerId);
  };
  const bouge = (e: PointerEvent) => tire && partir(...lire(e), true);
  const haut = () => (tire = false);
  const clic = (e: MouseEvent) => !lien(e) && vus >= loin.length && partir(...lire(e as PointerEvent));
  const touche = (e: KeyboardEvent) => {
    const pas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!pas || depart < 0) return;
    e.preventDefault();
    for (let m = 70; m < 400; m += 40) {
      const i = proche(px[depart] + pas[0] * m, py[depart] + pas[1] * m);
      if (i !== depart && i !== commerce) return partir(px[i], py[i], true);
    }
  };
  hote.addEventListener("pointerdown", bas);
  hote.addEventListener("pointermove", bouge);
  hote.addEventListener("pointerup", haut);
  hote.addEventListener("pointercancel", haut);
  hote.addEventListener("click", clic);
  pins[1]?.addEventListener("keydown", touche);
  const ro = new ResizeObserver(cadrer);
  ro.observe(hote);
  cadrer();

  return {
    ouvrir,
    partir,
    rues: rues.length,
    fin: () => {
      cancelAnimationFrame(image);
      ro.disconnect();
      hote.removeEventListener("pointerdown", bas);
      hote.removeEventListener("pointermove", bouge);
      hote.removeEventListener("pointerup", haut);
      hote.removeEventListener("pointercancel", haut);
      hote.removeEventListener("click", clic);
      pins[1]?.removeEventListener("keydown", touche);
      fond.canvas.remove();
      dessus.canvas.remove();
    },
  };
}
