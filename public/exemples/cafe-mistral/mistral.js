(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const HOURS = { 0: [8, 15], 1: null, 2: [7.5, 22], 3: [7.5, 22], 4: [7.5, 22], 5: [7.5, 23], 6: [8, 23] };
  const DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const fmt = (h) => {
    const m = Math.round((h % 1) * 60);
    return `${Math.floor(h)} h${m ? ` ${String(m).padStart(2, "0")}` : ""}`;
  };

  const now = new Date();
  const day = now.getDay();
  const hour = now.getHours() + now.getMinutes() / 60;

  const st = document.getElementById("statut");
  if (st) {
    const today = HOURS[day];
    let text;
    let open = false;
    if (today && hour >= today[0] && hour < today[1]) {
      open = true;
      text = `Ouvert maintenant · jusqu'à ${fmt(today[1])}`;
    } else if (today && hour < today[0]) {
      text = `Fermé · ouvre aujourd'hui à ${fmt(today[0])}`;
    } else {
      let d = (day + 1) % 7;
      while (!HOURS[d]) d = (d + 1) % 7;
      text = `Fermé · ouvre ${d === (day + 1) % 7 ? "demain" : DAYS[d]} à ${fmt(HOURS[d][0])}`;
    }
    st.dataset.open = open ? "1" : "0";
    st.querySelector("span").textContent = text;
  }

  document.querySelectorAll("[data-j]").forEach((el) => {
    if (el.dataset.j.split(" ").includes(String(day))) el.classList.add("today");
  });
  const ard = document.getElementById("ardoise");
  const plat = document.querySelector(`.plat li[data-j="${day}"] span`);
  if (ard) {
    ard.querySelector("span").textContent = plat ? plat.textContent.split(" · ")[1] : "Pas de plat du jour aujourd'hui, mais la planche est là.";
    ard.hidden = false;
  }

  const mo = document.getElementById("moment");
  const setSoir = (on) => {
    document.body.classList.toggle("soir", on);
    if (mo) mo.setAttribute("aria-pressed", on ? "true" : "false");
    document.querySelector('meta[name="theme-color"]').content = on ? "#2b2357" : "#f5c05a";
  };
  setSoir(hour >= 18 || hour < 7);
  if (mo) mo.addEventListener("click", () => setSoir(!document.body.classList.contains("soir")));

  if (reduced) return;

  const hero = document.querySelector(".hero");
  const sun = document.querySelector(".sun");
  const layers = Array.from(document.querySelectorAll(".lay")).map((el) => ({ el, d: Number(el.dataset.d) }));
  let px = 0, tx = 0, wind = 0, windT = 0, lastX = null, lastT = 0, sy = 0, vis = true, raf = 0;

  addEventListener("pointermove", (e) => {
    tx = (e.clientX / innerWidth) * 2 - 1;
    const t = performance.now();
    if (lastX !== null && e.pointerType === "mouse") {
      const v = Math.abs(e.clientX - lastX) / Math.max(8, t - lastT);
      windT = Math.min(1, windT + v * 0.18);
    }
    lastX = e.clientX;
    lastT = t;
  }, { passive: true });
  addEventListener("scroll", () => {
    sy = scrollY;
    windT = Math.min(1, windT + 0.04);
  }, { passive: true });
  new IntersectionObserver(([en]) => {
    vis = en.isIntersecting;
    if (vis && !raf) raf = requestAnimationFrame(loop);
  }).observe(hero);

  const anims = () => document.getAnimations().filter((a) => {
    const el = a.effect && a.effect.target;
    return el && el.closest && el.closest(".scene") && !el.classList.contains("rise");
  });
  let list = [];
  setTimeout(() => (list = anims()), 400);

  let prev = performance.now();
  function loop(t) {
    const dt = Math.min(0.05, (t - prev) / 1000);
    prev = t;
    px += (tx - px) * Math.min(1, dt * 2.5);
    windT *= Math.pow(0.35, dt);
    wind += (windT - wind) * Math.min(1, dt * 3);
    for (const { el, d } of layers) {
      const x = -px * 26 * d;
      const y = sy * (1 - d) * 0.22;
      el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
    }
    if (sun) sun.style.translate = `${(-px * 14).toFixed(2)}px ${(sy * 0.35).toFixed(2)}px`;
    const rate = 1 + wind * 2.6;
    for (const a of list) a.playbackRate = rate;
    hero.style.setProperty("--wind", wind.toFixed(3));
    raf = vis ? requestAnimationFrame(loop) : 0;
  }
  raf = requestAnimationFrame(loop);
})();
