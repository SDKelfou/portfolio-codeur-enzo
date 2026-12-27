import { $, $$, NOMS, ambiance, compter, etat, euros, garder, prix, sansWebgl } from "./commun.js";
import { creerPlateau } from "./plateau.js";

let p = null;
let fini = false;
const f = $("#formulaire");
const champs = $$("input", f);
const messages = {
  prenom: "Indiquez un prénom, même inventé.",
  nom: "Indiquez un nom, même inventé.",
  rue: "Indiquez une adresse, même inventée.",
  code: "Le code postal compte 5 chiffres.",
  ville: "Indiquez une ville.",
};
const bon = (c) => (c.id === "code" ? /^\d{5}$/.test(c.value.trim()) : c.value.trim().length > 1);
const doser = () => {
  const n = champs.filter(bon).length;
  const k = fini ? 1.2 : etat.panier ? 0.16 + (n / champs.length) * 0.84 : 0;
  if (p) {
    p.lampe.puissance = k;
    if (etat.allumee && k > 0 !== p.lampe.allumee) p.lampe.regler(k > 0);
  }
};
const basculer = (oui) => {
  garder({ allumee: oui });
  ambiance(oui);
  p?.lampe.regler(oui);
};
const montrer = () => {
  const a = etat.panier;
  $("#vide").hidden = Boolean(a) || fini;
  $("#plein").hidden = !a || fini;
  $("#merci").hidden = !fini;
  if (a) {
    $("#article").textContent = `Vesprée ${NOMS[a.teinte]}, ${a.motif ? "branches de ginkgo" : "verre uni"}`;
    $("#total").textContent = euros(prix(a.motif) * a.quantite);
    $("#quantite").textContent = a.quantite;
    $("#moins").disabled = a.quantite < 2;
  }
  compter();
  doser();
};
const quantite = (d) => {
  garder({ panier: { ...etat.panier, quantite: Math.max(1, Math.min(9, etat.panier.quantite + d)) } });
  montrer();
};
$("#moins").addEventListener("click", () => quantite(-1));
$("#plus").addEventListener("click", () => quantite(1));
$("#retirer").addEventListener("click", () => {
  garder({ panier: null });
  basculer(false);
  montrer();
});
$$("[data-interrupteur]").forEach((b) => b.addEventListener("click", () => basculer(!etat.allumee)));
const juger = (c) => {
  const ok = bon(c);
  c.setAttribute("aria-invalid", String(!ok));
  $(`#${c.id}-e`).textContent = ok ? "" : messages[c.id];
  return ok;
};
champs.forEach((c) => {
  c.addEventListener("input", () => {
    if (c.getAttribute("aria-invalid") === "true") juger(c);
    doser();
  });
});
$("#code").inputMode = "numeric";
f.addEventListener("submit", (e) => {
  e.preventDefault();
  const faux = champs.filter((c) => !juger(c));
  if (faux.length) {
    faux[0].focus();
    return;
  }
  fini = true;
  $("#qui").textContent = $("#prenom").value.trim();
  garder({ panier: null });
  f.reset();
  basculer(true);
  montrer();
  scrollTo({ top: 0 });
  $("#merci").focus({ preventScroll: true });
});

const plein = Boolean(etat.panier);
garder({ allumee: plein });
ambiance(plein);
const modele = etat.panier || etat;
document.documentElement.dataset.teinte = modele.teinte;
montrer();
try {
  p = await creerPlateau({
    canvas: $("#plateau"),
    etat: { ...modele, allumee: plein, puissance: 0.16 },
    distance: 1.5,
    surClic: basculer,
  });
  p.lampe.regler(etat.allumee);
  doser();
} catch (e) {
  console.warn(e);
  sansWebgl();
}
document.documentElement.dataset.pret = "";
