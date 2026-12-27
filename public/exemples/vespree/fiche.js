import { $, $$, ambiance, choix, compter, etat, euros, garder, prix, sansWebgl } from "./commun.js";
import { creerPlateau } from "./plateau.js";

let p = null;
garder({ allumee: true });
ambiance(true);
const basculer = (oui) => {
  garder({ allumee: oui });
  ambiance(oui);
  p?.lampe.regler(oui);
};
const chiffrer = () => ($("#prix").textContent = euros(prix(etat.motif)));
chiffrer();
$$("[data-interrupteur]").forEach((b) => b.addEventListener("click", () => (p ? p.lampe.chaine.tirer() : basculer(!etat.allumee))));
choix("teinte", etat.teinte, (v) => {
  garder({ teinte: v });
  document.documentElement.dataset.teinte = v;
  p?.teindre(v);
});
choix("motif", etat.motif, (v) => {
  garder({ motif: v === "true" });
  p?.lampe.graver(etat.motif);
  chiffrer();
});
const curseur = $("#intensite");
curseur.value = etat.puissance;
curseur.addEventListener("input", () => {
  garder({ puissance: Number(curseur.value) });
  if (p) p.lampe.puissance = etat.puissance;
  if (!etat.allumee) basculer(true);
});
const eclater = $("#eclater");
eclater.addEventListener("click", () => {
  const oui = eclater.getAttribute("aria-pressed") !== "true";
  eclater.setAttribute("aria-pressed", String(oui));
  eclater.textContent = oui ? "Remonter la lampe" : "Séparer les pièces";
  $("#fiche").classList.toggle("eclatee", oui);
  p?.eclater(oui);
});
$("#ajouter").addEventListener("click", () => {
  const a = etat.panier;
  const meme = a && a.teinte === etat.teinte && a.motif === etat.motif;
  garder({ panier: { teinte: etat.teinte, motif: etat.motif, quantite: meme ? Math.min(9, a.quantite + 1) : 1 } });
  compter();
  location.href = "commande.html";
});

const canvas = $("#plateau");
const etiquettes = { dome: [0.165, 0.33], ampoule: [0.04, 0.335], monture: [0.135, 0.262], pied: [0.07, 0.07] };
try {
  p = await creerPlateau({
    canvas,
    etat,
    distance: 1.42,
    decalage: (r) => (r > 1 ? [-0.17, 0.01] : [0, 0.02]),
    surClic: basculer,
    surImage: ({ lampe, chaine, eclate }) => {
      if (eclate < 0.02) return;
      const r = canvas.getBoundingClientRect();
      const cote = r.width > 700 ? 1 : 0.86;
      for (const [k, [x, y]] of Object.entries(etiquettes)) {
        const [u, v] = chaine.plat(x * cote, y + lampe[k].position.y);
        const e = $(`[data-piece="${k}"]`);
        e.style.transform = `translate(${Math.min(u - r.left + 16, r.width - 112)}px, ${v - r.top - 16}px)`;
      }
    },
  });
  p.lampe.regler(etat.allumee);
  p.lampe.puissance = etat.puissance;
  p.teindre(etat.teinte);
  p.lampe.graver(etat.motif);
  if (eclater.getAttribute("aria-pressed") === "true") p.eclater(true);
  new IntersectionObserver((e) => p.activer(e.at(-1).isIntersecting)).observe(canvas);
} catch (e) {
  console.warn(e);
  sansWebgl();
}
document.documentElement.dataset.pret = "";
