import { flushSync } from "react-dom";
import { applyTheme, currentTheme } from "./theme";
import type { Theme } from "./theme";

const POINTS = 22;
let active: { skipTransition: () => void } | null = null;

/* Un éclat aux bords cassés qui part du bouton et couvre l'écran en 400 ms */
export function toggleTheme(button: HTMLElement) {
  const next: Theme = currentTheme() === "dark" ? "light" : "dark";
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void>; skipTransition: () => void };
  };
  active?.skipTransition();
  if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    applyTheme(next);
    return;
  }
  const r = button.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const reach = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const spikes = Array.from({ length: POINTS }, (_, i) => (i % 2 ? 1.12 : 1.7) + Math.random() * 0.4);
  const shard = (k: number) =>
    `polygon(${spikes
      .map((s, i) => {
        const a = (i / POINTS) * Math.PI * 2;
        return `${(x + Math.cos(a) * reach * s * k).toFixed(1)}px ${(y + Math.sin(a) * reach * s * k).toFixed(1)}px`;
      })
      .join(",")})`;
  const root = document.documentElement;
  root.classList.add("vt-theme");
  const vt = doc.startViewTransition(() => flushSync(() => applyTheme(next)));
  active = vt;
  vt.ready
    .then(() =>
      root.animate({ clipPath: [shard(0), shard(1)] }, { duration: 400, easing: "cubic-bezier(0.4, 0, 0.6, 1)", pseudoElement: "::view-transition-new(root)" })
    )
    .catch(() => {});
  vt.finished
    .catch(() => {})
    .finally(() => {
      if (active !== vt) return;
      active = null;
      root.classList.remove("vt-theme");
    });
}
