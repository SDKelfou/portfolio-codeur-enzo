import { $, $$, ambiance, choix, etat, garder, sansWebgl } from "./commun.js";
import { creerPiece } from "./piece.js";

const vues = [
  { d: [[-0.02, 0.27, 1.5], [-0.19, 0.185, 0]], m: [[0.06, 0.29, 1.55], [0.02, 0.205, 0]] },
  { d: [[-0.2, 0.42, 0.66], [0.125, 0.325, 0]], m: [[-0.2, 0.42, 0.88], [0, 0.31, 0]] },
  { d: [[0.2, 0.035, 0.5], [-0.13, 0.26, 0]], m: [[0.2, 0.035, 0.62], [0.01, 0.25, 0]] },
  { d: [[-0.12, 0.36, 1.62], [0.17, 0.2, 0]], m: [[0, 0.34, 1.6], [0.02, 0.215, 0]] },
];

let piece = null;
const basculer = (oui) => {
  garder({ allumee: oui });
  ambiance(oui);
  piece?.lampe.regler(oui);
};
$$("[data-interrupteur]").forEach((b) => b.addEventListener("click", () => {
  if (piece && scrollY < innerHeight) piece.lampe.chaine.tirer();
  else basculer(!etat.allumee);
}));
$$("[data-photo]").forEach((b) => b.addEventListener("click", () => basculer(!etat.allumee)));
choix("teinte", etat.teinte, (v) => {
  garder({ teinte: v });
  document.documentElement.dataset.teinte = v;
  piece?.teindre(v);
  if (!etat.allumee) basculer(true);
});
choix("motif", etat.motif, (v) => {
  garder({ motif: v === "true" });
  piece?.lampe.graver(etat.motif);
  if (!etat.allumee) basculer(true);
});

const actes = $$(".acte");
const invite = $("#invite");
const suivre = () => {
  const y = scrollY + innerHeight / 2;
  const m = actes.map((a) => {
    const r = a.getBoundingClientRect();
    return r.top + scrollY + r.height / 2;
  });
  let p = 0;
  for (let i = 0; i < m.length - 1; i++) if (y > m[i]) p = i + Math.min(1, (y - m[i]) / (m[i + 1] - m[i]));
  piece?.progres(p);
};
addEventListener("scroll", suivre, { passive: true });
addEventListener("resize", suivre);

try {
  piece = await creerPiece({
    canvas: $("#piece"),
    vues,
    allumee: etat.allumee,
    teinte: etat.teinte,
    motif: etat.motif,
    surClic: () => basculer(!etat.allumee),
    surImage: (c) => {
      invite.hidden = etat.allumee || scrollY > innerHeight * 0.35;
      if (invite.hidden) return;
      const [x, y] = c.ecran(piece?.lampe.chaine.goutte.position ?? { x: 0, y: 0, z: 0 });
      const r = $("#piece").getBoundingClientRect();
      invite.style.transform = `translate(${x - r.left + 20}px, ${y - r.top - 6}px)`;
    },
  });
  piece.lampe.regler(etat.allumee);
  piece.teindre(etat.teinte);
  piece.lampe.graver(etat.motif);
  suivre();
  new IntersectionObserver((e) => piece.activer(e.at(-1).isIntersecting)).observe($("#scene"));
} catch (e) {
  console.warn(e);
  sansWebgl();
}
document.documentElement.dataset.pret = "";
