import { $, $$, PAR, dessus, euro, ic, etat, calme, maintenant, jourPlus, semaine, nomJour, hm, SERVICES } from "./commun.js";

$("[data-etat]").textContent = etat().texte;
const { jour } = maintenant();
$("[data-horaires]").innerHTML = [1, 2, 3, 4, 5, 6, 0].map((s) => `<tr${s === semaine(jour) ? ' class="jour"' : ""}><th scope="row">${["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"][s]}</th><td>${s === 1 ? "Four éteint" : "12 h à 14 h, 19 h à 22 h 30"}</td></tr>`).join("");
$("[data-vedettes]").innerHTML = ["zia", "colere", "ruche"].map((id) => {
  const p = PAR[id];
  return `<article class="vedette v-${id}"><a href="commander.html?p=${id}"><img src="img/${id}.webp" alt="" loading="lazy" width="640" height="560"><h3>${p.nom}</h3></a><p>${dessus(p)}</p><div><b>${euro(p.prix)}</b><button type="button" class="btn" data-ajout="${id}" aria-label="Ajouter ${p.nom} au panier">${ic("bag")}Ajouter</button></div></article>`;
}).join("");
const f = $("[data-vite]");
f.c.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<option${n === 2 ? " selected" : ""}>${n}</option>`).join("");
f.j.innerHTML = Array.from({ length: 14 }, (_, i) => jourPlus(jour, i)).filter((j) => semaine(j) !== 1).map((j) => `<option value="${j}">${j === jour ? "aujourd'hui" : j === jourPlus(jour, 1) ? "demain" : nomJour(j, { weekday: "long", day: "numeric" })}</option>`).join("");
f.h.innerHTML = SERVICES.flatMap(([a, b]) => Array.from({ length: (b - 60 - a) / 30 + 1 }, (_, i) => a + i * 30)).map((m) => `<option value="${m}"${m === 1200 ? " selected" : ""}>${hm(m)}</option>`).join("");

const film = $("[data-film]");
const gl = () => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
};
const L = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const BORNES = [0, 0.075, 0.2, 0.33, 0.45, 0.56, 0.7, 0.88, 1.01];
const tourner = async () => {
  const { Pizza, plateau } = await import("./four.js");
  const toile = $("[data-toile]");
  const S = plateau(toile, { fov: 26, dpr: innerWidth < 900 ? 1.75 : 2 });
  const P = new Pizza(S.rendu, { graine: 20 });
  ["jambon", "tomate", "burrata", "parmesan", "roquette"].forEach((g, i) => P.mettre(g, [0.8, 0.8, 0.6, 0.6, 0.7][i]));
  P.poser();
  S.scene.add(P);
  let large = true;
  const cadrer = () => {
    const w = toile.clientWidth, h = toile.clientHeight;
    large = w >= 900;
    S.taille(w, h);
  };
  cadrer();
  let p = 0, vu = true, pret = false, avant = 0;
  const cible = () => Math.min(1, Math.max(0, -film.getBoundingClientRect().top / (film.offsetHeight - innerHeight)));
  p = cible();
  const textes = $$("[data-texte]", film);
  const chrono = $("[data-chrono]");
  let actif = -1;
  const scene = $(".scene");
  const jouer = (t) => {
    if (!vu) return;
    const dt = Math.min(0.05, (t - avant) / 1000);
    avant = t;
    p += (cible() - p) * Math.min(1, dt * 7);
    const nu = L(0.075, 0.17, p);
    const chute = L(0.56, 0.69, p);
    P.tomber(p < 0.4 ? 1 - nu : chute);
    const four = L(0.7, 0.74, p) * (1 - L(0.86, 0.9, p));
    const cuisson = p < 0.4 ? 1 - L(0.09, 0.19, p) : L(0.73, 0.86, p);
    P.reglage({
      uSauce: p < 0.3 ? 1 - L(0.12, 0.2, p) : L(0.335, 0.43, p),
      uFromage: p < 0.3 ? 1 - L(0.1, 0.17, p) : L(0.455, 0.545, p),
      uCuisson: cuisson,
    });
    P.couper(p < 0.3 ? 1 - L(0.0, 0.07, p) : L(0.9, 0.98, p));
    P.rotation.y = t * 0.00006 + p * 5;
    const a = 0.98 - 0.12 * L(0.2, 0.3, p) + 0.28 * L(0.33, 0.42, p) - 0.55 * four + 0.05 * L(0.9, 1, p);
    const dist = (large ? 5.6 : 7.4) - 0.5 * four;
    S.cam.position.set(0, Math.sin(a) * dist, Math.cos(a) * dist);
    S.cam.lookAt(0, 0, 0);
    const w = toile.clientWidth, h = toile.clientHeight;
    S.cam.setViewOffset(w, h, large ? -w * 0.2 : 0, large ? 0 : -h * (h < 620 ? 0.25 : 0.19), w, h);
    S.braise.intensity = four * (9 + 2.5 * Math.sin(t * 0.013) + 2 * Math.sin(t * 0.031));
    S.cle.intensity = 3.1 - 2.5 * four;
    S.scene.environmentIntensity = 0.5 - 0.38 * four;
    scene.style.setProperty("--four", four.toFixed(3));
    const k = Math.max(0, BORNES.findIndex((b, i) => p >= b && p < BORNES[i + 1]));
    if (k !== actif) {
      actif = k;
      textes.forEach((x) => {
        const oui = +x.dataset.texte === k;
        x.classList.toggle("la", oui);
        x.inert = !oui;
      });
    }
    if (k === 6) chrono.textContent = Math.round(90 * (1 - L(0.72, 0.86, p)));
    S.dessiner();
    if (!pret) {
      pret = true;
      film.classList.add("pret");
    }
    requestAnimationFrame(jouer);
  };
  new IntersectionObserver(([e]) => {
    const oui = e.isIntersecting;
    if (oui && !vu) {
      vu = true;
      requestAnimationFrame(jouer);
    } else vu = oui;
  }).observe(film);
  addEventListener("resize", cadrer);
  toile.addEventListener("webglcontextlost", () => {
    vu = false;
    film.classList.remove("vif", "pret");
    $$("[inert]", film).forEach((x) => (x.inert = false));
  });
  requestAnimationFrame(jouer);
};
if (!calme.matches && gl()) {
  film.classList.add("vif");
  $$("[data-texte]", film).forEach((x) => {
    x.classList.toggle("la", x.dataset.texte === "0");
    x.inert = x.dataset.texte !== "0";
  });
  tourner().catch(() => {
    film.classList.remove("vif");
    $$("[inert]", film).forEach((x) => (x.inert = false));
  });
}
