import { flushSync } from "react-dom";
import { applyTheme, currentTheme } from "./theme";
import type { Theme } from "./theme";

let active: { skipTransition: () => void } | null = null;

/* Le jour se lève par le bas, la nuit tombe par le haut : rien ne bouge, la couleur passe en dégradé */
export function toggleTheme() {
  const next: Theme = currentTheme() === "dark" ? "light" : "dark";
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void>; skipTransition: () => void };
  };
  active?.skipTransition();
  if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    applyTheme(next);
    return;
  }
  const root = document.documentElement;
  const jour = next === "light";
  const voile = `linear-gradient(to ${jour ? "top" : "bottom"}, #000 33.3%, transparent 66.6%)`;
  let anim: Animation | undefined;
  root.classList.add("vt-theme");
  const vt = doc.startViewTransition(() => flushSync(() => applyTheme(next)));
  active = vt;
  vt.ready
    .then(() => {
      anim = root.animate(
        { maskImage: [voile, voile], maskSize: ["100% 300%", "100% 300%"], maskPosition: jour ? ["0 0", "0 100%"] : ["0 100%", "0 0"] },
        { duration: 950, easing: "cubic-bezier(0.45, 0, 0.35, 1)", fill: "both", pseudoElement: "::view-transition-new(root)" }
      );
    })
    .catch(() => {});
  vt.finished
    .catch(() => {})
    .finally(() => {
      anim?.cancel();
      if (active !== vt) return;
      active = null;
      root.classList.remove("vt-theme");
    });
}
