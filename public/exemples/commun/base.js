window.Base = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NOMS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const COURT = ["janv.", "févr.", "mars", "avril", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  const euro = (n) => n.toLocaleString("fr-FR", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + "\u202f€";
  const heure = (h) => `${Math.floor(h)}\u202fh${h % 1 ? "\u202f" + String(Math.round((h % 1) * 60)).padStart(2, "0") : ""}`;
  const ic = (n) => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;

  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, +x.value]));
  const auj = new Date(p.year, p.month - 1, p.day);
  const maintenant = p.hour + p.minute / 60;
  const dateDite = (d) => `${NOMS[d.getDay()]} ${d.getDate() === 1 ? "1er" : d.getDate()} ${MOIS[d.getMonth()]}`;
  const plus = (n) => new Date(auj.getFullYear(), auj.getMonth(), auj.getDate() + n);

  const vue = new IntersectionObserver((l) => l.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("vu");
    e.target.classList.remove("attend");
    vue.unobserve(e.target);
  }), { rootMargin: "0px 0px -8% 0px" });
  const reveler = (r = document) => {
    if (calme) return;
    $$("[data-vient]", r).forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight * 0.92) return;
      el.classList.add("attend");
      vue.observe(el);
    });
  };
  reveler();

  const statut = () => {
    const src = document.body.dataset.horaires;
    if (!src) return;
    const H = JSON.parse(src);
    const j = auj.getDay();
    const plages = H[j] || [];
    const ouverte = plages.find(([a, z]) => maintenant >= a && maintenant < z);
    let t = "";
    if (ouverte) t = `Ouvert jusqu'à ${heure(ouverte[1])}`;
    else {
      const suite = plages.find(([a]) => a > maintenant);
      if (suite) t = `Ouvre aujourd'hui à ${heure(suite[0])}`;
      else for (let k = 1; k < 8 && !t; k++) {
        const q = H[(j + k) % 7];
        if (q && q.length) t = `Ouvre ${k === 1 ? "demain" : NOMS[(j + k) % 7]} à ${heure(q[0][0])}`;
      }
    }
    $$("[data-statut]").forEach((e) => {
      e.textContent = t;
      e.dataset.ouvert = ouverte ? 1 : 0;
    });
    $$("[data-jour]").forEach((e) => e.dataset.jour.split(" ").includes(String(j)) && e.classList.add("auj"));
  };
  statut();

  document.addEventListener("click", (e) => {
    const o = e.target.closest("[data-ouvre]");
    if (o) return document.getElementById(o.dataset.ouvre).showModal();
    const d = e.target.closest("dialog");
    if (d && (e.target === d || e.target.closest("[data-ferme]") || (d.classList.contains("menu") && e.target.closest("a")))) d.close();
  });
  const tete = $(".tete");
  if (tete) {
    const f = () => tete.classList.toggle("colle", scrollY > 30);
    addEventListener("scroll", f, { passive: true });
    f();
  }

  const memoire = (cle) => ({
    lire: (d) => {
      try {
        return JSON.parse(localStorage.getItem(cle)) ?? d;
      } catch {
        return d;
      }
    },
    ecrire: (v) => {
      try {
        localStorage.setItem(cle, JSON.stringify(v));
      } catch {}
    },
  });
  const dire = (t) => {
    const z = $("[data-annonce]");
    if (z) z.textContent = t;
  };
  const verifier = (form) => {
    let premier = null;
    $$("[data-regle]", form).forEach((i) => {
      const v = i.value.trim();
      const ok = i.dataset.regle === "tel" ? /^(\+33|0)[1-9]\d{8}$/.test(v.replace(/[\s.-]/g, "")) : v.length > 1;
      const m = document.getElementById(i.getAttribute("aria-describedby"));
      i.setAttribute("aria-invalid", String(!ok));
      m.textContent = ok ? "" : i.dataset.erreur;
      if (!ok) premier ??= i;
    });
    premier?.focus();
    return !premier;
  };
  document.addEventListener("input", (e) => {
    if (e.target.getAttribute?.("aria-invalid") !== "true") return;
    e.target.setAttribute("aria-invalid", "false");
    document.getElementById(e.target.getAttribute("aria-describedby")).textContent = "";
  });
  return { dateDite, $, $$, calme, NOMS, MOIS, COURT, euro, heure, ic, auj, maintenant, plus, reveler, memoire, dire, verifier };
})();
