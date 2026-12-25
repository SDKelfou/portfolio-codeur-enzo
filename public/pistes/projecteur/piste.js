(() => {
  const { $, $$, calme } = Base;
  const salle = $("[data-salle]"), T = $$("[data-toile] a"), A = $$("[data-affiches] a");
  const C = ["#ffb27a", "#a9b6ff", "#ff9a8c", "#ffe27a", "#ffd9a0", "#cfe0ff", "#ffd400", "#ff8f8f", "#ffc7a3"];
  let ici = 0;
  const montrer = (i) => {
    if (i === ici) return;
    T[ici].classList.remove("on");
    ici = i;
    T[i].classList.add("on");
    A.forEach((a, k) => (k === i ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    salle.style.setProperty("--teinte", C[i]);
    if (!calme) $(".faisceau").animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 700, easing: "cubic-bezier(.2,.8,.2,1)" });
  };
  A[0].setAttribute("aria-current", "true");
  salle.style.setProperty("--teinte", C[0]);
  const pas = () => (salle.offsetHeight - innerHeight) / T.length;
  let t = 0;
  const lire = () => {
    t = 0;
    const y = scrollY - salle.offsetTop;
    salle.classList.toggle("entame", y > pas() * 0.6);
    if (y >= 0 && y <= salle.offsetHeight - innerHeight) montrer(Math.min(T.length - 1, Math.max(0, Math.floor(y / pas()))));
  };
  addEventListener("scroll", () => (t ||= requestAnimationFrame(lire)), { passive: true });
  A.forEach((a, i) => {
    a.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && montrer(i));
    a.addEventListener("focus", () => montrer(i));
  });
  lire();
  const s = $(".ecran");
  if (!calme)
    salle.addEventListener("pointermove", (e) => {
      s.style.setProperty("--ry", `${((e.clientX / innerWidth) * 2 - 1) * -3}deg`);
      s.style.setProperty("--rx", `${((e.clientY / innerHeight) * 2 - 1) * 2}deg`);
    });
})();
