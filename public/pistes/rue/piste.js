(() => {
  const { $, calme } = Base;
  const rue = $("[data-rue]"), piste = $("[data-piste]"), b = $("[data-nuit]");
  const large = matchMedia("(min-width: 901px)");
  let course = 0, t = 0;
  const glisse = () => large.matches && !calme;
  const bouger = () => {
    t = 0;
    const x = glisse() ? Math.min(course, Math.max(0, scrollY - rue.offsetTop)) : piste.scrollLeft;
    if (glisse()) piste.style.transform = `translate3d(${-x}px,0,0)`;
    rue.style.setProperty("--x", `${-x}px`);
    document.body.classList.toggle("sur-route", scrollY > rue.offsetTop + rue.offsetHeight - 70);
    if (glisse() && !choisi) nuit(x > course * 0.52);
  };
  let choisi = false;
  const nuit = (v) => {
    if (document.body.classList.contains("nuit") === v) return;
    document.body.classList.toggle("nuit", v);
    b.setAttribute("aria-pressed", String(v));
    b.textContent = v ? "Refaire le jour" : "Faire tomber la nuit";
  };
  const mesurer = () => {
    rue.classList.toggle("glisse", glisse());
    course = Math.max(0, piste.scrollWidth - innerWidth);
    rue.style.height = glisse() ? `${course + innerHeight}px` : "";
    if (!glisse()) piste.style.transform = "";
    bouger();
  };
  b.addEventListener("click", () => {
    choisi = true;
    nuit(!document.body.classList.contains("nuit"));
  });
  const demande = () => (t ||= requestAnimationFrame(bouger));
  addEventListener("scroll", demande, { passive: true });
  piste.addEventListener("scroll", demande, { passive: true });
  piste.addEventListener("focusin", (e) => {
    const m = e.target.closest(".maison");
    if (m && glisse() && e.target.matches(":focus-visible")) scrollTo({ top: rue.offsetTop + Math.min(course, m.offsetLeft - innerWidth / 3) });
  });
  new ResizeObserver(mesurer).observe(piste);
  addEventListener("resize", mesurer);
  mesurer();
})();
