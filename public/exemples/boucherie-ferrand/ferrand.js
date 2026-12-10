(() => {
  const CUTS = {
    joue: ["Joue", "Fondante après trois heures de mijotage. Idéale en daube, au vin rouge.", "douce, longue", 19],
    collier: ["Collier", "Le morceau du pot-au-feu. Pas cher, plein de goût.", "douce, longue", 14],
    paleron: ["Paleron", "Le roi du bourguignon, avec son petit nerf qui fond.", "mijotée", 18],
    entrecote: ["Entrecôte", "Persillée, goûteuse. Poêle très chaude, 2 minutes par face, repos 5 minutes.", "vive", 34],
    "faux-filet": ["Faux-filet", "Plus maigre que l'entrecôte, tendre et régulier. Au grill.", "vive", 36],
    rumsteck: ["Rumsteck", "Tendre et maigre. En pavé ou en tartare, on le hache devant vous.", "vive", 32],
    queue: ["Queue", "Pour un bouillon qui a du caractère. Cuisson très longue.", "très longue", 12],
    poitrine: ["Poitrine", "Le morceau du bouilli, à cuire avec les légumes.", "douce, longue", 13],
    "plat-de-cote": ["Plat de côtes", "Gélatineux et savoureux : le pot-au-feu ne s'en passe pas.", "douce, longue", 13],
    bavette: ["Bavette", "Fibres longues, goût intense. Saisie à l'échalote, saignante.", "vive", 27],
    tende: ["Tende de tranche", "Les rôtis et les biftecks du quotidien. Maigre et tendre.", "vive ou rôtie", 25],
    jarret: ["Jarret", "Pour l'osso-buco et le pot-au-feu. Moelleux après mijotage.", "longue", 15],
    gite: ["Gîte", "Un rôti à cuire doucement, ou des steaks pour les petits budgets.", "rôtie", 21],
  };
  const card = document.getElementById("cut-card");
  const parts = document.querySelectorAll("[data-cut]");
  const show = (el) => {
    const c = CUTS[el.dataset.cut];
    parts.forEach((p) => p.classList.toggle("on", p === el));
    card.querySelector(".card-name").textContent = c[0];
    card.querySelector(".card-text").textContent = c[1];
    card.querySelector(".card-meta").innerHTML = `<span>Cuisson : ${c[2]}</span><b>${c[3]} €/kg</b>`;
    card.classList.remove("flash");
    void card.offsetWidth;
    card.classList.add("flash");
  };
  parts.forEach((p) => {
    p.setAttribute("role", "button");
    p.setAttribute("aria-label", CUTS[p.dataset.cut][0]);
    p.addEventListener("pointerenter", () => show(p));
    p.addEventListener("click", () => show(p));
    p.addEventListener("focus", () => show(p));
  });
  const slate = document.querySelector(".slate");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) slate.querySelectorAll(".outline").forEach((o) => (o.style.strokeDashoffset = "0"));
  else new IntersectionObserver((en, io) => { if (en[0].isIntersecting) { slate.classList.add("drawn"); io.disconnect(); } }, { threshold: 0.3 }).observe(slate);
  const first = document.querySelector('[data-cut="entrecote"]');
  if (first) first.classList.add("on");

  const ITEMS = [
    ["Entrecôte maturée", 34, "kg", 0.3, "≈ 1 pièce de 300 g"],
    ["Bourguignon (paleron)", 18, "kg", 0.5, "par 500 g"],
    ["Côtelettes d'agneau", 29, "kg", 0.25, "≈ 4 côtelettes"],
    ["Poulet fermier", 12, "pièce", 1, "label, ≈ 1,8 kg"],
    ["Saucisses de Toulouse", 16, "kg", 0.25, "≈ 3 saucisses"],
    ["Terrine de campagne", 22, "kg", 0.2, "tranche de 200 g"],
  ];
  const fmt = (n) => n.toFixed(2).replace(".", ",") + " €";
  const qty = ITEMS.map(() => 0);
  const list = document.getElementById("items");
  list.innerHTML = ITEMS.map((it, i) => `
    <li class="item" data-i="${i}">
      <h3>${it[0]}</h3><span class="price">${it[1]} €/${it[2]}</span>
      <span class="unit">${it[4]}</span>
      <div class="qty"><button type="button" data-d="-1" aria-label="Retirer ${it[0]}">−</button><output aria-live="polite">0</output><button type="button" data-d="1" aria-label="Ajouter ${it[0]}">+</button></div>
    </li>`).join("");
  const lines = document.getElementById("ticket-lines");
  const total = document.getElementById("total");
  const order = document.getElementById("order");
  const label = (i) => {
    const it = ITEMS[i];
    if (it[2] === "pièce") return `${qty[i]} pièce${qty[i] > 1 ? "s" : ""}`;
    const g = Math.round(qty[i] * it[3] * 1000);
    return g >= 1000 ? `${(g / 1000).toString().replace(".", ",")} kg` : `${g} g`;
  };
  const render = () => {
    let sum = 0;
    const rows = [];
    ITEMS.forEach((it, i) => {
      const li = list.children[i];
      li.querySelector("output").textContent = qty[i] ? label(i) : "0";
      li.classList.toggle("has", qty[i] > 0);
      if (!qty[i]) return;
      const p = it[1] * it[3] * qty[i];
      sum += p;
      rows.push(`<li><span>${it[0]} · ${label(i)}</span><span>${fmt(p)}</span></li>`);
    });
    lines.innerHTML = rows.join("") || '<li class="empty">Ajoutez un morceau pour commencer.</li>';
    total.textContent = fmt(sum);
    order.disabled = sum === 0;
  };
  list.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-d]");
    if (!b) return;
    const i = Number(b.closest(".item").dataset.i);
    qty[i] = Math.max(0, Math.min(20, qty[i] + Number(b.dataset.d)));
    render();
  });
  const day = document.getElementById("day");
  const names = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const opts = [];
  const d = new Date();
  for (let k = 1; opts.length < 4 && k < 10; k++) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + k);
    if (x.getDay() === 1) continue;
    opts.push(`<option>${k === 1 ? "Demain" : names[x.getDay()][0].toUpperCase() + names[x.getDay()].slice(1)} ${x.getDate()} · dès 9 h</option>`);
  }
  day.innerHTML = opts.join("");
  document.getElementById("box").addEventListener("submit", (e) => {
    e.preventDefault();
    document.getElementById("note").hidden = false;
    order.textContent = "Colis réservé ✓";
  });
  render();

  const spans = document.querySelectorAll("[data-stretch]");
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    spans.forEach((s) => s.style.setProperty("--s", "100%"));
    return;
  }
  let raf = 0;
  const upd = () => {
    raf = 0;
    const k = Math.min(1, scrollY / (innerHeight * 0.8));
    spans.forEach((s, i) => {
      const base = [70, 88, 70][i];
      const end = [96, 62, 96][i];
      s.style.setProperty("--s", `${base + (end - base) * k}%`);
    });
  };
  addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
  let t0 = performance.now();
  const intro = (t) => {
    const k = Math.min(1, (t - t0) / 1400);
    const e = 1 - Math.pow(1 - k, 3);
    spans.forEach((s, i) => s.style.setProperty("--s", `${125 - (125 - [70, 88, 70][i]) * e}%`));
    if (k < 1) requestAnimationFrame(intro);
  };
  requestAnimationFrame(intro);
})();
