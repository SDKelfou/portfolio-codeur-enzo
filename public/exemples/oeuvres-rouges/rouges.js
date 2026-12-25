(() => {
  const { $, $$, NOMS, MOIS, euro, heure, calme, verifier } = Base;
  const pro = $("[data-promenade]");
  if (pro) {
    const piste = $("[data-piste]");
    const O = $$(".oeuvre");
    const R = $$("[data-reperes] a");
    const large = matchMedia("(min-width: 901px)");
    const glisse = () => large.matches && !calme;
    let course = 0, t = 0;
    const mesurer = () => {
      pro.classList.toggle("glisse", glisse());
      course = Math.max(0, piste.scrollWidth - innerWidth);
      pro.style.height = glisse() ? `${course + innerHeight}px` : "";
      if (!glisse()) piste.style.transform = "";
      bouger();
    };
    const debut = () => pro.getBoundingClientRect().top + scrollY;
    const bouger = () => {
      t = 0;
      let x = 0;
      if (glisse()) {
        x = Math.min(course, Math.max(0, scrollY - debut()));
        piste.style.transform = `translate3d(${-x}px,0,0)`;
      } else x = piste.scrollLeft;
      let ici = -1;
      O.forEach((o, i) => {
        if (o.offsetLeft + o.offsetWidth * 0.2 < x + innerWidth * 0.55) ici = i;
      });
      R.forEach((a, i) => (i === ici ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
      pro.classList.toggle("dedans", ici >= 0);
    };
    const demande = () => (t ||= requestAnimationFrame(bouger));
    addEventListener("scroll", demande, { passive: true });
    piste.addEventListener("scroll", demande, { passive: true });
    new ResizeObserver(mesurer).observe(piste);
    addEventListener("resize", mesurer);
    const aller = (i, doux = "smooth") => {
      const o = O[i];
      const x = Math.min(course, Math.max(0, o.offsetLeft + o.offsetWidth / 2 - innerWidth / 2));
      if (glisse()) scrollTo({ top: debut() + x, behavior: doux });
      else if (large.matches) piste.scrollTo({ left: x });
      else o.scrollIntoView({ behavior: calme ? "auto" : doux, block: "start" });
    };
    document.addEventListener("click", (e) => {
      const a = e.target.closest("[data-aller]");
      if (!a) return;
      e.preventDefault();
      aller(+a.dataset.aller);
    });
    O.forEach((o, i) => o.addEventListener("focusin", (e) => e.target.matches(":focus-visible") && aller(i, "auto")));
    const L = new IntersectionObserver((l) => l.forEach((e) => e.target.closest(".oeuvre").classList.toggle("allume", e.isIntersecting)), { rootMargin: "-12% -24% -12% -24%", threshold: 0.35 });
    O.forEach((o) => L.observe($(".cadre", o)));
    pro.classList.add("obscur");
    mesurer();
    const h = location.hash.match(/^#o(\d+)$/);
    if (h && O[h[1] - 1]) setTimeout(() => aller(h[1] - 1, "auto"), 60);

    const b = $("[data-taille]");
    b.addEventListener("click", () => {
      const v = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(v));
      pro.classList.toggle("vraie", v);
    });

    const d = $("#pres");
    const im = $("img", d);
    let k = 0;
    const voir = (i) => {
      k = (i + O.length) % O.length;
      const o = O[k];
      const s = $("img", o);
      im.src = s.src;
      im.alt = s.alt;
      im.width = s.width;
      im.height = s.height;
      im.style.setProperty("--r", s.getAttribute("width") / s.getAttribute("height"));
      $("h2", d).textContent = $("h2", o).textContent;
      $(".qui", d).textContent = $(".qui", o).textContent;
      $("[data-texte]", d).textContent = $(".cartel p:nth-of-type(2)", o).textContent;
      $("[data-musee]", d).textContent = `${$(".musee", o).textContent}. ${$(".haut", o).textContent}.`;
      if (!calme) im.animate([{ opacity: 0, transform: "scale(0.94)" }, { opacity: 1, transform: "none" }], { duration: 400, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
    };
    pro.addEventListener("click", (e) => {
      const c = e.target.closest("[data-voir]");
      if (!c) return;
      voir(+c.dataset.voir);
      d.showModal();
    });
    d.addEventListener("click", (e) => {
      const p = e.target.closest("[data-pas]");
      if (p) voir(k + +p.dataset.pas);
    });
    d.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") voir(k + 1);
      if (e.key === "ArrowLeft") voir(k - 1);
    });
    const z = $("[data-loupe]");
    const l = $("i", z);
    z.addEventListener("pointermove", (e) => {
      const r = im.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const dans = x > 0 && y > 0 && x < r.width && y < r.height;
      l.classList.toggle("la", dans);
      if (!dans) return;
      const q = z.getBoundingClientRect();
      const g = 2.2, m = l.offsetWidth / 2;
      l.style.left = `${e.clientX - q.left}px`;
      l.style.top = `${e.clientY - q.top}px`;
      l.style.backgroundImage = `url("${im.src}")`;
      l.style.backgroundSize = `${r.width * g}px ${r.height * g}px`;
      l.style.backgroundPosition = `${m - x * g}px ${m - y * g}px`;
    });
    z.addEventListener("pointerleave", () => l.classList.remove("la"));
  }

  const f = $("[data-billets]");
  if (!f) return;
  const DEBUT = new Date(2027, 2, 14), FIN = new Date(2027, 7, 31), AN = 2027;
  const PRIX = { plein: 9, reduit: 6, jeune: 0 };
  const n = { plein: 2, reduit: 0, jeune: 0 };
  const mini = Base.auj > DEBUT ? Base.auj : DEBUT;
  let mois = Math.min(7, Math.max(2, mini.getFullYear() > AN ? 2 : mini.getMonth()));
  let jour = null, creneau = null;
  const cal = $("[data-cal]");
  const dessiner = () => {
    $("[data-nom-mois]").textContent = `${MOIS[mois]} ${AN}`;
    $("[data-mois='-1']").disabled = mois <= 2;
    $("[data-mois='1']").disabled = mois >= 7;
    const vide = (new Date(AN, mois, 1).getDay() + 6) % 7;
    const fin = new Date(AN, mois + 1, 0).getDate();
    let h = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."].map((x) => `<span>${x}</span>`).join("") + "<i></i>".repeat(vide);
    for (let k = 1; k <= fin; k++) {
      const d = new Date(AN, mois, k);
      const non = d < mini || d > FIN || d.getDay() === 1;
      h += `<button type="button" data-d="${k}" aria-pressed="${!!jour && +jour === +d}" aria-label="${NOMS[d.getDay()]} ${k} ${MOIS[mois]}"${non ? " disabled" : ""}>${k}</button>`;
    }
    cal.innerHTML = h;
  };
  const heures = () => {
    if (!jour) return ($("[data-heures]").innerHTML = "<p>Choisissez d'abord un jour. Le jeudi, on ferme à 21 h.</p>");
    const z = jour.getDay() === 4 ? 20 : 17;
    if (creneau > z) creneau = null;
    let h = "";
    for (let x = 10; x <= z; x++) h += `<button type="button" data-h="${x}" aria-pressed="${x === creneau}">${heure(x)}</button>`;
    $("[data-heures]").innerHTML = h;
  };
  const maj = () => {
    const t = n.plein + n.reduit + n.jeune;
    for (const k in n) {
      $(`[data-n="${k}"]`).textContent = n[k];
      $(`[data-moins="${k}"]`).disabled = !n[k];
      $(`[data-plus="${k}"]`).disabled = t >= 10;
    }
    $("[data-quand]").textContent = jour ? `${Base.dateDite(jour)}${creneau ? `, ${heure(creneau)}` : ""}` : "Choisissez un jour";
    $("[data-qui]").textContent = `${$("#nom").value.trim() || "Votre nom"}, ${t} ${t > 1 ? "personnes" : "personne"}`;
    const p = n.plein * PRIX.plein + n.reduit * PRIX.reduit;
    $("[data-prix]").textContent = p ? euro(p) : t ? "Gratuit" : "";
    $("[data-valider]").disabled = !(jour && creneau && t);
  };
  f.addEventListener("input", maj);
  f.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.mois) {
      mois += +d.mois;
      dessiner();
    } else if (d.d) {
      jour = new Date(AN, mois, +d.d);
      $$("[data-d]", cal).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      heures();
    } else if (d.h) {
      creneau = +d.h;
      $$("[data-h]", f).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    } else if (d.plus) n[d.plus]++;
    else if (d.moins) n[d.moins]--;
    else if (d.image) {
      $$("[data-image]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      const v = $("[data-visuel]");
      v.src = `${d.image}.webp`;
      if (!calme) v.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0)" }], { duration: 600, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
    } else return;
    maj();
  });
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!jour || !creneau || !verifier(f)) return;
    $("[data-merci]").textContent = `${$("[data-qui]").textContent}, ${$("[data-quand]").textContent}. À régler sur place : ${$("[data-prix]").textContent}.`;
    $("#merci").showModal();
  });
  dessiner();
  heures();
  maj();
})();
