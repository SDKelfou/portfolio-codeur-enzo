import { flushSync } from "react-dom";
import { applyTheme, currentTheme } from "./theme";
import type { Theme } from "./theme";

let active: { skipTransition: () => void } | null = null;

/* La nouvelle couleur s'ouvre en rond depuis le bouton touché */
export function toggleTheme(e: { currentTarget: Element }) {
  const b = e.currentTarget.getBoundingClientRect();
  const x = b.left + b.width / 2;
  const y = b.top + b.height / 2;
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
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  let anim: Animation | undefined;
  root.classList.add("vt-theme");
  const vt = doc.startViewTransition(() => flushSync(() => applyTheme(next)));
  active = vt;
  vt.ready
    .then(() => {
      anim = root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 620, easing: "cubic-bezier(0.5, 0, 0.2, 1)", fill: "both", pseudoElement: "::view-transition-new(root)" }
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
