window.Jeux = (C) => {
  const { villes, voyages, photos, objets } = window.LJ;
  const { Toile, TERRE } = window.Ciel;
  const { $, $$, euro, borne, mel, cree, voyage, etat, calme, calendrier, prix, proche } = C;

  const rad = Math.PI / 180;
  const vec = (la, lo) => [Math.cos(la * rad) * Math.sin(lo * rad), Math.sin(la * rad), Math.cos(la * rad) * Math.cos(lo * rad)];
  const G = { lon: 40, lat: 20, vLon: 0, vLat: 0, but: null, vis: false, arc: 1, tour: 0, sel: null };
  const planete = $("#planete");
  const routes = $("#routes");
  const ctx = routes.getContext("2d");
  const zone = $("#terre");
  const AVION = new Path2D("M17 0C17-1.7 14-2.2 11-2.2L5-2.2-3-13-6.5-13-2-2.2-9-2-12-6-14.5-6-13 0-14.5 6-12 6-9 2-2 2.2-6.5 13-3 13 5 2.2 11 2.2C14 2.2 17 1.7 17 0Z");
  let globe = null;

  $("#villes").innerHTML = voyages.map((v) => `<li><button type="button" data-g="${v.id}">${v.nom}</button></li>`).join("");
  $("#reperes").innerHTML = voyages.map((v) => `<button type="button" data-g="${v.id}" tabindex="-1"><span>${v.nom}</span></button>`).join("");

  const angle = (p, q) => Math.acos(borne(p[0] * q[0] + p[1] * q[1] + p[2] * q[2], -1, 1));
  const heureLa = (tz) => {
    const o = { hour: "2-digit", minute: "2-digit", timeZone: tz };
    try {
      return new Date().toLocaleTimeString("fr-FR", o);
    } catch {
      return new Date().toLocaleTimeString("fr-FR", { ...o, timeZone: "America/Godthab" });
    }
  };

  const vise = (id, tourne = true) => {
    const v = voyage(id);
    const a = villes.find((x) => x.id === etat.ville);
    G.sel = v;
    $$("[data-g]").forEach((b) => {
      b.classList.toggle("la", b.dataset.g === id);
      if (b.closest("#villes")) b.setAttribute("aria-pressed", String(b.dataset.g === id));
    });
    const p = vec(a.lat, a.lon);
    const q = vec(v.lat, v.lon);
    const m = [0, 1, 2].map((i) => p[i] * 0.36 + q[i] * 0.64);
    const n = Math.hypot(...m) || 1;
    const lat = Math.asin(m[1] / n) / rad;
    const lon = Math.atan2(m[0], m[2]) / rad;
    if (tourne) {
      G.but = { lat: borne(lat, -48, 52), lon: G.lon + ((((lon - G.lon) % 360) + 540) % 360) - 180 };
      G.arc = calme ? 1 : 0;
    }
    const d = angle(p, q) * 6371;
    const min = Math.round((d / 860 + 0.6) * 6) * 10;
    $("#vol").innerHTML = `<div><dt>Depuis ${a.nom}</dt><dd>${(Math.round(d / 10) * 10).toLocaleString("fr-FR")} km</dd></div><div><dt>En l'air, hors escale</dt><dd>${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")}</dd></div><div><dt>Là-bas, il est</dt><dd>${heureLa(v.tz)}</dd></div><div><dt>${calendrier[proche(v, etat.mois)].long}</dt><dd>${euro(prix(v))}</dd></div><button class="btn btn-n" type="button" data-ouvre="${v.id}">Voir le voyage</button>`;
    if (calme) {
      if (G.but) Object.assign(G, { lon: G.but.lon, lat: G.but.lat, but: null });
      terre(0);
    }
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-g]");
    if (b) vise(b.dataset.g);
  });

  const projette = (p, R, cx, cy) => {
    const cl = Math.cos(G.lat * rad), sl = Math.sin(G.lat * rad), co = Math.cos(G.lon * rad), so = Math.sin(G.lon * rad);
    const x = p[0] * co - p[2] * so;
    const z = p[0] * so + p[2] * co;
    return [cx + x * R, cy - (p[1] * cl - z * sl) * R, z * cl + p[1] * sl];
  };

  const route = (w, h, R) => {
    const v = G.sel;
    if (!v) return;
    const a = villes.find((x) => x.id === etat.ville);
    const p = vec(a.lat, a.lon), q = vec(v.lat, v.lon), o = angle(p, q);
    const e = G.arc < 0.5 ? 2 * G.arc * G.arc : 1 - (-2 * G.arc + 2) ** 2 / 2;
    const pt = (t) => {
      const s1 = Math.sin((1 - t) * o) / Math.sin(o), s2 = Math.sin(t * o) / Math.sin(o), l = 1 + Math.sin(Math.PI * t) * 0.09 * Math.min(1.6, o);
      return projette([0, 1, 2].map((i) => (p[i] * s1 + q[i] * s2) * l), R, w / 2, h / 2);
    };
    const cache = (c) => c[2] < 0 && Math.hypot(c[0] - w / 2, c[1] - h / 2) < R;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.strokeStyle = ctx.fillStyle = "#fff";
    const trait = (t0, t1, n) => {
      ctx.beginPath();
      let leve = true;
      for (let i = 0; i <= n; i++) {
        const c = pt(t0 + ((t1 - t0) * i) / n);
        if (cache(c)) { leve = true; continue; }
        if (leve) ctx.moveTo(c[0], c[1]);
        else ctx.lineTo(c[0], c[1]);
        leve = false;
      }
      ctx.stroke();
    };
    /* La route se trace, puis l'avion la refait sans fin en laissant sa traînée. */
    const pose = G.arc >= 1, u = pose ? Math.min(1, G.tour) : e;
    ctx.globalAlpha = pose ? 0.42 : 1;
    trait(0, e, 90);
    ctx.globalAlpha = 1;
    if (pose && !calme) { ctx.lineWidth = 4; for (let i = 0; i < 6; i++) { ctx.globalAlpha = (i + 1) / 6; trait(Math.max(0, u - 0.24 + i * 0.04), Math.max(0, u - 0.2 + i * 0.04), 6); } ctx.globalAlpha = 1; }
    const d0 = pt(0), der = pt(u), av = pt(Math.max(0, u - 0.012));
    if (!cache(d0)) { ctx.beginPath(); ctx.arc(d0[0], d0[1], 5, 0, 7); ctx.fill(); }
    if (!cache(der) && !calme && u > 0.012) {
      ctx.save();
      ctx.translate(der[0], der[1]);
      ctx.rotate(Math.atan2(der[1] - av[1], der[0] - av[0]));
      ctx.fill(AVION);
      ctx.restore();
    }
  };

  function terre(dt) {
    if (!globe?.ok || !globe.pret) return;
    if (G.but && !G.prise) {
      const k = 1 - Math.exp(-dt * 2.6);
      G.lon += (G.but.lon - G.lon) * k;
      G.lat += (G.but.lat - G.lat) * k;
      if (Math.abs(G.but.lon - G.lon) + Math.abs(G.but.lat - G.lat) < 0.05) G.but = null;
    } else if (!G.prise) {
      G.lon += G.vLon * dt;
      G.lat = borne(G.lat + G.vLat * dt, -75, 75);
      const f = Math.exp(-dt * 1.9);
      G.vLon *= f;
      G.vLat *= f;
    }
    if (G.arc < 1) { G.arc = Math.min(1, G.arc + dt / 2.1); G.tour = 1; }
    else G.tour = (G.tour + dt / 6.5) % 1.12;
    const w = planete.clientWidth, h = planete.clientHeight, R = Math.min(w, h) * 0.43;
    globe.f("uRay", R / h);
    globe.f("uVue", G.lon * rad, G.lat * rad);
    globe.dessine();
    const r = Math.min(devicePixelRatio || 1, 2);
    if (routes.width !== Math.round(w * r) || routes.height !== Math.round(h * r)) {
      routes.width = Math.round(w * r);
      routes.height = Math.round(h * r);
    }
    ctx.setTransform(r, 0, 0, r, 0, 0);
    ctx.clearRect(0, 0, w, h);
    route(w, h, R);
    $$("#reperes button").forEach((b, i) => {
      const c = projette(vec(voyages[i].lat, voyages[i].lon), R, w / 2, h / 2);
      b.style.transform = `translate(${c[0].toFixed(1)}px,${c[1].toFixed(1)}px)`;
      b.classList.toggle("cache", c[2] < 0.08);
    });
  }

  const lanceGlobe = async () => {
    globe = new Toile(planete, TERRE, { alpha: true, max: 2 });
    vise(etat.voyage);
    if (!globe.ok) { zone.classList.add("sans"); return; }
    const a = globe.unite("tT"), b = globe.unite("tR");
    const [t, r] = await Promise.all([globe.image("img/terre.webp"), globe.image("img/altitude.webp")]);
    globe.pose(a, t);
    globe.pose(b, r);
    globe.pret = true;
    planete.classList.add("pret");
    vise(etat.voyage);
  };
  new IntersectionObserver((e) => {
    G.vis = e[0].isIntersecting;
    if (G.vis && !globe) lanceGlobe().catch(() => zone.classList.add("sans"));
  }, { rootMargin: "300px 0px" }).observe($("#globe"));

  zone.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    G.prise = { x: e.clientX, y: e.clientY, t: performance.now() };
    G.but = null;
    G.vLon = G.vLat = 0;
    zone.setPointerCapture(e.pointerId);
  });
  zone.addEventListener("pointermove", (e) => {
    if (!G.prise) return;
    const k = 57 / (Math.min(planete.clientWidth, planete.clientHeight) * 0.43);
    const t = performance.now(), dt = Math.max(0.008, (t - G.prise.t) / 1000);
    const dx = -(e.clientX - G.prise.x) * k, dy = (e.clientY - G.prise.y) * k;
    G.lon += dx;
    G.lat = borne(G.lat + dy, -75, 75);
    G.vLon = mel(G.vLon, dx / dt, 0.4);
    G.vLat = mel(G.vLat, dy / dt, 0.4);
    G.prise = { x: e.clientX, y: e.clientY, t };
    if (calme) terre(0);
  });
  ["pointerup", "pointercancel"].forEach((n) => zone.addEventListener(n, () => {
    if (G.prise && performance.now() - G.prise.t > 90) G.vLon = G.vLat = 0;
    G.prise = null;
  }));

  const table = $("#table");
  const PLACES = [[0.1, 0.24, -8], [0.27, 0.68, 5], [0.41, 0.25, 3], [0.57, 0.7, -6], [0.74, 0.24, 7], [0.9, 0.62, -4], [0.09, 0.78, 9], [0.42, 0.8, -3], [0.26, 0.2, 11], [0.58, 0.2, -10], [0.75, 0.78, 4], [0.91, 0.2, 8]];
  const PLACES_M = [[0.28, 0.1, -7], [0.72, 0.17, 6], [0.3, 0.27, 4], [0.73, 0.35, -5], [0.27, 0.45, -4], [0.72, 0.53, 7], [0.3, 0.63, 6], [0.73, 0.71, -6], [0.28, 0.81, -3], [0.72, 0.89, 9], [0.3, 0.95, -9], [0.6, 0.06, 3]];
  const PLACES_6 = [[0.28, 0.16, -7], [0.72, 0.19, 6], [0.29, 0.49, 4], [0.72, 0.52, -5], [0.28, 0.82, -4], [0.72, 0.84, 7]];
  const ordre = ["3b", "4a", "2a", "6b", "5b", "1b", "3c", "5a", "1a", "6a", "2c", "4b"];
  let pile = 20, tL = 0, tH = 0, tVis = false, jete = calme;

  const poseC = (c) => {
    c.el.style.transform = `translate3d(${(c.x - c.l / 2).toFixed(1)}px,${(c.y - c.h / 2).toFixed(1)}px,0) rotate(${c.a.toFixed(2)}deg)`;
  };
  const cliches = ordre.map((id) => {
    const p = photos.find((x) => x.id === id);
    const el = cree("button", "cliche", `<span class="c-corps"><span class="c-face"><img src="img/photo-${p.id}.webp" alt="" width="760" height="760" loading="lazy" draggable="false"><b>${p.nom}</b><small>${voyage(p.v).nom}</small></span><span class="c-dos"><b>${p.nom}</b><span><small>Où</small>${p.ou}</span><span><small>Quand</small>${p.heure}</span><span><small>Réglage</small>${p.reglage}</span><span class="c-conseil">${p.conseil}</span></span></span>`);
    el.type = "button";
    el.setAttribute("aria-label", `${p.nom}, ${voyage(p.v).nom}. Au dos : ${p.ou}, ${p.heure}, ${p.reglage}. ${p.conseil}`);
    el.setAttribute("aria-pressed", "false");
    table.append(el);
    const c = { el, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, l: 0, h: 0 };
    let g = null;
    el.addEventListener("pointerdown", (e) => {
      const r = table.getBoundingClientRect();
      g = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, ox: e.clientX - r.left - c.x, oy: e.clientY - r.top - c.y };
      el.style.zIndex = ++pile;
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener("pointermove", (e) => {
      if (!g || e.pointerId !== g.id) return;
      if (!c.pris) {
        if (Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 6) return;
        c.pris = true;
        el.classList.add("pris");
      }
      const t = performance.now(), dt = Math.max(0.008, (t - g.t) / 1000), dx = e.clientX - g.x, dy = e.clientY - g.y;
      c.x += dx;
      c.y += dy;
      c.vx = mel(c.vx, dx / dt, 0.35);
      c.vy = mel(c.vy, dy / dt, 0.35);
      c.va += ((g.ox * dy - g.oy * dx) / c.l ** 2) * 55;
      c.dort = false;
      Object.assign(g, { x: e.clientX, y: e.clientY, t });
      if (calme) { c.va = 0; poseC(c); }
    });
    const lache = () => {
      if (!g) return;
      if (c.pris && (calme || performance.now() - g.t > 80)) c.vx = c.vy = 0;
      const elan = Math.hypot(c.vx, c.vy), frein = Math.min(1, 1500 / (elan || 1));
      c.vx *= frein;
      c.vy *= frein;
      c.va = borne(c.va, -240, 240);
      c.bougea = !!c.pris;
      c.pris = false;
      el.classList.remove("pris");
      g = null;
    };
    el.addEventListener("pointerup", lache);
    el.addEventListener("pointercancel", lache);
    el.addEventListener("click", () => {
      if (c.bougea) { c.bougea = false; return; }
      el.setAttribute("aria-pressed", String(el.classList.toggle("dos")));
      el.style.zIndex = ++pile;
    });
    return c;
  });
  new ResizeObserver(() => {
    if (table.clientWidth === tL) return;
    tL = table.clientWidth;
    tH = table.clientHeight;
    const P = innerWidth <= 720 ? [...PLACES_6, ...PLACES_M.slice(6)] : tL < 720 ? PLACES_M : PLACES;
    cliches.forEach((c, i) => {
      c.l = c.el.offsetWidth;
      c.h = c.el.offsetHeight;
      c.bx = borne(P[i][0] * tL, c.l / 2 + 8, tL - c.l / 2 - 8);
      c.by = borne(P[i][1] * tH, c.h / 2 + 8, tH - c.h / 2 - 8);
      Object.assign(c, { x: c.bx, y: c.by, a: P[i][2], vx: 0, vy: 0, va: 0 });
      poseC(c);
    });
  }).observe(table);
  new IntersectionObserver((e) => {
    tVis = e[0].isIntersecting;
    if (e[0].intersectionRatio < 0.18 || jete) return;
    jete = true;
    cliches.forEach((c, i) => {
      const s = i % 2 ? 1 : -1;
      c.jx = (c.bx - tL * 0.5) * 3.4;
      c.jy = (c.by - tH * 0.5) * 3.4;
      c.ja = -s * 88;
      c.attend = 0.1 + i * 0.06;
      c.x = tL * 0.5;
      c.y = tH * 0.5;
      c.a += s * 26;
      c.dort = false;
    });
  }, { threshold: [0, 0.2] }).observe(table);

  const photosPhy = (dt) => {
    for (const c of cliches) {
      if (c.dort) continue;
      if (c.attend !== undefined) {
        c.attend -= dt;
        if (c.attend <= 0) Object.assign(c, { vx: c.jx, vy: c.jy, va: c.ja, attend: undefined });
        poseC(c);
        continue;
      }
      if (!c.pris) {
        const f = Math.exp(-dt * 3.4), m = c.l * 0.44, n = c.h * 0.44;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vx *= f;
        c.vy *= f;
        if (c.x < m || c.x > tL - m) {
          c.va += (c.x < m ? 1 : -1) * c.vy * 0.06;
          c.vx = (c.x < m ? 1 : -1) * Math.abs(c.vx) * 0.45;
          c.x = borne(c.x, m, tL - m);
        }
        if (c.y < n || c.y > tH - n) {
          c.va += (c.y < n ? -1 : 1) * c.vx * 0.06;
          c.vy = (c.y < n ? 1 : -1) * Math.abs(c.vy) * 0.45;
          c.y = borne(c.y, n, tH - n);
        }
      }
      c.a += c.va * dt;
      c.va *= Math.exp(-dt * 3.4);
      if (!c.pris && Math.abs(c.vx) + Math.abs(c.vy) + Math.abs(c.va) < 0.6) c.dort = true;
      poseC(c);
    }
  };

  const fond = $("#fond");
  const corps = [];
  const V = { eveil: 0, vis: false, tire: null };
  const local = (e) => {
    const r = fond.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  $("#objets").innerHTML = objets.map((o) => `<li><img src="img/objet-${o.id}.webp" alt="" width="${o.w}" height="${o.h}" loading="lazy"><span><b>${o.nom}</b><small>${o.texte}</small><small class="conseil" data-c="${o.id}"></small></span><button type="button" class="btn btn-o" data-o="${o.id}" aria-pressed="false"></button></li>`).join("");

  const ajoute = (o) => {
    const W = fond.clientWidth, u = o.u * W, m = Math.max(o.w, o.h), el = cree("img", "corps");
    el.src = `img/objet-${o.id}.webp`;
    el.alt = o.nom;
    el.draggable = false;
    const b = {
      o, el, w: (o.w / m) * u, h: (o.h / m) * u,
      x: W * (0.34 + 0.32 * Math.random()), y: calme ? fond.clientHeight * 0.5 : -u * 0.7,
      vx: (Math.random() - 0.5) * 120, vy: 0, a: (Math.random() - 0.5) * 0.7, va: (Math.random() - 0.5) * 3,
      ii: 1 / (0.09 * u * u), c: o.cercles.map(([x, y, r]) => [x * u, y * u, r * u]),
    };
    el.style.width = `${b.w}px`;
    el.style.height = `${b.h}px`;
    el.style.transform = `translate3d(${b.x - b.w / 2}px,${b.y - b.h / 2}px,0)`;
    fond.append(el);
    corps.push(b);
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      const [px, py] = local(e), c = Math.cos(-b.a), s = Math.sin(-b.a), dx = px - b.x, dy = py - b.y;
      V.tire = { b, lx: dx * c - dy * s, ly: dx * s + dy * c, x: px, y: py };
      V.eveil = 4;
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener("pointermove", (e) => {
      if (V.tire?.b !== b) return;
      [V.tire.x, V.tire.y] = local(e);
      V.eveil = 4;
    });
    ["pointerup", "pointercancel"].forEach((n) => el.addEventListener(n, () => { V.tire = null; }));
    V.eveil = 6;
  };

  const choc = (a, b, px, py, nx, ny, pen) => {
    const rx = px - a.x, ry = py - a.y, sx = b ? px - b.x : 0, sy = b ? py - b.y : 0;
    const vx = a.vx - a.va * ry - (b ? b.vx - b.va * sy : 0);
    const vy = a.vy + a.va * rx - (b ? b.vy + b.va * sx : 0);
    const vn = vx * nx + vy * ny;
    const part = b ? 0.5 : 1, corr = Math.max(0, pen - 0.6) * 0.32 * part;
    a.x += nx * corr;
    a.y += ny * corr;
    if (b) { b.x -= nx * corr; b.y -= ny * corr; }
    if (vn > 0) return;
    const inertie = (ux, uy) => 1 + (rx * uy - ry * ux) ** 2 * a.ii + (b ? 1 + (sx * uy - sy * ux) ** 2 * b.ii : 0);
    const pousse = (ix, iy) => {
      a.vx += ix;
      a.vy += iy;
      a.va += (rx * iy - ry * ix) * a.ii;
      if (b) { b.vx -= ix; b.vy -= iy; b.va -= (sx * iy - sy * ix) * b.ii; }
    };
    const j = (-(1 + (vn < -140 ? 0.28 : 0)) * vn) / inertie(nx, ny);
    pousse(nx * j, ny * j);
    const tx = -ny, ty = nx, jt = borne(-(vx * tx + vy * ty) / inertie(tx, ty), -0.5 * j, 0.5 * j);
    pousse(tx * jt, ty * jt);
  };

  const valisePhy = (dt) => {
    if (V.eveil <= 0 || !corps.length) return;
    V.eveil -= dt;
    const W = fond.clientWidth, H = fond.clientHeight, h = dt / 6;
    for (let q = 0; q < 6; q++) {
      for (const b of corps) {
        b.vy += 2300 * h;
        const c0 = Math.cos(b.a), s0 = Math.sin(b.a);
        if (V.tire?.b === b) {
          const rx = V.tire.lx * c0 - V.tire.ly * s0, ry = V.tire.lx * s0 + V.tire.ly * c0;
          const fx = (V.tire.x - b.x - rx) * 420 - (b.vx - b.va * ry) * 30, fy = (V.tire.y - b.y - ry) * 420 - (b.vy + b.va * rx) * 30;
          b.vx += fx * h;
          b.vy += fy * h;
          b.va += (rx * fy - ry * fx) * b.ii * h;
        }
        b.vx *= Math.exp(-h * 0.5);
        b.va *= Math.exp(-h * 1.8);
        b.x += b.vx * h;
        b.y += b.vy * h;
        b.a += b.va * h;
        const c = Math.cos(b.a), s = Math.sin(b.a);
        b.m = b.c.map(([x, y, r]) => [b.x + x * c - y * s, b.y + x * s + y * c, r]);
      }
      corps.forEach((a, i) => {
        for (const [x, y, r] of a.m) {
          if (x - r < 0) choc(a, null, 0, y, 1, 0, r - x);
          if (x + r > W) choc(a, null, W, y, -1, 0, x + r - W);
          if (y + r > H) choc(a, null, x, H, 0, -1, y + r - H);
        }
        for (let k = i + 1; k < corps.length; k++) {
          for (const p of a.m) for (const c of corps[k].m) {
            const dx = p[0] - c[0], dy = p[1] - c[1], d = Math.hypot(dx, dy) || 1, pen = p[2] + c[2] - d;
            if (pen > 0) choc(a, corps[k], c[0] + (dx / d) * c[2], c[1] + (dy / d) * c[2], dx / d, dy / d, pen);
          }
        }
      });
    }
    for (const b of corps) b.el.style.transform = `translate3d(${(b.x - b.w / 2).toFixed(1)}px,${(b.y - b.h / 2).toFixed(1)}px,0) rotate(${b.a.toFixed(4)}rad)`;
  };

  $("#objets").addEventListener("click", (e) => {
    const k = e.target.closest("[data-o]");
    if (!k) return;
    const o = objets.find((x) => x.id === k.dataset.o), i = etat.objets.indexOf(o.id);
    if (i < 0) {
      etat.objets.push(o.id);
      ajoute(o);
    } else {
      etat.objets.splice(i, 1);
      const [b] = corps.splice(corps.findIndex((c) => c.o === o), 1);
      b.el.animate([{ transform: b.el.style.transform }, { transform: `translate3d(${b.x - b.w / 2}px,${-b.h * 1.4}px,0) rotate(${b.a + 0.5}rad)` }], { duration: calme ? 1 : 520, easing: "cubic-bezier(.5,0,.9,.5)" }).finished.finally(() => b.el.remove());
      V.eveil = 5;
    }
    if (calme) for (let q = 0; q < 240; q++) valisePhy(1 / 60);
    C.recolle();
    C.maj();
  });
  new IntersectionObserver((e) => { V.vis = e[0].isIntersecting; }).observe(fond);
  let largeur = 0;
  new ResizeObserver(() => {
    const W = fond.clientWidth;
    if (largeur && W !== largeur && corps.length) {
      corps.splice(0).forEach((b) => b.el.remove());
      etat.objets.forEach((id) => ajoute(objets.find((o) => o.id === id)));
    }
    largeur = W;
  }).observe(fond);

  return {
    vise,
    globe: G,
    pas(dt) {
      if (G.vis) terre(dt);
      if (tVis) photosPhy(dt);
      if (V.vis) valisePhy(dt);
    },
  };
};
