import Lenis from "lenis";

let lenis: Lenis | null = null;

export function initSmoothScroll() {
  if (lenis || typeof window === "undefined") return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  if (reduced || coarse) return;
  lenis = new Lenis({ autoRaf: true, lerp: 0.11, anchors: { offset: -88 }, prevent: (node) => node.closest?.("[data-lenis-prevent]") != null });
}

export function lockScroll(locked: boolean) {
  if (!lenis) return;
  if (locked) lenis.stop();
  else lenis.start();
}

export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { duration: 1.2 });
  else window.scrollTo({ top: 0, behavior: "smooth" });
}

export function scrollToEl(el: HTMLElement, smooth: boolean) {
  if (lenis) lenis.scrollTo(el, { offset: -88, immediate: !smooth, force: true });
  else el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
}

export function jumpToTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
  else window.scrollTo(0, 0);
}

type Track = { el: HTMLElement; mode: "pin" | "pass" };
const tracks = new Set<Track>();
let ticking = false;
let bound = false;

function measure() {
  ticking = false;
  const vh = window.innerHeight;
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

export function trackScroll(el: HTMLElement, mode: Track["mode"]) {
  const t: Track = { el, mode };
  tracks.add(t);
  if (!bound) {
    bound = true;
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
  }
  request();
  return () => {
    tracks.delete(t);
  };
}
