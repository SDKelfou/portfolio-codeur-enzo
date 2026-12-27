const { init, page, el, euro, reduce } = Boutique;
page({
  id: "calanque", name: "Calanque", mark: "favicon.svg",
  nav: [["index.html", "Les piscines"], ["estimer.html", "Combien ça coûte"], ["entretien.html", "Mon eau"], ["boutique.html", "Boutique"]],
  foot: "Construction et entretien de piscines, à Valmont.", infos: ["Du lundi au samedi", "04 65 71 55 20", "Visite et plan offerts"],
});
const more = { "Livraison": "Offerte à Valmont, sinon trois à cinq jours.", "Retour": "Trente jours, même si vous l'avez déjà mis à l'eau." };
const P = (id, n, s, c, p, d, tag, opt) => ({ id, n, s, c, p, d, tag, opt, more, img: `img/${id}.webp` });
const products = [
  P("bouee", "Grande bouée", "1 mètre de large", "jouer", 24, "Elle porte un adulte et un livre, dans cet ordre.", "L'été en rond"),
  P("ballon", "Ballon de plage", "40 cm", "jouer", 9, "Léger, il finit toujours chez le voisin."),
  P("canard", "Canard flotteur", "Garde le chlore au sec", "eau", 16, "On glisse une pastille dedans, il fait le tour du bassin et surveille.", "Utile et beau"),
  P("robot", "Robot nettoyeur", "Fond et parois, 2 heures", "eau", 690, "Vous le posez, il descend, il travaille. Vous restez sur le transat."),
  P("transat", "Transat Midi", "Toile jaune, dossier réglable", "autour", 189, "Cinq positions, dont une pour ne rien faire du tout.", "", { Vendu: ["À l'unité", "Par deux"] }),
  P("echelle", "Échelle inox", "Trois marches larges", "autour", 245, "Des marches antidérapantes, douces sous les pieds."),
  { ...P("hiver", "Mise en hivernage", "Une visite en octobre", "service", 180, "On nettoie, on protège, on couvre. Vous n'y pensez plus jusqu'au printemps."), img: "img/robot.webp" },
  { ...P("reveil", "Réveil de printemps", "Une visite en avril", "service", 160, "L'eau redevient claire en trois jours, juste avant les beaux jours."), img: "img/bouee.webp" },
];
products.find((p) => p.id === "transat").plus = { "Par deux": 160 };
init({ id: "calanque", products, cats: { jouer: "Pour jouer", eau: "Pour l'eau", autour: "Autour du bassin", service: "On s'en occupe" }, ship: { free: 80, fee: 7, pickup: "Retrait gratuit au dépôt" }, trust: "Conseil d'un piscinier" });

const pool = document.getElementById("bassin");
if (pool) {
  const water = Eau(document.getElementById("eau"), pool), out = [];
  [["bouee", 24, 0.62, 0.26], ["canard", 15, 0.86, 0.56], ["ballon", 14, 0.4, 0.14]].forEach(([k, w, x, y], i) => {
    const n = el("img", { class: "flotte", src: `img/nu/${k}.webp`, alt: "", width: 800, height: 800, draggable: "false", style: { "--w": w + "vw" } });
    pool.append(n);
    const o = { n, x, y, vx: 0, vy: 0, a: 0, va: 0, s: i * 2.1, held: null };
    n.addEventListener("pointerdown", (e) => { o.held = [e.clientX, e.clientY]; n.setPointerCapture(e.pointerId); water.drop(e.clientX, e.clientY, 0.9); });
    n.addEventListener("pointermove", (e) => { if (!o.held) return; o.vx = (e.clientX - o.held[0]) / pool.clientWidth; o.vy = (e.clientY - o.held[1]) / pool.clientHeight; o.x += o.vx; o.y += o.vy; o.va = o.vx * 60; o.held = [e.clientX, e.clientY]; });
    ["pointerup", "pointercancel"].forEach((t) => n.addEventListener(t, () => (o.held = null)));
    out.push(o);
  });
  let mx = -1, my = -1, pull = 0;
  pool.addEventListener("pointermove", (e) => { const r = pool.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; pull = 1; });
  const run = (t) => {
    requestAnimationFrame(run);
    if (document.hidden || scrollY > innerHeight) return;
    water.depth = Math.min(0.85, scrollY / innerHeight);
    const asp = pool.clientWidth / pool.clientHeight;
    out.forEach((o, i) => {
      if (!o.held && !reduce) {
        const dx = (o.x - mx) * asp, dy = o.y - my, d = Math.hypot(dx, dy);
        if (pull && d < 0.24 && d > 0.001) { o.vx += (dx / d) * 0.0004; o.vy += (dy / d) * 0.0004; o.va += dx * 0.12; }
        o.vx += Math.sin(t / 2900 + o.s) * 0.0000042;
        o.vy += Math.cos(t / 2300 + o.s) * 0.0000042;
        out.forEach((q, k) => { if (k === i) return; const ex = (o.x - q.x) * asp, ey = o.y - q.y, e = Math.hypot(ex, ey) || 1; if (e < 0.36) { o.vx += (ex / e) * 0.00025; o.vy += (ey / e) * 0.00025; } });
        o.x += o.vx; o.y += o.vy; o.vx *= 0.985; o.vy *= 0.985; o.a += o.va * 0.1; o.va *= 0.97;
        if (o.x < 0.08) { o.x = 0.08; o.vx = Math.abs(o.vx) * 0.6; }
        if (o.x > 0.92) { o.x = 0.92; o.vx = -Math.abs(o.vx) * 0.6; }
        if (o.y < 0.12) { o.y = 0.12; o.vy = Math.abs(o.vy) * 0.6; }
        if (o.y > 0.84) { o.y = 0.84; o.vy = -Math.abs(o.vy) * 0.6; }
        if (Math.hypot(o.vx, o.vy) > 0.0022 && Math.random() < 0.06) { const r = o.n.getBoundingClientRect(); water.drop(r.left + r.width / 2, r.top + r.height * 0.6, 0.5); }
      }
      const w = o.n.offsetWidth, bob = reduce ? 0 : Math.sin(t / 700 + o.s);
      o.n.style.transform = `translate(${o.x * pool.clientWidth - w / 2}px,${o.y * pool.clientHeight - w / 2 + bob * 5}px) rotate(${o.a + bob * 2.5}deg)`;
    });
  };
  requestAnimationFrame(run);

  const dig = document.getElementById("creuse"), four = document.getElementById("quatre");
  const E = [["On vient voir", "On mesure, on dessine, on vous donne le plan. C'est offert."], ["On creuse", "Avec nos pelles. La terre repart le jour même."], ["On construit", "Béton, étanchéité, filtration. Garantie dix ans."], ["Vous plongez", "On remplit, on règle l'eau et on vous montre tout."]];
  const step = (i) => {
    [...four.children].forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    const S = { "--g": i ? "#8a5a33" : "#fff", "--t": i ? "78%" : "0%", "--b": i > 1 ? "0%" : "-120%", "--e": i > 2 ? "62%" : "0%", "--c": i > 2 ? "0px" : "-380px" };
    Object.entries(S).forEach(([k, v]) => dig.style.setProperty(k, v));
  };
  four.append(...E.map(([a, b], i) => el("button", { type: "button", onclick: () => { clearInterval(auto); step(i); } }, el("b", {}, a), b)));
  let at = 0, auto = 0;
  step(0);
  new IntersectionObserver(([e], io) => { if (!e.isIntersecting) return; io.disconnect(); auto = setInterval(() => { step(++at); if (at === 3) clearInterval(auto); }, reduce ? 10 : 1300); }, { threshold: 0.5 }).observe(dig);
}

const sim = document.getElementById("sim");
if (sim) {
  const rr = (x, y, w2, h2, r) => `M${x + r} ${y}H${x + w2 - r}Q${x + w2} ${y} ${x + w2} ${y + r}V${y + h2 - r}Q${x + w2} ${y + h2} ${x + w2 - r} ${y + h2}H${x + r}Q${x} ${y + h2} ${x} ${y + h2 - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
  const kidney = (x, y, w2, h2) => {
    const k = (a, b) => `${(x + a * w2).toFixed(1)} ${(y + b * h2).toFixed(1)}`;
    return `M${k(0.12, 0.1)}C${k(0.35, -0.05)} ${k(0.55, 0.28)} ${k(0.75, 0.08)}C${k(0.95, -0.08)} ${k(1.06, 0.55)} ${k(0.9, 0.85)}C${k(0.76, 1.08)} ${k(0.3, 1.05)} ${k(0.1, 0.9)}C${k(-0.06, 0.76)} ${k(-0.06, 0.22)} ${k(0.12, 0.1)}Z`;
  };
  const RATE = { rect: 1100, couloir: 1250, libre: 1450 }, $ = (i) => document.getElementById(i);
  const size = (n) => String(n).replace(".", ",") + " m";
  const draw = () => {
    const f = new FormData(sim), shape = f.get("forme"), opts = f.getAll("opt").map(Number);
    if (shape === "couloir") { if (+$("lon").value < 10) $("lon").value = 10; if (+$("lar").value > 3) $("lar").value = 2.5; }
    const L = +$("lon").value, W = +$("lar").value, s = 38, w = L * s, h = W * s, x = 320 - w / 2, y = 200 - h / 2;
    const d = shape === "libre" ? kidney(x, y, w, h) : rr(x, y, w, h, shape === "couloir" ? 6 : 16);
    ["p-eau", "p-bord", "p-plage"].forEach((i) => $(i).setAttribute("d", d));
    $("p-plage").style.display = opts.includes(5200) ? "" : "none";
    $("p-lampe").style.display = opts.includes(900) ? "" : "none";
    $("p-lampe").setAttribute("cx", 320);
    $("o-lon").textContent = size(L);
    $("o-lar").textContent = size(W);
    const base = 9000 + L * W * RATE[shape], extra = opts.reduce((a, b) => a + b, 0), r = (n) => Math.round(n / 500) * 500;
    $("prix").textContent = `${euro(r(base * 0.92 + extra))} à ${euro(r(base * 1.12 + extra))}`;
    $("detail").textContent = `Tout compris, posée. ${Math.round(L * W * 1.45)} m³ d'eau et ${6 + Math.round((L * W) / 12)} semaines de chantier environ.`;
  };
  sim.addEventListener("input", draw);
  $("demande").addEventListener("click", (e) => { e.currentTarget.textContent = "Demande prête"; $("detail").textContent = "Démonstration : rien n'est envoyé. Sur un site en service, un piscinier vous rappelle."; });
  draw();
}

const care = document.getElementById("symptomes");
if (care) {
  const C = [["Elle est claire", "#39c3da", "#06384a", "Bravo, ne changez rien.", "Un coup d'épuisette par jour et un contrôle par semaine suffisent."], ["Elle est verte", "#6f9f2c", "#ffffff", "Ce sont des algues.", "Brossez les parois, faites un traitement choc le soir et laissez la filtration tourner toute la nuit."], ["Elle est trouble", "#a9cfd0", "#06384a", "Le filtre fatigue.", "Nettoyez-le, puis faites tourner la pompe vingt-quatre heures sans vous baigner."], ["Elle pique les yeux", "#5fd0c4", "#06384a", "L'eau est mal équilibrée.", "Mesurez le pH. Il doit rester entre 7,2 et 7,6. On vous prête un testeur."], ["Le niveau baisse", "#2ba6cf", "#ffffff", "Évaporation ou fuite ?", "Posez un seau plein sur une marche. Si le bassin baisse plus vite que le seau, appelez-nous."]];
  const glass = document.getElementById("verre"), say = document.getElementById("conseil");
  const show = (i) => {
    [...care.children].forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
    glass.style.setProperty("--eau", C[i][1]);
    glass.style.setProperty("--mot", C[i][2]);
    say.replaceChildren(el("h2", {}, C[i][3]), C[i][4]);
  };
  care.append(...C.map(([n], i) => el("button", { type: "button", onclick: () => show(i) }, n)));
  show(0);
}
