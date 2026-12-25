(() => {
  const { $, $$, NOMS, MOIS, COURT, euro, heure, auj, maintenant, plus, verifier, calme } = Base;
  const C = { bleu: "#1566d6", jaune: "#f6b800", rose: "#e8336d", vert: "#1c9a5b", violet: "#7a3fd0", noir: "#1d1d20" };
  let g = 11;
  const h = (a, b) => ((g = (g * 16807) % 2147483647), a + ((g - 1) / 2147483646) * (b - a));
  const caillou = (x, y, r) => {
    const n = 7;
    const p = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 6.283;
      const k = r * h(0.72, 1.2);
      return [x + Math.cos(a) * k * 1.15, y + Math.sin(a) * k * 0.85];
    });
    const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2].map((v) => v.toFixed(1)).join(" ");
    return `M${m(p[n - 1], p[0])}` + p.map((q, i) => `Q${q.map((v) => v.toFixed(1)).join(" ")} ${m(q, p[(i + 1) % n])}`).join("") + "Z";
  };

  const corde = $("[data-corde]");
  if (corde) {
    const [fond, vive] = $$("path", corde);
    let L = 0, prises = [], attente = 0;
    const tracer = () => {
      const main = $("main");
      const o = main.getBoundingClientRect();
      corde.setAttribute("viewBox", `0 0 ${o.width} ${o.height}`);
      corde.style.height = o.height + "px";
      g = 5;
      $$(".prise", corde).forEach((x) => x.remove());
      const petit = innerWidth < 760;
      const P = $$("[data-prise]").map((e) => {
        const r = e.getBoundingClientRect();
        const image = e.classList.contains("galet");
        const x = petit ? o.width - 22 - (e.classList.contains("g1") ? 0 : Math.abs(Math.sin(r.top)) * 8) : image ? (r.left + r.width / 2 < o.width / 2 ? r.right - r.width * 0.06 : r.left + r.width * 0.06) : r.left - 34;
        const y = image ? r.top - o.top + r.height * 0.82 : r.top - o.top + 26;
        return [Math.min(o.width - 24, Math.max(22, x)), y, C[e.dataset.prise]];
      });
      let d = `M${P[0][0]} ${P[0][1]}`;
      for (let i = 1; i < P.length; i++) {
        const [a, b] = [P[i - 1], P[i]];
        const m = (b[1] - a[1]) * 0.5;
        d += `C${a[0]} ${a[1] + m} ${b[0]} ${b[1] - m} ${b[0]} ${b[1]}`;
      }
      fond.setAttribute("d", d);
      vive.setAttribute("d", d);
      L = vive.getTotalLength();
      vive.style.strokeDasharray = L;
      prises = P.map(([x, y, c]) => {
        const e = document.createElementNS("http://www.w3.org/2000/svg", "g");
        e.setAttribute("class", "prise");
        e.innerHTML = `<path d="${caillou(x, y, petit ? 15 : 25)}" fill="${c}"/><circle cx="${x}" cy="${y}" r="3.5" fill="rgb(0 0 0 / .45)"/>`;
        corde.append(e);
        return [e, y];
      });
      avancer();
    };
    const avancer = () => {
      const o = $("main").getBoundingClientRect();
      const y = calme ? o.height : innerHeight * 0.72 - o.top;
      let a = 0, b = L;
      for (let i = 0; i < 14; i++) {
        const m = (a + b) / 2;
        vive.getPointAtLength(m).y < y ? (a = m) : (b = m);
      }
      vive.style.strokeDashoffset = L - b;
      prises.forEach(([e, py]) => e.classList.toggle("tenue", py < y + 4));
    };
    let t = 0;
    addEventListener("scroll", () => (t ||= requestAnimationFrame(() => ((t = 0), avancer()))), { passive: true });
    new ResizeObserver(() => {
      clearTimeout(attente);
      attente = setTimeout(tracer, 120);
    }).observe($("main"));
    tracer();
  }

  const mur = $("[data-mur]");
  if (mur) {
    const V = [
      { n: "Le Toboggan", c: "jaune", k: "Pour débuter", d: "Grosses prises, pente douce. On commence tous ici.", x: 110, a: 40 },
      { n: "Premier Café", c: "vert", k: "Pour débuter", d: "Toute droite. On apprend à pousser sur les jambes.", x: 230, a: 60 },
      { n: "Mistral gagnant", c: "bleu", k: "Quelques séances", d: "Le mur penche un peu, les mouvements sont amples.", x: 360, a: 90 },
      { n: "La Lessive", c: "rose", k: "Quelques mois", d: "Petites prises, il faut des pieds précis.", x: 480, a: 70 },
      { n: "Plafond bas", c: "violet", k: "Des années", d: "Trois mètres à l'horizontale, tête en bas.", x: 600, a: 50 },
    ];
    g = 23;
    let s = "";
    V.forEach((v, i) => {
      const pts = Array.from({ length: 9 }, (_, k) => [v.x + Math.sin(k * 1.25 + i) * v.a + h(-14, 14), 845 - k * 97 + h(-20, 20)]);
      s += `<g class="voie" data-v="${i}"><path class="fil" pathLength="1" d="M${pts.map((p) => p.map((q) => q.toFixed(0)).join(" ")).join("L")}" stroke="${C[v.c]}"/>${pts.map(([x, y], k) => `<g class="p" style="--k:${k}"><path d="${caillou(x, y, h(15, i < 2 ? 32 : i < 3 ? 26 : 19))}" fill="${C[v.c]}"/><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="3" fill="rgb(0 0 0 / .4)"/></g>`).join("")}</g>`;
    });
    mur.innerHTML = s;
    const l = $("[data-voies]");
    l.innerHTML = V.map((v, i) => `<button type="button" data-i="${i}" aria-pressed="false" style="--c:${C[v.c]}"><svg viewBox="0 0 60 50" aria-hidden="true"><path d="${caillou(30, 25, 20)}" fill="${C[v.c]}"/></svg><b>${v.n}</b><span>${v.k}</span></button>`).join("");
    const choisir = (i) => {
      $$("button", l).forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
      $$(".voie", mur).forEach((v, k) => v.classList.toggle("on", k === i));
      mur.classList.add("choix");
      $("[data-note]").textContent = V[i].d;
    };
    l.addEventListener("click", (e) => {
      const b = e.target.closest("[data-i]");
      if (b) choisir(+b.dataset.i);
    });
    mur.addEventListener("click", (e) => {
      const v = e.target.closest("[data-v]");
      if (v) choisir(+v.dataset.v);
    });
    choisir(0);
  }

  const f = $("[data-essai]");
  if (!f) return;
  const H = JSON.parse(document.body.dataset.horaires);
  let jour = null, creneau = null;
  const J = Array.from({ length: 7 }, (_, k) => plus(k + 1));
  $("[data-jours]").innerHTML = J.map((d, i) => `<button type="button" data-j="${i}" aria-pressed="false" aria-label="${Base.dateDite(d)}"><small>${NOMS[d.getDay()].slice(0, 3)}.</small><b>${d.getDate()}</b><small>${COURT[d.getMonth()]}</small></button>`).join("");
  const n = () => +$("[name=n]:checked", f).value;
  const places = (d, x) => (d.getDate() * 5 + x * 3 + d.getDay()) % 9;
  const maj = () => {
    const z = $("[data-heures]");
    if (jour) {
      const [a, b] = H[jour.getDay()][0];
      const l = [];
      for (let x = a; x <= b - 2; x += 2) l.push(x);
      if (creneau !== null && places(jour, creneau) < n()) creneau = null;
      z.innerHTML = l.map((x) => {
        const p = places(jour, x);
        return `<button type="button" data-h="${x}" aria-pressed="${x === creneau}"${p < n() ? " disabled" : ""}><b>${heure(x)}</b><small>${p < n() ? "Complet" : `${p} places`}</small></button>`;
      }).join("");
    } else z.innerHTML = "<p>Choisissez d'abord un jour.</p>";
    $("[data-valider]").disabled = creneau === null;
    $("[data-resume]").textContent = creneau === null ? `${n()} ${n() > 1 ? "personnes" : "personne"}, ${euro(n() * 12)}` : `${Base.dateDite(jour)} à ${heure(creneau)}, ${n()} ${n() > 1 ? "personnes" : "personne"}, ${euro(n() * 12)}`;
  };
  f.addEventListener("change", maj);
  f.addEventListener("click", (e) => {
    const j = e.target.closest("[data-j]");
    const x = e.target.closest("[data-h]");
    if (j) {
      jour = J[+j.dataset.j];
      creneau = null;
      $$("[data-j]", f).forEach((b) => b.setAttribute("aria-pressed", String(b === j)));
      maj();
    } else if (x) {
      creneau = +x.dataset.h;
      maj();
      $(`[data-h="${creneau}"]`, f).focus();
    }
  });
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    if (creneau === null || !verifier(f)) return;
    $("[data-merci]").textContent = `${$("#nom").value.trim()}, c'est noté : ${$("[data-resume]").textContent}. Venez dix minutes avant.`;
    $("#merci").showModal();
  });
  maj();
})();
