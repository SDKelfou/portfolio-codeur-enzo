/* Le survol : une seule scène 3D, qui passe de l'ouverture à la fiche puis au plein écran sans coupure. */
window.Vol = (C) => {
  const { $, $$, borne, mel, pas, calme, souris, cree, euro, voyage, prix, etat } = C;
  const { Survol, MONDES } = window.LJSurvol;
  const JOUR = { fuji: 1, tuamotu: 0, namib: 1, along: 0, patagonie: 1, disko: 0 };
  const tactile = matchMedia("(pointer: coarse)").matches;
  const petit = tactile || innerWidth < 760;
  const vol = $("#survol"), scene = $("#v-scene");
  const toile = cree("canvas", "vif-toile");
  toile.setAttribute("aria-hidden", "true");
  let S = null, mort = false;
  const force = /survol=force/.test(location.search);
  const E = { hote: null, id: null, pret: false, voile: 1, voileC: 1, heure: 1, tour: 0, dl: 0, dt: 0, dlc: 0, dtc: 0, rayon: 1, rayonC: 1, libre: false, vx: 0, vy: 0, vz: 0, vit: 0, film: null, trajet: null, gyro: null };
  const cam = { x: 0, y: 1, z: 3, lacet: 0, tangage: 0, roulis: 0, fov: 1.02 };
  const T = { av: 0, co: 0, mo: 0, vite: 0 };
  const touches = new Set();
  const pilote = () => vol.open;
  const auFilm = () => !!E.film && E.hote?.id === "vif" && !pilote();
  /* L'ouverture est un seul vol : du hublot, à travers les nuages, jusqu'au sommet. [avancée, caméra, point visé] */
  const ENVOL = [[0, -4.6, 1.3, 3.1, 0.15, 1.22, 0.2], [0.34, -3.1, 1.08, 2.9, 0, 1.08, 0], [0.5, -1.8, 0.74, 3.0, 0, 1.0, 0], [0.59, -1.1, 0.70, 3.0, 0, 1.05, 0], [0.75, 0.5, 1.5, 2.75, 0, 1.4, 0], [1, 1.35, 1.9, 1.95, 0, 1.55, 0]];
  /* Une journée sur l'atoll : on plonge des nuages au ras du lagon, puis on remonte vers les étoiles. */
  const LAGON = [[0, 2.7, 1.9, 2.1, 0, 0.1, -0.2], [0.17, 1.55, 0.66, 1.45, -0.4, 0, 0], [0.33, 0.8, 0.07, 0.85, -0.6, 0.02, 0.3], [0.5, -0.2, 0.034, 0.5, -1.6, 0.03, 0.15], [0.64, -0.85, 0.12, 0.4, -3, 0.10, 0.1], [0.8, -0.95, 0.24, 0.62, -3, 0.34, 0.1], [1, 0.1, 0.5, 1.15, -2.2, -0.1, -0.5]];
  const CIEL = [
    { p: 0, couv: 0.74, h: 6.2, az: 1.3, el: 0.13, sol: [3.8, 2.05, 1.15], zen: [0.17, 0.25, 0.54], hor: [1.0, 0.62, 0.50], amb: [0.38, 0.36, 0.48], lueur: 0.9, nuit: 0, bk: 1.2, lu: 1, teinte: [1, 0.62, 0.36], mel: 1 },
    { p: 0.17, couv: 0.9, h: 8.2, az: 0.95, el: 0.45, sol: [3.7, 3.0, 2.4], zen: [0.11, 0.26, 0.62], hor: [0.70, 0.75, 0.86], amb: [0.36, 0.46, 0.62], lueur: 0.45, nuit: 0, bk: 1, lu: 0.7, teinte: [1, 0.85, 0.65], mel: 1 },
    { p: 0.34, couv: 0.8, h: 12, az: 0.2, el: 0.95, sol: [3.5, 3.25, 2.85], zen: [0.09, 0.26, 0.64], hor: [0.58, 0.75, 0.94], amb: [0.36, 0.48, 0.66], lueur: 0.35, nuit: 0, bk: 0.9, lu: 0.5, teinte: [1, 0.93, 0.8], mel: 1 },
    { p: 0.5, couv: 0.74, h: 15.4, az: -1.0, el: 0.62, sol: [3.7, 3.1, 2.4], zen: [0.11, 0.26, 0.62], hor: [0.68, 0.74, 0.86], amb: [0.36, 0.46, 0.62], lueur: 0.45, nuit: 0, bk: 1, lu: 0.8, teinte: [1, 0.86, 0.66], mel: 0.9 },
    { p: 0.62, couv: 0.78, h: 17.4, az: -1.42, el: 0.24, sol: [4.1, 2.3, 1.15], zen: [0.14, 0.23, 0.54], hor: [0.98, 0.62, 0.44], amb: [0.36, 0.36, 0.47], lueur: 0.9, nuit: 0, bk: 1.15, lu: 1.2, teinte: [1, 0.62, 0.32], mel: 0 },
    { p: 0.73, couv: 0.8, h: 18.1, az: -1.53, el: 0.07, sol: [4.0, 1.4, 0.48], zen: [0.15, 0.16, 0.42], hor: [1.15, 0.42, 0.25], amb: [0.30, 0.24, 0.36], lueur: 1.2, nuit: 0, bk: 1.25, lu: 1.3, teinte: [1, 0.45, 0.2], mel: 0 },
    { p: 0.81, couv: 0.66, h: 18.8, az: -1.57, el: -0.03, sol: [0, 0, 0], zen: [0.055, 0.065, 0.20], hor: [0.55, 0.22, 0.26], amb: [0.13, 0.12, 0.23], lueur: 1, nuit: 0.25, bk: 1.1, lu: 0, teinte: [1, 0.4, 0.3], mel: 0 },
    { p: 0.811, couv: 0.66, h: 18.8, az: -1.0, el: 0.3, sol: [0, 0, 0], zen: [0.055, 0.065, 0.20], hor: [0.55, 0.22, 0.26], amb: [0.13, 0.12, 0.23], lueur: 0.1, nuit: 0.25, bk: 1.1, lu: 0, teinte: [0.4, 0.55, 1], mel: 0 },
    { p: 0.93, couv: 0.45, h: 20.6, az: -1.05, el: 0.42, sol: [1.0, 1.28, 1.85], zen: [0.008, 0.018, 0.060], hor: [0.075, 0.105, 0.21], amb: [0.09, 0.14, 0.26], lueur: 0.15, nuit: 1, bk: 1, lu: 0.35, teinte: [0.4, 0.55, 1], mel: 0 },
    { p: 1, couv: 0.4, h: 21.7, az: -1.1, el: 0.5, sol: [1.0, 1.28, 1.85], zen: [0.007, 0.017, 0.055], hor: [0.055, 0.098, 0.205], amb: [0.09, 0.14, 0.26], lueur: 0.15, nuit: 1, bk: 1, lu: 0.35, teinte: [0.4, 0.55, 1], mel: 0 },
  ];
  const cielA = (p) => {
    let i = 0;
    while (i < CIEL.length - 2 && p > CIEL[i + 1].p) i++;
    const a = CIEL[i], b = CIEL[i + 1], u = borne((p - a.p) / (b.p - a.p)), r = {};
    for (const n in a) r[n] = Array.isArray(a[n]) ? a[n].map((x, j) => mel(x, b[n][j], u)) : mel(a[n], b[n], u);
    return r;
  };
  const auCine = () => E.cine && E.hote?.id === "c-vif" && !pilote();
  const route = (p, ROUTE = ENVOL) => {
    let i = 0;
    while (i < ROUTE.length - 2 && p > ROUTE[i + 1][0]) i++;
    const a = ROUTE[i], b = ROUTE[i + 1], z = ROUTE[i - 1] ?? a, y = ROUTE[i + 2] ?? b, l = b[0] - a[0], u = borne((p - a[0]) / l), u2 = u * u, u3 = u2 * u;
    return a.map((_, k) => {
      if (!k) return "";
      const ma = ((b[k] - z[k]) / (b[0] - z[0])) * l, mb = ((y[k] - a[k]) / (y[0] - a[0])) * l;
      return (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * ma + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * mb;
    });
  };

  const moteur = () => {
    if (S || mort) return S;
    S = new Survol(toile, petit);
    if (!S.ok) { mort = true; S = null; document.documentElement.classList.add("sans-vol"); return null; }
    S.perdu = abandonne;
    return S;
  };
  /* Appareil trop faible ou contexte perdu : on revient aux images, sans rien casser. */
  const abandonne = () => {
    mort = true;
    E.pret = false;
    toile.remove();
    $("#vif").classList.remove("la");
    if (E.film) E.film.la = false;
    document.documentElement.classList.add("sans-vol");
    if (vol.open) sort();
    C.fiche()?.secours();
  };
  const angle = (a, b) => { let d = (b - a) % 6.28318; if (d > 3.14159) d -= 6.28318; if (d < -3.14159) d += 6.28318; return d; };
  const plancher = (x, z) => Math.max(S.sol(x, z), 0) + 0.007;

  /* Vue contemplative : la caméra tourne vraiment autour d'un point, la souris la déplace. */
  const vise = (v, t) => {
    const [, x, y, z, a, b, c] = v;
    const mx = calme ? 0 : souris.x, my = calme ? 0 : souris.y * (auFilm() ? 0.3 : 1);
    const an = E.dl + mx * 0.62 + (calme ? 0 : Math.sin(t * 0.05) * 0.16), co = Math.cos(an), si = Math.sin(an);
    const r = E.rayon, dx = (x - a) * r, dz = (z - c) * r, h = (y - b) * r + (my * 0.35 + E.dt) * Math.hypot(dx, dz) * 0.8;
    const X = a + dx * co - dz * si, Z = c + dx * si + dz * co, Y = Math.max(b + h, plancher(X, Z) + 0.006);
    return { x: X, y: Y, z: Z, lacet: Math.atan2(a - X, -(c - Z)), tangage: Math.atan2(b - Y, Math.hypot(a - X, c - Z)), roulis: 0 };
  };
  const place = (v) => Object.assign(cam, v);

  const etapes = (x) => $$("[data-relief]").forEach((e) => { e.textContent = x >= 1 ? "" : `Le relief se forme, ${Math.round(x * 100)} %`; e.hidden = x >= 1; });
  async function charge(id) {
    const s = moteur();
    if (!s) return false;
    if (E.id === id) return E.promesse;
    E.id = id;
    E.pret = false;
    E.voile = E.voileC = 1;
    E.cineOk = false;
    E.heure = E.cine ? 0 : etat.nuit ? 2 : E.film && !pilote() && id === "fuji" && E.hote === $("#vif") ? E.heureFilm ?? 1 : JOUR[id];
    Object.assign(E, { vue: 0, dl: 0, dt: 0, dlc: 0, dtc: 0, rayon: 1, rayonC: 1, trajet: null, libre: false });
    toile.classList.remove("la");
    etapes(0);
    const p = (E.promesse = s.charge(id, E.heure, (x) => E.id === id && etapes(x)).then(() => {
      if (E.id !== id) return false;
      place(vise(MONDES[id].vues[0], 0));
      E.pret = true;
      E.voileC = 0;
      toile.classList.add("la");
      marque();
      lance();
      return true;
    }).catch((e) => {
      if (E.id === id) { E.id = null; if (e.message !== "abandon") { mort = true; console.warn(e.message); } }
      etapes(1);
      return false;
    }));
    return p;
  }
  async function heure(h) {
    if (E.hote?.id === "vif" || !E.hote) E.heureFilm = h;
    if (E.change) { E.voulue = h; return; }
    if (!E.pret || h === E.heure || auCine()) return;
    E.change = true;
    E.heure = h;
    marque();
    const id = E.id;
    try {
      if (!calme) S.vire(h);
      lance();
      await S.eclaire(h, null, !calme);
      for (let i = 0; i < 120 && (S.trans || S.ombres) && court; i++) await new Promise((r) => setTimeout(r, 40));
      if (E.id === id && !court) { if (S.trans) S.trans.k = 1; S.ombres = false; S.mel = 0; }
    } catch { }
    E.change = false;
    lance();
    const v = E.voulue;
    E.voulue = null;
    if (v != null && v !== E.heure && E.id === id && !E.cine) heure(v);
  }
  /* Deux ombrages, plein jour et couchant : la séquence passe de l'un à l'autre en continu. */
  async function prepare() {
    if (E.cineOk || E.change || !E.pret || !E.cine) return;
    const id = E.id;
    E.change = true;
    try {
      if (S.heure !== 0) await S.eclaire(0, null, "garde");
      if (E.cine) await S.eclaire(1, null, "garde");
      if (E.id === id && E.cine) E.cineOk = true;
    } catch { }
    E.change = false;
    if (E.cineOk && !court) { avance(0.016, 0); S.dessine(cam, 20); }
    const v = E.voulue;
    E.voulue = null;
    if (v != null && E.id === id && !E.cine) { E.heure = -1; heure(v); }
  }
  const marque = () => $$("[data-vol-heure]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.volHeure === E.heure)));

  const montre = (hote, id) => {
    if (mort || !moteur()) return Promise.resolve(false);
    E.hote = hote;
    if (toile.parentNode !== hote) hote.prepend(toile);
    const avant = E.cine;
    E.cine = hote.id === "c-vif";
    const p = charge(id);
    if (avant && !E.cine && E.pret) { E.cineOk = false; E.heure = -1; S.mel = 0; S.ombres = false; E.dl = E.dlc = 0; const h = etat.nuit ? 2 : JOUR[id]; S.vire(h); heure(h); }
    lance();
    return p;
  };
  /* Les textures lourdes se préparent dans un autre fil, dès l'arrivée. */
  if (!calme) window.LJBruit(512, petit ? 48 : 64);

  function avance(dt, t) {
    const v = auFilm() ? route(E.film.p) : MONDES[E.id].vues[E.vue];
    E.dl = mel(E.dl, E.dlc, 1 - Math.exp(-dt * 7));
    E.dt = mel(E.dt, E.dtc, 1 - Math.exp(-dt * 7));
    E.rayon = mel(E.rayon, E.rayonC, 1 - Math.exp(-dt * 5));
    let lacet0 = cam.lacet;
    if (auCine()) {
      const p = borne(E.cineP + Math.sin(t * 0.21) * 0.005), [, x, y, z, a, b, c] = route(p, LAGON), l = cielA(E.cineP);
      const h = Math.max(y + Math.sin(t * 0.7) * 0.0015, plancher(x, z) + 0.009), plat = Math.hypot(a - x, c - z);
      if (!E.prise) E.dlc *= Math.exp(-dt * 0.35);
      Object.assign(cam, { x, y: h, z, tangage: Math.atan2(b - h, plat) - souris.y * 0.13 + E.dt * 0.4, lacet: Math.atan2(a - x, z - c) + souris.x * 0.34 + E.dl + Math.sin(t * 0.13) * 0.03 });
      const v = (E.cineP - (E.cineAv ?? E.cineP)) / Math.max(dt, 0.004);
      E.cineAv = E.cineP;
      E.vit = mel(E.vit, borne(Math.abs(v) * 3.2), 1 - Math.exp(-dt * 5));
      S.trans = null;
      S.ombres = false;
      S.mel = E.cineOk ? l.mel : 0;
      S.regle(l);
      E.h = l.h;
    } else if (E.trajet) {
      const q = E.trajet, u = borne((q.t += dt) / q.duree), k = u * u * u * (u * (u * 6 - 15) + 10), d = q.b, a = q.a;
      cam.x = mel(a.x, d.x, k);
      cam.z = mel(a.z, d.z, k);
      cam.y = Math.max(mel(a.y, d.y, k) + Math.sin(k * Math.PI) * q.arc, plancher(cam.x, cam.z) + 0.02 * Math.sin(k * Math.PI));
      cam.lacet = a.lacet + angle(a.lacet, d.lacet) * k;
      cam.tangage = mel(a.tangage, d.tangage, k) - Math.sin(k * Math.PI) * 0.10;
      E.vit = mel(E.vit, Math.sin(k * Math.PI), 0.1);
      if (u >= 1) { E.trajet = null; E.vx = E.vy = E.vz = 0; if (q.fin) q.fin(); }
    } else if (!E.libre) {
      const c = vise(v, t);
      if (auFilm()) c.tangage -= Math.atan(E.film.haut * 2 * Math.tan(cam.fov / 2));
      const k = E.saute ? 1 : 1 - Math.exp(-dt * 3.2);
      E.saute = false;
      cam.x = mel(cam.x, c.x, k); cam.y = mel(cam.y, c.y, k); cam.z = mel(cam.z, c.z, k);
      cam.lacet += angle(cam.lacet, c.lacet) * k;
      cam.tangage = mel(cam.tangage, c.tangage, k);
      E.vit = mel(E.vit, 0, 0.06);
    } else {
      const cl = (a, b) => (touches.has(a) ? 1 : 0) - (touches.has(b) ? 1 : 0);
      const av = borne(cl("KeyW", "KeyS") + cl("ArrowUp", "ArrowDown") + T.av, -1, 1), co = borne(cl("KeyD", "KeyA") + T.co, -1, 1), mo = cl("KeyE", "KeyQ") + cl("Space", "KeyC");
      E.lacetC += cl("ArrowRight", "ArrowLeft") * dt * 1.3;
      cam.lacet += angle(cam.lacet, E.lacetC) * (1 - Math.exp(-dt * 9));
      cam.tangage = mel(cam.tangage, E.tangageC, 1 - Math.exp(-dt * 9));
      const alt = Math.max(0.01, cam.y - plancher(cam.x, cam.z));
      const vm = (0.10 + Math.min(alt, 2) * 0.42) * (touches.has("ShiftLeft") || touches.has("ShiftRight") ? 2.6 : 1) * E.allure;
      const cp = Math.cos(cam.tangage), f = [Math.sin(cam.lacet) * cp, Math.sin(cam.tangage), -Math.cos(cam.lacet) * cp], d = [Math.cos(cam.lacet), Math.sin(cam.lacet)];
      const k = 1 - Math.exp(-dt * 2.6);
      E.vx = mel(E.vx, (f[0] * av + d[0] * co) * vm, k);
      E.vy = mel(E.vy, (f[1] * av + mo * 0.7) * vm, k);
      E.vz = mel(E.vz, (f[2] * av + d[1] * co) * vm, k);
      cam.x += E.vx * dt; cam.y += E.vy * dt; cam.z += E.vz * dt;
      const bas = plancher(cam.x, cam.z);
      if (cam.y < bas) { cam.y = mel(cam.y, bas, 1 - Math.exp(-dt * 26)); if (cam.y < bas - 0.004) cam.y = bas - 0.004; E.vy = Math.max(E.vy, 0); }
      if (cam.y > 3.4) cam.y = mel(cam.y, 3.4, 1 - Math.exp(-dt * 4));
      const R = MONDES[E.id].borne, l = Math.hypot(cam.x, cam.z);
      if (l > R) { cam.x *= R / l; cam.z *= R / l; }
      E.vit = mel(E.vit, borne(Math.hypot(E.vx, E.vy, E.vz) / (vm + 0.05)), 0.08);
    }
    const tourne = angle(lacet0, cam.lacet) / Math.max(dt, 0.004);
    cam.roulis = mel(cam.roulis, E.libre || E.trajet || auCine() ? borne(tourne * 0.20, auCine() ? -0.16 : -0.32, auCine() ? 0.16 : 0.32) : auFilm() ? E.film.roulis : 0, 1 - Math.exp(-dt * 3));
    cam.fov = mel(cam.fov, 1.02 + E.vit * 0.13, 1 - Math.exp(-dt * 3));
  }

  let court = false, der = 0, som = 0, nb = 0, repos = 0;
  const visible = () => {
    if (!E.hote || !E.pret || document.hidden || mort) return false;
    if (pilote()) return true;
    if (E.hote.id === "vif" && !E.film?.la) return false;
    const r = (auCine() ? E.hote.parentNode : toile).getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight && r.width > 0;
  };
  const lance = () => { if (!court) { court = true; der = 0; requestAnimationFrame(boucle); } };
  function boucle(t) {
    if (!visible()) { court = false; return; }
    const reel = der ? t - der : 16, dt = Math.min(0.05, reel / 1000);
    der = t;
    if (!E.change && reel < 400) { som += reel; nb++; }
    if (nb >= 30 || (nb >= 8 && som / nb > 45)) {
      const m = som / nb;
      if (m > 130 && S.ech < 0.5 && !force) { abandonne(); court = false; return; }
      if (m > 25 && S.ech > 0.42) { S.ech = Math.max(0.42, S.ech * (m > 40 ? 0.72 : 0.86)); repos = 6; }
      else if (m < 17.6 && S.ech < 1 && --repos < 0) { S.ech = Math.min(1, S.ech * 1.08); repos = 8; }
      som = nb = 0;
    }
    S.taille();
    avance(dt, t / 1000);
    E.voile = mel(E.voile, E.voileC, calme ? 1 : 1 - Math.exp(-dt * (E.voileC ? 6 : 1.9)));
    if (E.voile < 0.004) E.voile = 0;
    let voile = E.voile;
    if (auFilm()) voile = Math.max(voile, 0.66 * pas(0.42, 0.55, E.film.p) * (1 - pas(0.58, 0.74, E.film.p)));
    const q = auFilm() ? E.film.p : 0;
    E.flux = (E.flux ?? 0) + dt * (0.05 + E.voile * 0.55) + Math.max(-0.1, Math.min(0.1, (q - (E.pAv ?? q)) * 3.2));
    E.pAv = q;
    const c = E.libre && !calme && !tactile && !E.prise ? { ...cam, lacet: cam.lacet + souris.x * 0.26, tangage: cam.tangage - souris.y * 0.16 } : cam;
    S.dessine(c, t / 1000 + 20, { flux: E.flux, zone: auFilm() ? E.film.zone : null, voile, vitesse: calme ? 0 : E.vit * (pilote() ? 0.8 : 0.3) });
    if (auFilm()) E.film.im = (E.film.im || 0) + 1;
    if (E.photo) { E.photo = false; toile.toBlob(tirage, "image/jpeg", 0.92); }
    if (pilote() && (E.n = (E.n || 0) + 1) % 8 === 0) $("#v-alt").textContent = `${Math.max(1, Math.round((cam.y - Math.max(0, S.sol(cam.x, cam.z))) * 1000)).toLocaleString("fr-FR")} m`;
    son.regle(E.vit, cam.y);
    requestAnimationFrame(boucle);
  }

  /* Gestes : ils suivent la toile partout où elle va. */
  const doigts = new Map();
  let ecart = 0;
  const prends = () => {
    E.trajet = null;
    if (!pilote() || E.libre) return;
    E.libre = true;
    E.lacetC = cam.lacet;
    E.tangageC = cam.tangage;
    E.allure = 1;
    vol.classList.add("libre");
  };
  toile.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    doigts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() });
    if (E.trajet && pilote()) { E.trajet = null; E.libre = false; }
    try { toile.setPointerCapture(e.pointerId); } catch { }
    E.prise = true;
    if (pilote()) prends();
    toile.classList.add("prise");
  });
  toile.addEventListener("pointermove", (e) => {
    const d = doigts.get(e.pointerId);
    if (!d) return;
    e.stopPropagation();
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    d.x = e.clientX; d.y = e.clientY;
    if (doigts.size === 2) {
      const [a, b] = [...doigts.values()], n = Math.hypot(a.x - b.x, a.y - b.y);
      if (ecart) {
        if (E.libre) { const k = ((n - ecart) / innerHeight) * (0.6 + cam.y * 1.6), cp = Math.cos(cam.tangage); cam.x += Math.sin(cam.lacet) * cp * k; cam.y += Math.sin(cam.tangage) * k; cam.z -= Math.cos(cam.lacet) * cp * k; }
        else E.rayonC = borne(E.rayonC * (ecart / n), 0.4, 1.8);
      }
      ecart = n;
      return;
    }
    const k = 2.4 / Math.min(innerWidth, innerHeight * 1.3);
    if (E.libre) {
      E.lacetC -= dx * k;
      E.tangageC = borne(E.tangageC + dy * k * 0.8, -1.35, 1.2);
    } else {
      E.dlc -= dx * k * 1.2;
      if (e.pointerType === "mouse") E.dtc = borne(E.dtc + dy * k * 0.5, -0.5, 0.7);
    }
  });
  const lache = (e) => {
    const d = doigts.get(e.pointerId);
    doigts.delete(e.pointerId);
    ecart = 0;
    if (!doigts.size) { E.prise = false; toile.classList.remove("prise"); }
    if (e.type === "pointerup" && d && pilote() && performance.now() - d.t < 320 && Math.hypot(d.x - d.x0, d.y - d.y0) < 9) vise2(e.clientX, e.clientY);
  };
  ["pointerup", "pointercancel"].forEach((n) => toile.addEventListener(n, lache));
  toile.addEventListener("wheel", (e) => {
    if (!pilote()) return;
    e.preventDefault();
    prends();
    const k = -Math.sign(e.deltaY) * Math.min(1, Math.abs(e.deltaY) / 90) * (0.10 + cam.y * 0.5), cp = Math.cos(cam.tangage);
    E.vx += Math.sin(cam.lacet) * cp * k; E.vy += Math.sin(cam.tangage) * k; E.vz -= Math.cos(cam.lacet) * cp * k;
  }, { passive: false });

  const vole = (b, fin) => {
    const d = Math.hypot(b.x - cam.x, b.y - cam.y, b.z - cam.z);
    E.trajet = { a: { ...cam }, b, t: 0, duree: calme ? 0.01 : borne(1.6 + d * 0.95, 1.8, 5.5), arc: Math.min(0.5, d * 0.10), fin };
  };
  /* Toucher un endroit : on lance un rayon sur le relief et on y vole. */
  const vise2 = (px, py) => {
    const M = S.M, r = toile.getBoundingClientRect(), u = ((px - r.left) / r.width) * 2 - 1, v = 1 - ((py - r.top) / r.height) * 2;
    let d = M.f.map((x, i) => x + M.dx[i] * u + M.dy[i] * v);
    const l = Math.hypot(...d);
    d = d.map((x) => x / l);
    let t = 0.02, hit = null;
    for (let i = 0; i < 400 && t < 12; i++) {
      const x = cam.x + d[0] * t, y = cam.y + d[1] * t, z = cam.z + d[2] * t, h = Math.max(0, S.sol(x, z));
      if (y < h) { hit = [x, h, z, t]; break; }
      t += Math.max(0.006, (y - h) * 0.35);
    }
    if (!hit) return;
    const p = cree("i", "v-cible");
    p.style.cssText = `left:${px - r.left}px;top:${py - r.top}px`;
    scene.append(p);
    setTimeout(() => p.remove(), 900);
    const dh = Math.hypot(d[0], d[2]) || 1, recul = Math.min(0.16, hit[3] * 0.4), x = hit[0] - (d[0] / dh) * recul, z = hit[2] - (d[2] / dh) * recul;
    const y = Math.max(plancher(x, z) + 0.012, hit[1] + recul * 0.42), lacet = Math.atan2(d[0], -d[2]);
    vole({ x, y, z, lacet, tangage: borne(Math.atan2(hit[1] - y, recul) * 0.55, -0.7, 0.5) }, libere);
  };
  const libere = () => { E.libre = true; E.allure ??= 1; E.lacetC = cam.lacet; E.tangageC = cam.tangage; };
  const vers = (i) => {
    E.vue = i;
    Object.assign(E, { libre: false, dl: 0, dlc: 0, dt: 0, dtc: 0, rayon: 1, rayonC: 1 });
    vole(vise(MONDES[E.id].vues[i], performance.now() / 1000), null);
    $$("#v-vues button").forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
  };

  /* Vent : un bruit filtré qui suit la vitesse. Muet tant qu'on ne l'a pas demandé. */
  const son = {
    async bascule() {
      if (!this.c) {
        const c = (this.c = new (window.AudioContext || window.webkitAudioContext)()), n = c.sampleRate * 3, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
        let a = 0;
        for (let i = 0; i < n; i++) { a = a * 0.985 + (Math.random() * 2 - 1) * 0.06; d[i] = a; }
        for (let i = 0; i < 4000; i++) d[i] = d[i] * (i / 4000) + d[n - 4000 + i] * (1 - i / 4000);
        const s = c.createBufferSource();
        s.buffer = b; s.loop = true; s.loopEnd = 3 - 4000 / c.sampleRate;
        this.f = c.createBiquadFilter(); this.f.type = "lowpass"; this.g = c.createGain(); this.g.gain.value = 0;
        s.connect(this.f).connect(this.g).connect(c.destination);
        s.start();
      }
      this.on = !this.on;
      $("#v-son").setAttribute("aria-pressed", String(this.on));
      await (this.on ? this.c.resume() : this.c.suspend());
    },
    regle(v, y) {
      if (!this.on) return;
      const t = this.c.currentTime;
      this.g.gain.setTargetAtTime(0.10 + v * 0.55, t, 0.25);
      this.f.frequency.setTargetAtTime(260 + v * 1500 + y * 160, t, 0.25);
    },
    coupe() { if (this.on) this.bascule(); },
  };

  /* Photo : l'image exacte qu'on a sous les yeux, au format carte postale. */
  let url = null;
  const tirage = (b) => {
    if (!b) return;
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(b);
    const v = MONDES[E.id].vues[E.vue], p = $("#v-photo-carte"), f = new File([b], `longjour-${E.id}.jpg`, { type: "image/jpeg" });
    $("img", p).src = url;
    $("b", p).textContent = voyage(E.id).nom;
    $("span", p).textContent = E.libre ? "Votre cadrage" : v[0];
    const a = $("a", p);
    a.href = url;
    a.download = f.name;
    a.onclick = (e) => { if (tactile && navigator.canShare?.({ files: [f] })) { e.preventDefault(); navigator.share({ files: [f] }).catch(() => null); } };
    p.hidden = false;
    if (!calme) p.animate([{ transform: "translateY(-40vh) rotate(9deg) scale(1.5)", opacity: 0 }, { transform: "rotate(-3deg)", opacity: 1 }], { duration: 900, easing: "cubic-bezier(.16,1,.3,1)" });
  };

  /* Le téléphone comme une fenêtre : on le bouge, la vue suit. */
  const oriente = (e) => {
    if (e.alpha == null || !E.libre) return;
    const r = Math.PI / 180, a = e.alpha * r, b = e.beta * r, g = e.gamma * r;
    const fx = -(Math.cos(a) * Math.sin(g) + Math.sin(a) * Math.sin(b) * Math.cos(g)), fy = -(Math.sin(a) * Math.sin(g) - Math.cos(a) * Math.sin(b) * Math.cos(g)), fz = -Math.cos(b) * Math.cos(g);
    const l = Math.atan2(fx, fy), t = Math.asin(borne(fz, -1, 1));
    if (E.gyro.l != null) { E.lacetC += angle(E.gyro.l, l); E.tangageC = borne(E.tangageC + t - E.gyro.t, -1.35, 1.2); }
    E.gyro.l = l; E.gyro.t = t;
  };
  const gyro = async () => {
    const b = $("#v-gyro");
    if (E.gyro) { removeEventListener("deviceorientation", oriente); E.gyro = null; b.setAttribute("aria-pressed", "false"); return; }
    try { if (window.DeviceOrientationEvent?.requestPermission && (await DeviceOrientationEvent.requestPermission()) !== "granted") return; } catch { return; }
    prends();
    E.gyro = {};
    addEventListener("deviceorientation", oriente);
    b.setAttribute("aria-pressed", "true");
  };
  $("#v-gyro").hidden = !tactile || !("DeviceOrientationEvent" in window);

  const manche = $("#v-manche"), pouce = $("i", manche);
  const tire = (e) => {
    const r = manche.getBoundingClientRect(), R = r.width / 2;
    let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    T.av = -y; T.co = x;
    pouce.style.transform = `translate(${x * R * 0.55}px,${y * R * 0.55}px)`;
  };
  manche.addEventListener("pointerdown", (e) => { manche.setPointerCapture(e.pointerId); prends(); tire(e); });
  manche.addEventListener("pointermove", (e) => { if (manche.hasPointerCapture(e.pointerId)) tire(e); });
  ["pointerup", "pointercancel"].forEach((n) => manche.addEventListener(n, () => { T.av = T.co = 0; pouce.style.transform = ""; }));

  let retour = null;
  const entre = (id) => {
    if (mort || !moteur()) return false;
    const v = voyage(id);
    retour = E.hote && E.hote !== scene ? { hote: E.hote, id: E.id } : null;
    $("#v-nom").textContent = v.nom;
    $("#v-prix").textContent = `${euro(prix(v))}, vols compris`;
    $("#v-vues").innerHTML = MONDES[id].vues.map((q, i) => `<button type="button" data-vue="${i}" aria-pressed="${i === 0}">${q[0]}</button>`).join("");
    $("#v-photo-carte").hidden = true;
    vol.classList.remove("libre");
    vol.dataset.id = id;
    vol.showModal();
    document.documentElement.classList.add("fige");
    if (E.id !== id) scene.style.backgroundImage = `url(img/${etat.nuit ? "nuit" : "vue"}-${v.img}.webp)`;
    E.libre = false;
    E.rayonC = 1;
    montre(scene, id);
    vol.focus();
    return true;
  };
  const sort = () => {
    if (!vol.open) return;
    vol.close();
  };
  vol.addEventListener("close", () => {
    touches.clear();
    son.coupe();
    if (E.gyro) gyro();
    Object.assign(E, { libre: false, trajet: null, dlc: 0, dtc: 0, vue: 0 });
    if (!$("#fiche").open) document.documentElement.classList.remove("fige");
    if (retour && !mort) montre(retour.hote, retour.id);
    else E.hote = null;
  });
  vol.addEventListener("keydown", (e) => {
    if (e.code === "Escape" || e.target.closest?.("a, button") && (e.code === "Space" || e.code === "Enter")) return;
    if (/^(Key[WASDEQC]|Arrow|Space|Shift)/.test(e.code) && !e.ctrlKey && !e.metaKey) {
      if (!e.code.startsWith("Shift")) { e.preventDefault(); prends(); }
      touches.add(e.code);
    }
  });
  addEventListener("keyup", (e) => touches.delete(e.code));
  addEventListener("blur", () => touches.clear());
  vol.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || !E.pret && b.id !== "v-fermer") return;
    if (b.id === "v-fermer") sort();
    else if (b.id === "v-choisir") { const id = E.id; retour = null; sort(); C.choisit(id); }
    else if (b.id === "v-son") son.bascule();
    else if (b.id === "v-gyro") gyro();
    else if (b.id === "v-photo") { E.photo = true; if (!calme) $("#v-eclair").animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 420, easing: "ease-out" }); }
    else if (b.id === "v-jeter") $("#v-photo-carte").hidden = true;
    else if (b.dataset.vue) vers(+b.dataset.vue);
    else if (b.dataset.volHeure) heure(+b.dataset.volHeure);
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-vol]");
    if (b) entre(b.dataset.vol || etat.voyage) || C.fiche()?.ouvre(b.dataset.vol || etat.voyage, b);
  });
  document.addEventListener("visibilitychange", lance);
  if (!document.createElement("canvas").getContext("webgl2")) mort = true;
  document.documentElement.classList.toggle("sans-vol", mort);

  return {
    mort: () => mort,
    montre, entre, heure,
    jour: (id) => JOUR[id],
    pret: (id) => E.pret && E.id === id,
    dans: (h) => E.hote === h && E.pret,
    quitte(h) { if (E.hote === h) E.hote = null; },
    zoome(k) { E.rayonC = k; },
    /* Appelé à chaque image de la séquence cinéma. Rend l'heure qu'il est là-bas quand la 3D a pris le relais. */
    cine(p, hote) {
      E.cineP = p;
      if (mort || pilote() || $("#fiche").open) return null;
      if (E.hote !== hote) montre(hote, "tuamotu");
      if (!E.pret || E.id !== "tuamotu") return null;
      if (!E.cineOk) prepare();
      if (!court) lance();
      return cielA(p).h;
    },
    /* Appelé à chaque image de l'ouverture. Rend vrai quand la 3D a pris le relais. */
    film(p, h, zone, haut, roulis) {
      E.film ??= {};
      Object.assign(E.film, { p, zone, haut, roulis });
      const hote = $("#vif"), la = !pilote() && !$("#fiche").open;
      if (E.hote !== hote && la && (E.parti || p > 0.12) && p < 0.999) { E.heureFilm = h; montre(hote, "fuji"); }
      const oui = E.hote === hote && E.pret && E.id === "fuji" && la;
      if (!oui) E.film.im = 0;
      if (oui !== E.film.la) { E.film.la = oui; hote.classList.toggle("la", oui); if (oui) { E.saute = true; lance(); } }
      if (oui && !court) lance();
      return oui && E.film.im > 2;
    },
    amorce(h) { if (!navigator.connection?.saveData) E.parti = true; if (!E.hote && !navigator.connection?.saveData) { E.heureFilm = h; montre($("#vif"), "fuji"); } },
  };
};
