window.BOUTIQUE = {
  cle: "soleiade-marche",
  ferme: [1],
  vide: "Votre panier est vide pour l'instant.",
  merci: "votre panier vous attend",
  produits: [
    { id: "pommes", nom: "Pommes rouges", dit: "Croquantes, un peu acidulées. Le kilo, six pommes.", prix: 2.9, par: "kg", pas: 1, rayon: "fruits", photo: "pommes", mois: [1, 2, 3, 4, 9, 10, 11, 12] },
    { id: "clementines", nom: "Clémentines", dit: "Avec leurs feuilles, sans pépins.", prix: 3.8, par: "kg", pas: 0.5, rayon: "fruits", photo: "clementines", mois: [1, 2, 11, 12] },
    { id: "oranges", nom: "Oranges", dit: "À éplucher ou à presser.", prix: 3.2, par: "kg", pas: 1, rayon: "fruits", photo: "oranges", mois: [1, 2, 3, 4, 12] },
    { id: "fraises", nom: "Fraises", dit: "Cueillies le matin même.", prix: 12, par: "kg", pas: 0.25, rayon: "fruits", photo: "fraises", mois: [4, 5, 6, 7] },
    { id: "cerises", nom: "Cerises", dit: "Noires, fermes, à manger dans l'heure.", prix: 9.5, par: "kg", pas: 0.5, rayon: "fruits", photo: "cerises", mois: [5, 6, 7] },
    { id: "carottes", nom: "Carottes", dit: "Avec encore un peu de terre, elles tiennent mieux.", prix: 2.2, par: "kg", pas: 0.5, rayon: "legumes", photo: "carottes", mois: [1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12] },
    { id: "epinards", nom: "Épinards", dit: "Jeunes pousses, crus ou juste tombés au beurre.", prix: 6.5, par: "kg", pas: 0.5, rayon: "legumes", photo: "epinards", mois: [1, 2, 3, 4, 10, 11, 12] },
    { id: "ail", nom: "Ail rose", dit: "Séché en tresse au Mas des Figuiers.", prix: 11, par: "kg", pas: 0.1, rayon: "legumes", photo: "ail", mois: [1, 2, 3, 7, 8, 9, 10, 11, 12] },
    { id: "asperges", nom: "Asperges vertes", dit: "Dix minutes de cuisson, pas plus.", prix: 11.5, par: "kg", pas: 0.5, rayon: "legumes", photo: "asperges", mois: [4, 5, 6] },
    { id: "tomates", nom: "Tomates en grappe", dit: "Mûries sur pied, jamais mises au frigo.", prix: 3.9, par: "kg", pas: 0.5, rayon: "legumes", photo: "tomates", mois: [6, 7, 8, 9, 10] },
    { id: "anciennes", nom: "Tomates du jardin", dit: "De toutes les couleurs, cueillies chaque matin.", prix: 5.5, par: "kg", pas: 0.5, rayon: "legumes", photo: "anciennes", mois: [7, 8, 9] },
    { id: "p-petit", nom: "Le petit panier", dit: "5 kg : quatre légumes et trois fruits de saison.", prix: 15, par: "panier", pas: 1, rayon: "paniers", photo: "petit" },
    { id: "p-famille", nom: "Le panier familial", dit: "9 kg : six légumes, quatre fruits, des herbes.", prix: 26, par: "panier", pas: 1, rayon: "paniers", photo: "famille" },
    { id: "p-grand", nom: "Le grand panier", dit: "14 kg : huit légumes, cinq fruits, six œufs.", prix: 38, par: "panier", pas: 1, rayon: "paniers", photo: "grand" },
  ],
};
(() => {
  const { $, $$, MOIS, COURT, euro, auj, calme } = Base;
  const z = $("[data-recolte]");
  if (!z) return;
  const L = window.BOUTIQUE.produits.filter((p) => p.mois);
  z.innerHTML = L.map((p) => `<li data-id="${p.id}"><a href="marche.html#p-${p.id}"><img src="photos/${p.photo}.webp" alt="" loading="lazy" width="800" height="800"><b>${p.nom}</b><span>${euro(p.prix)} le kilo</span></a></li>`).join("");
  const c = $("[data-curseur]");
  $("[data-reperes]").innerHTML = COURT.map((m, i) => `<span data-m="${i + 1}">${m}</span>`).join("");
  const ici = auj.getMonth() + 1;
  let avant = 0;
  const poser = () => {
    const m = +c.value;
    if (m === avant) return;
    const f = () => {
      const n = MOIS[m - 1];
      $("[data-mois]").textContent = m === ici ? "en ce moment" : `en ${n}`;
      c.setAttribute("aria-valuetext", n);
      $$("[data-m]").forEach((x) => x.classList.toggle("on", +x.dataset.m === m));
      $$("li", z).forEach((li) => (li.hidden = !L.find((p) => p.id === li.dataset.id).mois.includes(m)));
    };
    const premier = !avant;
    avant = m;
    f();
    if (!premier && !calme) $$("li:not([hidden])", z).forEach((li, i) => li.animate([{ opacity: 0, transform: "translateY(24px) scale(0.94)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: i * 35, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "backwards" }));
  };
  c.value = ici;
  c.addEventListener("input", poser);
  poser();
})();
