import { $, $$, CARTE, PAR, ING, GRANDE, dessus, allergenes, drapeaux, euro, ic, etat, ajouter, confirmer, calme, animer, dire } from "./commun.js";

const e0 = etat();
$(".entete [data-etat]").textContent = e0.ouvert ? "À emporter, prête en 20 minutes." : `${e0.texte}. Commandez déjà, on s'en souviendra.`;
const badges = (p) => {
  const d = drapeaux(p);
  if (!p.g) return "";
  return [d.v && '<i class="vege">Sans viande</i>', d.f && '<i class="feu-p">Ça pique</i>'].filter(Boolean).join("");
};
const plat = (p) => `<article class="plat" data-plat="${p.id}"><button type="button" class="plat-ouvre" data-ouvre="${p.id}"><img src="img/${p.id}.webp" alt="" loading="lazy" width="640" height="560"><span class="plat-nom">${p.nom}</span></button><p>${p.g ? dessus(p) : p.t}</p><p class="badges">${badges(p)}</p><div class="plat-bas"><b>${euro(p.prix)}</b>${p.g ? `<button type="button" class="btn" data-ouvre="${p.id}" aria-label="Choisir ${p.nom}">Choisir</button>` : `<button type="button" class="btn" data-ajout="${p.id}" aria-label="Ajouter ${p.nom} au panier">Ajouter</button>`}</div></article>`;
const atelier = `<section class="atelier" id="composer" aria-labelledby="t-atelier"><div class="etabli"><canvas data-four aria-hidden="true"></canvas><p class="compte" data-compte aria-hidden="true"></p><p class="attente" data-attente>On sort la farine…</p></div>
  <div class="recette"><h2 id="t-atelier">Inventez la vôtre</h2><p>Touchez un ingrédient pour le poser, encore une fois pour doubler, une troisième pour l'enlever.</p>
  <div class="bases" role="radiogroup" aria-label="Base"><label><input type="radio" name="base" value="0" checked><span>Base tomate</span></label><label><input type="radio" name="base" value="1"><span>Base crème</span></label></div>
  <div class="ingredients" data-ingredients>${Object.entries(ING).map(([k, [n, p]]) => `<button type="button" data-ing="${k}" aria-pressed="false"><span>${n}</span><small>${euro(p)}</small></button>`).join("")}</div>
  <p class="alerte" role="status" data-alerte></p>
  <div class="bapteme"><label for="p-nom">Son nom</label><input id="p-nom" maxlength="22" autocomplete="off" placeholder="La Sans-Nom"></div>
  <div class="cuire"><b data-prix></b><button type="button" class="btn clair" data-cuire>Cuire et ajouter</button><button type="button" class="btn trait" data-hasard>Surprenez-moi</button></div></div></section>`;
$("[data-carte]").innerHTML = CARTE.map(([id, n, l]) => `<section class="rubrique" id="${id}" aria-labelledby="t-${id}"><h2 id="t-${id}">${n}</h2><div class="plats">${l.map(plat).join("")}</div><p class="vide" hidden>Rien ici avec ce filtre.</p></section>${id === "pizzas" ? atelier : ""}`).join("");
$("[data-onglets]").innerHTML = [["pizzas", "Pizzas"], ["composer", "Inventer la mienne"], ["partager", "À partager"], ["desserts", "Desserts"], ["boissons", "À boire"]].map(([i, n]) => `<a href="#${i}">${n}</a>`).join("");
const obs = new IntersectionObserver(
  (es) => es.forEach((e) => {
    if (!e.isIntersecting) return $(`[data-onglets] a[href="#${e.target.id}"]`).removeAttribute("aria-current");
    $$("[data-onglets] a").forEach((a) => {
      const oui = a.hash === "#" + e.target.id;
      if (oui) {
        a.setAttribute("aria-current", "true");
        const n = a.parentElement;
        n.scrollTo({ left: a.offsetLeft - 20, behavior: calme.matches ? "auto" : "smooth" });
      } else a.removeAttribute("aria-current");
    });
  }),
  { rootMargin: "-35% 0px -60% 0px" }
);
$$(".rubrique, .atelier").forEach((s) => obs.observe(s));

const F = { v: ["Sans viande", (d) => d.v], porc: ["Sans porc", (d) => !d.porc], f: ["Ça pique", (d) => d.f] };
$("[data-filtres]").innerHTML = Object.entries(F).map(([k, [n]]) => `<button type="button" aria-pressed="false" data-f="${k}">${n}</button>`).join("");
$("[data-filtres]").addEventListener("click", (e) => {
  const b = e.target.closest("[data-f]");
  if (!b) return;
  b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true");
  const on = $$("[data-f][aria-pressed=true]").map((x) => F[x.dataset.f][1]);
  let n = 0;
  $$(".rubrique").forEach((s) => {
    let k = 0;
    $$(".plat", s).forEach((a) => {
      const oui = on.every((f) => f(drapeaux(PAR[a.dataset.plat])));
      if (oui && a.hidden) animer(a, [{ transform: "scale(.85)" }, { transform: "none" }], 350);
      a.hidden = !oui;
      k += oui;
    });
    $(".vide", s).hidden = !!k;
    n += k;
  });
  dire(`${n} plats affichés`);
});

const fiche = document.createElement("dialog");
fiche.className = "fiche";
fiche.id = "fiche";
document.body.append(fiche);
const ouvrir = (id) => {
  const p = PAR[id];
  if (!p) return;
  const reste = Object.keys(ING).filter((i) => !p.g?.includes(i) && ["basilic", "olive", "champignon", "burrata", "jambon", "piment", "oeuf", "miel"].includes(i));
  fiche.setAttribute("aria-label", p.nom);
  fiche.innerHTML = `<button type="button" class="ferme" data-ferme autofocus aria-label="Fermer">${ic("cross")}</button><div class="fiche-photo"><img src="img/${id}.webp" alt="" width="640" height="560"></div><form data-id="${id}"><h2>${p.nom}</h2><p>${p.t}</p>${allergenes(p) ? `<p class="petit">Allergènes : ${allergenes(p)}.</p>` : ""}
    ${p.g ? `<fieldset class="bases"><legend>Taille</legend><label><input type="radio" name="t" value="" checked><span>Normale, 28 cm</span></label><label><input type="radio" name="t" value="1"><span>Grande, 36 cm (+ ${euro(GRANDE)})</span></label></fieldset>
    <fieldset class="coches"><legend>Dessus. Décochez ce que vous n'aimez pas.</legend>${p.g.map((i) => `<label><input type="checkbox" name="g" value="${i}" checked><span>${ING[i][0]}</span></label>`).join("")}</fieldset>
    <fieldset class="coches"><legend>En plus</legend>${reste.map((i) => `<label><input type="checkbox" name="plus" value="${i}"><span>${ING[i][0]} + ${euro(ING[i][1])}</span></label>`).join("")}</fieldset>` : ""}
    <div class="fiche-bas"><button class="btn" data-valide></button></div></form>`;
  const f = $("form", fiche);
  const ligne = () => {
    const d = new FormData(f);
    return { id, grande: !!d.get("t"), sans: (p.g || []).filter((i) => !d.getAll("g").includes(i)), plus: d.getAll("plus") };
  };
  const prix = () => {
    const l = ligne();
    $("[data-valide]", f).textContent = `Ajouter pour ${euro(p.prix + (l.grande ? GRANDE : 0) + l.plus.reduce((s, i) => s + ING[i][1], 0))}`;
    $(".fiche-photo", fiche).classList.toggle("grande", l.grande);
  };
  f.addEventListener("input", prix);
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    ajouter(ligne());
    fiche.close();
  });
  prix();
  fiche.showModal();
};
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-ouvre]");
  if (b) ouvrir(b.dataset.ouvre);
});
const voulu = new URLSearchParams(location.search).get("p");
if (voulu) {
  history.replaceState(null, "", location.pathname);
  ouvrir(voulu);
}

const g = {};
let creme = 0, cuit = false, occupe = false, S = null, P = null, vif = false, tour = 0, elan = 0.35, M3 = null, cuisson = 0.12;
const prixPerso = () => 8.5 + Object.entries(g).reduce((s, [i, d]) => s + ING[i][1] * d, 0);
const peindre = () => {
  $("[data-prix]").textContent = euro(prixPerso());
  $$("[data-ing]").forEach((b) => {
    const d = g[b.dataset.ing] || 0;
    b.setAttribute("aria-pressed", !!d);
    b.dataset.dose = d;
    b.setAttribute("aria-label", `${ING[b.dataset.ing][0]}, ${euro(ING[b.dataset.ing][1])}${d ? `, dose ${d}` : ""}`);
  });
  $("[data-cuire]").textContent = cuit ? "En faire une autre" : "Cuire et ajouter";
};
const boucle = (t0) => {
  let avant = t0;
  const pas = (t) => {
    if (!vif) return;
    const dt = Math.min(0.05, (t - avant) / 1000);
    avant = t;
    tour += dt * elan * (calme.matches ? 0 : 1);
    P.rotation.y = tour;
    P.avancer(calme.matches ? 9 : dt);
    P.u.uCreme.value += (creme - P.u.uCreme.value) * Math.min(1, dt * 6);
    P.u.uCuisson.value = cuisson;
    S.dessiner();
    requestAnimationFrame(pas);
  };
  requestAnimationFrame(pas);
};
const neuve = () => {
  const w = P?.parent;
  if (w) {
    w.remove(P);
    P.dispose();
  }
  P = new M3.Pizza(S.rendu, { graine: 2 + Math.floor(Math.random() * 40) });
  Object.entries(g).forEach(([k, d]) => P.mettre(k, d));
  S.scene.add(P);
};
const allumer = async () => {
  M3 = await import("./four.js");
  const c = $("[data-four]");
  S = M3.plateau(c, { fov: 26, dpr: innerWidth < 900 ? 1.75 : 2 });
  const cadrer = () => {
    S.taille(c.clientWidth, c.clientHeight);
    const d = c.clientWidth < c.clientHeight * 1.05 ? (5.7 * c.clientHeight) / c.clientWidth : 5.4;
    S.cam.position.set(0, Math.sin(1.02) * d, Math.cos(1.02) * d);
    S.cam.lookAt(0, 0, 0);
  };
  cadrer();
  new ResizeObserver(cadrer).observe(c);
  neuve();
  $("[data-attente]").hidden = true;
  new IntersectionObserver(([e]) => {
    const avant = vif;
    vif = e.isIntersecting;
    if (vif && !avant) boucle(performance.now());
  }).observe(c);
};
const panne = () => {
  $("[data-attente]").textContent = "Votre appareil n'affiche pas la 3D. Vous pouvez quand même composer votre pizza.";
};
new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting) return;
  o.disconnect();
  allumer().catch(() => {
    S = P = null;
    panne();
  });
}, { rootMargin: "500px" }).observe($(".atelier"));
const alerte = (t) => ($("[data-alerte]").textContent = t);
const vider = () => {
  Object.keys(g).forEach((k) => delete g[k]);
  cuit = false;
  cuisson = 0.12;
  if (P) neuve();
  peindre();
};
$("[data-ingredients]").addEventListener("click", (e) => {
  const b = e.target.closest("[data-ing]");
  if (!b || occupe) return;
  if (cuit) vider();
  const k = b.dataset.ing;
  if (!g[k] && Object.keys(g).length >= 6) {
    alerte("Six ingrédients, pas plus : au-delà, la pâte se détrempe. Enlevez-en un d'abord.");
    return;
  }
  alerte("");
  const max = ["oeuf", "miel"].includes(k) ? 1 : 2;
  const d = ((g[k] || 0) + 1) % (max + 1);
  if (d) g[k] = d;
  else delete g[k];
  P?.mettre(k, d);
  peindre();
  dire(d ? `${ING[k][0]}, dose ${d}. ${euro(prixPerso())}` : `${ING[k][0]} retiré`);
});
$$("[name=base]").forEach((r) => r.addEventListener("change", () => (creme = +r.value)));
$("[data-hasard]").addEventListener("click", () => {
  if (occupe) return;
  vider();
  alerte("");
  const l = Object.keys(ING).sort(() => Math.random() - 0.5).slice(0, 3 + Math.floor(Math.random() * 3));
  l.forEach((k) => {
    g[k] = 1;
    P?.mettre(k, 1);
  });
  creme = Math.random() > 0.6 ? 1 : 0;
  $(`[name=base][value="${creme}"]`).checked = true;
  peindre();
  dire("Pizza surprise : " + l.map((k) => ING[k][0]).join(", "));
});
const cuire = () =>
  new Promise((fini) => {
    if (!P || calme.matches) {
      cuisson = 1;
      if (P) {
        P.poser();
        P.u.uCuisson.value = 1;
      }
      return fini();
    }
    const D = 3400, t0 = performance.now(), A = $(".atelier"), C = $("[data-compte]");
    A.classList.add("au-four");
    elan = 1.6;
    const pas = () => {
      const k = Math.min(1, (performance.now() - t0) / D);
      cuisson = 0.12 + 0.88 * k * k * (3 - 2 * k);
      const f = Math.sin(Math.PI * Math.min(1, k * 1.02)) ** 0.5;
      S.braise.intensity = f * (9 + 3 * Math.sin(performance.now() * 0.02));
      S.cle.intensity = 3.1 - 2.3 * f;
      S.scene.environmentIntensity = 0.5 - 0.36 * f;
      C.textContent = Math.ceil(90 * (1 - k));
      if (k < 1) return setTimeout(pas, 16);
      A.classList.remove("au-four");
      elan = 0.35;
      S.braise.intensity = 0;
      S.cle.intensity = 3.1;
      S.scene.environmentIntensity = 0.5;
      fini();
    };
    pas();
  });
$("[data-cuire]").addEventListener("click", async (e) => {
  if (occupe) return;
  if (cuit) {
    vider();
    return;
  }
  occupe = true;
  const nom = $("#p-nom").value.trim() || "La Sans-Nom";
  alerte("");
  await cuire();
  let img = "img/margherita.webp";
  if (P) {
    P.avancer(9);
    P.u.uCuisson.value = 1;
    P.u.uCreme.value = creme;
    S.dessiner();
    const c = document.createElement("canvas"), s = $("[data-four]");
    c.width = c.height = 320;
    const m = Math.min(s.width, s.height);
    c.getContext("2d").drawImage(s, (s.width - m) / 2, (s.height - m) / 2, m, m, 0, 0, 320, 320);
    img = c.toDataURL("image/webp", 0.8);
  }
  ajouter({ perso: { cle: Date.now().toString(36), nom, creme, g: { ...g }, prix: prixPerso(), img } });
  occupe = false;
  cuit = true;
  peindre();
  alerte(`${nom} est cuite et dans votre panier.`);
  confirmer(e.target, "Au panier");
  setTimeout(peindre, 1550);
});
peindre();
