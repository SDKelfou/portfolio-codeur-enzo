const NS = "http://www.w3.org/2000/svg";
const svg = document.getElementById("wall");
const el = (p, n, a = {}) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p.appendChild(e); return e; };
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const ROUTES = [
  { c: "#ffd21f", l: 1, x: 0.14 }, { c: "#ff8a3d", l: 1, x: 0.3 }, { c: "#3db8ff", l: 2, x: 0.46 },
  { c: "#ff3d8b", l: 2, x: 0.62 }, { c: "#9b5cff", l: 3, x: 0.78 }, { c: "#f4f4f0", l: 3, x: 0.9 }
];
let K = 1.5, W = 0, H = 0, layer, climbers = [], rap;

function blob(cx, cy, r) {
  const n = 7, pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + rnd() * 0.5, rr = r * (0.65 + rnd() * 0.5); pts.push([cx + Math.cos(a) * rr * 1.25, cy + Math.sin(a) * rr]); }
  let d = "";
  pts.forEach((p, i) => { const q = pts[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; d += (i ? " Q" : "M" + ((pts[n - 1][0] + p[0]) / 2) + " " + ((pts[n - 1][1] + p[1]) / 2) + " Q") + p[0] + " " + p[1] + " " + m[0] + " " + m[1]; });
  return d + "Z";
}

function build() {
  W = svg.clientWidth; H = svg.clientHeight; seed = 7; K = W < 500 ? 1.25 : 1.55;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.innerHTML = "";
  const g0 = el(svg, "g", { stroke: "rgba(255,255,255,.05)", "stroke-width": 1 });
  for (let y = 0; y < H; y += 120) el(g0, "line", { x1: 0, y1: y, x2: W, y2: y });
  for (let x = 0; x < W; x += 120) el(g0, "line", { x1: x, y1: 0, x2: x, y2: H });
  const g1 = el(svg, "g", { fill: "rgba(255,255,255,.12)" });
  for (let y = 30; y < H; y += 40) for (let x = 20; x < W; x += 40) el(g1, "circle", { cx: x + (y / 40 % 2) * 20, cy: y, r: 1.6 });
  layer = el(svg, "g", { id: "holds" });
  ROUTES.forEach((r, ri) => {
    for (let y = H - 40; y > 20; y -= 70 + rnd() * 60) {
      const x = r.x * W + (rnd() - 0.5) * W * 0.1, s = 11 + rnd() * 13;
      const p = el(layer, "path", { d: blob(x, y, s), fill: r.c, class: "hold", "data-l": r.l, stroke: "rgba(0,0,0,.35)", "stroke-width": 1.5 });
      if (rnd() < 0.3) el(layer, "circle", { cx: x + s * 0.2, cy: y - s * 0.2, r: 1.8, fill: "rgba(0,0,0,.45)" });
    }
  });
  for (let i = 0; i < 26; i++) { const x = rnd() * W, y = rnd() * H, s = 20 + rnd() * 26; el(layer, "path", { d: blob(x, y, s), fill: "#2a2a28", stroke: "rgba(255,255,255,.08)", class: "vol" }); }
  climbers = [
    fig("#c8ff1e", ROUTES[1].x * W, 0.04, 0.9),
    fig("#ff3d8b", ROUTES[3].x * W, 0.22, 0.75),
    fig("#3db8ff", ROUTES[4].x * W, 0.42, 1),
    fig("#ffd21f", ROUTES[0].x * W, 0.62, 0.8),
    fig("#9b5cff", ROUTES[2].x * W, 0.82, 0.9)
  ];
  rap = rappel(W * 0.55);
  draw();
}

function fig(color, x, start, speed) {
  const g = el(svg, "g", { class: "fig" });
  const parts = {};
  ["la", "ra", "ll", "rl"].forEach((k) => parts[k] = el(g, "path", { fill: "none", stroke: "#f4f4f0", "stroke-width": 9 }));
  parts.t = el(g, "line", { stroke: "#f4f4f0", "stroke-width": 15 });
  parts.shirt = el(g, "line", { stroke: color, "stroke-width": 11 });
  parts.h = el(g, "circle", { r: 9.5, fill: "#f4f4f0" });
  parts.bag = el(g, "circle", { r: 4, fill: color });
  return { g, parts, x, start, speed };
}
function rappel(x) {
  const g = el(svg, "g", { class: "fig" });
  const rope = el(g, "line", { stroke: "#ff3d8b", "stroke-width": 2.5 });
  const parts = {};
  ["la", "ra", "ll", "rl"].forEach((k) => parts[k] = el(g, "path", { fill: "none", stroke: "#f4f4f0", "stroke-width": 8 }));
  parts.t = el(g, "line", { stroke: "#f4f4f0", "stroke-width": 14 });
  parts.shirt = el(g, "line", { stroke: "#c8ff1e", "stroke-width": 10 });
  parts.h = el(g, "circle", { r: 9, fill: "#f4f4f0" });
  parts.helm = el(g, "path", { fill: "#ff3d8b" });
  return { g, rope, parts, x };
}

function ik(ax, ay, tx, ty, a, b, s) {
  let dx = tx - ax, dy = ty - ay, d = Math.hypot(dx, dy);
  d = Math.min(Math.max(d, 4), a + b - 0.5);
  const base = Math.atan2(dy, dx), ang = Math.acos(Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d))));
  const t = base + s * ang;
  const ex = ax + Math.cos(t) * a, ey = ay + Math.sin(t) * a;
  const fx = ex + Math.cos(Math.atan2(ty - ey, tx - ex)) * b, fy = ey + Math.sin(Math.atan2(ty - ey, tx - ex)) * b;
  return `M${ax} ${ay} L${ex} ${ey} L${fx} ${fy}`;
}
const tri = (v) => { const f = v - Math.floor(v); return f < 0.5 ? f * 2 : 2 - f * 2; };
const sm = (v) => v * v * (3 - 2 * v);

function pose(P, hx, hy, ph, sway) {
  const sx = hx + sway, sy = hy - 44;
  P.t.setAttribute("x1", hx); P.t.setAttribute("y1", hy); P.t.setAttribute("x2", sx); P.t.setAttribute("y2", sy);
  P.shirt.setAttribute("x1", hx + sway * 0.15); P.shirt.setAttribute("y1", hy - 8); P.shirt.setAttribute("x2", sx - sway * 0.1); P.shirt.setAttribute("y2", sy + 6);
  P.h.setAttribute("cx", sx + sway * 0.2); P.h.setAttribute("cy", sy - 15);
  const l = sm(tri(ph)), r = sm(tri(ph + 0.5));
  P.la.setAttribute("d", ik(sx - 7, sy + 3, sx - 26, sy - 38 - l * 30, 25, 24, 1));
  P.ra.setAttribute("d", ik(sx + 7, sy + 3, sx + 26, sy - 38 - r * 30, 25, 24, -1));
  P.ll.setAttribute("d", ik(hx - 6, hy, hx - 30, hy + 44 - r * 26, 29, 28, -1));
  P.rl.setAttribute("d", ik(hx + 6, hy, hx + 30, hy + 44 - l * 26, 29, 28, 1));
  return { sx, sy };
}

function draw() {
  const vh = innerHeight, sy = scrollY, top = svg.getBoundingClientRect().top + sy;
  const view = sy - top, prog = view / Math.max(1, H - vh);
  climbers.forEach((c) => {
    const V = c.start * Math.max(1, H - vh);
    const hy = view + vh * 0.55 - (view - V) * c.speed;
    const ph = (view * c.speed) / 70;
    const sway = Math.sin(ph * Math.PI * 2) * 5;
    const hx = c.x + Math.sin(ph * 0.9) * 10;
    pose(c.parts, hx, hy, ph, sway);
    c.parts.bag.setAttribute("cx", hx + 9); c.parts.bag.setAttribute("cy", hy + 2);
    c.g.setAttribute("transform", `translate(${hx} ${hy}) scale(${K}) translate(${-hx} ${-hy})`);
  });
  const t = performance.now() / 1000;
  const ry = Math.min(H - 120, Math.max(140, view + vh * 0.42));
  const swing = reduce ? 0 : Math.sin(t * 1.3) * 4;
  const hx = rap.x + swing, hy = ry;
  rap.rope.setAttribute("x1", rap.x); rap.rope.setAttribute("y1", 0); rap.rope.setAttribute("x2", hx + 2); rap.rope.setAttribute("y2", hy - 30);
  const P = rap.parts, sx = hx - 4, shy = hy - 42;
  P.t.setAttribute("x1", hx); P.t.setAttribute("y1", hy); P.t.setAttribute("x2", sx); P.t.setAttribute("y2", shy);
  P.shirt.setAttribute("x1", hx); P.shirt.setAttribute("y1", hy - 8); P.shirt.setAttribute("x2", sx); P.shirt.setAttribute("y2", shy + 6);
  P.h.setAttribute("cx", sx); P.h.setAttribute("cy", shy - 14);
  P.helm.setAttribute("d", `M${sx - 10} ${shy - 15} A10 10 0 0 1 ${sx + 10} ${shy - 15} Z`);
  const step = (view / 90) % 1, kick = reduce ? 0 : Math.sin(step * Math.PI) * 10;
  P.la.setAttribute("d", ik(sx - 6, shy + 3, hx + 1, hy - 70, 24, 23, 1));
  P.ra.setAttribute("d", ik(sx + 6, shy + 3, hx + 16, hy + 4, 24, 23, -1));
  P.ll.setAttribute("d", ik(hx - 6, hy, hx - 30, hy + 40 - kick, 28, 27, -1));
  P.rl.setAttribute("d", ik(hx + 6, hy, hx + 30, hy + 40 - (10 - kick), 28, 27, 1));
  rap.g.querySelectorAll("path, line:not(:first-child), circle").forEach((e) => e.setAttribute("transform", `translate(${hx} ${hy}) scale(${K}) translate(${-hx} ${-hy})`));
  rap.rope.setAttribute("y2", hy - 30 * K);
}

let raf = 0;
const tickRaf = () => { draw(); raf = reduce ? 0 : requestAnimationFrame(tickRaf); };
addEventListener("scroll", () => { if (reduce) draw(); }, { passive: true });
let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(build, 150); });
document.fonts?.ready.then(build); build();
if (!reduce) tickRaf();
new IntersectionObserver((en) => { if (!en[0].isIntersecting) { cancelAnimationFrame(raf); raf = 0; } else if (!raf && !reduce) tickRaf(); }).observe(svg);

const wall = document.querySelector(".wall");
document.querySelectorAll(".lvl button").forEach((b) => b.addEventListener("click", () => {
  const l = b.dataset.l;
  document.querySelectorAll(".lvl button").forEach((o) => o.setAttribute("aria-pressed", o === b));
  wall.classList.toggle("dim", l !== "all");
  svg.querySelectorAll(".hold").forEach((h) => h.classList.toggle("lit", h.dataset.l === l));
  document.querySelectorAll(".topo li").forEach((li) => li.classList.toggle("off", l !== "all" && li.dataset.l !== l));
}));

const H2 = { 0: [9, 19], 1: [12, 23], 2: [12, 23], 3: [10, 23], 4: [12, 23], 5: [12, 23], 6: [9, 20] };
const now = new Date(), d = now.getDay(), hr = now.getHours() + now.getMinutes() / 60, [o, c] = H2[d];
document.getElementById("open").textContent = hr >= o && hr < c ? `ouvert jusqu'à ${c} h` : `fermé · ouvre à ${hr < o ? o : H2[(d + 1) % 7][0]} h`;
document.querySelector(`#hours [data-d="${d}"]`)?.classList.add("today");
