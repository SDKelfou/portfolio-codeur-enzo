window.Film = (C) => {
  const { Toile, FILM } = window.Ciel;
  const { $, $$, borne, mel, pas, calme, souris } = C;
  const film = $("#film");
  const actes = Object.fromEntries($$("[data-acte]").map((e) => [e.dataset.acte, e]));
  const LUMIERES = [
    { soleil: [1.5, 1.42, 1.3], bord: [1.32, 1.4, 1.5] },
    { soleil: [2.3, 1.25, 0.72], bord: [1.24, 1.12, 1.2] },
    { soleil: [0.2, 0.34, 0.8], bord: [0.17, 0.2, 0.4] },
  ];
  const petit = innerWidth / innerHeight < 0.8;
  const ciel = new Toile($("#ciel"), FILM, { max: 1.5 });
  const V = { p: 0, cible: 0, heure: 1, vers: 1, mel: 0, nuit: 0, store: 1, storeCible: 1, x: 0, y: 0, visible: true };
  let avant = 0;

  const montre = (e, o, dy = 0) => {
    e.style.opacity = o.toFixed(3);
    e.style.transform = `translate3d(0,${dy.toFixed(1)}px,0)`;
    e.style.visibility = o < 0.01 ? "hidden" : "visible";
  };

  function image(t) {
    const dt = Math.min(0.05, (t - avant) / 1000);
    avant = t;
    V.p = calme ? 0 : mel(V.p, V.cible, 1 - Math.exp(-dt * 9));
    V.x = mel(V.x, souris.x, 1 - Math.exp(-dt * 4));
    V.y = mel(V.y, souris.y, 1 - Math.exp(-dt * 4));
    V.store = calme ? V.storeCible : mel(V.store, V.storeCible, 1 - Math.exp(-dt * (V.storeCible ? 7 : 3.4)));
    const p = V.p;
    montre(actes.cabine, 1 - pas(0.03, 0.13, p), -p * 420);
    montre(actes.large, pas(0.29, 0.35, p) * (1 - pas(0.42, 0.47, p)), mel(50, -50, borne((p - 0.29) / 0.18)));
    montre(actes.arrivee, pas(0.7, 0.78, p), mel(60, 0, pas(0.7, 0.82, p)));
    document.body.classList.toggle("sur-clair", p < 0.66 && !film.classList.contains("nuit"));
    const vif = !calme && C.vol.film(p, V.vers);
    if (vif || !V.pret || !ciel.ok) return;
    const v = pas(0, 0.36, p) * 0.55 + 0.45 * borne(p / 0.36) ** 1.4;
    const k = Math.min(1, V.asp / ciel.asp);
    const zMax = Math.max((0.72 * ciel.asp) / 0.13155, 0.72 / 0.195) * k * 1.12;
    const L = LUMIERES[V.heure], M = LUMIERES[V.vers];
    ciel.f("uHub", 0.5, 0.379);
    ciel.f("uEcr", 0.5, mel(petit ? 0.33 : 0.36, 0.47, v));
    ciel.f("uDemi", 0.13155 / V.asp, 0.195);
    ciel.f("uCab", V.asp);
    ciel.f("uHz", k);
    ciel.f("uZ", Math.exp(Math.log(zMax) * v));
    ciel.f("uVit", v);
    ciel.f("uStore", V.store);
    ciel.f("uMel", V.mel);
    ciel.f("uAile", petit ? 0.8 : Math.max(1, (ciel.asp * 0.5 + 0.285) / 1.065));
    ciel.f("uPres", petit ? 0.8 : mel(0.74, Math.max(1, (ciel.asp * 0.5 + 0.285) / 1.065), pas(0, 0.7, v)));
    ciel.f("uT", calme ? 4 : (t / 1000) % 4000);
    ciel.f("uSouris", V.x, V.y);
    ciel.f("uSoleil", ...L.soleil);
    ciel.f("uBord", ...L.bord);
    ciel.f("uSoleilA", ...M.soleil);
    ciel.f("uBordA", ...M.bord);
    ciel.f("uNuit", V.nuit);
    ciel.f("uVoile", p < 0.55 ? pas(0.43, 0.545, p) : V.sol ? 1 - pas(0.555, 0.7, p) : 1);
    ciel.f("uScene", p > 0.55 && V.sol ? 1 : 0);
    ciel.f("uPousse", mel(-0.06, 0.3, borne((p - 0.55) / 0.45)));
    ciel.dessine();
  }

  const charge = async () => {
    if (!ciel.ok) throw new Error("webgl");
    const u = Object.fromEntries(["tCab", "tAile", "tA", "tB", "tSol", "tZ", "tNu"].map((k) => [k, ciel.unite(k)]));
    V.u = u;
    const [cab, aile, c1] = await Promise.all([petit ? "img/cabine-m.webp" : "img/cabine.webp", "img/aile.webp", "img/ciel-1.webp"].map((x) => ciel.image(x)));
    V.asp = cab.width / (cab.height / 3);
    ciel.pose(u.tCab, cab);
    ciel.pose(u.tAile, aile);
    V.ciels = { 1: ciel.pose(u.tA, c1) };
    V.pret = true;
    $("#ciel").classList.add("pret");
    setTimeout(() => {
      V.storeCible = 0;
      if (calme) image(performance.now());
    }, 250);
    const [sol, z] = await Promise.all([ciel.image("img/vue-3.webp"), ciel.image("img/relief-3.webp")]);
    ciel.pose(u.tSol, sol);
    ciel.pose(u.tZ, z);
    V.sol = true;
    if (!calme) setTimeout(() => C.vol.amorce(V.vers), 900);
  };

  const heure = async (h) => {
    C.vol.heure(h);
    if (h === V.heure || V.change || !V.pret) return;
    V.change = true;
    $$("[data-heure]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.heure === h)));
    const gl = ciel.gl;
    const branche = (unite) => {
      gl.activeTexture(gl.TEXTURE0 + unite);
      gl.bindTexture(gl.TEXTURE_2D, V.ciels[h]);
    };
    const store = V.p < 0.12 && !calme;
    if (store) V.storeCible = 1;
    try {
      const attente = new Promise((r) => setTimeout(r, store ? 620 : 0));
      if (!V.ciels[h]) V.ciels[h] = ciel.pose(V.u.tB, await ciel.image(`img/ciel-${h}.webp`));
      if (h === 2 && !V.nu) V.nu = ciel.pose(V.u.tNu, await ciel.image("img/nuit-3.webp"));
      await attente;
      branche(V.u.tB);
      V.vers = h;
      film.classList.toggle("nuit", h === 2);
      const n0 = V.nuit, n1 = h === 2 ? 1 : 0, t0 = performance.now();
      if (!calme) await new Promise((r) => {
        const f = (t) => {
          V.mel = borne((t - t0) / 900);
          V.nuit = mel(n0, n1, V.mel);
          if (V.mel < 1) requestAnimationFrame(f);
          else r();
        };
        requestAnimationFrame(f);
      });
      V.nuit = n1;
      branche(V.u.tA);
      V.heure = h;
      V.mel = 0;
    } finally {
      V.storeCible = 0;
      V.change = false;
      if (calme) image(performance.now());
    }
  };
  $$("[data-heure]").forEach((b) => b.addEventListener("click", () => {
    const h = +b.dataset.heure;
    heure(h);
    C.lumiere(h === 2, "film");
  }));

  const defile = () => {
    const r = film.getBoundingClientRect();
    V.cible = borne(-r.top / Math.max(1, r.height - innerHeight));
    $("#top").classList.toggle("pose", r.bottom < 90);
    $("#reprise").classList.toggle("la", r.bottom < 0 && !V.caisse);
  };
  new IntersectionObserver((e) => { V.visible = e[0].isIntersecting; }).observe(film);
  new IntersectionObserver((e) => { V.caisse = e[0].isIntersecting; defile(); }).observe($("#reserver"));
  addEventListener("scroll", defile, { passive: true });
  addEventListener("resize", () => {
    defile();
    if (calme) image(performance.now());
  });
  defile();
  V.p = V.cible;
  charge().catch(() => film.classList.add("sans-gl"));

  return {
    lumiere(nuit) {
      if (nuit !== (V.heure === 2)) heure(nuit ? 2 : 1);
    },
    pas(t) {
      if (V.visible) image(t);
    },
  };
};
