(() => {
  const { $, $$, calme, NOMS, MOIS, COURT, heure, plus, verifier, dire } = Base;

  const liste = $(".presta-liste");
  if (liste) {
    const montrer = (e) => {
      const a = e.target.closest("[data-photo]");
      if (a) $$(".presta-astre img").forEach((i) => i.classList.toggle("on", i.dataset.p === a.dataset.photo));
    };
    liste.addEventListener("pointerover", montrer);
    liste.addEventListener("focusin", montrer);
    $$(".presta-astre img").forEach((i) => (i.loading = "eager"));
  }
  const astre = $("[data-astre]");
  if (astre && !calme) addEventListener("scroll", () => astre.style.setProperty("--p", Math.min(1, scrollY / innerHeight).toFixed(3)), { passive: true });

  const form = $("[data-rdv]");
  if (!form) return;
  const H = JSON.parse(document.body.dataset.horaires);
  const valider = $("[data-valider]");
  const minutes = (t) => {
    const m = t.match(/(?:(\d+) h)? ?(\d+)?/);
    return t.includes("h") ? +m[1] * 60 + +(m[2] || 0) : parseInt(t, 10);
  };
  const pris = (d, h, q) => {
    const x = Math.sin((d.getDate() * 37 + d.getMonth() * 11 + h * 13 + q.length * 7) * 9.17) * 43758.5;
    return x - Math.floor(x) < (q ? 0.42 : 0.24);
  };
  let jour = null, creneau = null;
  const presta = () => $("[name=p]:checked", form);
  const avec = () => $("[name=q]:checked", form).value;

  const choisi = new URLSearchParams(location.search).get("p");
  const depart = choisi && $$("[name=p]", form).find((i) => i.value === choisi);
  if (depart) depart.checked = true;

  const jours = [];
  for (let k = 1; jours.length < 10; k++) if (H[plus(k).getDay()].length) jours.push(plus(k));
  $("[data-jours]").innerHTML = jours.map((d, i) => `<button type="button" data-i="${i}" aria-pressed="false" aria-label="${Base.dateDite(d)}">${NOMS[d.getDay()].slice(0, 3)}.<b>${d.getDate()}</b>${COURT[d.getMonth()]}</button>`).join("");

  const heures = () => {
    const z = $("[data-heures]");
    if (!jour) return (z.innerHTML = "");
    const [a, b] = H[jour.getDay()][0];
    const duree = presta() ? minutes(presta().dataset.duree) / 60 : 0.5;
    let t = "";
    for (let h = a; h + duree <= b; h += 0.5) {
      const non = pris(jour, h, avec());
      if (non && creneau === h) creneau = null;
      t += `<button type="button" data-h="${h}" aria-pressed="${creneau === h}"${non ? " disabled" : ""}>${heure(h)}</button>`;
    }
    if (creneau !== null && creneau + duree > b) creneau = null;
    z.innerHTML = t;
  };
  const maj = () => {
    const p = presta();
    const etapes = [!!p, !!jour, creneau !== null, $("#nom").value.trim().length > 1 && $("#tel").value.trim().length > 9].filter(Boolean).length;
    $("[data-phase]").style.setProperty("--plein", etapes);
    $("[data-titre]").textContent = p ? p.dataset.nom : "Choisissez une prestation";
    $("[data-prix]").textContent = p ? p.dataset.prix : "";
    const quand = jour ? `${Base.dateDite(jour)}${creneau !== null ? ` à ${heure(creneau)}` : ""}` : "";
    const qui = avec() ? `avec ${avec()}` : "";
    $("[data-detail]").textContent = [quand, qui].filter(Boolean).join(", ") || (p ? "Choisissez maintenant un jour." : "La lune se remplit à chaque étape.");
    valider.disabled = !(p && jour && creneau !== null);
  };
  form.addEventListener("change", () => {
    heures();
    maj();
  });
  form.addEventListener("input", maj);
  form.addEventListener("click", (e) => {
    const j = e.target.closest("[data-i]");
    const h = e.target.closest("[data-h]");
    if (j) {
      jour = jours[+j.dataset.i];
      $$("[data-i]", form).forEach((x) => x.setAttribute("aria-pressed", String(x === j)));
      heures();
    } else if (h) {
      creneau = +h.dataset.h;
      $$("[data-h]", form).forEach((x) => x.setAttribute("aria-pressed", String(x === h)));
    } else return;
    maj();
  });
  const envoyer = (e) => {
    e.preventDefault();
    if (valider.disabled || !verifier(form)) return;
    $("[data-merci]").textContent = `${$("#nom").value.trim()}, ${presta().dataset.nom.toLowerCase()} ${$("[data-detail]").textContent}.`;
    $("#merci").showModal();
    dire("Rendez-vous noté");
  };
  form.addEventListener("submit", envoyer);
  valider.addEventListener("click", envoyer);
  $("[data-ics]").addEventListener("click", () => {
    const n = (x) => String(x).padStart(2, "0");
    const date = (m) => `${jour.getFullYear()}${n(jour.getMonth() + 1)}${n(jour.getDate())}T${n(Math.floor(m / 60))}${n(m % 60)}00`;
    const m0 = creneau * 60;
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Atelier Lune//FR", "BEGIN:VEVENT", `UID:${Date.now()}@atelier-lune`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART;TZID=Europe/Paris:${date(m0)}`, `DTEND;TZID=Europe/Paris:${date(m0 + minutes(presta().dataset.duree))}`, `SUMMARY:Atelier Lune (exemple) : ${presta().dataset.nom}`, "LOCATION:14 rue des Lavandières\\, Valmont", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "atelier-lune.ics";
    a.click();
  });
  maj();
})();
