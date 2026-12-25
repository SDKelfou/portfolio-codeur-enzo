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
  const racine = document.documentElement;
  const anims: Animation[] = [];
  racine.classList.add("vt-page");
  const vt = doc.startViewTransition(run);
  current = vt;
  vt.ready
    .then(() => {
      const sens = back ? -1 : 1;
      const doux = "cubic-bezier(0.22, 1, 0.36, 1)";
      anims.push(
        racine.animate({ opacity: [1, 0] }, { duration: 240, easing: "ease-out", fill: "both", pseudoElement: "::view-transition-old(root)" }),
        racine.animate(
          { opacity: [0, 1], transform: [`translateX(${sens * 28}px)`, "none"] },
          { duration: 460, delay: 50, easing: doux, fill: "both", pseudoElement: "::view-transition-new(root)" }
        )
      );
    })
    .catch(() => {});
  vt.finished
    .catch(() => {})
    .finally(() => {
      anims.forEach((a) => a.cancel());
      if (current !== vt) return;
      current = null;
      racine.classList.remove("vt-page");
    });
}
