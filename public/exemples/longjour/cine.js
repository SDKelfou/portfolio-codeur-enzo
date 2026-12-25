/* La séquence cinéma : une journée entière sur un atoll, volée en 3D au rythme du défilement. */
window.Cine = (C) => {
  const { Toile, FICHE } = window.Ciel;
  const { $, $$, borne, mel, pas, calme, souris, vol } = C;
  const zone = $("#cine"), ecran = $("#c-vif"), textes = $$(".c-plan", zone), cadran = $("#c-heure"), toile = $("#c-gl");
  /* Début et fin de chaque phrase, le long du vol. */
  const PHRASES = [[-1, 0.17], [0.27, 0.45], [0.58, 0.75], [0.86, 2]];
  const X = { p: 0, x: 0, y: 0, la: false, gl: null, charge: false, pret: false, texte: "" };

  /* Sans 3D, ou le temps qu'elle arrive : la même vue en relief, qui passe du jour à la nuit. */
  const charge = async () => {
    if (X.charge) return;
    X.charge = true;
    const g = X.gl = new Toile(toile, FICHE, { max: innerWidth < 720 ? 1.4 : 1.6 });
    if (!g.ok) return;
    const u = ["tSol", "tNu", "tZ"].map((k) => g.unite(k)), ims = await Promise.all(["vue-1", "nuit-1", "relief-1"].map((k) => g.image(`img/${k}.webp`)));
    ims.forEach((im, i) => g.pose(u[i], im));
    X.pret = true;
  };
  if (calme) return { pas() {} };
  new IntersectionObserver((e) => { X.la = e[0].isIntersecting; if (!X.la) document.body.classList.remove("au-cine"); }).observe(zone);

  return {
    pas(dt, t) {
      const r = zone.getBoundingClientRect(), H = innerHeight;
      const but = borne(-r.top / (r.height - H));
      /* Le monde se prépare en avance, dès que l'ouverture est passée. */
      const proche = r.top < H * 4 && r.bottom > -H && $("#film").getBoundingClientRect().bottom < 0;
      if (!X.la) { X.p = but; if (proche) vol.cine(X.p, ecran); return; }
      X.p = Math.abs(but - X.p) > 0.4 ? but : mel(X.p, but, 1 - Math.exp(-dt * 9));
      const p = X.p, m = 1 - pas(0, 0.8, 1 - r.top / H), h = proche ? vol.cine(p, ecran) : null;
      document.body.classList.toggle("au-cine", r.top < H * 0.4 && r.bottom > H * 0.9);
      ecran.style.clipPath = m > 0.002 ? `inset(${(m * 14).toFixed(2)}% ${(m * (innerWidth < 720 ? 18 : 36)).toFixed(2)}% round ${(m * 13).toFixed(2)}rem)` : "none";
      const hh = h ?? mel(6.2, 21.7, p), x = `${String(Math.floor(hh)).padStart(2, "0")}:${String(Math.floor((hh % 1) * 60)).padStart(2, "0")}`;
      if (x !== X.texte) cadran.textContent = X.texte = x;
      cadran.parentNode.style.opacity = (1 - m).toFixed(3);
      textes.forEach((e, i) => {
        const [a, b] = PHRASES[i], v = pas(a, a + 0.05, p) * (1 - pas(b - 0.04, b, p)) * (i ? 1 : 1 - m);
        e.style.opacity = v.toFixed(3);
        e.style.visibility = v < 0.01 ? "hidden" : "visible";
        e.style.transform = `translate3d(0,${((1 - v) * (p > (a + b) / 2 ? -34 : 34)).toFixed(1)}px,0)`;
      });
      if (h != null) { toile.classList.remove("pret"); return; }
      if (!X.charge) charge().catch(() => null);
      if (!X.pret || !X.gl.ok) return;
      X.x = mel(X.x, souris.x, 1 - Math.exp(-dt * 3));
      X.y = mel(X.y, souris.y, 1 - Math.exp(-dt * 3));
      const g = X.gl;
      g.f("uSouris", X.x * 1.5 + Math.sin(t * 0.0004) * 0.4 + (p - 0.5) * 1.2, X.y * 0.8 + (g.asp > 1 ? 0.8 : 0));
      g.f("uPousse", mel(-0.05, 0.42, p));
      g.f("uZoom", mel(1, 1.3, p));
      g.f("uNuit", pas(0.6, 0.86, p));
      g.f("uT", (t / 1000) % 4000);
      g.dessine();
      toile.classList.add("pret");
    },
  };
};
