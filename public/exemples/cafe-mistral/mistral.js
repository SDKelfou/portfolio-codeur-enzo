(() => {
  const { $, $$, NOMS, MOIS, heure, auj, maintenant, plus, verifier, calme } = Base;
  const hero = $(".hero");
  if (!hero) return;
  const ORDRE = ["matin", "midi", "apero"];
  let avant = "";
  const choisir = (m) => {
    if (m === avant) return;
    const sens = ORDRE.indexOf(m) >= ORDRE.indexOf(avant) ? 1 : -1;
    $$("[data-moment]", hero).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.moment === m)));
    $$(".moment", hero).forEach((d) => (d.hidden = d.dataset.m !== m));
    $$(".hero-photos img", hero).forEach((i) => {
      i.classList.toggle("dessous", i.dataset.m === avant);
      i.classList.toggle("on", i.dataset.m === m);
    });
    document.body.dataset.temps = m;
    $('meta[name="theme-color"]').content = { matin: "#ffd766", midi: "#ff8f5c", apero: "#43235f" }[m];
    if (avant && !calme) {
      $(`.hero-photos [data-m="${m}"]`).animate([{ clipPath: sens > 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)" }, { clipPath: "inset(0)" }], { duration: 800, easing: "cubic-bezier(0.2, 0.8, 0.1, 1)" });
      $$(`.moment[data-m="${m}"] :is(h2, li)`).forEach((e, i) => e.animate([{ opacity: 0, transform: `translateX(${sens * 30}px)` }, { opacity: 1, transform: "none" }], { duration: 450, delay: i * 45, fill: "backwards", easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }));
    }
    avant = m;
  };
  hero.addEventListener("click", (e) => {
    const b = e.target.closest("[data-moment]");
    if (b) choisir(b.dataset.moment);
  });
  choisir(maintenant < 11 && maintenant > 4 ? "matin" : maintenant < 16 && maintenant > 4 ? "midi" : "apero");

  const H = JSON.parse(document.body.dataset.horaires);
  const J = $("[data-jours]");
  const T = $("[data-heures]");
  const jours = [];
  for (let k = 0; jours.length < 10; k++) {
    const p = H[plus(k).getDay()][0];
    if (p && (k || maintenant + 1 < p[1] - 1)) jours.push([plus(k), k]);
  }
  J.innerHTML = jours.map(([d, k], i) => `<option value="${i}">${k === 0 ? "Aujourd'hui, " : k === 1 ? "Demain, " : ""}${Base.dateDite(d)}</option>`).join("");
  const heures = () => {
    const [d, k] = jours[+J.value];
    const [a, z] = H[d.getDay()][0];
    const garde = T.value;
    const l = [];
    for (let h = Math.ceil(a * 2) / 2; h <= z - 1; h += 0.5) if (k || h > maintenant + 0.5) l.push(h);
    T.innerHTML = l.map((h) => `<option value="${h}">${heure(h)}</option>`).join("");
    T.value = l.includes(+garde) ? garde : l.includes(12.5) ? 12.5 : l[0];
  };
  J.addEventListener("change", heures);
  heures();
  const f = $("[data-table]");
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!verifier(f)) return;
    const n = +$("[name=n]:checked", f).value;
    const [d] = jours[+J.value];
    $("[data-merci]").textContent = `${$("#nom").value.trim()}, une table pour ${n === 1 ? "une personne" : n} vous attend ${d.getTime() === auj.getTime() ? "aujourd'hui" : `${Base.dateDite(d)}`} à ${heure(+T.value)}.`;
    $("#merci").showModal();
  });
})();
