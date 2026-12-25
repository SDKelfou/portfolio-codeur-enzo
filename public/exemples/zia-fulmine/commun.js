export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const euro = (n) => n.toLocaleString("fr-FR", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + "\u202f€";
export const ic = (n) => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const calme = matchMedia("(prefers-reduced-motion: reduce)");
export const animer = (el, images, duration, plus = {}) => (calme.matches || !el ? null : el.animate(images, { duration, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", ...plus }));
export const dire = (t) => ($("[data-annonce]").textContent = t);

export const ING = {
  basilic: ["Basilic", 0.5, "v"], tomate: ["Tomates cerises", 1, "v"], olive: ["Olives noires", 1, "v"], champignon: ["Champignons", 1.5, "v"],
  oignon: ["Oignon rouge", 0.5, "v"], poivron: ["Poivrons", 1, "v"], courgette: ["Courgettes grillées", 1.5, "v"], roquette: ["Roquette", 1, "v"],
  burrata: ["Burrata", 3, "v"], gorgonzola: ["Gorgonzola", 2, "v"], parmesan: ["Copeaux de parmesan", 1.5, "v"], oeuf: ["Œuf", 1, "v"],
  jambon: ["Jambon cru", 3, "p"], spianata: ["Spianata", 2.5, "pf"], nduja: ["'Nduja", 2.5, "pf"], piment: ["Piment frais", 0.5, "vf"], noix: ["Noix", 1.5, "v"], miel: ["Miel", 1, "v"], truffe: ["Truffe d'été", 5, "v"],
};
export const CARTE = [
  ["pizzas", "Pizzas", [
    { id: "zia", nom: "La Zia", prix: 16.5, g: ["jambon", "burrata", "tomate", "parmesan", "roquette"], t: "Celle de la tante. Tout ce qui est froid se pose à la sortie du four." },
    { id: "margherita", nom: "Margherita", prix: 9.5, g: ["basilic"], t: "Tomate, fior di latte, basilic. Si elle est bonne, le reste suit." },
    { id: "colere", nom: "La Colère", prix: 13.5, g: ["spianata", "piment", "olive", "basilic"], t: "La spianata chauffe, le piment finit le travail." },
    { id: "reine", nom: "La Reine mère", prix: 13, g: ["jambon", "champignon", "olive"], t: "La classique, avec du jambon cru à la place du blanc." },
    { id: "nduja", nom: "Le Volcan", prix: 15, g: ["nduja", "burrata", "oignon", "basilic"], t: "'Nduja fondante, burrata pour éteindre l'incendie." },
    { id: "potager", nom: "Le Potager", prix: 12.5, g: ["courgette", "poivron", "tomate", "oignon"], t: "Quatre légumes grillés avant d'arriver sur la pâte." },
    { id: "dimanche", nom: "Le Dimanche soir", prix: 13.5, g: ["oeuf", "champignon", "jambon"], t: "Un œuf au milieu, coulant. On trempe la croûte dedans." },
    { id: "fondue", nom: "La Fondue", prix: 14, creme: 1, g: ["gorgonzola", "burrata", "parmesan", "basilic"], t: "Base crème, quatre fromages, aucun regret." },
    { id: "ruche", nom: "La Ruche", prix: 14, creme: 1, g: ["gorgonzola", "noix", "miel"], t: "Salée puis sucrée. Le miel arrive en dernier." },
    { id: "truffe", nom: "La Belle Dame", prix: 18, creme: 1, g: ["truffe", "champignon", "parmesan", "roquette"], t: "Truffe d'été râpée à la minute sur une base crème." },
  ]],
  ["partager", "À partager", [
    { id: "burrata", nom: "Burrata entière", prix: 11, t: "125 g, tomates cerises, basilic, huile d'olive.", a: "lait", v: 1 },
    { id: "focaccia", nom: "Focaccia", prix: 7, t: "Romarin, tomates, olives, gros sel. Pour quatre mains.", a: "gluten", v: 1 },
    { id: "arancini", nom: "Trois arancini", prix: 8, t: "Boulettes de riz panées, cœur coulant, sauce tomate.", a: "gluten, lait, œuf", v: 1 },
  ]],
  ["desserts", "Desserts", [
    { id: "tiramisu", nom: "Tiramisu", prix: 7, t: "Au café, fait le matin, fini le soir.", a: "gluten, lait, œuf", v: 1 },
    { id: "pannacotta", nom: "Panna cotta", prix: 6.5, t: "Vanille et coulis de framboise. Contient de la gélatine.", a: "lait" },
    { id: "glace", nom: "Trois boules", prix: 6, t: "Vanille, pistache, framboise.", a: "lait, œuf, fruits à coque", v: 1 },
  ]],
  ["boissons", "À boire", [
    { id: "limonade", nom: "Limonade Limone", prix: 4, t: "33 cl, citron de Sicile.", v: 1 },
    { id: "spritz", nom: "Spritz", prix: 8, t: "À boire sur place ou chez vous, avec modération.", a: "sulfites", v: 1 },
    { id: "cafe", nom: "Espresso", prix: 2, t: "Court, serré, bu debout.", v: 1 },
  ]],
];
export const PAR = Object.fromEntries(CARTE.flatMap(([r, , l]) => l.map((p) => [p.id, Object.assign(p, { r })])));
export const drapeaux = (p) => (p.g ? { v: p.g.every((i) => ING[i][2].includes("v")), porc: p.g.some((i) => ING[i][2].includes("p")), f: p.g.some((i) => ING[i][2].includes("f")) } : { v: !!p.v, porc: false, f: false });
export const GRANDE = 4;
export const dessus = (p) => {
  const l = [p.creme ? "crème" : "tomate", "fior di latte", ...p.g.map((i) => ING[i][0])].map((x) => x[0].toLowerCase() + x.slice(1)).join(", ");
  return l[0].toUpperCase() + l.slice(1);
};
export const allergenes = (p) => (p.g ? ["gluten", "lait", p.g.includes("oeuf") && "œuf", p.g.includes("noix") && "fruits à coque"].filter(Boolean).join(", ") : p.a);

const heureParis = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { jour: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute };
};
export const jourPlus = (iso, n) => {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const semaine = (iso) => new Date(iso + "T12:00:00Z").getUTCDay();
export const nomJour = (iso, o = { weekday: "long", day: "numeric", month: "long" }) => new Date(iso + "T12:00:00Z").toLocaleDateString("fr-FR", { timeZone: "UTC", ...o });
export const hm = (m) => `${Math.floor(m / 60)} h${m % 60 ? " " + String(m % 60).padStart(2, "0") : ""}`;
export const SERVICES = [[720, 840], [1140, 1350]];
export const maintenant = heureParis;
export const etat = () => {
  const { jour, min } = heureParis();
  if (semaine(jour) !== 1) {
    const s = SERVICES.find(([a, b]) => min >= a && min < b);
    if (s) return { ouvert: true, texte: `Ouvert, jusqu'à ${hm(s[1])}` };
    const q = SERVICES.find(([a]) => min < a);
    if (q) return { ouvert: false, texte: `On rallume le four à ${hm(q[0])}` };
  }
  const d = semaine(jourPlus(jour, 1)) === 1 ? 2 : 1;
  return { ouvert: false, texte: `On rallume le four ${d === 1 ? "demain" : nomJour(jourPlus(jour, d), { weekday: "long" })} à 12 h` };
};
export const creneaux = () => {
  const { jour, min } = heureParis();
  for (let i = 0; i < 4; i++) {
    const j = jourPlus(jour, i);
    if (semaine(j) === 1) continue;
    const l = SERVICES.flatMap(([a, b]) => {
      const r = [];
      for (let m = a + 20; m <= b; m += 10) if (i || m >= min + 20) r.push(m);
      return r;
    });
    if (l.length) return { quand: i === 0 ? "aujourd'hui" : i === 1 ? "demain" : nomJour(j, { weekday: "long" }), l };
  }
};

const lire = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
};
const ecrire = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    return;
  }
};
const charger = () => lire("zia-panier", []).filter((l) => l && l.n > 0 && (l.perso || PAR[l.id]));
let panier = charger();
export const prixLigne = (l) => (l.perso ? l.perso.prix : PAR[l.id].prix + (l.grande ? GRANDE : 0) + (l.plus || []).reduce((s, i) => s + ING[i][1], 0));
const cle = (l) => (l.perso ? "p" + l.perso.cle : [l.id, l.grande ? 1 : 0, (l.sans || []).toSorted().join(), (l.plus || []).toSorted().join()].join("|"));
const compter = () => {
  const n = panier.reduce((s, l) => s + l.n, 0);
  const b = $("[data-nb]");
  b.textContent = n;
  b.hidden = !n;
};
export const ajouter = (l, n = 1) => {
  const e = panier.find((x) => cle(x) === cle(l));
  if (e) e.n = Math.min(20, e.n + n);
  else panier.push({ ...l, n });
  ecrire("zia-panier", panier);
  compter();
  animer($(".sac"), [{ transform: "scale(1)" }, { transform: "scale(1.14) rotate(-4deg)" }, { transform: "scale(1)" }], 420);
  dire(`${l.perso ? l.perso.nom : PAR[l.id].nom} : ajouté au panier`);
};
export const confirmer = (b, texte = "Ajoutée") => {
  if (b.dataset.fait) return;
  const avant = b.innerHTML;
  b.dataset.fait = 1;
  b.innerHTML = `${ic("check")}${texte}`;
  setTimeout(() => {
    b.innerHTML = avant;
    delete b.dataset.fait;
  }, 1500);
};
const titre = (t) => ($("[data-panier-titre]").textContent = t);
const total = () => panier.reduce((s, l) => s + prixLigne(l) * l.n, 0);
const dessiner = () => {
  const c = $("[data-panier]");
  compter();
  titre("Votre panier");
  if (!panier.length) {
    c.innerHTML = `<div class="rien"><p>Le carton est vide.</p><a class="btn" href="commander.html">Voir la carte</a></div>`;
    return;
  }
  c.innerHTML = `<ul class="lignes">${panier
    .map((l, i) => {
      const p = l.perso || PAR[l.id];
      const det = l.perso ? Object.entries(l.perso.g).map(([k, d]) => ING[k][0] + (d > 1 ? " ×2" : "")).join(", ") : [l.grande && "Grande", ...(l.sans || []).map((k) => "sans " + ING[k][0].toLowerCase()), ...(l.plus || []).map((k) => "+ " + ING[k][0].toLowerCase())].filter(Boolean).join(", ");
      return `<li><img src="${l.perso ? esc(l.perso.img) : `img/${l.id}.webp`}" alt="" width="96" height="96"><div><b>${esc(p.nom)}</b>${det ? `<span>${det}</span>` : ""}<div class="qte"><button type="button" data-moins="${i}" aria-label="${l.n > 1 ? "Retirer un" : "Supprimer"} ${esc(p.nom)}">${ic(l.n > 1 ? "minus" : "trash")}</button><output>${l.n}</output><button type="button" data-plus="${i}" aria-label="Ajouter un ${esc(p.nom)}">${ic("plus")}</button></div></div><b>${euro(prixLigne(l) * l.n)}</b></li>`;
    })
    .join("")}</ul><div class="fin"><p class="total"><span>Total</span><span>${euro(total())}</span></p><button type="button" class="btn" data-retrait>Choisir l'heure de retrait</button></div>`;
};
const retrait = () => {
  const c = creneaux();
  titre("Votre retrait");
  $("[data-panier]").innerHTML = `<form class="retrait" data-valider><p>12 quai des Tilleuls, Valmont</p>
    <label for="r-heure">Heure de retrait, ${c.quand}</label><select id="r-heure" name="h">${c.l.map((m, i) => `<option value="${m}">${hm(m)}${i ? "" : " (au plus vite)"}</option>`).join("")}</select>
    <label for="r-nom">Votre prénom</label><input id="r-nom" name="nom" required maxlength="24" autocomplete="off" placeholder="Pour l'écrire sur le carton">
    <p class="petit">Démonstration : rien n'est envoyé ni payé. Votre prénom reste sur cet écran.</p>
    <div class="fin"><p class="total"><span>À régler sur place</span><span>${euro(total())}</span></p><button class="btn">Envoyer en cuisine</button><button type="button" class="lien" data-retour>Revenir au panier</button></div></form>`;
  $("#r-heure").focus();
};
let fil = 0;
const suivre = async (nom, heure) => {
  const moi = ++fil;
  const l = panier.find((x) => x.perso || PAR[x.id].r === "pizzas") || panier[0];
  const img = l.perso ? esc(l.perso.img) : `img/${l.id}.webp`;
  const pizza = l.perso || PAR[l.id].r === "pizzas";
  const d = $("#suivi");
  $("#panier").close();
  $("[data-suivi]").innerHTML = `<button type="button" class="ferme" data-ferme aria-label="Fermer">${ic("cross")}</button>
    <div class="cuisine" data-phase="0"><div class="four" aria-hidden="true"><i class="feu"></i><i class="feu f2"></i><img src="${img}" alt="" width="300" height="300"><i class="voute"></i></div>
    <div class="carton" aria-hidden="true"><i class="dessous"><img src="${img}" alt="" width="260" height="260"></i><i class="couvercle"><b>Zia Fulmine</b><span>${esc(nom)}</span></i></div>
    <p class="suivi-titre" role="status" data-st></p><p data-sp></p><div data-sf></div></div>`;
  d.showModal();
  const cui = $(".cuisine"), T = $("[data-st]"), P = $("[data-sp]");
  const att = (ms) => new Promise((r) => setTimeout(r, ms));
  const encore = () => moi === fil && d.open;
  T.textContent = `C'est noté, ${nom}.`;
  P.textContent = pizza ? "La pâte est étalée. Direction le four." : "La cuisine s'y met.";
  await att(2200);
  if (!encore()) return;
  if (pizza) {
    cui.dataset.phase = 1;
    P.textContent = "secondes à 485 °C. En vrai c'est plus long, ici on accélère.";
    T.removeAttribute("role");
    T.classList.add("compte");
    const t0 = performance.now(), D = 5200;
    while (performance.now() - t0 < D) {
      T.textContent = Math.ceil(90 * (1 - (performance.now() - t0) / D));
      await new Promise(requestAnimationFrame);
      if (!encore()) return;
    }
    T.classList.remove("compte");
    T.setAttribute("role", "status");
  }
  cui.dataset.phase = 2;
  T.textContent = "En boîte.";
  P.textContent = "On ferme vite, pour garder la chaleur.";
  await att(1900);
  if (!encore()) return;
  cui.dataset.phase = 3;
  T.textContent = `C'est prêt, ${nom}.`;
  P.textContent = `Rendez-vous à ${heure}. Enfin, presque : cette pizzeria n'existe pas, rien n'a été commandé.`;
  $("[data-sf]").innerHTML = `<div class="deux"><a class="btn clair" href="/contact">Je veux ce site pour mon restaurant</a><button type="button" class="btn trait" data-ferme>Revenir à la carte</button></div>`;
  panier = [];
  ecrire("zia-panier", panier);
  compter();
};

document.addEventListener("click", (e) => {
  const t = e.target.closest("button, a, dialog");
  if (!t) return;
  const d = t.dataset;
  if (t.tagName === "DIALOG") {
    const r = t.getBoundingClientRect();
    if (e.target === t && t.id !== "suivi" && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) t.close();
  } else if ("panierOuvre" in d) {
    dessiner();
    $("#panier").showModal();
  } else if ("ferme" in d) t.closest("dialog").close();
  else if (d.plus || d.moins) {
    const i = +(d.plus ?? d.moins);
    if (d.plus) panier[i].n = Math.min(20, panier[i].n + 1);
    else if (--panier[i].n < 1) panier.splice(i, 1);
    ecrire("zia-panier", panier);
    dessiner();
    ($(`[data-${d.plus ? "plus" : "moins"}="${i}"]`) || $("#panier [data-ferme]")).focus();
  } else if ("retrait" in d) retrait();
  else if ("retour" in d) dessiner();
  else if (d.ajout) {
    if (d.fait) return;
    ajouter({ id: d.ajout });
    confirmer(t, "Ajouté");
  }
});
document.addEventListener("submit", (e) => {
  if (!e.target.matches("[data-valider]")) return;
  e.preventDefault();
  const f = new FormData(e.target);
  suivre(f.get("nom").trim() || "l'inconnu", hm(+f.get("h")));
});
addEventListener("pageshow", (e) => {
  if (!e.persisted) return;
  panier = charger();
  compter();
  $$("dialog[open]").forEach((d) => d.close());
});
compter();
