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
  const ciel = new Toile($("#ciel"), FILM, { max: petit ? 1.3 : 1.5, alpha: true });
  const V = { p: 0, cible: 0, y0: 0, heure: 1, vers: 1, mel: 0, nuit: 0, store: 1, storeCible: 1, trou: 0, def: 0, x: 0, y: 0, visible: true };
  let avant = 0;

  /* L'envol : une journée entière passe en quatre secondes, puis on recule jusqu'à son siège. */
  const racine = document.documentElement, envol = $("#envol"), cadran = $("#e-heure");
  const I = { t: 0, on: !calme && ciel.ok && scrollY < 40 && !location.hash, vite: 1, v: 1, part: 0, voile: 0 };
  const branche = (unite, h) => {
    const gl = ciel.gl;
    gl.activeTexture(gl.TEXTURE0 + unite);
    gl.bindTexture(gl.TEXTURE_2D, V.ciels[h]);
  };
  const pose = () => {
    racine.classList.remove("ouvre");
    if (envol.isConnected && !I.nom) envol.remove();
  };
  const nom = () => {
    I.nom = true;
    const b = $("b", envol), logo = $(".logo"), r = b.getBoundingClientRect(), l = logo.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(logo);
    const m = range.getBoundingClientRect(), k = m.width / r.width;
    logo.style.visibility = "hidden";
    $("span", envol).animate({ opacity: [1, 0], translate: ["0 0", "0 1.5rem"] }, { duration: 320, fill: "forwards" });
    const a = b.animate([{ transform: "none", color: "#fff" }, { transform: `translate(${m.left - r.left}px,${l.top + l.height / 2 - (r.top + (r.height * k) / 2)}px) scale(${k})`, color: "#0f1a2b" }], { duration: 1250 / I.vite, easing: "cubic-bezier(.7,0,.12,1)", fill: "forwards" });
    a.finished.catch(() => null).then(() => { logo.style.visibility = ""; envol.remove(); });
  };
  const envole = (dt) => {
    I.t += dt * I.vite;
    const t = I.t;
    if (I.ciel !== 1 && t > 2.05) { I.ciel = 1; branche(V.u.tA, 0); branche(V.u.tB, 1); V.heure = 0; V.vers = 1; }
    V.mel = I.ciel ? pas(2.1, 3.5, t) : pas(0.75, 2.0, t);
    V.nuit = I.ciel ? 0 : 1 - V.mel;
    I.voile = 1 - pas(0, 1.25, t);
    const u = borne((t - 2.55) / 2.25);
    I.v = 1 - (u < 0.5 ? 8 * u ** 4 : 1 - (-2 * u + 2) ** 4 / 2);
    I.part = 1.1 * (1 - pas(0.5, 2.5, t)) ** 2;
    I.roulis = 0.30 * (1 - pas(0.2, 3.6, t)) * Math.cos(t * 0.9);
    const mn = Math.round(mel(250, 1122, pas(0.3, 3.3, t)));
    if (mn !== I.mn) { I.mn = mn; cadran.textContent = `${String((mn / 60) | 0).padStart(2, "0")}:${String(mn % 60).padStart(2, "0")}`; }
    if (!I.nom && t > 2.55) nom();
    if (t > 3.9) pose();
    if (t > 4.85) {
      I.on = V.change = false;
      I.v = I.part = I.voile = I.roulis = V.mel = V.nuit = 0;
      branche(V.u.tA, 1);
      V.heure = V.vers = 1;
      setTimeout(() => C.vol.amorce(V.vers), 250);
    }
  };
  if (I.on) ["pointerdown", "keydown", "wheel", "touchmove"].forEach((n) => addEventListener(n, () => { if (I.on) I.vite = 4; }, { passive: true, once: true }));
  else pose();

  const montre = (e, o, dy = 0) => {
    e.style.opacity = o.toFixed(3);
    e.style.transform = `translate3d(0,${dy.toFixed(1)}px,0)`;
    e.style.visibility = o < 0.01 ? "hidden" : "visible";
  };

  function image(t) {
    const reel = (t - avant) / 1000, dt = Math.min(0.05, reel);
    avant = t;
    V.p = calme ? 0 : mel(V.p, V.cible, 1 - Math.exp(-dt * 9));
    V.x = mel(V.x, souris.x, 1 - Math.exp(-dt * 4));
    V.y = mel(V.y, souris.y, 1 - Math.exp(-dt * 4));
    V.store = calme ? V.storeCible : mel(V.store, V.storeCible, 1 - Math.exp(-dt * (V.storeCible ? 7 : 3.4)));
    const p = V.p;
    if (I.on && V.pret) envole(Math.min(0.1, reel));
    montre(actes.cabine, 1 - pas(0.03, 0.13, p), -p * 420);
    montre(actes.large, pas(0.29, 0.35, p) * (1 - pas(0.42, 0.47, p)), mel(50, -50, borne((p - 0.29) / 0.18)));
    montre(actes.arrivee, pas(0.7, 0.78, p), mel(60, 0, pas(0.7, 0.82, p)));
    document.body.classList.toggle("sur-clair", p < (V.trou > 0.5 ? 0.27 : 0.66) && !film.classList.contains("nuit"));
    let v = pas(0, 0.36, p) * 0.55 + 0.45 * borne(p / 0.36) ** 1.4;
    if (I.on) v = Math.max(v, I.v);
    const k = Math.min(1, V.asp / ciel.asp);
    const zMax = Math.max((0.72 * ciel.asp) / 0.13155, 0.72 / 0.195) * k * 1.12;
    const z = Math.exp(Math.log(zMax) * v), ey = mel(petit ? 0.33 : 0.36, 0.47, v);
    const roulis = calme ? 0 : 0.022 * Math.sin(t * 0.00031) + 0.012 * Math.sin(t * 0.00053) + V.x * 0.05 * (1 - v) + (I.on ? I.roulis : 0);
    const dx = petit ? ((0.13155 / ciel.asp) * z / k) * 1.12 : 1, dy = ((0.195 * z) / k) * 1.12;
    const zone = [borne(0.5 - dx), borne(1 - ey - dy), borne(0.5 + dx), borne(1 - ey + dy)];
    const plein = zone[0] < 0.02 && zone[2] > 0.98 && zone[1] < 0.02 && zone[3] > 0.98;
    const vif = !calme && !I.on && C.vol.film(p, V.vers, plein || !V.pret || !ciel.ok ? null : zone, (0.5 - ey) * (1 - pas(0.36, 0.6, p)), roulis);
    V.trou = vif ? Math.min(1, V.trou + dt / 1.5) : 0;
    film.classList.toggle("vive", V.trou > 0.5);
    const cache = V.trou >= 1 && p > 0.5;
    if (cache !== V.cache) { V.cache = cache; ciel.c.style.visibility = cache ? "hidden" : ""; }
    if (cache || !V.pret || !ciel.ok) return;
    V.def += dt * (I.on ? 1 + 9 * (1 - pas(1.2, 4, I.t)) : 1);
    const L = LUMIERES[V.heure], M = LUMIERES[V.vers];
    ciel.f("uHub", 0.5, 0.379);
    ciel.f("uEcr", 0.5, ey);
    ciel.f("uDemi", 0.13155 / V.asp, 0.195);
    ciel.f("uCab", V.asp);
    ciel.f("uHz", k);
    ciel.f("uZ", z);
    ciel.f("uTrou", V.trou);
    ciel.f("uRoul", roulis);
    ciel.f("uDef", calme ? 4 : V.def % 4000);
    ciel.f("uFlux", I.on ? I.t * 0.42 : p * 3 + (t / 1000 % 900) * 0.03);
    ciel.f("uPart", I.on ? I.part : pas(0.33, 0.5, p) * 1.1 + 0.11 * pas(0, 1, V.trou));
    ciel.f("uFil", calme ? 0 : mel(0.55, 0.9, v) * (1 - pas(0.4, 0.5, p)));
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
    ciel.f("uVoile", I.on ? Math.max(I.voile, pas(0.43, 0.545, p)) : V.trou >= 1 ? 0 : p < 0.55 ? pas(0.43, 0.545, p) : V.sol ? 1 - pas(0.555, 0.7, p) : 1);
    ciel.f("uScene", p > 0.55 && V.sol ? 1 : 0);
    ciel.f("uPousse", mel(-0.06, 0.3, borne((p - 0.55) / 0.45)));
    ciel.dessine();
  }

  const charge = async () => {
    if (!ciel.ok) throw new Error("webgl");
    const u = Object.fromEntries(["tCab", "tAile", "tA", "tB", "tSol", "tZ", "tNu"].map((k) => [k, ciel.unite(k)]));
    V.u = u;
    const [cab, aile, c1, c2, c0] = await Promise.all([petit ? "img/cabine-m.webp" : "img/cabine.webp", "img/aile.webp", "img/ciel-1.webp", ...(I.on ? ["img/ciel-2.webp", "img/ciel-0.webp"] : [])].map((x) => ciel.image(x)));
    V.asp = cab.width / (cab.height / 3);
    ciel.pose(u.tCab, cab);
    ciel.pose(u.tAile, aile);
    V.ciels = { 1: ciel.pose(u.tA, c1) };
    if (I.on) {
      V.ciels[2] = ciel.pose(u.tA, c2);
      V.ciels[0] = ciel.pose(u.tB, c0);
      Object.assign(V, { heure: 2, vers: 0, nuit: 1, store: 0, storeCible: 0, change: true });
    }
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
    if (!calme && !I.on) setTimeout(() => I.on || C.vol.amorce(V.vers), 900);
  };

  const heure = async (h) => {
    C.vol.heure(h);
    if (h === V.heure || V.change || !V.pret) return;
    V.change = true;
    $$("[data-heure]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.heure === h)));
    const store = V.p < 0.12 && !calme;
    if (store) V.storeCible = 1;
    try {
      const attente = new Promise((r) => setTimeout(r, store ? 620 : 0));
      if (!V.ciels[h]) V.ciels[h] = ciel.pose(V.u.tB, await ciel.image(`img/ciel-${h}.webp`));
      if (h === 2 && !V.nu) V.nu = ciel.pose(V.u.tNu, await ciel.image("img/nuit-3.webp"));
      await attente;
      branche(V.u.tB, h);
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
      branche(V.u.tA, h);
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
    const y = scrollY;
    if (Math.abs(y - V.y0) > 6) {
      $("#top").classList.toggle("parti", y > V.y0 && r.bottom < 90);
      V.y0 = y;
    }
    $("#reprise").classList.toggle("la", r.bottom < 0 && !V.caisse && !V.pied);
  };
  new IntersectionObserver((e) => { V.visible = e[0].isIntersecting; }).observe(film);
  new IntersectionObserver((e) => { V.caisse = e[0].isIntersecting; defile(); }).observe($("#reserver"));
  new IntersectionObserver((e) => { V.pied = e[0].isIntersecting; defile(); }, { rootMargin: "0px 0px -35% 0px" }).observe($(".pied"));
  addEventListener("scroll", defile, { passive: true });
  addEventListener("resize", () => {
    defile();
    if (calme) image(performance.now());
  });
  defile();
  V.p = V.cible;
  charge().catch(() => { I.on = false; pose(); film.classList.add("sans-gl"); });

  return {
    lumiere(nuit) {
      if (nuit !== (V.heure === 2)) heure(nuit ? 2 : 1);
    },
    pas(t) {
      if (V.visible) image(t);
    },
  };
};
