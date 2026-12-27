const { init, spin, page, el, reduce, euro } = Boutique;
page({
  id: "bullo", name: "Bullo", nav: [["index.html", "Les saveurs"], ["boutique.html", "Boutique"], ["pack.html", "Composer un pack"], ["recette.html", "La recette"]],
  foot: "Huit sodas aux fruits pressés, mis en canette à Valmont.", infos: ["Usine ouverte le samedi, de 10 h à 17 h", "04 65 71 30 18", "Livraison partout en France"],
});
const G = [
  ["peche", "Pêche", "romarin", "#ff8a5c", "#0fa9b4", "#06262a", "Pêche blanche bien mûre, brin de romarin. Rond, puis frais."],
  ["yuzu", "Yuzu", "gingembre", "#ffd21f", "#3148e8", "#ffffff", "Le plus vif de la bande : agrume japonais et gingembre râpé."],
  ["cerise", "Cerise", "hibiscus", "#e0203f", "#ffa9c6", "#3d0514", "Cerise noire et fleur d'hibiscus. Acidulé, couleur rubis."],
  ["menthe", "Menthe", "citron vert", "#33c48c", "#ff7d5a", "#3a0f04", "Menthe fraîche froissée, citron vert pressé. L'été en une gorgée."],
  ["myrtille", "Myrtille", "lavande", "#5a4bdc", "#ffc531", "#241a52", "Myrtille sauvage, une pointe de lavande. Doux et parfumé."],
  ["cola", "Cola", "vanille", "#6b3a2e", "#ff9a3d", "#2b1009", "Noix de cola, vanille, écorce d'orange. Le classique, refait."],
  ["pamplemousse", "Pomelo", "thym", "#ff6b81", "#46c9a0", "#04291d", "Pamplemousse rose, thym citron. Juste ce qu'il faut d'amer."],
  ["gingembre", "Gingembre", "miel", "#f09a2e", "#5b35d6", "#ffffff", "Gingembre qui pique, miel qui console."],
];
const TITLES = { pamplemousse: "Pamplemousse" };
const products = G.map(([id, n, w, c, bg, , d]) => ({
  id, n: `${TITLES[id] || n} ${w}`, s: "Canettes de 33 cl", c: ["yuzu", "menthe", "pamplemousse"].includes(id) ? "agrumes" : ["cola", "gingembre"].includes(id) ? "epices" : "fruits",
  p: 12, img: `img/${id}.webp`, d, opt: { "Taille du pack": ["6 canettes", "12 canettes", "24 canettes"] }, plus: { "12 canettes": 10, "24 canettes": 28 },
  more: { "Ce qu'il y a dedans": "Eau gazeuse, fruit pressé, sucre de canne, plantes infusées.", "Comment la servir": "Très fraîche, entre 4 et 6 degrés. Avec un grand glaçon et un zeste." },
}));
const pack = (id, n, s, p, img, d, tag) => products.push({ id, n, s, c: "packs", p, img: `img/${img}.webp`, d, tag, more: { "Dans la caisse": s } });
pack("decouverte", "Pack découverte", "8 canettes, une de chaque", 17, "decouverte", "Les huit saveurs dans une seule caisse. Le bon début quand on ne sait pas laquelle choisir.", "Pour goûter");
pack("trio-agrumes", "Trio agrumes", "6 canettes : yuzu, pamplemousse, menthe", 13, "agrumes", "Les trois plus fraîches. À garder au frigo pour les jours de canicule.");
pack("trio-verger", "Trio verger", "6 canettes : pêche, cerise, myrtille", 13, "fruits", "Les trois plus gourmandes, préférées des enfants.");
pack("trio-piquant", "Trio piquant", "6 canettes : cola, gingembre, yuzu", 13, "peps", "Du caractère, à marier avec un burger ou une pizza.");
pack("fete", "Caisse de fête", "24 canettes, les huit saveurs", 42, "fete", "De quoi tenir une soirée entière. Trois canettes de chaque saveur.", "Livraison offerte");
pack("abonnement", "Le frigo plein", "24 canettes chaque mois", 38, "decouverte", "Une caisse par mois, vous changez les saveurs ou vous arrêtez quand vous voulez.");
products.unshift(...products.splice(8, 1));
products.push({ id: "sur-mesure", n: "Pack sur mesure", s: "12 canettes de votre choix", c: "packs", p: 24, img: "img/fete.webp", d: "Votre caisse, composée canette par canette.", opt: null });

const shop = init({
  id: "bullo", products, cats: { packs: "Packs", agrumes: "Agrumes", fruits: "Fruits", epices: "Épices" },
  ship: { free: 40, fee: 5.9, pickup: "Retrait à l'usine de Valmont" }, trust: "Canettes recyclables à l'infini",
});

const nom = (g) => `${TITLES[g[0]] || g[1]} ${g[2]}`;
document.addEventListener("click", (e) => e.target.closest("[data-ouvre]") && setTimeout(shop.openCart, 250));

const voyage = document.getElementById("voyage");
if (voyage) {
  const root = document.documentElement;
  const frames = (id) => Array.from({ length: 36 }, (_, i) => `spin/${id}-${String(i).padStart(2, "0")}.webp`);
  const can = spin(document.getElementById("spin"), frames("peche"), { sens: 0.9 });
  const holder = document.getElementById("can"), giant = document.getElementById("geant"), words = document.getElementById("mots"), dots = document.getElementById("gouts");
  words.append(...G.map((g, i) => el("div", { class: "mot" + (i % 2 ? " d" : "") }, el(i ? "h2" : "h1", {}, i ? nom(g) : "Le soda qui a le goût du fruit."), el("p", {}, i ? g[6] : "Huit saveurs, du fruit pressé, beaucoup de bulles. Descendez pour les goûter des yeux."), el("button", { type: "button", class: "k-btn", "data-add": g[0], "data-opt": "6 canettes", "data-ouvre": true }, `6 canettes, ${euro(12)}`))));
  const reach = () => voyage.offsetHeight - innerHeight;
  dots.append(...G.map((g, i) => el("button", { type: "button", style: { "--c": g[3] }, "aria-label": nom(g), "aria-pressed": "false", onclick: () => scrollTo({ top: voyage.offsetTop + (reach() * i) / 7, behavior: reduce ? "auto" : "smooth" }) })));
  let now = -1, drag = 0;
  const choose = (i) => {
    if (i === now) return;
    const first = now < 0;
    now = i;
    const g = G[i];
    root.style.setProperty("--bg", g[4]);
    root.style.setProperty("--ink", g[5]);
    root.style.setProperty("--ink2", g[5]);
    document.querySelector('meta[name="theme-color"]').content = g[4];
    giant.textContent = g[1];
    can.set(frames(g[0]));
    if (G[i + 1]) can.warm(frames(G[i + 1][0]));
    [...dots.children].forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    [...words.children].forEach((b, k) => b.classList.toggle("on", k === i));
    if (!first && !reduce) {
      giant.classList.remove("go");
      void giant.offsetWidth;
      giant.classList.add("go");
    }
  };
  let shown = 0;
  const run = () => {
    requestAnimationFrame(run);
    const p = Math.max(0, Math.min(7, ((scrollY - voyage.offsetTop) / reach()) * 7));
    shown += (p - shown) * (reduce ? 1 : 0.14);
    choose(Math.round(p));
    document.body.classList.toggle("passe", scrollY > voyage.offsetTop + voyage.offsetHeight - 60);
    const small = innerWidth < 900, side = Math.cos(shown * Math.PI);
    const near = Math.abs(shown - Math.round(shown)) * 2;
    can.scroll = shown * 36;
    holder.style.transform = `translate(${side * (small ? 5 : 13)}vw,${near * near * -5}svh) rotate(${side * 9}deg) scale(${1 - near * 0.13})`;
  };
  run();
}

if (document.getElementById("caisse")) {
  const box = [];
  const list = document.getElementById("caisse"), left = document.getElementById("reste"), addPack = document.getElementById("ajout-pack");
  const drawBox = (fresh = -1) => {
    list.replaceChildren(...Array.from({ length: 12 }, (_, i) => {
      const g = box[i];
      if (!g) return el("li");
      const b = el("button", { type: "button", "aria-label": `Enlever ${g[1]}`, onclick: () => { box.splice(i, 1); drawBox(); } }, el("img", { src: `img/${g[0]}.webp`, alt: "" }));
      if (fresh < 0 || i < fresh) b.style.animation = "none";
      return el("li", {}, b);
    }));
    const r = 12 - box.length;
    left.textContent = r ? `Encore ${r} canette${r > 1 ? "s" : ""}` : "Votre caisse est pleine.";
    addPack.disabled = !!r;
    addPack.textContent = `Ajouter ma caisse, ${euro(24)}`;
  };
  const put = (g) => {
    if (box.length > 11) return;
    box.push(g);
    drawBox(box.length - 1);
  };
  document.getElementById("pioche").append(...G.map((g) => el("button", { type: "button", onclick: () => put(g) }, el("img", { src: `img/${g[0]}.webp`, alt: "", loading: "lazy", width: 800, height: 800 }), `${TITLES[g[0]] || g[1]} ${g[2]}`)));
  document.getElementById("hasard").addEventListener("click", () => {
    const from = box.length;
    while (box.length < 12) box.push(G[Math.floor(Math.random() * 8)]);
    drawBox(from);
  });
  addPack.addEventListener("click", () => {
    const n = {};
    box.forEach((g) => (n[g[1]] = (n[g[1]] || 0) + 1));
    shop.add("sur-mesure", Object.entries(n).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(", "));
    box.length = 0;
    drawBox();
    shop.openCart();
  });
  ["peche", "yuzu", "menthe", "cerise"].forEach((i) => box.push(G.find((g) => g[0] === i)));
  drawBox();
}

if (!reduce && document.getElementById("bulles")) {
  const cv = document.getElementById("bulles"), g = cv.getContext("2d");
  let W, H, on = true;
  const fit = () => { W = cv.width = cv.clientWidth; H = cv.height = cv.clientHeight; };
  new ResizeObserver(fit).observe(cv);
  new IntersectionObserver(([e]) => (on = e.isIntersecting)).observe(cv);
  const B = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), r: 2 + Math.random() ** 3 * 20, v: 0.04 + Math.random() * 0.1, p: Math.random() * 6 }));
  let last = 0;
  const draw = (t) => {
    requestAnimationFrame(draw);
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    if (!on || document.hidden) return;
    g.clearRect(0, 0, W, H);
    B.forEach((b) => {
      b.y -= b.v * dt * (1 + b.r / 14);
      if (b.y < -0.05) { b.y = 1.05; b.x = Math.random(); }
      const x = b.x * W + Math.sin(t / 900 + b.p) * 8, y = b.y * H;
      g.beginPath();
      g.arc(x, y, b.r, 0, 7);
      g.fillStyle = "rgb(255 255 255/.2)";
      g.fill();
      g.beginPath();
      g.arc(x - b.r * 0.35, y - b.r * 0.35, b.r * 0.22, 0, 7);
      g.fillStyle = "rgb(255 255 255/.85)";
      g.fill();
    });
  };
  requestAnimationFrame(draw);
}
