(() => {
  const { villes, classes, voyages, objets, icones } = window.LJ;
  const $ = (q, r = document) => r.querySelector(q);
  const $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const euro = (n) => Math.round(n).toLocaleString("fr-FR") + "\u00a0€";
  const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mel = (a, b, t) => a + (b - a) * t;
  const pas = (a, b, x) => {
    const t = borne((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const cree = (tag, classe, html = "") => {
    const e = document.createElement(tag);
    e.className = classe;
    e.innerHTML = html;
    return e;
  };
  $$("[data-i]").forEach((s) => (s.innerHTML = icones[s.dataset.i]));
  const suite = () => {
    if (scrollY < 60) return;
    document.documentElement.classList.add("suite");
    removeEventListener("scroll", suite);
  };
  addEventListener("scroll", suite, { passive: true });
  suite();

  const NOMS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const auj = new Date();
  const calendrier = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(auj.getFullYear(), auj.getMonth() + 1 + i, 1);
    return { m: d.getMonth(), nom: NOMS[d.getMonth()], long: `${NOMS[d.getMonth()]} ${d.getFullYear()}` };
  });
  const voyage = (id) => voyages.find((v) => v.id === id);
  const ouvert = (v, i) => v.mois[calendrier[i].m] > 0;
  const proche = (v, i) => {
    for (let k = 0; k < 12; k++) if (ouvert(v, (i + k) % 12)) return (i + k) % 12;
    return 0;
  };
  const etat = { voyage: "fuji", ville: "CDG", mois: calendrier.findIndex((c) => c.m === 9), classe: "eco", pax: 2, nom: "", objets: [], sieges: [], vu: false, nuit: false };
  const prix = (v, i = etat.mois) => Math.round((v.base * v.mois[calendrier[proche(v, i)].m] + villes.find((x) => x.id === etat.ville).plus) / 10) * 10;
  try {
    const g = JSON.parse(sessionStorage.getItem("longjour") || "{}");
    if (voyage(g.voyage) && villes.some((x) => x.id === g.ville) && calendrier[g.mois]) Object.assign(etat, { voyage: g.voyage, ville: g.ville, mois: g.mois, vu: !!g.vu });
  } catch {
    sessionStorage.removeItem("longjour");
  }
  const souris = { x: 0, y: 0 };
  addEventListener("pointermove", (e) => {
    souris.x = e.clientX / innerWidth - 0.5;
    souris.y = e.clientY / innerHeight - 0.5;
  }, { passive: true });

  const C = { $, $$, euro, borne, mel, pas, cree, calme, calendrier, voyage, ouvert, proche, prix, etat, souris, maj, recolle, lumiere };
  let film = null, fiche = null, jeux = null;
  C.fiche = () => fiche;
  C.choisit = async (id) => {
    Object.assign(etat, { voyage: id, mois: proche(voyage(id), etat.mois), vu: true });
    recolle();
    maj();
    await fiche.ferme();
    $("#reserver").scrollIntoView({ behavior: calme ? "auto" : "smooth" });
  };

  const vueDe = (v) => `img/${etat.nuit ? "carte-n" : "carte-"}${v.img}.webp`;
  $("#allee").innerHTML = voyages.map((v) => `<li><button type="button" class="hublot" data-ouvre="${v.id}"><span class="cadre"><i class="ombre" aria-hidden="true"></i><span class="verre"><img src="${vueDe(v)}" alt="${v.nom}, ${v.pays}, vu du ciel" width="640" height="800" loading="lazy"><i class="eclat"></i></span><span class="store" aria-hidden="true"></span><img class="anneau" src="img/hublot.webp" alt="" width="640" height="842"></span><span class="h-nom">${v.nom}</span><span class="h-pays">${v.pays}<br>${v.nuits} nuits</span><span class="h-prix"><b data-prix="${v.id}"></b><small data-nuit="${v.id}"></small></span><span class="h-voir">Voir le voyage</span></button></li>`).join("");
  const hublots = $$(".hublot");
  const stores = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("leve");
    stores.unobserve(e.target);
  }), { threshold: 0.4 });
  hublots.forEach((b) => {
    stores.observe(b);
    const penche = (x, y) => {
      b.style.setProperty("--px", x.toFixed(3));
      b.style.setProperty("--py", y.toFixed(3));
    };
    b.addEventListener("pointermove", (e) => {
      const r = b.getBoundingClientRect();
      penche((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
    });
    b.addEventListener("pointerleave", () => penche(0, 0));
  });

  let tour = 0;
  function lumiere(nuit, source) {
    if (nuit === etat.nuit) return;
    etat.nuit = nuit;
    const moi = ++tour;
    $$("[data-lumiere]").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.lumiere === "nuit") === nuit)));
    $("#sejours").classList.toggle("nuit", nuit);
    if (source !== "film") film?.lumiere(nuit);
    fiche?.lumiere(nuit);
    hublots.forEach((b, i) => {
      const im = $(".verre img", b), url = vueDe(voyage(b.dataset.ouvre)), leve = b.classList.contains("leve");
      if (calme || !leve || fiche?.ouverte()) {
        im.src = url;
        return;
      }
      setTimeout(async () => {
        b.classList.remove("leve");
        const neuf = new Image();
        neuf.src = url;
        await Promise.all([neuf.decode().catch(() => null), new Promise((r) => setTimeout(r, 620))]);
        if (moi === tour) im.src = url;
        b.classList.add("leve");
      }, i * 90);
    });
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-lumiere]");
    if (b) lumiere(b.dataset.lumiere === "nuit");
  });

  $("#classes").innerHTML = classes.map((c) => `<label><input type="radio" name="classe" value="${c.id}"${c.id === etat.classe ? " checked" : ""}><span><b>${c.nom}</b><small>${c.texte}</small><strong>${c.plus ? "+ " + euro(c.plus) : "Compris"}</strong></span></label>`).join("");
  const RANGS = { affaires: [2, 3, 4, 5], premium: [20, 21, 22, 23], eco: [31, 32, 33, 34, 35, 36, 37, 38] };
  const occupe = (txt) => {
    let h = 7;
    for (const c of txt) h = Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    return ((h ^ (h >>> 13)) >>> 0) % 100 < 38;
  };
  const plan = () => {
    const r = RANGS[etat.classe], date = calendrier[etat.mois].long;
    const L = r.flatMap((n) => [`${n}A`, `${n}K`]).filter((s) => !occupe(etat.voyage + date + s));
    etat.sieges = etat.sieges.filter((s) => L.includes(s)).slice(-etat.pax);
    for (const s of L) if (etat.sieges.length < etat.pax && !etat.sieges.includes(s)) etat.sieges.push(s);
    $("#plan").innerHTML = ["A", "K"].map((l) => `<div>${r.map((n) => {
      const s = n + l, ok = L.includes(s);
      return `<button type="button" data-s="${s}" aria-pressed="${etat.sieges.includes(s)}"${ok ? "" : " disabled"} aria-label="Hublot ${s}${ok ? "" : ", déjà pris"}">${s}</button>`;
    }).join("")}</div>`).join("");
    $("#plan-note").textContent = L.length < etat.pax ? `Il ne reste que ${L.length} hublot${L.length > 1 ? "s" : ""} dans cette cabine en ${date}. Essayez une autre cabine ou un autre mois.` : `${L.length} hublots libres sur ${r.length * 2} dans cette cabine en ${date}.`;
    return L.length >= etat.pax;
  };
  $("#plan").addEventListener("click", (e) => {
    const s = e.target.closest("[data-s]")?.dataset.s;
    if (!s || etat.sieges.includes(s)) return;
    etat.sieges = [...etat.sieges, s].slice(-etat.pax);
    recolle();
    maj();
    $(`[data-s="${s}"]`).focus();
  });

  let affiche = 0, rafT = 0;
  const compte = (n) => {
    cancelAnimationFrame(rafT);
    const de = affiche, t0 = performance.now(), sortie = $("#total");
    if (calme || !de) {
      affiche = n;
      sortie.textContent = euro(n);
      return;
    }
    const f = (t) => {
      const k = borne((t - t0) / 420);
      affiche = mel(de, n, 1 - (1 - k) ** 3);
      sortie.textContent = euro(affiche);
      if (k < 1) rafT = requestAnimationFrame(f);
    };
    rafT = requestAnimationFrame(f);
  };
  const code = (txt) => {
    let h = 11, y = 0, d = "";
    for (const c of txt) h = (h * 33 + c.charCodeAt(0)) >>> 0;
    const ref = "LJ" + h.toString(36).toUpperCase().slice(0, 4).padStart(4, "7");
    for (let i = 0; i < 44; i++) {
      h = (Math.imul(h, 1103515245) + 12345) >>> 0;
      const l = 1 + ((h >>> 16) % 3);
      d += `M0 ${y}h100v${l}h-100z`;
      y += l + 1 + ((h >>> 20) % 2);
    }
    $("#b-code").setAttribute("viewBox", `0 0 100 ${y}`);
    $("#b-code").innerHTML = `<path d="${d}" fill="currentColor"/>`;
    return ref;
  };
  const options = (sel, liste, val) => {
    sel.innerHTML = liste.map(([v, n, off]) => `<option value="${v}"${off ? " disabled" : ""}>${n}</option>`).join("");
    sel.value = val;
  };

  function maj() {
    const v = voyage(etat.voyage);
    etat.mois = proche(v, etat.mois);
    const vi = villes.find((x) => x.id === etat.ville), cl = classes.find((c) => c.id === etat.classe), mo = calendrier[etat.mois];
    ["#d-ville", "#s-ville", "#c-ville"].forEach((s) => options($(s), villes.map((x) => [x.id, x.nom]), etat.ville));
    ["#d-mois", "#s-mois"].forEach((s) => options($(s), calendrier.map((c, i) => [i, c.long]), etat.mois));
    options($("#c-mois"), calendrier.map((c, i) => [i, ouvert(v, i) ? c.long : `${c.long}, pas de départ`, !ouvert(v, i)]), etat.mois);
    options($("#c-voyage"), voyages.map((x) => [x.id, `${x.nom}, ${x.pays}`]), etat.voyage);
    $$("[data-ville]").forEach((e) => (e.textContent = vi.nom));
    $$("[data-mois]").forEach((e) => (e.textContent = mo.long));
    $$("[data-prix]").forEach((e) => (e.textContent = euro(prix(voyage(e.dataset.prix)))));
    $$("[data-nuit]").forEach((e) => {
      const x = voyage(e.dataset.nuit), j = proche(x, etat.mois);
      e.textContent = j === etat.mois ? `${euro(prix(x) / x.nuits)} la nuit` : `prochain départ en ${calendrier[j].nom}`;
    });
    $$("[data-c]").forEach((e) => (e.textContent = objets.find((x) => x.id === e.dataset.c).pour.includes(v.id) ? `Conseillé pour ${v.nom}` : ""));
    $$("[data-o]").forEach((b) => {
      const o = objets.find((x) => x.id === b.dataset.o), la = etat.objets.includes(o.id);
      b.setAttribute("aria-pressed", String(la));
      b.setAttribute("aria-label", `${la ? "Retirer" : "Ajouter"} : ${o.nom}, ${euro(o.prix)}`);
      b.textContent = la ? "Retirer" : `Ajouter, ${euro(o.prix)}`;
    });
    const ob = etat.objets.map((id) => objets.find((o) => o.id === id));
    const g = ob.reduce((s, o) => s + o.poids, 0);
    $("#poids").textContent = g ? `${(g / 1000).toLocaleString("fr-FR")} kg dans la valise. Il reste ${((23000 - g) / 1000).toLocaleString("fr-FR")} kg pour vos vêtements.` : "La valise est vide, 23 kg vous attendent.";
    $("#pax").textContent = etat.pax;
    $("#moins").disabled = etat.pax <= 1;
    $("#plus").disabled = etat.pax >= 4;
    $("#bloquer").disabled = !plan();
    const p = prix(v), n = etat.pax;
    const lignes = [[`${n} × ${v.nom}, ${v.nuits} nuits`, p * n]];
    if (cl.plus) lignes.push([`${n} × cabine ${cl.nom}`, cl.plus * n]);
    lignes.push([`${n} × place côté hublot`, 0], ...ob.map((o) => [o.nom, o.prix]));
    const total = lignes.reduce((s, l) => s + l[1], 0);
    $("#lignes").innerHTML = lignes.map(([a, x]) => `<li><span>${a}</span><b>${x ? euro(x) : "Compris"}</b></li>`).join("");
    compte(total);
    $("#fois").textContent = `ou 4 fois ${euro(total / 4)} sans frais. Cela fait ${euro((p + cl.plus) / v.nuits)} la nuit par personne, vols compris.`;
    $("#b-img").src = $("#r-img").src = `img/vignette-${v.img}.webp`;
    $("#b-de").textContent = vi.id;
    $("#b-vers").textContent = v.code;
    $("#b-nom").textContent = etat.nom || "Votre prénom";
    $("#b-mois").textContent = mo.long;
    $("#b-classe").textContent = cl.nom;
    $("#b-siege").textContent = etat.sieges.join(", ") || "aucun";
    $("#b-ref").textContent = code(v.id + etat.nom + etat.sieges + mo.long);
    $("[data-des]").textContent = euro(Math.min(...voyages.filter((x) => ouvert(x, etat.mois)).map((x) => prix(x))));
    $("#r-txt").textContent = `${v.nom} pour ${n}, ${mo.nom}`;
    $("#r-prix").textContent = euro(total);
    if (jeux?.globe.sel) jeux.vise(jeux.globe.sel.id, false);
    sessionStorage.setItem("longjour", JSON.stringify({ voyage: etat.voyage, ville: etat.ville, mois: etat.mois, vu: etat.vu }));
  }

  const billet = $("#billet"), talon = $("#talon"), NOTE = $("#note").textContent;
  function recolle() {
    if (!billet.classList.contains("detache")) return;
    billet.classList.remove("detache");
    talon.getAnimations().forEach((a) => a.cancel());
    $("#note").textContent = NOTE;
    $("#bloquer").textContent = "Bloquer ce prix 48 heures";
  }
  const change = (id, f) => $(id).addEventListener("change", (e) => {
    f(e.target.value);
    recolle();
    maj();
  });
  change("#d-ville", (x) => (etat.ville = x));
  change("#c-ville", (x) => (etat.ville = x));
  change("#s-ville", (x) => (etat.ville = x));
  change("#c-mois", (x) => (etat.mois = +x));
  change("#c-voyage", (x) => (etat.voyage = x));
  change("#classes", (x) => (etat.classe = x));
  const mois = (x) => {
    etat.mois = +x;
    if (!ouvert(voyage(etat.voyage), etat.mois)) etat.voyage = (voyages.find((y) => ouvert(y, etat.mois)) || voyages[0]).id;
  };
  change("#d-mois", mois);
  change("#s-mois", mois);
  $("#depart").addEventListener("submit", (e) => {
    e.preventDefault();
    $("#sejours").scrollIntoView({ behavior: "auto" });
  });
  $("#choix").addEventListener("submit", (e) => e.preventDefault());
  const pax = (d) => {
    etat.pax = borne(etat.pax + d, 1, 4);
    recolle();
    maj();
  };
  $("#moins").addEventListener("click", () => pax(-1));
  $("#plus").addEventListener("click", () => pax(1));
  $("#c-nom").addEventListener("input", (e) => {
    etat.nom = e.target.value.trim();
    recolle();
    maj();
  });

  if (!calme && matchMedia("(hover: hover)").matches) {
    const caisse = $(".caisse");
    const incline = (x, y) => {
      billet.style.setProperty("--ry", `${(x * 13).toFixed(2)}deg`);
      billet.style.setProperty("--rx", `${(-y * 11).toFixed(2)}deg`);
    };
    caisse.addEventListener("pointermove", (e) => {
      const r = billet.getBoundingClientRect();
      incline(borne((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5), borne((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5));
    });
    caisse.addEventListener("pointerleave", () => incline(0, 0));
  }
  $("#bloquer").addEventListener("click", () => {
    if (billet.classList.contains("detache")) {
      recolle();
      return;
    }
    billet.classList.add("detache");
    const fin = new Date(Date.now() + 48 * 36e5).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
    $("#note").textContent = `Prix bloqué jusqu'au ${fin}. C'est une démonstration : rien n'est réservé, aucune donnée n'est envoyée.`;
    $("#bloquer").textContent = "Reprendre mon billet";
    if (calme) return;
    const im = [], h = 1.15 / 40;
    let x = 0, y = 0, a = 0, vy = -300;
    for (let i = 0; i <= 40; i++) {
      im.push({ transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${a.toFixed(1)}deg)`, opacity: borne((40 - i) / 6) });
      vy += 1900 * h;
      x += 150 * h;
      y += vy * h;
      a += 46 * h;
    }
    talon.animate(im, { duration: 1150, fill: "forwards" });
    billet.animate([{ translate: "0 0" }, { translate: "-7px 3px" }, { translate: "3px -1px" }, { translate: "0 0" }], { duration: 340, easing: "ease-out" });
  });

  C.vol = window.Vol(C);
  film = window.Film(C);
  fiche = window.Fiche(C);
  jeux = window.Jeux(C);
  const cine = window.Cine(C);
  $$("[data-lieu]").forEach((e) => (e.textContent = voyage(e.dataset.lieu).nom));
  maj();

  /* Menu : un hublot qui s'agrandit jusqu'à remplir l'écran. Le lieu survolé devient le paysage. */
  const menu = $("#menu"), burger = $("#burger");
  $("#m-lieux").innerHTML = voyages.map((v, i) => `<li style="--i:${i}"><button type="button" data-m="${v.id}"><span>${v.nom}</span><small>${v.pays}, <b data-prix="${v.id}"></b></small></button></li>`).join("");
  let vueMenu = null;
  const regarde = (id) => {
    if (vueMenu === id) return;
    vueMenu = id;
    const v = voyage(id), z = $("#m-vues"), im = new Image();
    im.alt = "";
    im.src = `img/${etat.nuit ? "nuit" : "vue"}-${v.img}.webp`;
    $$("[data-m]").forEach((b) => b.classList.toggle("la", b.dataset.m === id));
    im.decode().catch(() => null).then(() => {
      if (vueMenu !== id) return;
      z.append(im);
      if (!calme) im.animate([{ opacity: 0, scale: 1.18 }, { opacity: 1, scale: 1.06 }], { duration: 900, easing: "cubic-bezier(.16,1,.3,1)" });
      setTimeout(() => { while (z.children.length > 1 && z.firstChild !== im) z.firstChild.remove(); }, 950);
    });
  };
  const rond = (r) => {
    const b = burger.getBoundingClientRect(), t = innerHeight - b.bottom, l = b.left;
    return r ? `inset(${b.top}px ${innerWidth - b.right}px ${t}px ${l}px round 1.1rem)` : "inset(0px 0px 0px 0px round 0rem)";
  };
  let ferme = null;
  const fermeMenu = () => (ferme ??= (async () => {
    menu.classList.remove("la");
    if (!calme) await menu.animate({ clipPath: [rond(0), rond(1)] }, { duration: 480, easing: "cubic-bezier(.7,0,.2,1)", fill: "forwards" }).finished.catch(() => null);
    menu.close();
    menu.getAnimations().forEach((a) => a.cancel());
    document.documentElement.classList.remove("fige");
    ferme = null;
  })());
  burger.addEventListener("click", () => {
    $$("[data-prix]", menu).forEach((e) => (e.textContent = euro(prix(voyage(e.dataset.prix)))));
    vueMenu = null;
    regarde(etat.voyage);
    menu.showModal();
    document.documentElement.classList.add("fige");
    if (!calme) menu.animate({ clipPath: [rond(1), rond(0)] }, { duration: 850, easing: "cubic-bezier(.76,0,.12,1)" });
    requestAnimationFrame(() => menu.classList.add("la"));
  });
  menu.addEventListener("cancel", (e) => { e.preventDefault(); fermeMenu(); });
  menu.addEventListener("pointerover", (e) => { const b = e.target.closest("[data-m]"); if (b) regarde(b.dataset.m); });
  menu.addEventListener("focusin", (e) => { if (e.target.dataset.m) regarde(e.target.dataset.m); });
  menu.addEventListener("click", async (e) => {
    if (e.target.closest("#m-fermer")) return fermeMenu();
    const a = e.target.closest("a"), b = e.target.closest("[data-m]");
    if (a) {
      e.preventDefault();
      const but = $(a.getAttribute("href"));
      await fermeMenu();
      but.scrollIntoView({ behavior: "auto" });
    } else if (b) {
      await fermeMenu();
      fiche.ouvre(b.dataset.m, burger);
    }
  });

  /* Le soleil entre par des hublots : il suit la souris, ou le défilement sur téléphone. Ombres et reflets partent à l'opposé. */
  const doigt = matchMedia("(pointer: coarse)").matches, lum = { x: 0, y: 0 };
  const zones = $$(".ombree").map((el) => {
    el.prepend(cree("div", "soleils", "<i></i><i></i><i></i><i></i>"));
    const z = { el, soleils: el.firstChild, ombres: $$(".ombre", el), eclats: $$(".eclat", el), vu: false, cle: "" };
    new IntersectionObserver((e) => { z.vu = e[0].isIntersecting; }).observe(el);
    return z;
  });
  const eclaire = (dt) => {
    const k = 1 - Math.exp(-dt * 5);
    lum.x = mel(lum.x, doigt ? 0 : souris.x, k);
    lum.y = mel(lum.y, doigt ? 0 : souris.y, k);
    zones.forEach((z) => {
      if (!z.vu) return;
      const r = z.el.getBoundingClientRect(), q = borne((r.top + r.height / 2) / innerHeight - 0.5, -1, 1);
      const x = lum.x + q * (doigt ? 0.7 : 0.35), y = lum.y - q * 0.25;
      const cle = `${x.toFixed(3)} ${y.toFixed(3)}`;
      if (cle === z.cle) return;
      z.cle = cle;
      z.soleils.style.transform = `translate3d(${(x * 26).toFixed(2)}vw,${(y * 6).toFixed(2)}rem,0) skewX(${(-22 - x * 22).toFixed(2)}deg)`;
      const o = `translate3d(${(-x * 5.2).toFixed(2)}rem,${(1.9 - y * 2.6).toFixed(2)}rem,0)`, e = `translate3d(${(x * 46).toFixed(2)}%,0,0)`;
      z.ombres.forEach((b) => (b.style.transform = o));
      z.eclats.forEach((b) => (b.style.transform = e));
    });
  };

  /* Les titres passent de l'ombre à la lumière. Seuls les vrais objets arrivent en mouvement, chacun à sa manière. */
  if (!calme && "IntersectionObserver" in window) {
    const SCENES = [
      [".allee > li", [{ opacity: 0, translate: "30vw 0", rotate: "9deg", scale: 0.8 }, { opacity: 1, translate: "0 0", rotate: "0deg", scale: 1 }], 1300, 110],
      ["#terre", [{ opacity: 0, scale: 0.35, rotate: "-40deg" }, { opacity: 1, scale: 1, rotate: "0deg" }], 1700, 0],
      ["#coque", [{ opacity: 0, translate: "0 9rem", rotate: "-9deg", scale: 0.86 }, { opacity: 1, translate: "0 0", rotate: "0deg", scale: 1 }], 1300, 0],
      [".billet", [{ opacity: 0, translate: "0 -8rem", rotate: "-7deg" }, { opacity: 1, translate: "0 0", rotate: "0deg" }], 1400, 0],
    ];
    const joue = new Map();
    let file = 0, fin = 0;
    const io = new IntersectionObserver((es) => {
      const t = performance.now();
      if (t > fin) file = 0;
      es.filter((e) => e.isIntersecting).forEach((e) => {
        const b = e.target, s = joue.get(b);
        io.unobserve(b);
        b.classList.remove("attend");
        b.classList.add("vu");
        if (s) b.animate(s[0], { duration: s[1], delay: Math.min(file++, 7) * s[2], easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" });
      });
      fin = t + 120;
    }, { rootMargin: "0px 0px -9% 0px" });
    $$("main section:not(.film, .cine) h2, .pied-mot").forEach((h) => { h.classList.add("allume"); io.observe(h); });
    SCENES.forEach(([q, ...s]) => $$(q).forEach((b) => {
      joue.set(b, s);
      b.classList.add("attend");
      io.observe(b);
    }));
  }

  let der = 0;
  const boucle = (t) => {
    const dt = Math.min(0.033, (t - der) / 1000 || 0.016);
    der = t;
    if (!document.hidden && !fiche.ouverte() && !$("#survol").open) {
      film.pas(t);
      jeux.pas(dt);
      cine.pas(dt, t);
      if (!calme) eclaire(dt);
    }
    if (!calme) requestAnimationFrame(boucle);
  };
  requestAnimationFrame(boucle);
  const id = location.hash.slice(1);
  if (voyage(id)) setTimeout(() => fiche.ouvre(id), 400);
})();
