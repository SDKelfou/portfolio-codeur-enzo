(() => {
  const band = document.getElementById("band");
  if (band && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let x = 0, last = scrollY;
    const tick = () => {
      const dy = scrollY - last;
      last = scrollY;
      x -= 0.6 + Math.abs(dy) * 0.5;
      const w = band.scrollWidth / 2;
      if (-x > w) x += w;
      band.style.setProperty("--bx", x.toFixed(1) + "px");
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  const form = document.getElementById("pack");
  if (!form) return;
  const grid = document.getElementById("pack-grid");
  const count = document.getElementById("pack-count");
  const buy = document.getElementById("buy");
  const note = document.getElementById("buy-note");
  const order = ["peche", "yuzu", "cerise"];
  const n = { peche: 4, yuzu: 4, cerise: 4 };
  const cells = [];
  for (let i = 0; i < 12; i++) {
    const b = document.createElement("b");
    grid.appendChild(b);
    cells.push(b);
  }
  const render = (changed) => {
    const total = n.peche + n.yuzu + n.cerise;
    let i = 0;
    order.forEach((f) => {
      for (let k = 0; k < n[f] && i < 12; k++, i++) {
        const c = cells[i];
        if (c.dataset.f !== f) {
          c.dataset.f = f;
          c.classList.remove("pop");
          void c.offsetWidth;
          c.classList.add("pop");
        }
      }
    });
    for (; i < 12; i++) {
      cells[i].removeAttribute("data-f");
      cells[i].style.setProperty("--c", "rgba(255,255,255,.18)");
    }
    cells.forEach((c) => c.dataset.f && c.style.removeProperty("--c"));
    form.querySelectorAll(".stepper").forEach((s) => {
      const f = s.dataset.f;
      s.querySelector("output").textContent = n[f];
      s.querySelector('[data-d="-1"]').disabled = n[f] === 0;
      s.querySelector('[data-d="1"]').disabled = total >= 12;
    });
    count.textContent = total === 12 ? "12 / 12 canettes, prêt à partir" : `${total} / 12 canettes`;
    count.classList.toggle("bad", total !== 12);
    buy.disabled = total !== 12;
    note.hidden = true;
  };
  form.querySelectorAll(".stepper button").forEach((b) =>
    b.addEventListener("click", () => {
      const f = b.closest(".stepper").dataset.f;
      n[f] = Math.max(0, n[f] + Number(b.dataset.d));
      render(f);
    })
  );
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    note.hidden = false;
  });
  render();
})();
