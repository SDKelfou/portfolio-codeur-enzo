(() => {
  const top = document.querySelector(".top");
  const onScroll = () => top.classList.toggle("stuck", scrollY > 40);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const sky = document.getElementById("sky");
  const lune = document.querySelector(".lune");
  const ombre = document.querySelector(".lune .ombre");
  const hero = document.querySelector(".hero");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (sky) {
    const c = sky.getContext("2d");
    let w = 0, h = 0, d = 1, stars = [], shoots = [], mx = 0, my = 0, tmx = 0, tmy = 0, nextShoot = 2;
    const size = () => {
      d = Math.min(devicePixelRatio || 1, 2);
      w = sky.clientWidth;
      h = sky.clientHeight;
      sky.width = Math.round(w * d);
      sky.height = Math.round(h * d);
      const n = Math.round((w * h) / 2600);
      stars = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() < 0.08 ? 1.4 + Math.random() : 0.4 + Math.random() * 0.8, z: 0.2 + Math.random(), p: Math.random() * 6.28, s: 0.5 + Math.random() * 2 }));
    };
    size();
    addEventListener("resize", size);
    addEventListener("pointermove", (e) => {
      tmx = e.clientX / innerWidth - 0.5;
      tmy = e.clientY / innerHeight - 0.5;
    }, { passive: true });
    let last = performance.now(), t = 0, on = true;
    new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on) requestAnimationFrame(draw);
    }).observe(hero);
    function draw(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      mx += (tmx - mx) * dt * 2;
      my += (tmy - my) * dt * 2;
      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, w, h);
      for (const s of stars) {
        const a = still ? 0.8 : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.s + s.p));
        const x = s.x - mx * 30 * s.z, y = s.y - my * 20 * s.z + scrollY * 0.15 * s.z;
        c.globalAlpha = a * (0.4 + 0.6 * s.z);
        c.fillStyle = "#f3ead8";
        c.beginPath();
        c.arc(x, y, s.r, 0, 6.2832);
        c.fill();
        if (s.r > 1.4) {
          c.globalAlpha = a * 0.25;
          c.fillRect(x - s.r * 4, y - 0.4, s.r * 8, 0.8);
          c.fillRect(x - 0.4, y - s.r * 4, 0.8, s.r * 8);
        }
      }
      if (!still) {
        nextShoot -= dt;
        if (nextShoot < 0) {
          nextShoot = 3 + Math.random() * 5;
          shoots.push({ x: w * (0.2 + Math.random() * 0.7), y: h * Math.random() * 0.4, vx: -(380 + Math.random() * 260), vy: 160 + Math.random() * 120, l: 1 });
        }
        for (let i = shoots.length - 1; i >= 0; i--) {
          const s = shoots[i];
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.l -= dt * 1.1;
          if (s.l <= 0) {
            shoots.splice(i, 1);
            continue;
          }
          const g = c.createLinearGradient(s.x, s.y, s.x - s.vx * 0.25, s.y - s.vy * 0.25);
          g.addColorStop(0, "rgba(255,246,220,.95)");
          g.addColorStop(1, "rgba(255,246,220,0)");
          c.globalAlpha = Math.min(1, s.l * 2);
          c.strokeStyle = g;
          c.lineWidth = 1.6;
          c.beginPath();
          c.moveTo(s.x, s.y);
          c.lineTo(s.x - s.vx * 0.25, s.y - s.vy * 0.25);
          c.stroke();
        }
      }
      c.globalAlpha = 1;
      if (lune && !still) {
        const r = hero.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -r.top / (r.height * 0.8)));
        lune.style.translate = `${(mx * -18).toFixed(1)}px ${(my * -12 + p * -60).toFixed(1)}px`;
        lune.style.rotate = `${(p * 12).toFixed(2)}deg`;
        if (ombre) ombre.style.setProperty("--ph", `${640 - p * 520}px`);
      }
      if (on) requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }


  const daysEl = document.getElementById("days");
  const slotsEl = document.getElementById("slots");
  const recap = document.getElementById("recap");
  const confirm = document.getElementById("confirm");
  const form = document.getElementById("booking");
  const done = document.getElementById("done");
  if (!form) return;
  const HOURS = { 2: [9, 18.5], 3: [9, 18.5], 4: [9, 20], 5: [9, 19], 6: [8.5, 17] };
  const DN = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
  const MN = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  let day = null, slot = null;

  const service = () => form.querySelector('input[name="service"]:checked');
  const fmt = (h) => `${Math.floor(h)} h ${h % 1 ? "30" : "00"}`;
  const seed = (n) => {
    const x = Math.sin(n * 91.7) * 43758.5;
    return x - Math.floor(x);
  };
  const days = [];
  const d0 = new Date();
  for (let i = 1; days.length < 10; i++) {
    const d = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i);
    if (HOURS[d.getDay()]) days.push(d);
  }
  days.forEach((d, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "day";
    b.setAttribute("aria-pressed", "false");
    b.innerHTML = `<small>${DN[d.getDay()]}</small><b>${d.getDate()}</b><small>${MN[d.getMonth()]}</small>`;
    b.addEventListener("click", () => {
      day = d;
      slot = null;
      daysEl.querySelectorAll(".day").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      renderSlots();
    });
    daysEl.appendChild(b);
    if (i === 0) b.click();
  });

  function renderSlots() {
    slotsEl.textContent = "";
    if (!day) return;
    const [a, z] = HOURS[day.getDay()];
    const dur = Number(service().dataset.min) / 60;
    for (let h = a; h + dur <= z + 0.001; h += 0.5) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "slot";
      b.textContent = fmt(h);
      const taken = seed(day.getDate() * 100 + h * 2) < 0.38 || (h >= 12 && h < 13.5);
      b.disabled = taken;
      b.setAttribute("aria-pressed", String(slot === h));
      b.addEventListener("click", () => {
        slot = h;
        slotsEl.querySelectorAll(".slot").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        update();
      });
      slotsEl.appendChild(b);
    }
    update();
  }

  function update() {
    done.hidden = true;
    if (day && slot !== null) {
      recap.textContent = `${service().value}, ${DN[day.getDay()]} ${day.getDate()} ${MN[day.getMonth()]} à ${fmt(slot)}`;
      confirm.disabled = false;
    } else {
      recap.textContent = "Choisissez un créneau.";
      confirm.disabled = true;
    }
  }

  form.querySelectorAll('input[name="service"]').forEach((r) =>
    r.addEventListener("change", () => {
      slot = null;
      renderSlots();
    })
  );
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    done.hidden = false;
  });
})();
