window.BOUTIQUE = {
  cle: "ferrand-colis",
  ferme: [1],
  vide: "Votre colis est vide pour l'instant.",
  merci: "votre colis vous attend",
  produits: [
    { id: "entrecote", nom: "Entrecôte", dit: "Maturée 21 jours. Une pièce fait 350 g.", prix: 34, par: "kg", pas: 0.35, rayon: "boeuf", photo: "entrecote" },
    { id: "cote", nom: "Côte de bœuf", dit: "Avec l'os, pour deux ou trois. Environ 1 kg.", prix: 32, par: "kg", pas: 1, rayon: "boeuf", photo: "cote" },
    { id: "tbone", nom: "T-bone", dit: "Filet d'un côté, faux-filet de l'autre. 600 g.", prix: 39, par: "kg", pas: 0.6, rayon: "boeuf", photo: "tbone" },
    { id: "paleron", nom: "Paleron", dit: "Le roi du bourguignon, trois heures à feu doux.", prix: 18, par: "kg", pas: 0.5, rayon: "boeuf", photo: "paleron" },
    { id: "poulet", nom: "Poulet fermier", dit: "Élevé cent jours en plein air. Environ 1,8 kg.", prix: 12, par: "kg", pas: 1.8, rayon: "volaille", photo: "poulet" },
    { id: "echine", nom: "Échine de porc", dit: "Tranches moelleuses, parfaites à la plancha.", prix: 13.5, par: "kg", pas: 0.4, rayon: "volaille", photo: "echine" },
    { id: "brochettes", nom: "Brochette marinée", dit: "Bœuf, cumin et citron. Six minutes au gril.", prix: 4.5, par: "pièce", pas: 1, rayon: "pret", photo: "brochettes" },
    { id: "plateau", nom: "Plateau du week-end", dit: "Steaks, saucisses et haché pour quatre.", prix: 42, par: "pièce", pas: 1, rayon: "pret", photo: "plateau" },
  ],
};
(() => {
  const { $, $$, calme } = Base;
  const ardoise = $("[data-ardoise]");
  if (!ardoise) return;
  const M = {
    joue: ["Joue", "Fondante après trois heures de mijotage. Idéale en daube, au vin rouge.", "Cuisson douce, longue", 19],
    collier: ["Collier", "Le morceau du pot-au-feu. Pas cher, plein de goût.", "Cuisson douce, longue", 14],
    paleron: ["Paleron", "Le roi du bourguignon, avec son petit nerf qui fond.", "Mijoté trois heures", 18],
    entrecote: ["Entrecôte", "Persillée, goûteuse. Poêle très chaude, deux minutes par face, puis cinq minutes de repos.", "Cuisson vive", 34],
    "faux-filet": ["Faux-filet", "Plus maigre que l'entrecôte, tendre et régulier. Au gril.", "Cuisson vive", 36],
    rumsteck: ["Rumsteck", "Tendre et maigre. En pavé, ou en tartare haché devant vous.", "Cuisson vive", 32],
    poitrine: ["Poitrine", "Le morceau du bouilli, à cuire avec les légumes.", "Cuisson douce, longue", 13],
    "plat-de-cote": ["Plat de côtes", "Gélatineux et savoureux, le pot-au-feu ne s'en passe pas.", "Cuisson douce, longue", 13],
    bavette: ["Bavette", "Fibres longues, goût intense. Saisie à l'échalote, saignante.", "Cuisson vive", 27],
    tende: ["Tende de tranche", "Les rôtis et les biftecks du quotidien. Maigre et tendre.", "Vive ou rôtie", 25],
    jarret: ["Jarret", "Pour l'osso-buco et le pot-au-feu. Moelleux après mijotage.", "Cuisson longue", 15],
    gite: ["Gîte", "Un rôti à cuire doucement, ou des steaks pour les petits budgets.", "Rôti", 21],
  };
  const parts = $$("[data-cut]");
  const fiche = $("[data-fiche]");
  let actif = "";
  const montrer = (k) => {
    if (k === actif) return;
    actif = k;
    const [nom, texte, cuisson, prix] = M[k];
    parts.forEach((p) => p.classList.toggle("on", p.dataset.cut === k));
    $(".fiche-nom", fiche).textContent = nom;
    $(".fiche-texte", fiche).textContent = texte;
    $(".fiche-bas", fiche).innerHTML = `<span>${cuisson}</span><b>${prix}\u202f€/kg</b>`;
    if (!calme) fiche.animate([{ opacity: 0.2, transform: "translateX(-10px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "ease-out" });
  };
  const vus = new Set();
  parts.forEach((p) => {
    const k = p.dataset.cut;
    if (vus.has(k)) p.setAttribute("tabindex", "-1");
    vus.add(k);
    p.setAttribute("role", "button");
    p.setAttribute("aria-label", M[k][0]);
    ["pointerenter", "click", "focus"].forEach((e) => p.addEventListener(e, () => montrer(k)));
  });
  montrer("entrecote");
  if (calme) ardoise.classList.add("fixe");
  else new IntersectionObserver((e, io) => {
    if (!e[0].isIntersecting) return;
    ardoise.classList.add("trace");
    io.disconnect();
  }, { threshold: 0.25 }).observe(ardoise);
})();
