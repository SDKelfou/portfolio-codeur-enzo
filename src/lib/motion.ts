const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function scrollToY(y: number) {
  window.scrollTo({ top: y, behavior: calm() ? "auto" : "smooth" });
}

export function scrollToTop() {
  scrollToY(0);
}

export function scrollToEl(el: HTMLElement, smooth: boolean) {
  el.scrollIntoView({ behavior: smooth && !calm() ? "smooth" : "instant", block: "start" });
}

export function jumpToTop() {
  window.scrollTo({ top: 0, behavior: "instant" });
}

type Track = { el: HTMLElement; mode: "pin" | "pass" };
const tracks = new Set<Track>();
let ticking = false;
let bound = false;

function measure() {
  ticking = false;
  const vh = window.innerHeight;
  const max = document.documentElement.scrollHeight - vh;
  document.documentElement.style.setProperty("--sp", (max > 0 ? Math.min(1, window.scrollY / max) : 0).toFixed(4));
  for (const t of tracks) {
    const r = t.el.getBoundingClientRect();
    let p: number;
    if (t.mode === "pin") {
      const total = r.height - vh;
      p = total > 0 ? -r.top / total : 1;
    } else {
      p = (vh - r.top) / (vh + r.height);
    }
    p = p < 0 ? 0 : p > 1 ? 1 : p;
    t.el.style.setProperty("--p", p.toFixed(4));
    t.el.dispatchEvent(new CustomEvent("progress", { detail: p }));
  }
}

function request() {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(measure);
  }
}

function bind() {
  if (bound || typeof window === "undefined") return;
  bound = true;
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", request);
}

export function watchScroll() {
  bind();
  request();
}

export function trackScroll(el: HTMLElement, mode: Track["mode"]) {
  const t: Track = { el, mode };
  tracks.add(t);
  bind();
  request();
  return () => {
    tracks.delete(t);
  };
}
