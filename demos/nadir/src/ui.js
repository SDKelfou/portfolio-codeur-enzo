import { clamp } from "./util.js";

export function initUi({ reduced }) {
  const root = document.documentElement;
  const secs = Array.from(document.querySelectorAll("main > section"));
  const marks = Array.from(document.querySelectorAll(".gauge a"));
  const alt = document.getElementById("alt");
  const unit = document.getElementById("unit");
  const bead = document.getElementById("bead");
  const load = document.getElementById("load");
  const riser = document.getElementById("remonter");
  let tops = [], hs = [], max = 1, lenis = null, cur = -1, shown = "";

  const measure = () => {
    tops = secs.map((s) => s.offsetTop);
    hs = secs.map((s) => s.offsetHeight);
    max = Math.max(1, root.scrollHeight - innerHeight);
  };
  measure();
  document.fonts?.ready.then(measure);

  const u = () => {
    const y = clamp(scrollY, 0, max);
    let i = secs.length - 1;
    while (i > 0 && y < tops[i]) i--;
    const h = i === secs.length - 1 ? Math.max(1, max - tops[i]) : hs[i];
    return i + clamp((y - tops[i]) / h) * (i === secs.length - 1 ? 0.95 : 1);
  };

  const says = secs.map((s) => s.querySelector(".say"));
  const talk = () => {
    const y = scrollY, h = innerHeight;
    says.forEach((el, i) => {
      const enter = i ? tops[i] - h * (i === 1 ? 0.02 : 0.3) : -1;
      const leave = i === 0 ? h * 0.16 : i === secs.length - 1 ? Infinity : tops[i] + hs[i] - h * 0.92;
      el.classList.toggle("on", y >= enter && y < leave);
    });
  };

  const go = (y, d) => (lenis ? lenis.scrollTo(y, { duration: d, easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) }) : scrollTo(0, y));
  marks.forEach((a, i) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const target = tops[i] + (i ? hs[i] * (i === 8 ? 0.6 : 0.42) : 0);
      go(target, 2.6);
    }));
  document.querySelectorAll("[data-go]").forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const i = secs.findIndex((s) => s.id === a.dataset.go);
      go(i === secs.length - 1 ? max : tops[i] + (i ? hs[i] * 0.4 : 0), i ? 5 : 3);
    }));
  riser.addEventListener("click", () => go(0, 9));

  const form = document.getElementById("resa");
  const out = document.getElementById("resa-out");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const d = new FormData(form);
    out.textContent = `Chambre ${d.get("chambre")}, ${d.get("qui")}, ${d.get("quand")} : très bon choix. Nadir est un hôtel imaginaire, aucune demande n'est envoyée.`;
  });

  return {
    measure, u,
    bind: (l) => (lenis = l),
    progress: (p) => load.style.setProperty("--p", p.toFixed(3)),
    ready: () => {
      measure();
      if (!reduced) root.classList.add("intro");
    },
    frame: (v, y) => {
      talk();
      const i = Math.min(secs.length - 1, Math.floor(v + 0.12));
      if (i !== cur) {
        cur = i;
        root.dataset.zone = secs[i].id;
        root.dataset.ink = secs[i].dataset.ink || "clair";
        marks.forEach((m, k) => (k === Math.min(i, 8) ? m.setAttribute("aria-current", "true") : m.removeAttribute("aria-current")));
      }
      const m = Math.round(y);
      const s = Math.abs(m).toLocaleString("fr-FR");
      if (s + (m < 0) !== shown) {
        shown = s + (m < 0);
        alt.textContent = s;
        unit.textContent = m < 0 ? "m sous la mer" : "m d'altitude";
      }
      const k = clamp(v / 8.55);
      bead.style.setProperty("--k", k.toFixed(4));
      root.style.setProperty("--wd", (125 - 63 * clamp((344 - y) / 634)).toFixed(1));
    },
  };
}
