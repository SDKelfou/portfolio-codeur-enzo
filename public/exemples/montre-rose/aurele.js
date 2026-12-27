const { init, spin, page, el, euro, reduce } = Boutique;
page({
  id: "montre-rose", name: "Aurèle", bagName: "Ma sélection",
  nav: [["index.html", "La montre"], ["composer.html", "Composer"], ["boutique.html", "Collection"], ["fabrication.html", "Fabrication"], ["rendez-vous.html", "Rendez-vous"]],
  foot: "Horlogerie mécanique, assemblée à la main à Valmont.", infos: ["Atelier sur rendez-vous", "04 65 71 88 40", "Révision offerte à cinq ans"],
});
const BOITE = { rose: ["Or rose", "#e0a184", 0], acier: ["Acier", "#d2d5da", -3400], noir: ["Acier noirci", "#2b2c31", -2900] };
const CADRAN = { encre: ["Bleu nuit", "#131a30"], emeraude: ["Émeraude", "#0b5a44"], saumon: ["Saumon", "#e39a80"], nacre: ["Nacre", "#eceff3"] };
const BRACELET = { noir: ["Cuir noir", "#1b1b1e"], bordeaux: ["Bordeaux", "#5d1626"], ardoise: ["Ardoise", "#4b5868"], cognac: ["Cognac", "#9a5628"] };
const BASE = 7900;
const M = (b, c) => `img/montre-${b}-${c}.webp`;
const more = { "La montre": "Boîte de 39 mm, 8,4 mm d'épaisseur. Verre saphir. Étanche à 50 mètres.", "Le mouvement": "Remontage automatique, 72 heures d'autonomie, fond transparent.", "Le délai": "Fabriquée à la commande, prête en douze semaines." };
const montre = (b, c, s, name, d, tag) => ({ id: `${name.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "")}`, n: name, s: `${BOITE[b][0]}, cadran ${CADRAN[c][0].toLowerCase()}`, c: b === "rose" ? "or" : "acier", p: BASE + BOITE[b][2], img: M(b, c), imgs: [M(b, c)], d, tag, more, opt: { Bracelet: Object.values(BRACELET).map((x) => x[0]) } });
const products = [
  montre("rose", "encre", "noir", "Minuit", "La toute première Aurèle. L'or rose et le bleu nuit, rien de plus.", "La signature"),
  montre("rose", "emeraude", "cognac", "Forêt", "Un vert profond qui ne se révèle qu'à la lumière."),
  montre("rose", "saumon", "bordeaux", "Aurore", "Ton sur ton, comme une peau au soleil du matin."),
  montre("rose", "nacre", "cognac", "Pétale", "La plus claire, la plus lisible, la plus discrète."),
  montre("acier", "encre", "ardoise", "Rade", "L'acier brossé et un cadran couleur de mer la nuit."),
  montre("acier", "emeraude", "noir", "Serre", "Le vert émeraude, version tous les jours."),
  montre("acier", "saumon", "noir", "Argile", "Un cadran chaud dans une boîte froide."),
  montre("acier", "nacre", "ardoise", "Givre", "Blanc sur acier : la plus lumineuse au poignet."),
  montre("noir", "encre", "noir", "Éclipse", "Presque invisible, jusqu'à ce que l'on s'approche."),
  montre("noir", "emeraude", "noir", "Sous-bois", "Noir et vert, pour les amateurs d'ombre."),
  montre("noir", "saumon", "cognac", "Braise", "Le cadran semble allumé de l'intérieur."),
  montre("noir", "nacre", "noir", "Quartier", "Le plus fort contraste de la collection."),
  ...Object.entries(BRACELET).map(([k, v]) => ({ id: "bracelet-" + k, n: `Bracelet ${v[0].toLowerCase()}`, s: "Cuir grainé, cousu main", c: "bracelets", p: 190, img: `img/bracelet-${k}.webp`, d: "Il se change sans outil, en quelques secondes.", more: { "Entretien": "Un chiffon doux suffit. Évitez l'eau et le parfum." } })),
  { id: "sur-mesure", n: "Aurèle composée", s: "Boîte, cadran et bracelet choisis par vous", c: "or", p: BASE, img: M("rose", "encre"), d: "La montre que vous avez composée.", plus: { Acier: -3400, "Acier noirci": -2900 }, more },
];
const shop = init({ id: "montre-rose", products, cats: { or: "Or rose", acier: "Acier", bracelets: "Bracelets" }, ship: { free: 150, fee: 12, pickup: "Remise en main propre à l'atelier" }, trust: "Gravure offerte", words: { add: "Ajouter à ma sélection", cart: "Ma sélection" } });

const film = document.getElementById("film");
if (film) {
  const box = film.closest(".film"), range = document.getElementById("demonte"), legs = document.getElementById("legs");
  const small = innerWidth < 821;
  const step = small ? 2 : 1;
  const frames = Array.from({ length: Math.ceil(84 / step) }, (_, i) => `ecl/${String(Math.min(83, i * step)).padStart(2, "0")}.webp`);
  const TXT = [
    [0.3, 12, "Le verre saphir", "Seul un diamant peut le rayer."],
    [0.38, 20, "La lunette", "L'anneau d'or qui serre le verre."],
    [0.46, 30, "Trois aiguilles", "Taillées, puis polies une par une."],
    [0.54, 40, "La boîte", "Tout le reste vient se loger ici."],
    [0.62, 50, "Les rouages", "Ils partagent l'énergie en heures, minutes et secondes."],
    [0.7, 58, "Le balancier", "Le cœur. Il bat huit fois par seconde."],
    [0.78, 70, "Les ponts", "Ils tiennent les rouages. Chaque rubis évite l'usure."],
    [0.86, 80, "Le rotor", "Il remonte la montre quand vous bougez le bras."],
  ];
  legs.append(...TXT.map(([, y, a, b]) => el("div", { style: { "--y": y + "%" } }, el("b", {}, a), el("span", {}, b))));
  const player = spin(film, frames, { clamp: true, drag: false });
  const reach = () => box.offsetHeight - innerHeight;
  range.addEventListener("input", () => scrollTo({ top: box.offsetTop + (range.value / 1000) * reach(), behavior: "auto" }));
  const run = () => {
    requestAnimationFrame(run);
    const p = Math.max(0, Math.min(1, (scrollY - box.offsetTop) / reach()));
    const t = Math.min(1, p / 0.9);
    player.to = t * (frames.length - 1);
    if (document.activeElement !== range) range.value = p * 1000;
    let last = -1;
    TXT.forEach(([a], i) => p >= a && (last = i));
    [...legs.children].forEach((n, i) => n.classList.toggle("on", small ? i === last : i <= last));
  };
  run();
}

const PIECES = [
  ["balancier", "Le balancier et son spiral", "Il oscille d'un côté, puis de l'autre, sans jamais s'arrêter. Le ressort bleu, plus fin qu'un cheveu, le ramène à chaque fois. C'est lui qui donne l'heure."],
  ["rouage", "Le rouage", "Trois roues qui s'entraînent. La grande fait un tour par heure, la petite un tour par minute."],
  ["barillet", "Le barillet", "Une boîte ronde avec un long ressort enroulé. Il se détend lentement et fait avancer la montre pendant trois jours."],
  ["echappement", "La roue d'échappement", "Elle laisse passer l'énergie dent par dent. Le tic-tac vient de là."],
  ["ponts", "Les ponts", "Ils tiennent les rouages en place. Les rubis servent de paliers et les vis sont bleuies à la flamme."],
  ["platine", "La platine", "Le socle du mouvement. Son décor en petites écailles est fait à la main, un cercle après l'autre."],
  ["rotor", "Le rotor", "Une demi-lune en or qui tourne avec vos gestes. Grâce à elle, pas de pile et rien à remonter."],
  ["cadran", "Le cadran", "Brossé en rayons à partir du centre. Douze index posés à la pince, un par un."],
  ["aiguilles", "Les aiguilles", "Deux facettes qui se renvoient la lumière. On les lit même dans la pénombre."],
  ["boite", "La boîte", "Taillée dans une seule barre de métal, puis polie pendant une journée entière."],
  ["couronne", "La couronne", "On la tire pour mettre à l'heure, on la tourne pour remonter."],
  ["lunette", "La lunette", "Elle encadre le verre et renvoie la lumière vers le cadran."],
  ["fond", "Le fond", "Ouvert et vitré, pour regarder le mouvement battre. Votre gravure fait le tour."],
  ["bracelet", "Le bracelet", "Du cuir grainé, cousu à la main, qui se patine avec vous."],
];
const mag = document.getElementById("loupe");
if (mag) {
  const say = document.getElementById("dit"), list = document.getElementById("noms");
  const take = (i) => {
    const [k, n, d] = PIECES[i];
    mag.replaceChildren(el("img", { src: `img/piece-${k}.webp`, alt: n, width: 800, height: 800, class: "go" }));
    say.replaceChildren(el("h3", {}, n), el("p", {}, d));
    [...list.children].forEach((l, k2) => l.firstChild.setAttribute("aria-pressed", String(k2 === i)));
  };
  list.append(...PIECES.map(([, n], i) => el("li", {}, el("button", { type: "button", "aria-pressed": "false", onclick: () => take(i) }, n))));
  take(0);
}

const steps = document.getElementById("etapes");
if (steps) {
  const S = [["boite", "On taille la boîte", "Tout commence par une barre de métal. Deux semaines de taille et de polissage pour obtenir une boîte sans un angle vif."], ["platine", "On décore ce que personne ne voit", "La platine sera cachée. On la décore quand même, parce que l'horloger, lui, la verra."], ["rouage", "On monte les rouages", "Chaque roue est posée à la pince, puis on vérifie qu'elle tourne d'un souffle."], ["ponts", "On ferme, vis après vis", "Les vis sont chauffées jusqu'à devenir bleues. Une seconde de trop et il faut recommencer."], ["balancier", "On lance le cœur", "Le balancier se met à battre. C'est le premier tic-tac, et tout l'atelier se tait pour l'écouter."], ["cadran", "On pose le visage", "Cadran, index, aiguilles, verre. La montre part ensuite au poignet de l'horloger pour une semaine de réglage."]];
  steps.append(...S.map(([k, a, b]) => el("article", {}, el("img", { src: `img/piece-${k}.webp`, alt: "", width: 800, height: 800, loading: "lazy" }), el("div", {}, el("h2", {}, a), el("p", {}, b)))));
}

const form = document.getElementById("choix");
if (form) {
  const now = { boite: "rose", cadran: "encre", bracelet: "noir" };
  const hold = document.getElementById("tenue"), cost = document.getElementById("prix");
  const s = el("img", { alt: "", width: 760, height: 1000 }), h = el("img", { alt: "", width: 760, height: 1000 });
  hold.append(s, h);
  const swap = (im, src, first) => {
    if (im.getAttribute("src") === src) return;
    im.src = src;
    if (first || reduce) return;
    im.classList.remove("go");
    void im.offsetWidth;
    im.classList.add("go");
  };
  const draw = (first) => {
    swap(s, `img/bracelet-${now.bracelet}.webp`, first);
    swap(h, `img/tete-${now.boite}-${now.cadran}.webp`, first);
    h.alt = `Aurèle, boîte ${BOITE[now.boite][0].toLowerCase()}, cadran ${CADRAN[now.cadran][0].toLowerCase()}, bracelet ${BRACELET[now.bracelet][0].toLowerCase()}`;
    cost.textContent = euro(BASE + BOITE[now.boite][2]);
  };
  const group = (key, name, set) => el("fieldset", { class: "teintes" }, el("legend", {}, name), Object.entries(set).map(([k, v]) => el("label", {}, el("input", { type: "radio", name: key, value: k, checked: now[key] === k, onchange: () => { now[key] = k; draw(); } }), el("i", { style: { "--c": v[1] } }), v[0])));
  form.append(group("boite", "La boîte", BOITE), group("cadran", "Le cadran", CADRAN), group("bracelet", "Le bracelet", BRACELET));
  draw(true);
  document.getElementById("ajout").addEventListener("click", () => {
    shop.add("sur-mesure", [BOITE[now.boite][0], CADRAN[now.cadran][0], BRACELET[now.bracelet][0]].join(", "));
    shop.openCart();
  });
}

const rdv = document.getElementById("rdv");
if (rdv) {
  const days = Array.from({ length: 9 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i + 1); return d; }).filter((d) => d.getDay() > 1).slice(0, 6);
  const pick = (name, list) => el("div", { class: "k-picks" }, list.map((t, i) => el("label", { class: "k-pick" }, el("input", { type: "radio", name, value: t, checked: !i }), el("span", {}, t))));
  const say = el("p", { role: "status" });
  rdv.append(
    el("fieldset", {}, el("legend", {}, "Quel jour ?"), pick("jour", days.map((d) => d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })))),
    el("fieldset", {}, el("legend", {}, "À quelle heure ?"), pick("heure", ["10 h", "11 h 30", "14 h", "15 h 30", "17 h", "18 h 30"])),
    el("label", { class: "k-field" }, "Votre prénom", el("input", { name: "prenom", required: true, autocomplete: "off" })),
    el("p", {}, ""),
    el("button", { class: "k-btn" }, "Réserver mon heure"), say
  );
  rdv.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = new FormData(rdv);
    say.textContent = `C'est noté, ${f.get("prenom")} : ${f.get("jour")} à ${f.get("heure")}. Démonstration : rien n'est envoyé.`;
  });
}
