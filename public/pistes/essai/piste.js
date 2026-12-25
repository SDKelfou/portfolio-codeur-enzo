(() => {
  const { $, $$, calme } = Base;
  const M = {
    cafe: { p: "/exemples/cafe-mistral/photos/terrasse.webp", t: "La terrasse est ouverte.", a: "Réserver une table", l: "Carte   Terrasse", c: "#3a1f4f", s: "#ffb27a", f: "Caprasimo", d: "Chez Marcel" },
    coiffure: { p: "/exemples/atelier-lune/photos/salon.webp", t: "Une heure rien que pour vous.", a: "Prendre rendez-vous", l: "Tarifs   L'équipe", c: "#131b42", s: "#f4dc92", f: "Bodoni", d: "Salon Inès" },
    boucherie: { p: "/exemples/boucherie-ferrand/photos/hero.webp", t: "Coupé devant vous.", a: "Préparer mon colis", l: "Viandes   Colis", c: "#5a0f14", s: "#ffc247", f: "Archivo", d: "Maison Roux" },
    primeur: { p: "/exemples/soleiade/photos/etal.webp", t: "Cueilli ce matin.", a: "Faire mon marché", l: "Marché   Paniers", c: "#1b4a2a", s: "#ffe05a", f: "Young", d: "Le Bon Panier" },
    sport: { p: "/exemples/escalade/photos/devers.webp", t: "Premier essai offert.", a: "Réserver un essai", l: "Cours   Prix", c: "#1148a0", s: "#ffd21f", f: "Archivo", d: "Studio Vertige" },
  };
  const nom = $("#nom"), ap = $("[data-apercu]");
  let k = "cafe";
  const peindre = (anime) => {
    const m = M[k], n = nom.value.trim() || m.d;
    nom.placeholder = m.d;
    $$("[data-nom]").forEach((e) => (e.textContent = n));
    $("[data-fin]").textContent = `Et si on ouvrait ${n} en ligne\u00a0?`;
    if (!anime) return;
    $$("[data-titre]").forEach((e) => (e.textContent = m.t));
    $$("[data-action]").forEach((e) => (e.textContent = m.a));
    $("[data-liens]").textContent = m.l;
    $$("[data-photo]").forEach((e) => (e.src = m.p));
    ap.style.setProperty("--c", m.c);
    ap.style.setProperty("--s", m.s);
    ap.style.setProperty("--f", m.f);
    ap.style.setProperty("--g", m.f === "Archivo" ? 800 : 400);
    if (!calme) $$(".mini", ap).forEach((e, i) => e.animate([{ clipPath: "circle(0 at 50% 100%)" }, { clipPath: "circle(150% at 50% 100%)" }], { duration: 750, delay: i * 90, fill: "backwards", easing: "cubic-bezier(.2,.8,.2,1)" }));
  };
  nom.addEventListener("input", () => peindre(false));
  $("[data-essai]").addEventListener("submit", (e) => e.preventDefault());
  $$("[data-metier]").forEach((b) =>
    b.addEventListener("click", () => {
      k = b.dataset.metier;
      $$("[data-metier]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      peindre(true);
    })
  );
  peindre(true);

  const s = $("[data-soleil]"), S = $$("[data-pos]");
  let t = 0;
  const lire = () => {
    t = 0;
    const petit = innerWidth < 901, m = innerHeight / 2;
    const V = S.map((e) => {
      const r = e.getBoundingClientRect();
      return { c: r.top + r.height / 2, h: r.height, p: (petit ? e.dataset.posM : e.dataset.pos).split(",").map(Number) };
    });
    let i = 0;
    while (i < V.length - 1 && V[i + 1].c - Math.max(0, V[i + 1].h - innerHeight) / 2 < m) i++;
    const a = V[i], b = V[Math.min(V.length - 1, i + 1)];
    const de = a.c + Math.max(0, a.h - innerHeight) / 2, vers = b.c - Math.max(0, b.h - innerHeight) / 2;
    let q = b === a ? 0 : Math.min(1, Math.max(0, (m - de) / (vers - de || 1)));
    q = q * q * (3 - 2 * q);
    document.body.classList.toggle("plein", i === V.length - 1 || (i === V.length - 2 && q > 0.8));
    const [x, y, z] = a.p.map((v, j) => v + (b.p[j] - v) * q);
    s.style.transform = `translate(${(x * innerWidth) / 100}px, ${(y * innerHeight) / 100}px) scale(${(z * innerWidth) / 100000})`;
  };
  addEventListener("scroll", () => (t ||= requestAnimationFrame(lire)), { passive: true });
  addEventListener("resize", lire);
  lire();
})();
