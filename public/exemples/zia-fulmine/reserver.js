import { $, $$, maintenant, jourPlus, semaine, nomJour, hm, SERVICES, esc, animer } from "./commun.js";

const TABLES = [
  [1, 2, 9, 14, "En terrasse, côté quai."], [2, 2, 9, 42, "En terrasse, à l'ombre du tilleul."], [3, 4, 9, 70, "En terrasse, la plus au calme."],
  [4, 2, 30, 14, "Contre la vitre, avec vue sur la rue."], [5, 2, 46, 14, "Contre la vitre, la préférée des amoureux."],
  [6, 4, 33, 41, "Au milieu de la salle, là où ça vit."], [7, 4, 54, 41, "Face au four. On voit tout, on a chaud."],
  [8, 6, 36, 72, "La grande ronde, pour les tablées bavardes."], [9, 2, 62, 14, "Près de l'entrée, pour les gens pressés."],
  [10, 8, 63, 74, "La table de la tante. Elle vient souvent s'y asseoir."], [11, 2, 76, 46, "Au comptoir de marbre, à un mètre des flammes."],
];
const { jour, min } = maintenant();
const u = new URLSearchParams(location.search);
const jours = Array.from({ length: 14 }, (_, i) => jourPlus(jour, i)).filter((j) => semaine(j) !== 1);
const heures = SERVICES.flatMap(([a, b]) => Array.from({ length: (b - 60 - a) / 30 + 1 }, (_, i) => a + i * 30));
const possible = (j) => heures.filter((m) => j !== jour || m > min + 15);
if (!possible(jours[0]).length) jours.shift();
const E = { c: Math.min(8, Math.max(1, +u.get("c") || 2)), j: jours.includes(u.get("j")) ? u.get("j") : jours[0], h: heures.includes(+u.get("h")) ? +u.get("h") : 1200, t: null };
const sort = (s) => {
  let x = 7;
  for (const c of s) x = (Math.imul(x, 31) + c.charCodeAt(0)) >>> 0;
  x ^= x >>> 13;
  x = Math.imul(x, 0x5bd1e995) >>> 0;
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
};
const prise = (n) => sort(`${n}/${E.j}/${E.h < 1000 ? "m" : Math.floor((E.h - 1140) / 90)}`) < ([5, 6].includes(semaine(E.j)) ? 0.45 : 0.3);
const etatT = ([n, c]) => (prise(n) ? "prise" : c < E.c ? "petite" : "libre");

const plan = $("[data-plan]");
plan.innerHTML = `<i class="zone terrasse"><span>Terrasse</span></i><i class="zone vitre"></i><i class="zone four-plan"><span>Four</span></i><i class="zone comptoir"><span>Comptoir</span></i>${TABLES.map(([n, c, x, y]) => `<button type="button" class="t t${c}" data-t="${n}" style="--x:${x};--y:${y}">${"<i></i>".repeat(c)}<b>${n}</b></button>`).join("")}`;
const puce = (nom, l, v) => l.map(([k, n, d]) => `<label><input type="radio" name="${nom}" value="${k}"${String(k) === String(v) ? " checked" : ""}><span>${d ? `<small>${d}</small>` : ""}${n}</span></label>`).join("");
$("[data-couverts]").innerHTML = puce("c", [1, 2, 3, 4, 5, 6, 7, 8].map((n) => [n, n]), E.c);
$("[data-jours]").innerHTML = puce("j", jours.map((j) => [j, nomJour(j, { day: "numeric" }), j === jour ? "auj." : nomJour(j, { weekday: "short" })]), E.j);

const bilan = () => {
  const b = $("[data-bilan]");
  const t = TABLES.find((x) => x[0] === E.t);
  const q = `${nomJour(E.j)} à ${hm(E.h)}`;
  if (!t) {
    b.innerHTML = TABLES.some((x) => etatT(x) === "libre") ? "<p>Aucune table choisie pour l'instant.</p>" : `<p>C'est complet pour ${E.c} le ${q}. Essayez une autre heure.</p>`;
    return;
  }
  b.innerHTML = `<div><h2>Table ${t[0]}</h2><p>${t[4]}</p><p><b>${E.c === 1 ? "Une personne" : E.c + " personnes"}, ${q}</b></p></div><form data-confirme><label for="b-nom">Votre prénom</label><input id="b-nom" name="nom" required maxlength="24" autocomplete="off"><button class="btn">Réserver la table ${t[0]}</button><p class="petit">Démonstration : rien n'est envoyé.</p></form>`;
};
const rendre = () => {
  const l = possible(E.j);
  if (!l.includes(E.h)) E.h = l.find((m) => m >= 1140) ?? l[0];
  $("[data-heures]").innerHTML = puce("h", l.map((m) => [m, hm(m)]), E.h);
  if (E.t && etatT(TABLES.find((x) => x[0] === E.t)) !== "libre") E.t = null;
  $$(".t", plan).forEach((b) => {
    const t = TABLES.find((x) => x[0] === +b.dataset.t);
    const e = etatT(t);
    b.dataset.etat = e;
    b.disabled = e !== "libre";
    b.setAttribute("aria-pressed", E.t === t[0]);
    b.setAttribute("aria-label", `Table ${t[0]}, ${t[1]} places, ${{ libre: "libre", prise: "déjà prise", petite: "trop petite" }[e]}`);
  });
  bilan();
};
$("[data-quand]").addEventListener("change", (e) => {
  const { name, value } = e.target;
  E[name] = name === "j" ? value : +value;
  const f = document.activeElement;
  rendre();
  if (f?.name === "h") $(`[name=h][value="${E.h}"]`)?.focus();
});
plan.addEventListener("click", (e) => {
  const b = e.target.closest(".t");
  if (!b) return;
  E.t = +b.dataset.t;
  rendre();
  animer(b, [{ scale: 1 }, { scale: 1.14 }, { scale: 1 }], 380);
  if (innerWidth < 1000) $("[data-bilan]").scrollIntoView({ block: "nearest", behavior: "smooth" });
});
const ics = (nom) => {
  const d = E.j.replaceAll("-", "");
  const z = (m) => `${d}T${String(Math.floor(m / 60)).padStart(2, "0")}${String(m % 60).padStart(2, "0")}00`;
  const T = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Zia Fulmine//demo//FR\r\nBEGIN:VEVENT\r\nUID:${Date.now()}@zia-fulmine.example\r\nDTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}\r\nDTSTART;TZID=Europe/Paris:${z(E.h)}\r\nDTEND;TZID=Europe/Paris:${z(E.h + 90)}\r\nSUMMARY:Zia Fulmine\\, table ${E.t} (exemple fictif)\r\nLOCATION:12 quai des Tilleuls\\, Valmont\r\nDESCRIPTION:Réservation de démonstration au nom de ${nom.replace(/[\\,;\r\n]/g, " ")}\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n`;
  return URL.createObjectURL(new Blob([T], { type: "text/calendar" }));
};
let lienIcs;
document.addEventListener("submit", (e) => {
  if (!e.target.matches("[data-confirme]")) return;
  e.preventDefault();
  const nom = new FormData(e.target).get("nom").trim() || "Vous";
  if (lienIcs) URL.revokeObjectURL(lienIcs);
  lienIcs = ics(nom);
  $("[data-resa]").hidden = true;
  $(".entete h1").textContent = "À bientôt";
  $(".entete p").textContent = "Voici votre billet. La restauratrice est fictive, la table aussi.";
  $("[data-billet]").innerHTML = `<div class="billet"><div class="billet-g"><p class="billet-nom">${esc(nom)}</p><dl><div><dt>Quand</dt><dd>${nomJour(E.j)}, ${hm(E.h)}</dd></div><div><dt>Combien</dt><dd>${E.c === 1 ? "Une personne" : E.c + " personnes"}</dd></div><div><dt>Où</dt><dd>12 quai des Tilleuls, Valmont</dd></div></dl></div><div class="billet-d"><span>Table</span><b>${E.t}</b></div></div>
    <div class="deux centre"><a class="btn" download="zia-fulmine.ics" href="${lienIcs}">Ajouter à mon agenda</a><button type="button" class="btn contour" data-changer>Changer de table</button></div>`;
  scrollTo({ top: 0, behavior: "smooth" });
  $("[data-changer]").focus({ preventScroll: true });
});
document.addEventListener("click", (e) => {
  if (!e.target.closest("[data-changer]")) return;
  $("[data-resa]").hidden = false;
  $("[data-billet]").innerHTML = "";
  $(".entete h1").textContent = "Votre table";
  $(".entete p").textContent = "Dites-nous quand, puis touchez une table libre.";
});
rendre();
