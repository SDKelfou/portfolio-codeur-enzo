const { init, page, el, euro, reduce } = Boutique;
page({
  id: "ecume", name: "Écume", nav: [["index.html", "Accueil"], ["boutique.html", "Boutique"], ["taille.html", "Ma taille"], ["matiere.html", "La matière"]],
  foot: "Vêtements de bord de mer, imprimés à Valmont.", infos: ["Atelier ouvert du mardi au samedi", "04 65 71 26 90", "Retours offerts pendant 30 jours"],
});
const TAILLES = ["S", "M", "L", "XL", "XXL"];
const care = { "Matière": "Coton biologique épais, tricoté serré et prélavé.", "Lavage": "À 30 degrés, sur l'envers. Séchage à l'air libre.", "Échange": "Trente jours pour changer de taille, le retour est offert." };
const wear = (id, n, s, c, p, d, colors, k, tag, back = true) => ({
  id, n, s, c, p, d, tag, more: care, img: `img/${k}-${colors[0][0]}.webp`, imgs: back ? [`img/${k}-${colors[0][0]}.webp`, `img/${k}-${colors[0][0]}-dos.webp`] : [`img/${k}-${colors[0][0]}.webp`],
  opt: { ...(colors.length > 1 ? { Couleur: colors.map((x) => x[1]) } : {}), ...(back ? { Taille: TAILLES } : {}) }, optImg: Object.fromEntries(colors.map((x) => [x[1], `img/${k}-${x[0]}.webp`])),
});
const E = ["ecume", "Écume"], N = ["encre", "Encre"], C = ["corail", "Corail"], K = ["noir", "Noir"], B = ["ciel", "Ciel"], A = ["algue", "Algue"];
const products = [
  wear("tee-horizon", "T-shirt Horizon", "Imprimé devant et derrière", "tees", 39, "Le soleil qui se couche dans l'eau, devant en grand, derrière aussi. Coupe droite, épaules nettes.", [E, N, C], "tee", "Le préféré"),
  wear("tee-encre", "T-shirt Large", "Horizon sur bleu nuit", "tees", 39, "Le même dessin, posé sur un bleu très profond.", [N, E, C], "tee"),
  wear("tee-corail", "T-shirt Balise", "Horizon sur corail", "tees", 39, "Celui qu'on repère de loin sur la plage.", [C, N, E], "tee"),
  wear("tee-uni", "T-shirt Uni", "Noir, sans imprimé", "tees", 32, "Le t-shirt de tous les jours, sans rien dessus.", [K], "tee"),
  wear("sweat-horizon", "Sweat Horizon", "Molleton gratté", "sweats", 69, "Doux dedans, lourd dehors. Manches resserrées pour garder la chaleur après le bain.", [B, E], "sweat", "Tout doux"),
  wear("sweat-uni", "Sweat Uni", "Bleu nuit, molleton gratté", "sweats", 62, "La même coupe, sans imprimé.", [N], "sweat"),
  wear("sweat-ecume", "Sweat Matin", "Blanc imprimé", "sweats", 69, "Pour les petits-déjeuners dehors, quand il fait encore frais.", [E, B], "sweat"),
  wear("debardeur", "Débardeur Horizon", "Grandes emmanchures", "tees", 29, "Pour ramer, grimper ou ne rien faire.", [E, K], "debardeur"),
  wear("debardeur-noir", "Débardeur Uni", "Noir", "tees", 25, "Léger, il sèche en dix minutes au soleil.", [K, E], "debardeur"),
  wear("tote", "Sac de plage", "Toile épaisse", "accessoires", 24, "Une serviette, un livre, une bouteille, et il reste de la place.", [E, C], "tote", "Nouveau", false),
  wear("tote-corail", "Sac du marché", "Toile corail", "accessoires", 22, "Il porte huit kilos sans broncher.", [C, E], "tote", "", false),
  wear("bonnet", "Bonnet Phare", "Maille côtelée", "accessoires", 26, "Une maille serrée, un revers, et le vent peut souffler.", [C, N], "bonnet", "", false),
  wear("bonnet-nuit", "Bonnet Nuit", "Maille côtelée", "accessoires", 26, "Le même, en bleu nuit.", [N, C], "bonnet", "", false),
  wear("casquette", "Casquette Ponton", "Coton lavé", "accessoires", 28, "Six panneaux, une boucle réglable, une visière qui se plie.", [A, K], "casquette", "", false),
  wear("casquette-noire", "Casquette Nuit", "Coton lavé", "accessoires", 28, "Discrète, elle va avec tout.", [K, A], "casquette", "", false),
];
const shop = init({ id: "ecume", products, cats: { tees: "T-shirts", sweats: "Sweats", accessoires: "Accessoires" }, ship: { free: 70, fee: 4.9, pickup: "Retrait gratuit à l'atelier" }, trust: "Retours offerts 30 jours" });

const tour = document.getElementById("tour");
if (tour) {
  const root = document.documentElement;
  const COL = [["ecume", "Écume", "#f4f6f6", "#9cc7ea"], ["encre", "Encre", "#1b2440", "#ffd1c4"], ["corail", "Corail", "#f0563c", "#bfe6dc"]];
  const T = [["Le soleil, l'eau, un t-shirt.", "Descendez pour en faire le tour.", 1], ["Coupé droit, il tombe bien.", "Des épaules nettes et un coton lourd qui ne colle pas à la peau."], ["Le dos aussi compte.", "Le même horizon derrière, parce qu'on vous voit surtout partir."], ["Choisissez votre mer.", "Trois couleurs, cinq tailles, 39 €.", 1]];
  const says = document.getElementById("dits"), dots = document.getElementById("nuancier"), word = document.getElementById("fond");
  const canvas = document.getElementById("tee");
  let tee = null, photo = null;
  const plain = () => { photo = el("img", { id: "tee", class: "fixe", alt: "T-shirt Horizon", src: `img/tee-${COL[Math.max(0, now)][0]}.webp`, width: 800, height: 960 }); canvas.replaceWith(photo); };
  says.append(...T.map(([a, b, buy], i) => el("div", {}, el(i ? "h2" : "h1", {}, a), el("p", {}, b), buy ? el("a", { class: "k-btn", href: i ? "#/p/tee-horizon" : "boutique.html" }, i ? "Prendre le mien" : "Voir la boutique") : "")));
  let picked = false, now = -1;
  const color = (i) => {
    if (i === now) return;
    now = i;
    tee?.color(i);
    if (photo) photo.src = `img/tee-${COL[i][0]}.webp`;
    root.style.setProperty("--mer", COL[i][3]);
    [...dots.children].forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
  };
  dots.append(...COL.map((c, i) => el("button", { type: "button", style: { "--c": c[2] }, "aria-label": c[1], "aria-pressed": "false", onclick: () => { picked = true; color(i); } })));
  color(0);
  let ease = 0;
  Tissu(canvas, { mesh: "tissu.bin", reduce, start: -0.3, colors: COL.map((c) => ({ hex: c[2], print: `img/motif-${c[0]}.webp` })) }).then((t) => { if (!t) return plain(); tee = t; canvas.classList.add("pret"); tee.color(now); }).catch(plain);
  const run = () => {
    requestAnimationFrame(run);
    const p = Math.max(0, Math.min(1, (scrollY - tour.offsetTop) / (tour.offsetHeight - innerHeight)));
    ease += (p - ease) * (reduce ? 1 : 0.12);
    if (tee) tee.scroll = ease * Math.PI * 2 - 0.3;
    word.style.setProperty("--x", `${(0.5 - ease) * 40}vw`);
    const s = Math.min(3, Math.floor(p * 3.99));
    [...says.children].forEach((n, i) => n.classList.toggle("on", i === s));
    if (!picked) color(p > 0.86 ? 2 : p > 0.42 ? 1 : 0);
    document.body.classList.toggle("passe", scrollY > tour.offsetTop + tour.offsetHeight - 60);
  };
  run();
}

const m = document.getElementById("mesure");
if (m) {
  const h = document.getElementById("h"), p = document.getElementById("p");
  const draw = () => {
    const cm = +h.value, kg = +p.value;
    document.getElementById("o-h").textContent = cm + " cm";
    document.getElementById("o-p").textContent = kg + " kg";
    const score = (cm - 150) / 13 + (kg - 45) / 15 + Number(new FormData(m).get("f")) * 1.3;
    const i = Math.max(0, Math.min(4, Math.round(score / 2)));
    document.getElementById("verdict").replaceChildren(el("b", {}, TAILLES[i]), "C'est votre taille.");
    document.getElementById("v-img").style.setProperty("--k", 0.82 + i * 0.07);
  };
  m.addEventListener("input", draw);
  draw();
  document.getElementById("mesures").append(...TAILLES.map((t, i) => el("tr", {}, el("th", { scope: "row" }, t), el("td", {}, `${49 + i * 3} cm`), el("td", {}, `${69 + i * 2} cm`))));
}
