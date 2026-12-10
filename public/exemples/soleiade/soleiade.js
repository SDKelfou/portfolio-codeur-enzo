(() => {
  const M = ["Janv.", "Févr.", "Mars", "Avril", "Mai", "Juin", "Juil.", "Août", "Sept.", "Oct.", "Nov.", "Déc."];
  const FULL = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const F = [
    ["Orange", [0, 1, 2, 11]], ["Citron", [0, 1, 2, 3, 10, 11]], ["Pomme", [0, 1, 2, 3, 8, 9, 10, 11]], ["Poire", [0, 1, 8, 9, 10, 11]],
    ["Kiwi", [0, 1, 2, 3, 10, 11]], ["Fraise", [3, 4, 5, 6]], ["Cerise", [4, 5, 6]], ["Abricot", [5, 6, 7]], ["Pêche", [5, 6, 7, 8]],
    ["Melon", [5, 6, 7, 8]], ["Raisin", [7, 8, 9]], ["Figue", [6, 7, 8, 9]], ["Châtaigne", [9, 10, 11]], ["Kaki", [9, 10, 11]],
  ];
  const L = [
    ["Carotte", [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]], ["Blette", [0, 4, 5, 6, 7, 8, 9, 10, 11]], ["Brocoli", [5, 6, 7, 8, 9, 10]],
    ["Courge", [0, 1, 8, 9, 10, 11]], ["Poireau", [0, 1, 2, 3, 8, 9, 10, 11]], ["Salade", [3, 4, 5, 6, 7, 8, 9]], ["Petit pois", [4, 5]],
    ["Asperge", [3, 4, 5]], ["Tomate", [5, 6, 7, 8, 9]], ["Courgette", [5, 6, 7, 8, 9]], ["Aubergine", [6, 7, 8, 9]],
    ["Poivron", [6, 7, 8, 9]], ["Pomme de terre", [0, 1, 2, 5, 6, 7, 8, 9, 10, 11]], ["Épinard", [0, 1, 2, 3, 9, 10, 11]],
  ];
  const now = new Date().getMonth();
  const months = document.getElementById("months");
  months.innerHTML = M.map((m, i) => `<button type="button" role="tab" data-m="${i}" class="${i === now ? "now" : ""}" aria-selected="${i === now}">${m}</button>`).join("");
  const fill = (id, arr, m) => {
    document.getElementById(id).innerHTML = arr.filter((x) => x[1].includes(m)).map((x, i) => `<li style="--i:${i}">${x[0]}</li>`).join("");
  };
  const set = (m) => {
    months.querySelectorAll("button").forEach((b) => b.setAttribute("aria-selected", String(Number(b.dataset.m) === m)));
    document.getElementById("mois-titre").textContent = m === now ? "ce mois-ci" : `en ${FULL[m]}`;
    fill("fruits", F, m);
    fill("legumes", L, m);
  };
  months.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-m]");
    if (b) set(Number(b.dataset.m));
  });
  set(now);
  const cur = months.querySelector(".now");
  if (cur) months.scrollLeft = cur.offsetLeft - months.clientWidth / 2;

  let n = 0;
  const badge = document.getElementById("cart-n");
  const toast = document.getElementById("toast");
  let tt = 0;
  document.querySelectorAll(".add").forEach((b) =>
    b.addEventListener("click", () => {
      n++;
      badge.textContent = n;
      badge.classList.add("bump");
      setTimeout(() => badge.classList.remove("bump"), 300);
      toast.hidden = false;
      toast.textContent = `${b.dataset.name} ajouté · démonstration, rien n'est commandé`;
      clearTimeout(tt);
      tt = setTimeout(() => (toast.hidden = true), 2600);
    })
  );

  const frs = Array.from(document.querySelectorAll(".fr"));
  frs.forEach((g, i) => g.style.setProperty("--k", i));
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let tx = 0, ty = 0, x = 0, y = 0, t = 0, raf = 0, vis = true;
  addEventListener("pointermove", (e) => {
    tx = e.clientX / innerWidth - 0.5;
    ty = e.clientY / innerHeight - 0.5;
  }, { passive: true });
  const svg = document.querySelector(".fruits");
  new IntersectionObserver(([en]) => {
    vis = en.isIntersecting;
    if (vis && !raf) raf = requestAnimationFrame(loop);
  }).observe(svg);
  let last = performance.now();
  function loop(now2) {
    const dt = Math.min(0.05, (now2 - last) / 1000);
    last = now2;
    t += dt;
    x += (tx - x) * Math.min(1, dt * 3);
    y += (ty - y) * Math.min(1, dt * 3);
    frs.forEach((g, i) => {
      const d = Number(g.dataset.depth);
      const bob = Math.sin(t * 1.1 + i * 1.3) * 4 * d;
      g.style.transform = `translate(${(-x * 34 * d).toFixed(2)}px, ${(-y * 18 * d + bob).toFixed(2)}px) rotate(${(x * 3 * d).toFixed(2)}deg)`;
      g.style.transformOrigin = "center bottom";
    });
    raf = vis ? requestAnimationFrame(loop) : 0;
  }
  setTimeout(() => (raf = requestAnimationFrame(loop)), 1200);
})();
