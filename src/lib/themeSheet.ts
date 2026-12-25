import { flushSync } from "react-dom";
import { applyTheme, currentTheme } from "./theme";
import type { Theme } from "./theme";

let active: { skipTransition: () => void } | null = null;

/* Le clair monte comme une feuille, le sombre descend comme un store : rien ne bouge, seules les couleurs changent */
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
  const r = window.innerWidth < 768 ? 28 : 56;
  const from = next === "light" ? `inset(100% 0 0 0 round ${r}px ${r}px 0 0)` : `inset(0 0 100% 0 round 0 0 ${r}px ${r}px)`;
  const to = next === "light" ? `inset(0 0 0 0 round ${r}px ${r}px 0 0)` : `inset(0 0 0 0 round 0 0 ${r}px ${r}px)`;
  root.classList.add("vt-theme");
  const vt = doc.startViewTransition(() => flushSync(() => applyTheme(next)));
  active = vt;
  vt.ready
    .then(() => root.animate({ clipPath: [from, to] }, { duration: 480, easing: "cubic-bezier(0.65, 0, 0.15, 1)", fill: "both", pseudoElement: "::view-transition-new(root)" }))
    .catch(() => {});
  vt.finished
    .catch(() => {})
    .finally(() => {
      if (active !== vt) return;
      active = null;
      root.classList.remove("vt-theme");
    });
}
