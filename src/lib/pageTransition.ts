import { flushSync } from "react-dom";

type VT = { ready: Promise<void>; finished: Promise<void>; skipTransition: () => void };
let current: VT | null = null;

const ORDER = ["/", "/projets", "/tarifs", "/offres", "/contact", "/configurateur"];
const rank = (p: string) => ORDER.indexOf(p.split(/[?#]/)[0].replace(/^(\/offres)\/.*/, "$1") || "/");

/* Au téléphone, la page glisse comme dans une appli ; sur grand écran, elle se pose */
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
  racine.classList.toggle("vt-back", back);
  const vt = doc.startViewTransition(run);
  current = vt;
  vt.ready
    .then(() => {
      const jouer = (qui: "old" | "new", images: PropertyIndexedKeyframes, duration: number, delay = 0) =>
        anims.push(racine.animate(images, { duration, delay, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "both", pseudoElement: `::view-transition-${qui}(root)` }));
      if (window.innerWidth < 768) {
        const dessous = { transform: ["none", "translateX(-28%)"], filter: ["none", "brightness(0.82)"] };
        if (back) {
          jouer("old", { transform: ["none", "translateX(100%)"] }, 480);
          jouer("new", { transform: [...dessous.transform].reverse(), filter: [...dessous.filter].reverse() }, 480);
        } else {
          jouer("old", dessous, 480);
          jouer("new", { transform: ["translateX(100%)", "none"] }, 480);
        }
      } else {
        jouer("old", { opacity: [1, 0] }, 130);
        jouer("new", { opacity: [0, 1], transform: ["translateY(18px)", "none"] }, 420, 110);
      }
    })
    .catch(() => {});
  vt.finished
    .catch(() => {})
    .finally(() => {
      anims.forEach((a) => a.cancel());
      if (current !== vt) return;
      current = null;
      racine.classList.remove("vt-page", "vt-back");
    });
}
