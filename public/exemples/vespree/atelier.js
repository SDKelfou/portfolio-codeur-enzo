import { $, $$, ambiance, etat, garder, sansWebgl } from "./commun.js";
import { creerPlateau } from "./plateau.js";

let p = null;
const poser = (oui) => {
  garder({ allumee: oui });
  ambiance(oui);
  p?.lampe.regler(oui);
};
const actes = $$(".acte");
const suivre = () => {
  const y = scrollY + innerHeight / 2;
  const m = actes.map((a) => a.getBoundingClientRect().top + scrollY + a.offsetHeight / 2);
  let v = 0;
  for (let i = 0; i < m.length - 1; i++) if (y > m[i]) v = i + Math.min(1, (y - m[i]) / (m[i + 1] - m[i]));
  p?.progres(v);
};
$$("[data-interrupteur]").forEach((b) => b.addEventListener("click", () => poser(!etat.allumee)));
try {
  p = await creerPlateau({
    canvas: $("#four"),
    etat: { ...etat, allumee: false },
    forge: true,
    tourner: false,
    distance: 1.35,
    decalage: (r) => (r > 1 ? [0.2, 0] : [0, -0.2]),
    surClic: poser,
  });
  addEventListener("scroll", suivre, { passive: true });
  addEventListener("resize", suivre);
  suivre();
  new IntersectionObserver((e) => p.activer(e.at(-1).isIntersecting)).observe($("#scene"));
} catch (e) {
  console.warn(e);
  sansWebgl();
}
document.documentElement.dataset.pret = "";
