(() => {
  const { $, $$, NOMS, auj, maintenant, calme } = Base;
  const B = [[6, "Réveil Gravier", "Infos, météo, départementale"], [9, "Le Comptoir", "Une personne d'ici, un café"], [12, "Midi Pile", "Marchés et associations"], [14, "Sieste Sonore", "Des disques entiers, sans un mot"], [17, "Retour de Bus", "Les lycéens au micro"], [20, "Grésil Nuit", "Jazz, ambient, et vos appels"], [0, "Bruits de Fond", "En continu jusqu'au matin"]];
  const S = {
    0: [[8, "Dimanche lent", "Chansons françaises et croissants"], [11, "La Fanfare", "Les harmonies de la région"], [14, "Sieste Sonore", "Un album entier, puis un autre"], [18, "Le Derby", "Le résumé des matchs du coin"], [20, "Grésil Nuit", "Jazz, ambient, et vos appels"], [0, "Bruits de Fond", "En continu jusqu'au matin"]],
    1: [], 2: [],
    3: [[14, "Récré", "Les écoles racontent une histoire"]],
    4: [[20, "Le Procès", "On rejuge un disque détesté"]],
    5: [[20, "Grésil Club", "House et disco, jusqu'à deux heures"]],
    6: [[8, "En direct du marché", "Place du Marché, avec les commerçants"], [12, "La Table", "Une recette, à faire en même temps"], [14, "Bac à disques", "Vos trouvailles de vide-grenier"], [18, "La Scène", "Un groupe local joue en studio"], [22, "Grésil Club", "House et disco, jusqu'à deux heures"], [2, "Bruits de Fond", "En continu jusqu'au matin"]],
  };
  const pour = (j) => {
    if (j === 0 || j === 6) return S[j];
    const m = new Map(B.map((x) => [x[0], x]));
    S[j].forEach((x) => m.set(x[0], x));
    return [...m.values()];
  };
  const J = [1, 2, 3, 4, 5, 6, 0];
  const z = $("[data-jours]");
  z.innerHTML = J.map((j) => `<button type="button" data-j="${j}" aria-pressed="false">${NOMS[j]}</button>`).join("");
  const poser = (j) => {
    $$("button", z).forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.j === j)));
    const l = pour(j);
    let ici = -1;
    if (j === auj.getDay()) l.forEach((x, i) => x[0] > 2 && maintenant >= x[0] && (ici = i));
    const g = $("[data-grille]");
    g.innerHTML = l.map(([h, n, d], i) => `<li${i === ici ? ' class="now"' : ""}><time>${h ? h + " h" : "Minuit"}</time><div><h2>${n}</h2><p>${d}${i === ici ? ", <b>en ce moment</b>" : ""}</p></div></li>`).join("");
    if (!calme) $$("li", g).forEach((e, i) => e.animate([{ opacity: 0, transform: "translateX(40px)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: i * 40, fill: "backwards", easing: "cubic-bezier(.2,.8,.2,1)" }));
  };
  z.addEventListener("click", (e) => {
    const b = e.target.closest("[data-j]");
    if (b) poser(+b.dataset.j);
  });
  poser(auj.getDay());
})();
