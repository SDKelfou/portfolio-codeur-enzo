const CLE = "vespree";
const defaut = { allumee: false, teinte: "ambre", motif: true, puissance: 1, panier: null };

function lire() {
  try {
    return { ...defaut, ...JSON.parse(localStorage.getItem(CLE) || "{}") };
  } catch {
    return { ...defaut };
  }
}

export const etat = lire();
export const NOMS = { ambre: "Ambre", griotte: "Griotte", mousse: "Mousse" };
export const prix = (motif) => (motif ? 490 : 390);
export const euros = (n) => `${n} €`;
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function garder(maj) {
  Object.assign(etat, maj);
  try {
    localStorage.setItem(CLE, JSON.stringify(etat));
  } catch {
    return;
  }
}

export function ambiance(allumee) {
  document.documentElement.dataset.lampe = allumee ? "on" : "off";
  $$("[data-interrupteur]").forEach((b) => {
    b.setAttribute("aria-pressed", String(allumee));
    b.textContent = allumee ? "Éteindre la lampe" : "Allumer la lampe";
  });
  const m = $('meta[name="theme-color"]');
  if (m) m.content = allumee ? "#e06a1c" : "#0d1018";
}

export function compter() {
  $$("[data-panier]").forEach((n) => (n.textContent = etat.panier ? `Panier (${etat.panier.quantite})` : "Panier"));
}

export function choix(nom, valeur, action) {
  const boutons = $$(`button[data-${nom}]`);
  const montrer = (v) => boutons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset[nom] === String(v))));
  boutons.forEach((b) =>
    b.addEventListener("click", () => {
      montrer(b.dataset[nom]);
      action(b.dataset[nom]);
    }),
  );
  montrer(valeur);
  return montrer;
}

export function sansWebgl() {
  document.documentElement.classList.add("sans-3d");
  ambiance(true);
}

document.documentElement.dataset.teinte = etat.teinte;
ambiance(etat.allumee);
compter();
