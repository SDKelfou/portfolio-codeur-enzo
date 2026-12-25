window.Fiche = (C) => {
  const { Toile, FICHE } = window.Ciel;
  const { photos } = window.LJ;
  const { $, euro, borne, mel, calme, souris, voyage, etat, calendrier, ouvert, prix, proche } = C;
  const fiche = $("#fiche");
  const scroll = $("#f-scroll");
  const zone = $(".f-vue");
  const toile = $("#f-gl");
  const F = { x: 0, y: 0, p: 0, gx: 0, gy: 0, cx: 0, cy: 0, zoom: 1, zc: 1, nuit: 0, gl: null, v: null, de: null };
  const PLEIN = "inset(0px 0px 0px 0px round 0px)";

  const contour = (el) => {
    const r = el?.isConnected ? el.getBoundingClientRect() : null;
    if (!r || r.bottom < 0 || r.top > innerHeight) return "inset(50% 50% 50% 50% round 50px)";
    return `inset(${Math.max(0, r.top)}px ${Math.max(0, innerWidth - r.right)}px ${Math.max(0, innerHeight - r.bottom)}px ${Math.max(0, r.left)}px round ${Math.min(r.width, r.height) * 0.44}px)`;
  };

  const relief = async (v) => {
    fiche.classList.toggle("vive", !C.vol.mort());
    if (await C.vol.montre($(".f-colle"), v.id) || F.v !== v || !fiche.open) return;
    fiche.classList.remove("vive");
    F.gl ||= new Toile(toile, FICHE, { max: 1.5 });
    const g = F.gl;
    if (!g.ok) return;
    g.us ??= ["tSol", "tNu", "tZ"].map((k) => g.unite(k));
    const ims = await Promise.all(["vue", "nuit", "relief"].map((k) => g.image(`img/${k}-${v.img}.webp`)));
    if (F.v !== v) return;
    g.t?.forEach((t) => g.gl.deleteTexture(t));
    g.t = ims.map((im, i) => g.pose(g.us[i], im));
    g.taille();
    F.nuit = etat.nuit ? 1 : 0;
    F.pret = true;
    dessine();
    toile.classList.add("pret");
  };
  function dessine() {
    F.gl.f("uSouris", F.x + F.cx, F.y + F.cy);
    F.gl.f("uPousse", mel(0.02, 0.34, F.p));
    F.gl.f("uZoom", F.zoom);
    F.gl.f("uNuit", F.nuit);
    F.gl.f("uT", calme ? 0 : (performance.now() / 1000) % 4000);
    F.gl.dessine();
  }
  const tourne = () => {
    if (!fiche.open || calme) return;
    F.x = mel(F.x, F.prise ? 0 : souris.x, 0.06);
    F.y = mel(F.y, F.prise ? 0 : souris.y, 0.06);
    F.cx = mel(F.cx, F.gx, 0.1);
    F.cy = mel(F.cy, F.gy, 0.1);
    F.zoom = mel(F.zoom, F.zc, 0.09);
    F.p = mel(F.p, borne(scroll.scrollTop / (innerHeight * 0.9)), 0.12);
    const n = etat.nuit ? 1 : 0;
    F.nuit = Math.abs(n - F.nuit) < 0.012 ? n : F.nuit + Math.sign(n - F.nuit) * 0.011;
    if (F.pret && F.p < 0.995) dessine();
    $(".f-titre").style.transform = `translate3d(0,${(-F.p * 90).toFixed(1)}px,0)`;
    requestAnimationFrame(tourne);
  };
  const regarde = (dx, dy) => {
    F.gx = borne(F.gx + dx, -1.6, 1.6);
    F.gy = borne(F.gy + dy, -1.1, 1.1);
    if (calme && F.pret) {
      F.cx = F.gx;
      F.cy = F.gy;
      dessine();
    }
  };
  zone.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    F.prise = { x: e.clientX, y: e.clientY };
    zone.setPointerCapture(e.pointerId);
    zone.classList.add("prise");
  });
  zone.addEventListener("pointermove", (e) => {
    if (!F.prise) return;
    regarde(((F.prise.x - e.clientX) / innerWidth) * 2.6, ((F.prise.y - e.clientY) / innerHeight) * 2.6);
    F.prise = { x: e.clientX, y: e.clientY };
  });
  ["pointerup", "pointercancel"].forEach((n) => zone.addEventListener(n, () => {
    F.prise = null;
    zone.classList.remove("prise");
  }));
  toile.addEventListener("keydown", (e) => {
    const d = { ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, -0.25], ArrowDown: [0, 0.25] }[e.key];
    if (!d) return;
    e.preventDefault();
    regarde(...d);
  });
  $("#f-zoom").addEventListener("click", (e) => {
    const proche2 = F.zc === 1;
    F.zc = proche2 ? 1.75 : 1;
    e.currentTarget.setAttribute("aria-pressed", String(proche2));
    C.vol.zoome(proche2 ? 0.55 : 1);
    if (calme && F.pret) {
      F.zoom = F.zc;
      dessine();
    }
  });

  scroll.addEventListener("scroll", () => fiche.classList.toggle("bas", scroll.scrollTop > scroll.clientHeight - 70), { passive: true });

  const remplit = (v) => {
    $("#f-nom").textContent = v.nom;
    $("#f-nom").classList.toggle("long", v.nom.length > 8);
    $("#f-pays").textContent = `${v.pays}, ${v.nuits} nuits, douze voyageurs au plus`;
    $("#f-img").src = `img/${etat.nuit ? "nuit" : "vue"}-${v.img}.webp`;
    $("#f-intro").textContent = v.intro;
    $("#f-jours").innerHTML = v.jours.map((j) => `<li><span>${j[0]}</span><div><h4>${j[1]}</h4><p>${j[2]}</p></div></li>`).join("");
    const P = calendrier.map((c, i) => (ouvert(v, i) ? prix(v, i) : 0));
    const mini = Math.min(...P.filter(Boolean)), maxi = Math.max(...P);
    $("#f-aide").textContent = `Selon le mois, le même voyage coûte jusqu'à ${euro(maxi - mini)} de moins par personne.`;
    $("#f-mois").innerHTML = calendrier.map((c, i) => P[i]
      ? `<button type="button" data-m="${i}" aria-pressed="${i === etat.mois}"${P[i] === mini ? ' class="mini"' : ""}><b>${euro(P[i])}</b><span class="tige" style="height:${Math.round(34 + 96 * ((P[i] - mini) / (maxi - mini || 1)))}px"></span><span>${c.nom}</span></button>`
      : `<div class="ferme"><span>${c.nom}</span></div>`).join("");
    const t = prix(v);
    let reste = t;
    $("#f-part").innerHTML = [["Vols et hublot", 0.41], ["Nuits et petits déjeuners", 0.33], ["Guide et transferts", 0.16], ["Longjour", 0.1]].map(([n, q], i) => {
      const s = i === 3 ? reste : Math.round((t * q) / 10) * 10;
      reste -= s;
      return `<p style="--q:${q * 100}"><b>${euro(s)}</b><span>${n}</span></p>`;
    }).join("");
    $("#f-photos").innerHTML = photos.filter((p) => p.v === v.id).map((p) => `<figure><img src="img/photo-${p.id}.webp" alt="${p.nom}" width="760" height="760" loading="lazy"><figcaption><b>${p.nom}</b>${p.ou}, ${p.heure}. ${p.conseil}</figcaption></figure>`).join("");
    $("#f-prix").textContent = euro(t);
    $("#f-nuit").textContent = `en ${calendrier[etat.mois].nom}, soit ${euro(t / v.nuits)} la nuit, vols compris`;
  };

  const ouvre = (id, source) => {
    const v = voyage(id);
    if (!v || fiche.open) return;
    Object.assign(F, { v, pret: false, p: 0, gx: 0, gy: 0, cx: 0, cy: 0, zc: 1, zoom: 1, de: source?.querySelector(".verre") || null });
    $("#f-zoom").setAttribute("aria-pressed", "false");
    Object.assign(etat, { voyage: id, mois: proche(v, etat.mois), vu: true });
    C.recolle();
    C.maj();
    remplit(v);
    toile.classList.remove("pret");
    const depart = contour(F.de);
    if (F.de && !calme) {
      const sec = $("#sejours"), r = F.de.getBoundingClientRect(), q = sec.getBoundingClientRect();
      sec.style.transformOrigin = `${r.left + r.width / 2 - q.left}px ${r.top + r.height / 2 - q.top}px`;
      sec.animate([{ transform: "none" }, { transform: "scale(2.1)" }], { duration: 1050, easing: "cubic-bezier(.72,0,.12,1)" });
    }
    fiche.showModal();
    document.documentElement.classList.add("fige");
    scroll.scrollTop = 0;
    if (!calme) {
      const sortie = "cubic-bezier(.16,1,.3,1)";
      fiche.animate([{ clipPath: depart }, { clipPath: PLEIN }], { duration: 1050, easing: "cubic-bezier(.72,0,.12,1)" });
      $(".f-colle").animate([{ scale: 1.32 }, { scale: 1 }], { duration: 1400, easing: "cubic-bezier(.6,0,.1,1)" });
      $(".f-titre").animate([{ opacity: 0, translate: "0 60px" }, { opacity: 1, translate: "0 0" }], { duration: 800, delay: 620, easing: sortie, fill: "backwards" });
      $(".f-barre").animate([{ translate: "0 110%" }, { translate: "0 0" }], { duration: 700, delay: 850, easing: sortie, fill: "backwards" });
    }
    F.pret = false;
    setTimeout(() => fiche.open && F.v === v && relief(v).catch(() => toile.classList.remove("pret")), calme ? 0 : 900);
    requestAnimationFrame(tourne);
    history.replaceState(null, "", `#${id}`);
  };
  const ferme = async () => {
    if (!fiche.open || F.ferme) return;
    F.ferme = true;
    history.replaceState(null, "", location.pathname);
    if (!calme) await fiche.animate([{ clipPath: PLEIN }, { clipPath: contour(F.de) }], { duration: 720, easing: "cubic-bezier(.7,0,.15,1)" }).finished.catch(() => null);
    F.ferme = false;
    fiche.close();
    C.vol.quitte($(".f-colle"));
  };
  fiche.addEventListener("close", () => document.documentElement.classList.remove("fige"));
  fiche.addEventListener("cancel", (e) => {
    e.preventDefault();
    ferme();
  });
  $("#f-fermer").addEventListener("click", ferme);
  $("#f-choisir").addEventListener("click", async () => {
    F.de = null;
    await ferme();
    $("#reserver").scrollIntoView({ behavior: calme ? "auto" : "smooth" });
  });
  $("#f-mois").addEventListener("click", (e) => {
    const b = e.target.closest("[data-m]");
    if (!b) return;
    etat.mois = +b.dataset.m;
    C.recolle();
    C.maj();
    remplit(F.v);
    $(`#f-mois [data-m="${etat.mois}"]`).focus({ preventScroll: true });
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-ouvre]");
    if (b) ouvre(b.dataset.ouvre, b);
  });

  return {
    ouvre,
    ferme,
    secours: () => fiche.open && relief(F.v).catch(() => null),
    ouverte: () => fiche.open,
    lumiere(nuit) {
      if (!fiche.open) return;
      C.vol.heure(nuit ? 2 : C.vol.jour(F.v.id));
      if (!F.pret) $("#f-img").src = `img/${nuit ? "nuit" : "vue"}-${F.v.img}.webp`;
      if (calme && F.pret) {
        F.nuit = nuit ? 1 : 0;
        dessine();
      }
    },
  };
};
