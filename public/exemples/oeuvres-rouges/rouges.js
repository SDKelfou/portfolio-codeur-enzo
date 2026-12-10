const works = [...document.querySelectorAll(".work")];
const dots = [...document.querySelectorAll(".dots a")];
function measure(img) {
  const c = document.createElement("canvas"), s = 120, k = Math.min(1, s / Math.max(img.naturalWidth, img.naturalHeight));
  c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
  const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let red = 0, n = 0, R = 0, G = 0, B = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gg = d[i + 1], b = d[i + 2]; n++;
    const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), c = mx - mn;
    if (mx !== r || mx < 60 || c / mx < 0.38) continue;
    const h = ((gg - b) / c) * 60;
    if (h > -28 && h < 24) { red++; R += r; G += gg; B += b; }
  }
  return { pct: Math.round(red / n * 100), col: red ? `rgb(${Math.round(R / red)},${Math.round(G / red)},${Math.round(B / red)})` : "#d4111e" };
}
function fill(w) {
  if (w.dataset.done) return;
  const img = w.querySelector("img");
  const go = () => {
    const m = measure(img); w.dataset.done = 1;
    w.querySelector(".pct b").textContent = m.pct + " %";
    const bar = w.querySelector(".bar i"); bar.style.background = m.col; bar.style.width = Math.min(100, m.pct * 1.4) + "%";
    const dot = dots[works.indexOf(w)]?.querySelector("i"); if (dot) dot.style.setProperty("--c", m.col);
  };
  img.complete && img.naturalWidth ? go() : img.addEventListener("load", go, { once: true });
}
const io = new IntersectionObserver((en) => en.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("in"); fill(e.target); }
}), { threshold: 0.18 });
works.forEach((w) => io.observe(w));
const spy = new IntersectionObserver((en) => en.forEach((e) => {
  if (e.isIntersecting) { const i = works.indexOf(e.target); dots.forEach((d, j) => { d.classList.toggle("on", j === i); if (j === i) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current"); }); }
}), { rootMargin: "-45% 0px -45% 0px" });
works.forEach((w) => spy.observe(w));
const lb = document.getElementById("lb"), lbi = lb.querySelector("img");
document.querySelectorAll(".zoom").forEach((b) => b.addEventListener("click", () => {
  const im = b.querySelector("img"); lbi.src = im.src; lbi.alt = im.alt; lb.showModal();
}));
lb.querySelector(".x").addEventListener("click", () => lb.close());
lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });
const date = document.querySelector('input[type="date"]'); date.min = new Date().toISOString().slice(0, 10);
document.getElementById("form").addEventListener("submit", (e) => { e.preventDefault(); document.getElementById("note").textContent = "Site d'exemple : aucune réservation n'a été enregistrée."; });
