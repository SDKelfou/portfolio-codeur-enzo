import { flushSync } from "react-dom";

type VT = { ready: Promise<void>; finished: Promise<void>; skipTransition: () => void };
let current: VT | null = null;

const ORDER = ["/", "/projets", "/tarifs", "/contact"];
const rank = (p: string) => ORDER.indexOf(p.split("#")[0] || "/");

/* La page suivante arrive du côté où se trouve son lien dans le menu */
export function withPageTransition(update: () => void, after: () => void, from: string, to: string) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => VT };
  const run = () => {
    flushSync(update);
    after();
  };
  if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    run();
    return;
  }
  current?.skipTransition();
  const back = rank(to) < rank(from);
  const vt = doc.startViewTransition(run);
  current = vt;
  vt.ready
    .then(() => {
      const root = document.documentElement;
      const timing = { duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" as const };
      root.animate(
        { clipPath: [back ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)", "inset(0)"], transform: [`translateX(${back ? -40 : 40}px)`, "none"] },
        { ...timing, pseudoElement: "::view-transition-new(root)" }
      );
      root.animate({ transform: ["none", `translateX(${back ? 40 : -40}px)`] }, { ...timing, pseudoElement: "::view-transition-old(root)" });
    })
    .catch(() => {});
  vt.finished
    .catch(() => {})
    .finally(() => {
      if (current === vt) current = null;
    });
}
