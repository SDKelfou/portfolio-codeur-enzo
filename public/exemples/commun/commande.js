(() => {
  const { $, $$, NOMS, MOIS, euro, ic, auj, plus, memoire, dire, verifier, reveler } = Base;
  const B = window.BOUTIQUE;
  const PAR = Object.fromEntries(B.produits.map((p) => [p.id, p]));
  const store = memoire(B.cle);
  let panier = store.lire({});
  if (!panier || typeof panier !== "object" || Array.isArray(panier)) panier = {};
  const dispo = (p) => !p.mois || p.mois.includes(auj.getMonth() + 1);
  for (const k of Object.keys(panier)) if (!PAR[k] || !Number.isInteger(panier[k]) || panier[k] < 1 || panier[k] > 20 || !dispo(PAR[k])) delete panier[k];

  const quantite = (p, q) => {
    if (p.par !== "kg") return q > 1 ? `${q} ${p.par}s` : `1 ${p.par}`;
    const g = Math.round(q * p.pas * 1000);
    return g < 1000 ? `${g}\u202fg` : `${(g / 1000).toLocaleString("fr-FR")}\u202fkg`;
  };
  const ligne = (p, q) => Math.round(p.prix * p.pas * q * 100) / 100;
  const total = () => Object.entries(panier).reduce((s, [k, q]) => s + ligne(PAR[k], q), 0);
  const retour = (p) => {
    for (let k = 1; k < 12; k++) {
      const m = (auj.getMonth() + k) % 12;
      if (p.mois.includes(m + 1)) return `Revient en ${MOIS[m]}`;
    }
  };

  const compteur = (p) => {
    const q = panier[p.id] || 0;
    if (!dispo(p)) return `<p class="absent">${retour(p)}</p>`;
    if (!q) return `<button type="button" class="btn ajouter" data-plus="${p.id}" aria-label="Ajouter ${p.nom}">${ic("plus")}Ajouter</button>`;
    return `<div class="compteur"><button type="button" data-moins="${p.id}" aria-label="Enlever ${p.nom}">${ic("minus")}</button><output>${quantite(p, q)}</output><button type="button" data-plus="${p.id}" aria-label="Encore ${p.nom}">${ic("plus")}</button></div>`;
  };
  const carte = (p) => `<li class="produit${dispo(p) ? "" : " hors"}" id="p-${p.id}" data-rayon="${p.rayon}" data-vient><img src="photos/${p.photo}.webp" alt="${p.alt || ""}" loading="lazy" width="900" height="900"><div class="produit-texte"><h3>${p.nom}</h3><p>${p.dit}</p></div><p class="prix"><b>${euro(p.prix)}</b> ${p.par === "kg" ? "le kilo" : (p.par === "panier" ? "le " : "la ") + p.par}</p><div data-compteur="${p.id}">${compteur(p)}</div></li>`;

  const grille = $("[data-grille]");
  if (grille) grille.innerHTML = B.produits.slice().sort((a, b) => dispo(b) - dispo(a)).map(carte).join("");

  const nb = () => Object.values(panier).reduce((a, b) => a + b, 0);
  const maj = (id) => {
    store.ecrire(panier);
    $$("[data-nb]").forEach((b) => {
      b.textContent = nb();
      b.hidden = !nb();
      if (id && !Base.calme) b.animate([{ transform: "scale(1)" }, { transform: "scale(1.5)" }, { transform: "scale(1)" }], 320);
    });
    if (id) $$(`[data-compteur="${id}"]`).forEach((z) => {
      const actif = z.contains(document.activeElement) ? (document.activeElement.dataset.moins ? "moins" : "plus") : "";
      z.innerHTML = compteur(PAR[id]);
      if (actif) (z.querySelector(`[data-${actif}]`) || z.querySelector("button")).focus();
    });
    $$("[data-total]").forEach((t) => (t.textContent = euro(total())));
    const l = $("[data-lignes]");
    if (!l) return;
    const k = Object.keys(panier);
    l.innerHTML = k.length ? k.map((i) => `<li><span>${PAR[i].nom}<small>${quantite(PAR[i], panier[i])}</small></span><b>${euro(ligne(PAR[i], panier[i]))}</b><button type="button" data-ote="${i}" aria-label="Retirer ${PAR[i].nom}">${ic("trash")}</button></li>`).join("") : `<li class="vide">${B.vide}</li>`;
    $("[data-valider]").disabled = !k.length;
  };

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-plus],[data-moins],[data-ote],[data-ajoute],[data-filtre]");
    if (!b) return;
    const d = b.dataset;
    if (d.filtre !== undefined) return filtrer(d.filtre);
    const id = d.plus || d.moins || d.ote || d.ajoute;
    const q = panier[id] || 0;
    if (d.ote) delete panier[id];
    else if (d.moins) q > 1 ? (panier[id] = q - 1) : delete panier[id];
    else panier[id] = Math.min(20, q + 1);
    dire(`${PAR[id].nom} : ${panier[id] ? quantite(PAR[id], panier[id]) : "retiré"}`);
    if (d.ajoute) {
      b.dataset.fait = 1;
      b.innerHTML = `${ic("check")}Ajouté, ${quantite(PAR[id], panier[id])}`;
    }
    maj(id);
  });
  function filtrer(r) {
    $$("[data-filtre]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.filtre === r)));
    const f = () => $$("[data-rayon]", grille).forEach((li) => {
      li.hidden = !!r && li.dataset.rayon !== r;
      li.classList.remove("attend");
    });
    document.startViewTransition && !Base.calme ? document.startViewTransition(f) : f();
  }
  if (grille) {
    const ajout = new URLSearchParams(location.search).get("plus");
    if (ajout) {
      ajout.split(",").forEach((i) => PAR[i] && dispo(PAR[i]) && !panier[i] && (panier[i] = 1));
      history.replaceState(null, "", location.pathname);
      Object.keys(panier).forEach(maj);
    }
    reveler(grille);
  }
  const sel = $("[data-retrait]");
  if (sel) {
    const o = [];
    for (let k = 1; o.length < 6; k++) {
      const d = plus(k);
      if (B.ferme.includes(d.getDay())) continue;
      const n = `${k === 1 ? "Demain, " : ""}${Base.dateDite(d)}`;
      o.push(`<option>${n[0].toUpperCase() + n.slice(1)}</option>`);
    }
    sel.innerHTML = o.join("");
  }
  const form = $("[data-commande]");
  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!nb() || !verifier(form)) return;
    $("[data-merci]").textContent = `${$("#nom").value.trim()}, ${B.merci} ${sel.value.toLowerCase()}. Total estimé : ${euro(total())}.`;
    $("#merci").showModal();
    panier = {};
    B.produits.forEach((p) => maj(p.id));
  });
  maj();
})();
