const NS = "http://www.w3.org/2000/svg";
const svg = document.getElementById("wall"), box = document.getElementById("wallbox");
const altEl = document.getElementById("alt"), bar = document.getElementById("bar"), topout = document.getElementById("topout");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mq = matchMedia("(max-width: 860px)");
const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
let seed = 7;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * ((seed - 1) / 2147483646); };

const W = 400, G = 1700, D = 42;
const ARM = [36, 36], LEG = [47, 46], TORSO = 52, SH = 18, HP = 11;
const C = { shirt: "#c8ff1e", shirtShade: "#a6d915", pants: "#d3d7c8", pantsShade: "#b3b8a7", skin: "#e2b28c", hair: "#2b1d14", shoe: "#ff5a36", harness: "#121410", rope: "#f2f4ea", route: "#3db8ff" };
const ROUTES = [
  { l: 1, c: "#ffd21f", x: 52, amp: 10 }, { l: 1, c: "#ff8a3d", x: 104, amp: 14 },
  { l: 2, c: "#ff3d8b", x: 300, amp: 16 }, { l: 3, c: "#a978ff", x: 352, amp: 12 },
  { l: 3, c: "#f4f4f0", x: 140, amp: 26, diag: 1 }
];

let meters, cycles, topY, holds, states, camH = 600, built = false;
let layers = {};

function blob(cx, cy, r, color, cls, l) {
  const n = 9, pts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, rr = r * (0.72 + rnd() * 0.5); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.82]); }
  let d = "";
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    if (!i) d += "M" + p1[0].toFixed(1) + " " + p1[1].toFixed(1);
    d += "C" + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + " " + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + " " + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + " " + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + " " + p2[0].toFixed(1) + " " + p2[1].toFixed(1);
  }
  const g = el("g", { class: "hold " + (cls || ""), "data-l": l || 0 }, layers.holds);
  el("path", { d: d + "Z", fill: color }, g);
  el("ellipse", { cx: cx - r * 0.2, cy: cy - r * 0.25, rx: r * 0.35, ry: r * 0.2, fill: "#fff", opacity: ".28" }, g);
  el("circle", { cx, cy, r: 1.8, fill: "#111" }, g);
  return g;
}

function build() {
  svg.textContent = "";
  seed = 7;
  meters = mq.matches ? 7 : 14;
  topY = G - meters * 100;
  const defs = el("defs", {}, svg);
  const pat = el("pattern", { id: "tn", width: 24, height: 24, patternUnits: "userSpaceOnUse" }, defs);
  el("circle", { cx: 12, cy: 12, r: 1.3, fill: "#191b15" }, pat);
  const grad = el("linearGradient", { id: "sh", x1: 0, x2: 1 }, defs);
  el("stop", { offset: 0, "stop-color": "#000", "stop-opacity": ".35" }, grad);
  el("stop", { offset: ".18", "stop-color": "#000", "stop-opacity": "0" }, grad);
  el("stop", { offset: ".82", "stop-color": "#000", "stop-opacity": "0" }, grad);
  el("stop", { offset: 1, "stop-color": "#000", "stop-opacity": ".35" }, grad);
  layers.world = el("g", {}, svg);
  const w = layers.world;
  el("rect", { x: -400, y: topY - 600, width: W + 800, height: G - topY + 900, fill: "#2b2e26" }, w);
  el("rect", { x: -400, y: topY - 600, width: W + 800, height: G - topY + 900, fill: "url(#tn)" }, w);
  for (let y = G; y > topY - 400; y -= 122) el("line", { x1: -400, x2: W + 400, y1: y, y2: y, stroke: "#20231c", "stroke-width": 2 }, w);
  for (let x = -366; x < W + 400; x += 122) el("line", { x1: x, x2: x, y1: topY - 600, y2: G, stroke: "#20231c", "stroke-width": 2 }, w);
  for (let i = 0; i < meters * 2; i++) {
    const y = G - 80 - i * 52 - rnd(0, 30), x = rnd(-40, W + 40), s = rnd(40, 90);
    if (i % 3) continue;
    el("path", { d: `M${x} ${y} l${s} ${s * 0.3} l${-s * 0.4} ${s * 0.9} Z`, fill: "#363a30" }, w);
    el("path", { d: `M${x} ${y} l${s} ${s * 0.3} l${-s * 0.55} ${s * 0.25} Z`, fill: "#3f4438" }, w);
  }
  for (let m = 1; m <= meters; m++) {
    const y = G - m * 100;
    el("line", { x1: W - 18, x2: W - 4, y1: y, y2: y, stroke: "#5d6352", "stroke-width": 2 }, w);
    const t = el("text", { x: W - 22, y: y + 4, "text-anchor": "end", fill: "#6f7663", "font-size": 12, "font-family": "Bricolage, sans-serif", "font-weight": 600 }, w);
    t.textContent = m + " m";
  }
  el("rect", { x: -400, y: topY - 640, width: W + 800, height: 40, fill: "#16180f" }, w);
  layers.holds = el("g", {}, w);
  ROUTES.forEach((r, ri) => {
    for (let y = G - 40, i = 0; y > topY + 10; y -= rnd(46, 70), i++) {
      const x = r.x + Math.sin(i * 0.9 + ri) * r.amp + (r.diag ? Math.sin(y / 260) * 70 : 0);
      blob(x, y, rnd(6, 11), r.c, "", r.l);
    }
  });

  cycles = Math.floor((meters * 100 - 190) / D);
  const cx = (c) => W / 2 + Math.sin(c * 0.33) * 34;
  holds = { LH: [], RH: [], LF: [], RF: [] };
  const handY0 = G - 164, footY0 = G - 24;
  for (let c = 0; c <= cycles + 1; c++) {
    const x = cx(c), xh = cx(c + 0.5);
    holds.LH.push([x - 26 + rnd(-7, 7), handY0 - c * D + rnd(-5, 5)]);
    holds.RH.push([xh + 26 + rnd(-7, 7), handY0 - c * D - D / 2 + rnd(-5, 5)]);
    holds.LF.push([x - 22 + rnd(-6, 6), footY0 - c * D + rnd(-4, 4)]);
    holds.RF.push([xh + 22 + rnd(-6, 6), footY0 - c * D - D / 2 + rnd(-4, 4)]);
  }
  ["LH", "RH"].forEach((k) => holds[k].forEach(([x, y]) => blob(x, y, rnd(7.5, 10), C.route, "", 2)));
  ["LF", "RF"].forEach((k) => holds[k].forEach(([x, y]) => blob(x, y, rnd(4.5, 6), C.route, "", 2)));
  el("rect", { x: -400, y: G, width: W + 800, height: 200, fill: "#15170f" }, w);
  el("rect", { x: -400, y: G, width: W + 800, height: 6, fill: "#c8ff1e" }, w);
  for (let x = -400; x < W + 400; x += 100) el("line", { x1: x, x2: x, y1: G + 6, y2: G + 200, stroke: "#22251b", "stroke-width": 2 }, w);

  const ORDER = ["LH", "RF", "RH", "LF"];
  const idx = { LH: 0, RH: 0, LF: 0, RF: 0 };
  states = [];
  const total = cycles * 4;
  for (let k = 0; k <= total; k++) {
    const pos = {}; for (const key in idx) pos[key] = holds[key][idx[key]];
    states.push({ pos, hip: hipOf(pos), mover: ORDER[k % 4] });
    if (k < total) idx[ORDER[k % 4]]++;
  }
  const anchorX = cx(cycles + 2);
  layers.rope = el("path", { fill: "none", stroke: C.rope, "stroke-width": 2.4, "stroke-linecap": "round" }, w);
  layers.rope2 = el("path", { d: `M${anchorX} ${topY - 30} C ${anchorX + 40} ${topY + 400} ${anchorX + 70} ${G - 400} ${anchorX + 80} ${G}`, fill: "none", stroke: C.rope, "stroke-width": 2.4, opacity: ".55" }, w);
  el("rect", { x: anchorX - 6, y: topY - 40, width: 12, height: 16, rx: 3, fill: "#9aa08c" }, w);
  layers.anchor = [anchorX, topY - 28];
  layers.chalk = el("g", {}, w);
  layers.fig = el("g", {}, w);
  const f = layers.fig, P = {};
  const limb = (color, wdt) => el("path", { fill: "none", stroke: color, "stroke-width": wdt, "stroke-linecap": "round", "stroke-linejoin": "round" }, f);
  P.legL = limb(C.pants, 15); P.legR = limb(C.pants, 15);
  P.shinShadeL = limb(C.pantsShade, 6); P.shinShadeR = limb(C.pantsShade, 6);
  P.shoeL = el("ellipse", { rx: 9, ry: 5.5, fill: C.shoe }, f); P.shoeR = el("ellipse", { rx: 9, ry: 5.5, fill: C.shoe }, f);
  P.torso = el("path", { fill: C.shirt }, f);
  P.harness = el("path", { fill: "none", stroke: C.harness, "stroke-width": 5, "stroke-linecap": "round" }, f);
  P.bag = el("ellipse", { rx: 6, ry: 7, fill: "#ff3d8b" }, f);
  P.armL = limb(C.skin, 9.5); P.armR = limb(C.skin, 9.5);
  P.sleeveL = limb(C.shirt, 12); P.sleeveR = limb(C.shirt, 12);
  P.handL = el("circle", { r: 5.2, fill: C.skin }, f); P.handR = el("circle", { r: 5.2, fill: C.skin }, f);
  P.neck = limb(C.skin, 8);
  P.head = el("circle", { r: 11.5, fill: C.hair }, f);
  P.earL = el("circle", { r: 2.6, fill: C.skin }, f); P.earR = el("circle", { r: 2.6, fill: C.skin }, f);
  layers.P = P;
  built = true;
}

function hipOf(pos) {
  const hx = (pos.LH[0] + pos.RH[0]) / 2, hy = (pos.LH[1] + pos.RH[1]) / 2;
  const fx = (pos.LF[0] + pos.RF[0]) / 2, fy = (pos.LF[1] + pos.RF[1]) / 2;
  const x = hx * 0.45 + fx * 0.55;
  let y = ((hy + 100) + (fy - 66)) / 2;
  [[pos.LF, -HP], [pos.RF, HP]].forEach(([f, o]) => { const dx = Math.min(80, Math.abs(f[0] - x - o)); y = Math.max(y, f[1] - Math.sqrt(86 * 86 - dx * dx)); });
  [[pos.LH, -SH], [pos.RH, SH]].forEach(([h, o]) => { const dx = Math.min(66, Math.abs(h[0] - x - o)); y = Math.min(y, h[1] + TORSO + Math.sqrt(68 * 68 - dx * dx)); });
  return [x, y];
}
function ik(a, t, l1, l2, outward) {
  let dx = t[0] - a[0], dy = t[1] - a[1], d = Math.hypot(dx, dy);
  const max = l1 + l2 - 0.5, min = Math.abs(l1 - l2) + 2;
  let tx = t[0], ty = t[1];
  if (d > max) { tx = a[0] + dx / d * max; ty = a[1] + dy / d * max; d = max; }
  if (d < min) d = min;
  const base = Math.atan2(ty - a[1], tx - a[0]);
  const ang = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const j1 = [a[0] + Math.cos(base + ang) * l1, a[1] + Math.sin(base + ang) * l1];
  const j2 = [a[0] + Math.cos(base - ang) * l1, a[1] + Math.sin(base - ang) * l1];
  const j = outward < 0 ? (j1[0] < j2[0] ? j1 : j2) : (j1[0] > j2[0] ? j1 : j2);
  return { j, e: [tx, ty] };
}
const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const f1 = (n) => n.toFixed(1);

let lastK = -1, chalk = [];
function pose(p, time) {
  const total = states.length - 1;
  const q = clamp(p * total, 0, total - 0.0001), k = Math.floor(q), t = q - k;
  const s0 = states[k], s1 = states[k + 1], mv = s0.mover;
  const th = ease(clamp(t / 0.75, 0, 1));
  let hip = L(s0.hip, s1.hip, th);
  const left = mv[0] === "L";
  const shift = Math.sin(Math.PI * clamp(t / 0.9, 0, 1)) * 7 * (left ? 1 : -1);
  hip = [hip[0] + shift, hip[1] + Math.sin(time / 900) * 0.8];
  const pos = {};
  for (const key in s0.pos) pos[key] = s0.pos[key];
  const tl = ease(clamp((t - 0.22) / 0.7, 0, 1));
  const a = s0.pos[mv], b = s1.pos[mv];
  const arc = Math.sin(Math.PI * tl);
  const isHand = mv[1] === "H";
  pos[mv] = [a[0] + (b[0] - a[0]) * tl + arc * (left ? -9 : 9), a[1] + (b[1] - a[1]) * tl - arc * (isHand ? 8 : 5)];
  if (k !== lastK && lastK >= 0 && Math.abs(k - lastK) === 1 && !reduce) {
    const m = k > lastK ? states[k - 1].mover : null;
    if (m && m[1] === "H") puff(s0.pos[m], time);
  }
  lastK = k;

  const handsMid = L(pos.LH, pos.RH, 0.5);
  let dir = [(handsMid[0] - hip[0]) * 0.35, -100]; const dl = Math.hypot(dir[0], dir[1]); dir = [dir[0] / dl, dir[1] / dl];
  const perp = [-dir[1], dir[0]];
  const shC = [hip[0] + dir[0] * TORSO, hip[1] + dir[1] * TORSO];
  const shL = [shC[0] - perp[0] * SH, shC[1] - perp[1] * SH], shR = [shC[0] + perp[0] * SH, shC[1] + perp[1] * SH];
  const hpL = [hip[0] - perp[0] * HP, hip[1] - perp[1] * HP], hpR = [hip[0] + perp[0] * HP, hip[1] + perp[1] * HP];
  if (shL[0] > shR[0]) { perp[0] *= -1; perp[1] *= -1; }
  const aL = ik(shL, pos.LH, ARM[0], ARM[1], -1), aR = ik(shR, pos.RH, ARM[0], ARM[1], 1);
  const lL = ik(hpL, pos.LF, LEG[0], LEG[1], -1), lR = ik(hpR, pos.RF, LEG[0], LEG[1], 1);
  const P = layers.P;
  const path = (a, j, e) => `M${f1(a[0])} ${f1(a[1])}L${f1(j[0])} ${f1(j[1])}L${f1(e[0])} ${f1(e[1])}`;
  P.legL.setAttribute("d", path(hpL, lL.j, lL.e)); P.legR.setAttribute("d", path(hpR, lR.j, lR.e));
  P.shinShadeL.setAttribute("d", `M${f1(lL.j[0])} ${f1(lL.j[1])}L${f1(lL.e[0])} ${f1(lL.e[1])}`);
  P.shinShadeR.setAttribute("d", `M${f1(lR.j[0])} ${f1(lR.j[1])}L${f1(lR.e[0])} ${f1(lR.e[1])}`);
  const shoe = (node, leg, side) => {
    const ang = Math.atan2(leg.e[1] - leg.j[1], leg.e[0] - leg.j[0]) * 180 / Math.PI;
    node.setAttribute("cx", f1(leg.e[0] + side * 2)); node.setAttribute("cy", f1(leg.e[1] + 2));
    node.setAttribute("transform", `rotate(${f1(ang - 90 + side * 25)} ${f1(leg.e[0])} ${f1(leg.e[1])})`);
  };
  shoe(P.shoeL, lL, -1); shoe(P.shoeR, lR, 1);
  const w0 = 13, w1 = 19.5, top0 = [shC[0] + dir[0] * 4, shC[1] + dir[1] * 4];
  const pt = (c, s, w) => `${f1(c[0] + perp[0] * w * s)} ${f1(c[1] + perp[1] * w * s)}`;
  const mid = [hip[0] + dir[0] * TORSO * 0.55, hip[1] + dir[1] * TORSO * 0.55];
  P.torso.setAttribute("d", `M${pt(hip, -1, w0)} Q${pt(mid, -1, w0 + 1)} ${pt(shC, -1, w1)} Q${pt(top0, -1, w1 * 0.7)} ${pt(top0, 0, 0)} Q${pt(top0, 1, w1 * 0.7)} ${pt(shC, 1, w1)} Q${pt(mid, 1, w0 + 1)} ${pt(hip, 1, w0)} Q${pt([hip[0] - dir[0] * 6, hip[1] - dir[1] * 6], 0, 0)} ${pt(hip, -1, w0)}Z`);
  const hb = [hip[0] + dir[0] * 3, hip[1] + dir[1] * 3];
  P.harness.setAttribute("d", `M${pt(hb, -1, w0 + 1)} Q${pt([hb[0] - dir[0] * 4, hb[1] - dir[1] * 4], 0, 0)} ${pt(hb, 1, w0 + 1)}`);
  P.bag.setAttribute("cx", f1(hip[0] - dir[0] * 4)); P.bag.setAttribute("cy", f1(hip[1] - dir[1] * 4 + 4));
  const elbowL = aL.j, elbowR = aR.j;
  P.armL.setAttribute("d", path(shL, elbowL, aL.e)); P.armR.setAttribute("d", path(shR, elbowR, aR.e));
  P.sleeveL.setAttribute("d", `M${f1(shL[0])} ${f1(shL[1])}L${f1(shL[0] + (elbowL[0] - shL[0]) * 0.45)} ${f1(shL[1] + (elbowL[1] - shL[1]) * 0.45)}`);
  P.sleeveR.setAttribute("d", `M${f1(shR[0])} ${f1(shR[1])}L${f1(shR[0] + (elbowR[0] - shR[0]) * 0.45)} ${f1(shR[1] + (elbowR[1] - shR[1]) * 0.45)}`);
  P.handL.setAttribute("cx", f1(aL.e[0])); P.handL.setAttribute("cy", f1(aL.e[1]));
  P.handR.setAttribute("cx", f1(aR.e[0])); P.handR.setAttribute("cy", f1(aR.e[1]));
  const look = isHand ? clamp((pos[mv][0] - shC[0]) * 0.08, -4, 4) : 0;
  const neckTop = [shC[0] + dir[0] * 10, shC[1] + dir[1] * 10];
  const head = [shC[0] + dir[0] * 21 + look, shC[1] + dir[1] * 21];
  P.neck.setAttribute("d", `M${f1(top0[0])} ${f1(top0[1])}L${f1(neckTop[0])} ${f1(neckTop[1])}`);
  P.head.setAttribute("cx", f1(head[0])); P.head.setAttribute("cy", f1(head[1]));
  P.earL.setAttribute("cx", f1(head[0] - 11)); P.earL.setAttribute("cy", f1(head[1] + 2));
  P.earR.setAttribute("cx", f1(head[0] + 11)); P.earR.setAttribute("cy", f1(head[1] + 2));
  const an = layers.anchor;
  layers.rope.setAttribute("d", `M${f1(hb[0])} ${f1(hb[1])} Q ${f1((hb[0] + an[0]) / 2 + 6)} ${f1((hb[1] + an[1]) / 2)} ${f1(an[0])} ${f1(an[1])}`);
  const feetY = (pos.LF[1] + pos.RF[1]) / 2;
  const lastF = states[states.length - 1].pos, maxF = G - 24 - (lastF.LF[1] + lastF.RF[1]) / 2;
  return { hip, alt: clamp((G - 24 - feetY) / maxF * meters, 0, meters) };
}

function puff(at, time) {
  for (let i = 0; i < 6; i++) {
    const c = el("circle", { cx: at[0], cy: at[1], r: 2, fill: "#f4f4ee", opacity: ".8" }, layers.chalk);
    chalk.push({ c, x: at[0], y: at[1], vx: rnd(-12, 12), vy: rnd(-16, 4), t0: time });
  }
}
function chalkTick(time) {
  chalk = chalk.filter((p) => {
    const k = (time - p.t0) / 700;
    if (k >= 1) { p.c.remove(); return false; }
    p.c.setAttribute("cx", f1(p.x + p.vx * k)); p.c.setAttribute("cy", f1(p.y + p.vy * k + 10 * k * k));
    p.c.setAttribute("r", f1(2 + k * 4)); p.c.setAttribute("opacity", f1(0.7 * (1 - k)));
    return true;
  });
}

function target() {
  if (mq.matches) {
    const r = box.getBoundingClientRect(), vh = innerHeight;
    return clamp((vh - r.top) / (vh + r.height), 0, 1);
  }
  const max = document.documentElement.scrollHeight - innerHeight;
  return max > 0 ? clamp(scrollY / max, 0, 1) : 0;
}
let shown = target(), last = performance.now(), camY = null, onScreen = true;
function frame(time) {
  const dt = Math.min(0.1, (time - last) / 1000); last = time;
  const tg = target();
  shown = reduce ? tg : shown + (tg - shown) * (1 - Math.exp(-dt * 5));
  if (onScreen) {
    const r = box.getBoundingClientRect();
    const vw = mq.matches ? 290 : W;
    camH = Math.max(360, vw * (r.height / Math.max(1, r.width)));
    const { hip, alt } = pose(shown, time);
    const camX = clamp(hip[0] - vw / 2, 0, W - vw);
    const want = clamp(hip[1] - camH * 0.52, topY - 120, G + 60 - camH);
    camY = camY === null || reduce ? want : camY + (want - camY) * (1 - Math.exp(-dt * 8));
    svg.setAttribute("viewBox", `${f1(camX)} ${f1(camY)} ${vw} ${f1(camH)}`);
    altEl.textContent = alt.toFixed(1).replace(".", ",");
    bar.style.width = (alt / meters * 100).toFixed(1) + "%";
    topout.classList.toggle("on", shown > 0.985);
    chalkTick(time);
  }
  requestAnimationFrame(frame);
}
new IntersectionObserver((e) => { onScreen = e[0].isIntersecting; }).observe(box);
build();
requestAnimationFrame(frame);
mq.addEventListener("change", () => { build(); camY = null; lastK = -1; applyLevel(); });

const btns = [...document.querySelectorAll(".lvl button")], items = [...document.querySelectorAll(".topo li")];
let level = "all";
function applyLevel() {
  svg.classList.toggle("dim", level !== "all");
  svg.querySelectorAll(".hold").forEach((h) => h.classList.toggle("lit", level !== "all" && h.dataset.l === level));
  items.forEach((li) => li.classList.toggle("off", level !== "all" && li.dataset.l !== level));
}
btns.forEach((b) => b.addEventListener("click", () => {
  level = b.dataset.l;
  btns.forEach((x) => x.setAttribute("aria-pressed", x === b));
  applyLevel();
}));

const HOURS = { 0: [9, 19], 1: [12, 23], 2: [12, 23], 3: [10, 23], 4: [12, 23], 5: [12, 23], 6: [9, 20] };
function status() {
  const d = new Date(), day = d.getDay(), h = d.getHours() + d.getMinutes() / 60, [o, c] = HOURS[day];
  const st = document.getElementById("status"), open = h >= o && h < c;
  st.classList.toggle("open", open);
  st.querySelector("span").textContent = open ? "Ouvert jusqu'à " + c + " h" : h < o ? "Ouvre à " + o + " h" : "Fermé, ouvre demain à " + HOURS[(day + 1) % 7][0] + " h";
  document.querySelectorAll("#hours div").forEach((x) => x.classList.toggle("today", +x.dataset.d === day));
}
status(); setInterval(status, 60000);
