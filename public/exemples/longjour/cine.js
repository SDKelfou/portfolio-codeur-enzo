/* La séquence cinéma : trois lieux en relief, traversés au défilement, reliés par un éclat de soleil. */
window.Cine = (C) => {
  const { Toile, FICHE } = window.Ciel;
  const { $, $$, borne, mel, pas, calme, souris } = C;
  const zone = $("#cine"), ecran = $(".c-ecran", zone), soleil = $(".c-soleil", zone), textes = $$(".c-plan", zone), bandes = $$(".c-bande", zone);
  const PLANS = [[1, 0, 0.8], [2, 0, 0.3], [6, 1, -0.9]], COUPES = [0.36, 0.67], BORDS = [0, ...COUPES, 1];
  const X = { p: 0, x: 0, y: 0, la: false, n: -1, gl: null, plans: [], charge: false };

  const branche = (n) => {
    const g = X.gl.gl, t = X.plans[n];
    if (!t || X.n === n) return !!t;
    t.forEach((x, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, x); });
    X.n = n;
    return true;
  };
  const charge = async () => {
    if (X.charge) return;
    X.charge = true;
    const g = X.gl = new Toile($("#c-gl"), FICHE, { max: innerWidth < 720 ? 1.4 : 1.6 });
    if (!g.ok) return;
    const u = ["tSol", "tNu", "tZ"].map((k) => g.unite(k));
    for (const [n, [img, nuit]] of PLANS.entries()) {
      const ims = await Promise.all([`vue-${img}`, nuit ? `nuit-${img}` : null, `relief-${img}`].map((k) => (k ? g.image(`img/${k}.webp`) : null)));
      X.n = -1;
      const jour = g.pose(u[0], ims[0]);
      X.plans[n] = [jour, ims[1] ? g.pose(u[1], ims[1]) : jour, g.pose(u[2], ims[2])];
      if (!n) g.c.classList.add("pret");
    }
  };
  if (calme) return { pas() {} };
  new IntersectionObserver((e) => { if (e[0].isIntersecting) charge().catch(() => null); }, { rootMargin: "120% 0px" }).observe(zone);
  new IntersectionObserver((e) => { X.la = e[0].isIntersecting; if (!X.la) document.body.classList.remove("au-cine"); }).observe(zone);

  return {
    pas(dt, t) {
      if (!X.la) return;
      const r = zone.getBoundingClientRect(), H = innerHeight;
      const but = borne(-r.top / (r.height - H)), entree = 1 - pas(0, 0.85, r.top / H);
      X.p = Math.abs(but - X.p) > 0.4 ? but : mel(X.p, but, 1 - Math.exp(-dt * 7));
      X.x = mel(X.x, souris.x, 1 - Math.exp(-dt * 3));
      X.y = mel(X.y, souris.y, 1 - Math.exp(-dt * 3));
      document.body.classList.toggle("au-cine", r.top < H * 0.4 && r.bottom > H * 0.9);
      const m = 1 - entree;
      ecran.style.clipPath = m > 0.002 ? `inset(${(m * 14).toFixed(2)}% ${(m * (innerWidth < 720 ? 18 : 36)).toFixed(2)}% round ${(m * 13).toFixed(2)}rem)` : "none";
      const p = X.p, n = p < COUPES[0] ? 0 : p < COUPES[1] ? 1 : 2, u = (p - BORDS[n]) / (BORDS[n + 1] - BORDS[n]);
      const f = Math.max(...COUPES.map((c) => 1 - pas(0, 0.075, Math.abs(p - c))));
      soleil.style.opacity = f.toFixed(3);
      soleil.style.transform = `translate3d(${((u < 0.5 ? u : u - 1) * 160).toFixed(1)}vw,0,0) scale(${(1 + f * 1.4).toFixed(3)})`;
      bandes.forEach((b) => (b.style.transform = `scaleY(${(entree * (1 - pas(0.965, 1, p))).toFixed(3)})`));
      textes.forEach((e, i) => {
        const v = i === n ? (i ? pas(0.2, 0.36, u) : pas(0.6, 1, entree)) * (i === 2 ? 1 : 1 - pas(0.68, 0.84, u)) : 0;
        e.style.opacity = v.toFixed(3);
        e.style.visibility = v < 0.01 ? "hidden" : "visible";
        e.style.transform = `translate3d(0,${((0.5 - u) * 90).toFixed(1)}px,0)`;
      });
      if (!X.gl?.ok || !branche(X.plans[n] ? n : 0)) return;
      const g = X.gl;
      g.f("uSouris", X.x * 1.5 + Math.sin(t * 0.00023) * 0.35 + (u - 0.5) * 0.7, X.y * 0.8 + (g.asp > 1 ? PLANS[n][2] : 0));
      g.f("uPousse", mel(-0.05, 0.42, u));
      g.f("uZoom", mel(1, 1.22, u));
      g.f("uNuit", PLANS[n][1] ? pas(0, 0.17, u) : 0);
      g.f("uT", (t / 1000) % 4000);
      g.dessine();
    },
  };
};
