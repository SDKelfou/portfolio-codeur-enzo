(() => {
  const P = window.TAPAGE;
  const par = Object.fromEntries(P.map((p) => [p.id, p]));
  const RAYONS = { assises: "Assises", canapes: "Canapés", luminaires: "Luminaires", tables: "Tables", vases: "Vases et horloges", vaisselle: "Vaisselle", textile: "Textile" };
  const COULEURS = {
    rouge: ["Rouge", "#c8202b", "#fff"],
    orange: ["Orange", "#ff8124", "#141414"],
    jaune: ["Jaune", "#f4c81f", "#141414"],
    vert: ["Vert", "#1c7a45", "#fff"],
    turquoise: ["Turquoise", "#7fd1d6", "#141414"],
    bleu: ["Bleu", "#1f4fb8", "#fff"],
    rose: ["Rose", "#f59ac0", "#141414"],
    bois: ["Bois", "#c9986a", "#141414"],
    noir: ["Noir", "#17181a", "#fff"],
    blanc: ["Blanc", "#eceef0", "#141414"],
  };
  const TEINTES = {
    recre: ["bleu", "jaune", "orange"],
    tandem: ["jaune", "rouge"],
    calice: ["vert", "bleu", "orange"],
    theiere: ["bleu", "rouge"],
    duo: ["rouge", "bleu"],
    ricochet: ["jaune", "vert", "orange"],
    diamant: ["rose", "vert"],
  };
  const PRIX = [50, 100, 200, 400, 800, 1500, 2200];
  const OFFERTE = 150;
  const PORT = 9;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const euro = (n) => n.toLocaleString("fr-FR") + "\u00a0€";
  const ic = (n) => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const plat = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;
  const lire = (k, d) => {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? d;
    } catch {
      return d;
    }
  };
  const ecrire = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      return;
    }
  };
  const dire = (t) => {
    $("[data-annonce]").textContent = t;
  };

  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  const ELAN = "cubic-bezier(0.2, 0.8, 0.2, 1)";
  const animer = (el, images, duration, plus = {}) => (calme.matches || !el ? null : el.animate(images, { duration, easing: ELAN, ...plus }));
  const session = (k, v) => {
    try {
      if (v === undefined) return sessionStorage.getItem(k);
      sessionStorage.setItem(k, v);
    } catch {
      return null;
    }
  };
  const livraison = (long) => {
    const jour = (n) => {
      const d = new Date();
      while (n) {
        d.setDate(d.getDate() + 1);
        if (d.getDay() % 6 && !["25/12", "1/1"].includes(`${d.getDate()}/${d.getMonth() + 1}`)) n--;
      }
      return d;
    };
    const a = jour(long ? 10 : 3);
    const b = jour(long ? 14 : 5);
    const mois = (d) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long" }).replace(/^1(er)? /, "1er ");
    return `entre le ${a.getMonth() === b.getMonth() ? mois(a).split(" ")[0] : mois(a)} et le ${mois(b)}`;
  };
  const grand = (p) => p.rayon === "canapes" || p.prix >= 400;

  const attente = new Map();
  const vues = new IntersectionObserver(
    (es) => {
      const H = innerHeight * 0.92;
      const W = innerWidth;
      es.forEach((e) => {
        const el = attente.get(e.target);
        const r = e.boundingClientRect;
        if (!el.classList.contains("cache") && r.top >= H) {
          el.style.setProperty("--retard", `${Math.round((r.left / W) * 220)}ms`);
          el.classList.add("cache");
        } else if (e.isIntersecting || r.top < 0 || !el.classList.contains("cache")) {
          el.classList.add("vu");
          vues.unobserve(e.target);
          attente.delete(e.target);
        }
      });
    },
    { rootMargin: "0px 0px -8% 0px" }
  );
  const reveler = (els) => {
    if (calme.matches) return;
    els.forEach((el) => {
      const cible = el.closest(".carte") || el;
      attente.set(cible, el);
      vues.observe(cible);
    });
  };

  let panier = [];
  let retire = null;
  let jauge = 0;
  let favoris = [];
  const recharger = () => {
    panier = lire("tapage-panier", []).filter((l) => par[l.id] && l.n > 0);
    favoris = lire("tapage-favoris", []).filter((id) => par[id]);
  };
  recharger();

  const lien = (p) => `produit.html?p=${p.id}`;
  const carte = (p, i = 9, etroit = false) => {
    const large = p.large && !etroit;
    const aime = favoris.includes(p.id);
    return `<article class="carte${large ? " large" : ""}">
      <a class="carte-lien" href="${lien(p)}"><span class="carte-photo"><img src="photos/${p.id}${p.large && etroit ? "-p" : ""}.webp" alt="" width="${large ? 1100 : 560}" height="${large ? 671 : 700}" ${i < 4 ? "" : 'loading="lazy"'}></span>
      <span class="carte-nom">${p.nom}</span><span class="carte-type">${p.type}</span><span class="carte-prix">${euro(p.prix)}</span></a>
      <button type="button" class="aime" data-aime="${p.id}" aria-pressed="${aime}" aria-label="Ajouter ${p.nom} aux favoris">${ic("heart")}</button>
      ${p.variantes ? `<a class="ajout" href="${lien(p)}">${pluriel(p.variantes.length, "couleur")}</a>` : `<button type="button" class="ajout" data-ajout="${p.id}" aria-label="Ajouter ${p.nom} au panier">${ic("bag")}Ajouter</button>`}
    </article>`;
  };

  const compteurs = () => {
    const n = panier.reduce((s, l) => s + l.n, 0);
    const poser = (sel, v) => {
      const el = $(sel);
      el.textContent = v;
      el.hidden = !v;
    };
    poser("[data-nb-panier]", n);
    poser("[data-nb-favoris]", favoris.length);
  };

  const sac = () => $(".vers-panier");
  const rebond = () => {
    animer($("[data-nb-panier]"), [{ transform: "scale(1)" }, { transform: "scale(1.7)" }, { transform: "scale(1)" }], 420);
    animer($(".ic", sac()), [{ transform: "rotate(0)" }, { transform: "rotate(-16deg)" }, { transform: "rotate(12deg)" }, { transform: "rotate(0)" }], 460);
  };
  const voler = (img) => {
    if (calme.matches || !img) return Promise.resolve();
    const a = img.getBoundingClientRect();
    const b = $(".ic", sac()).getBoundingClientRect();
    const l = Math.min(a.width, 260);
    const h = Math.min(a.height, 325);
    const c = document.createElement("img");
    c.src = img.currentSrc || img.src;
    c.alt = "";
    c.className = "envol";
    c.style.cssText = `left:${a.left + (a.width - l) / 2}px;top:${Math.max(70, a.top + (a.height - h) / 2)}px;width:${l}px;height:${h}px`;
    document.body.append(c);
    const r = c.getBoundingClientRect();
    const x = b.left + b.width / 2 - r.left - l / 2;
    const y = b.top + b.height / 2 - r.top - h / 2;
    return c
      .animate(
        [
          { transform: "none" },
          { transform: "translateY(-14px) scale(0.86) rotate(-3deg)", offset: 0.22, easing: "cubic-bezier(0.6, 0, 0.7, 0.4)" },
          { transform: `translate(${x}px, ${y}px) scale(0.07) rotate(10deg)` },
        ],
        { duration: 720 }
      )
      .finished.catch(() => {})
      .then(() => {
        c.remove();
        rebond();
      });
  };
  const confirmer = (b) => {
    if (b.dataset.fait) return;
    const avant = b.innerHTML;
    b.dataset.fait = "1";
    b.innerHTML = `${ic("check")}Ajouté`;
    animer($(".ic", b), [{ transform: "scale(0)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }], 380);
    setTimeout(() => {
      b.innerHTML = avant;
      delete b.dataset.fait;
    }, 1700);
  };

  const vignette = (p, v) => (v == null ? `${p.id}${p.large ? "-p" : ""}` : p.photos[p.variantes[v][2]][0]);
  const dessinerPanier = () => {
    const boite = $("[data-panier]");
    compteurs();
    const annuler = retire ? `<p class="annuler"><span>${par[retire.l.id].nom} retiré du panier.</span><button type="button" class="texte" data-annuler>Annuler</button></p>` : "";
    if (!panier.length) {
      jauge = 0;
      boite.innerHTML = `${annuler}<div class="panier-vide"><p>Il est bien silencieux.</p><a class="btn" href="catalogue.html">Parcourir le catalogue</a></div>`;
      return;
    }
    const total = panier.reduce((s, l) => s + par[l.id].prix * l.n, 0);
    const reste = OFFERTE - total;
    const port = reste > 0 ? PORT : 0;
    boite.innerHTML = `${annuler}<ul class="lignes">${panier
      .map((l, i) => {
        const p = par[l.id];
        const v = l.v == null ? "" : p.variantes[l.v][0];
        return `<li><a href="${lien(p)}"><img src="photos/${vignette(p, l.v)}.webp" alt="" width="84" height="105"></a>
          <div><a href="${lien(p)}">${p.nom}</a><span>${v || p.type}</span>
          <div class="qte"><button type="button" data-moins="${i}" aria-label="Retirer un ${p.nom}">${ic("minus")}</button><output>${l.n}</output><button type="button" data-plus="${i}" aria-label="Ajouter un ${p.nom}">${ic("plus")}</button></div></div>
          <div class="ligne-fin"><b>${euro(p.prix * l.n)}</b><button type="button" data-ote="${i}" aria-label="Supprimer ${p.nom}">${ic("trash")}</button></div></li>`;
      })
      .join("")}</ul>
      <div class="total"><p class="port">${reste > 0 ? `Encore ${euro(reste)} pour la livraison offerte` : "La livraison est offerte"}</p>
      <progress max="${OFFERTE}" value="${jauge}" aria-label="Progression vers la livraison offerte"></progress>
      <dl><div><dt>Articles</dt><dd>${euro(total)}</dd></div><div><dt>Livraison ${livraison(panier.some((l) => grand(par[l.id])))}</dt><dd>${port ? euro(port) : "Offerte"}</dd></div><div class="grand"><dt>Total</dt><dd>${euro(total + port)}</dd></div></dl>
      <button type="button" class="btn" data-commander>Commander</button></div>`;
    const avant = jauge;
    jauge = Math.min(total, OFFERTE);
    void $("progress", boite).offsetWidth;
    $("progress", boite).value = jauge;
    if (avant !== jauge && jauge === OFFERTE) animer($(".port", boite), [{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }], 500);
  };
  const garder = () => {
    ecrire("tapage-panier", panier);
    dessinerPanier();
  };
  const ajouter = (id, v = null, n = 1) => {
    const l = panier.find((x) => x.id === id && x.v === v);
    retire = null;
    if (l) l.n = Math.min(20, l.n + n);
    else panier.push({ id, v, n });
    garder();
    dire(`${par[id].nom} ajouté au panier`);
  };
  const ouvrir = (id) => {
    const d = document.getElementById(id);
    if (id === "recherche") trouver();
    if (id === "menu") {
      const r = $(".top .bouton-menu").getBoundingClientRect();
      d.style.setProperty("--x", `${r.left + r.width / 2}px`);
      d.style.setProperty("--y", `${r.top + r.height / 2}px`);
      d.style.setProperty("--haut", `${Math.max(0, $(".top").getBoundingClientRect().top)}px`);
    } else if ($("#menu").open) $("#menu").close();
    if (!d.open) d.showModal();
  };

  document.addEventListener("click", (e) => {
    const t = e.target.closest("button, a, dialog");
    if (!t) return;
    const d = t.dataset;
    if (t.tagName === "DIALOG") {
      const r = t.getBoundingClientRect();
      if (e.target === t && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) t.close();
      return;
    }
    if (d.ouvre) {
      if (d.ouvre === "panier") dessinerPanier();
      ouvrir(d.ouvre);
    } else if ("ferme" in d) t.closest("dialog").close();
    else if (d.ajout) {
      if (d.fait) return;
      ajouter(d.ajout);
      confirmer(t);
      voler($(".carte-photo img", t.closest(".carte")));
    } else if (d.aime) {
      const oui = !favoris.includes(d.aime);
      favoris = oui ? [...favoris, d.aime] : favoris.filter((x) => x !== d.aime);
      ecrire("tapage-favoris", favoris);
      $$(`[data-aime="${d.aime}"]`).forEach((b) => b.setAttribute("aria-pressed", oui));
      compteurs();
      if (oui) animer($(".ic", t), [{ transform: "scale(1)" }, { transform: "scale(0.7)" }, { transform: "scale(1.4)" }, { transform: "scale(1)" }], 450);
      dire(oui ? "Ajouté aux favoris" : "Retiré des favoris");
    } else if ("annuler" in d) {
      panier.splice(retire.i, 0, retire.l);
      retire = null;
      garder();
    } else if (d.plus) {
      retire = null;
      panier[d.plus].n = Math.min(20, panier[d.plus].n + 1);
      garder();
      $(`[data-plus="${d.plus}"]`).focus();
    } else if (d.moins) {
      retire = null;
      if (panier[d.moins].n > 1) panier[d.moins].n--;
      else retire = { i: Number(d.moins), l: panier.splice(d.moins, 1)[0] };
      garder();
      ($(`[data-moins="${d.moins}"]`) || $("#panier [data-ferme]")).focus();
    } else if (d.ote) {
      const i = Number(d.ote);
      const finir = () => {
        retire = { i, l: panier.splice(i, 1)[0] };
        garder();
        $("[data-annuler]").focus();
      };
      const li = t.closest("li");
      const h = li.offsetHeight;
      if (t.dataset.parti) return;
      t.dataset.parti = "1";
      const a = animer(li, [{ transform: "none", height: `${h}px` }, { transform: "translateX(110%)", height: `${h}px`, offset: 0.55 }, { transform: "translateX(110%)", height: "0px", padding: "0" }], 380);
      if (a) a.finished.then(finir);
      else finir();
    } else if ("commander" in d) {
      $("[data-panier]").innerHTML = `<div class="panier-vide"><p>La démonstration s'arrête ici.</p><span>Tapage n'existe pas, aucune commande n'est envoyée. Sur le site d'un client, cette étape ouvre le paiement sécurisé.</span><a class="btn" href="/contact">Demander un site comme celui-ci</a><button type="button" class="texte" data-retour>Revenir au panier</button></div>`;
      $("[data-retour]").focus();
    } else if ("retour" in d) dessinerPanier();
    const photo = t.classList.contains("carte-lien") && $(".carte-photo", t);
    if (photo) {
      $$(".carte-photo").forEach((x) => (x.style.viewTransitionName = ""));
      const grande = $("[data-zoom]");
      if (grande) grande.style.viewTransitionName = "none";
      photo.classList.add("vu");
      photo.style.viewTransitionName = "produit";
    }
  });

  const score = (p, q) => {
    const mots = plat(q).split(/\s+/).filter(Boolean);
    const nom = plat(p.nom);
    const tout = plat([p.nom, p.type, p.matiere, RAYONS[p.rayon], ...p.couleurs.map((c) => COULEURS[c][0])].join(" "));
    if (!mots.every((m) => tout.includes(m.length > 3 ? m.replace(/s$/, "") : m))) return 0;
    return nom.startsWith(mots[0]) ? 2 : 1;
  };
  const chercher = (q) => P.filter((p) => score(p, q)).sort((a, b) => score(b, q) - score(a, q));
  const pistes = () => `<div class="pistes"><p>Par rayon</p>${Object.entries(RAYONS).map(([k, n]) => `<a href="catalogue.html?rayon=${k}">${n}</a>`).join("")}</div>
    <div class="pistes"><p>Par couleur</p>${Object.entries(COULEURS).map(([k, [n, h]]) => `<a href="catalogue.html?couleur=${k}"><i style="--c:${h}"></i>${n}</a>`).join("")}</div>`;
  const trouver = () => {
    const q = $("#q").value.trim();
    const r = q ? chercher(q) : [];
    $("[data-trouves]").innerHTML = !q
      ? pistes()
      : r.length
        ? r.slice(0, 6).map((p) => `<a href="${lien(p)}"><img src="photos/${vignette(p)}.webp" alt="" width="64" height="80"><span><b>${p.nom}</b>${p.type}</span><i>${euro(p.prix)}</i></a>`).join("") + (r.length > 6 ? `<a class="tout" href="catalogue.html?q=${encodeURIComponent(q)}">Voir les ${r.length} résultats</a>` : "")
        : `<p>Rien pour « ${esc(q)} ». Essayez une couleur ou une matière.</p>`;
  };
  $("#q").addEventListener("input", trouver);
  $$("[data-nb]").forEach((s) => (s.textContent = pluriel(P.filter((p) => p.rayon === s.dataset.nb).length, "produit")));
  $(".top .bouton-menu").addEventListener("pointerenter", () => $$("#menu img").forEach((im) => (new Image().src = im.src)), { once: true });
  document.addEventListener("pointerover", (e) => {
    const a = e.target.closest?.(".carte-lien, .trouves a[href*='?p=']");
    if (!a || a.dataset.vu) return;
    a.dataset.vu = "1";
    const p = par[new URL(a.href).searchParams.get("p")];
    if (p) new Image().src = `photos/${p.photos[0][0]}.webp`;
  });

  const accueil = () => {
    const hero = $("[data-hero]");
    const etiq = $("[data-etiquette]");
    let z = 1;
    let tour = 0;
    const bruit = $("[data-bruit]");
    bruit.innerHTML = `<span class="sr">${bruit.textContent}</span><span aria-hidden="true">${[...bruit.textContent].map((c, i) => `<i style="--i:${i}">${c}</i>`).join("")}</span>`;
    const secouer = () => {
      bruit.classList.remove("secoue");
      void bruit.offsetWidth;
      bruit.classList.add("secoue");
    };
    secouer();
    bruit.addEventListener("pointerenter", secouer);
    addEventListener("load", () => setTimeout(() => $$(".hero-photo img").forEach((im) => (im.loading = "eager")), 1200));
    $$(".hero-choix button").forEach((b) =>
      b.addEventListener("click", async () => {
        if (b.getAttribute("aria-pressed") === "true") return;
        const moi = ++tour;
        const p = par[b.dataset.scene];
        $$(".hero-choix button").forEach((x) => x.setAttribute("aria-pressed", x === b));
        hero.style.setProperty("--fond", b.dataset.fond);
        hero.style.setProperty("--encre", b.dataset.encre);
        const im = $(`.hero-photo img[data-scene="${p.id}"]`);
        im.loading = "eager";
        secouer();
        etiq.href = lien(p);
        etiq.innerHTML = `<b>${p.nom}</b><span>${euro(p.prix)}</span>`;
        animer(etiq, [{ transform: "translateY(140%)" }, { transform: "none" }], 600);
        await im.decode().catch(() => {});
        if (moi !== tour) return;
        im.style.zIndex = ++z;
        im.classList.remove("on");
        void im.offsetWidth;
        im.classList.add("on");
      })
    );
    $("[data-total]").textContent = P.length;
    $("[data-selection]").innerHTML = ["mousse", "notaire", "dragee", "midi"].map((id) => carte(par[id])).join("");
    const pts = { braise: [30, 76], orbite: [55, 74], craie: [86, 70], meringue: [9, 44] };
    $("[data-points]").innerHTML = Object.entries(pts)
      .map(([id, [x, y]]) => `<a class="point" href="${lien(par[id])}" style="left:${x}%;top:${y}%" data-point="${id}" aria-label="${par[id].nom}, ${euro(par[id].prix)}">${ic("plus")}</a>`)
      .join("");
    $("[data-piece]").innerHTML = Object.keys(pts)
      .map((id) => `<li data-ligne="${id}"><a href="${lien(par[id])}"><b>${par[id].nom}</b><span>${par[id].type}</span><i>${euro(par[id].prix)}</i></a></li>`)
      .join("");
    const lier = (id, on) => $$(`[data-point="${id}"], [data-ligne="${id}"]`).forEach((x) => x.classList.toggle("vise", on));
    const zoomer = (id, on) => {
      const z = $(".piece-zoom");
      if (on) z.style.transformOrigin = `${pts[id][0]}% ${pts[id][1]}%`;
      z.classList.toggle("pres", on);
    };
    $$("[data-point], [data-ligne]").forEach((el) => {
      const id = el.dataset.point || el.dataset.ligne;
      const reagir = (on) => {
        lier(id, on);
        if (el.dataset.ligne) zoomer(id, on);
      };
      ["pointerenter", "focusin"].forEach((v) => el.addEventListener(v, () => reagir(true)));
      ["pointerleave", "focusout"].forEach((v) => el.addEventListener(v, () => reagir(false)));
    });
    const tout = Object.keys(pts);
    const b = $("[data-tout]");
    b.textContent = `Tout ajouter pour ${euro(tout.reduce((s, id) => s + par[id].prix, 0))}`;
    b.addEventListener("click", () => {
      tout.forEach((id) => ajouter(id));
      ouvrir("panier");
    });
    const apercu = $("[data-apercu]");
    $("[data-nom]").addEventListener("input", (e) => {
      const nom = e.target.value.trim() || e.target.placeholder;
      $$("[data-enseigne]").forEach((x) => (x.textContent = nom));
    });
    $$("[name=teinte]").forEach((r) =>
      r.addEventListener("change", () => {
        apercu.className = `apercu c-${r.value} vu`;
        animer($(".apercu-hero p"), [{ transform: "translateY(0.25em) rotate(-2deg)" }, { transform: "none" }], 500);
      })
    );
    reveler($$(".mosaique a, .apercu, .carte-photo, .bandes, .piece-photo"));
  };

  const melange = () => {
    const files = Object.keys(RAYONS).map((r) => P.filter((p) => p.rayon === r));
    const r = [];
    for (let i = 0; files.some((f) => f[i]); i++) files.forEach((f) => f[i] && r.push(f[i]));
    return r;
  };
  const catalogue = () => {
    const base = melange();
    const form = $("[data-filtres]");
    const tri = $("[data-tri]");
    const grille = $("[data-grille]");
    const noeuds = new Map();
    const noeud = (p, i) => {
      if (!noeuds.has(p.id)) {
        const t = document.createElement("template");
        t.innerHTML = carte(p, i).trim();
        noeuds.set(p.id, t.content.firstElementChild);
      }
      const n = noeuds.get(p.id);
      $(".aime", n).setAttribute("aria-pressed", favoris.includes(p.id));
      return n;
    };
    const ranger = (l, bouger) => {
      const avant = new Map(bouger ? [...grille.children].map((n) => [n, n.getBoundingClientRect()]) : []);
      if (bouger) grille.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      grille.replaceChildren(...l.map(noeud));
      if (!bouger) return;
      if (grille.getBoundingClientRect().top < 0 && matchMedia("(min-width: 1000px)").matches) scrollTo({ top: $(".cat").offsetTop - 80, behavior: "instant" });
      const apres = [...grille.children].map((n) => [n, n.getBoundingClientRect()]);
      const H = innerHeight;
      const proche = (r) => r.bottom > -200 && r.top < H + 200;
      apres.forEach(([n, r]) => {
        const a = avant.get(n);
        n.querySelector(".cache")?.classList.add("vu");
        if (!proche(r)) return;
        if (a && proche(a)) animer(n, [{ transform: `translate(${a.left - r.left}px, ${a.top - r.top}px)` }, { transform: "none" }], 480);
        else animer(n, [{ transform: "scale(0.82)" }, { transform: "none" }], 420);
      });
    };
    let f;
    const depuisUrl = () => {
      const u = new URLSearchParams(location.search);
      const max = Number(u.get("max"));
      f = {
        rayon: RAYONS[u.get("rayon")] ? u.get("rayon") : "",
        couleur: (u.get("couleur") || "").split(",").filter((c) => COULEURS[c]),
        max: PRIX.includes(max) ? max : PRIX.at(-1),
        q: (u.get("q") || "").trim(),
        favoris: u.has("favoris"),
        tri: ["prix", "-prix", "nom"].includes(u.get("tri")) ? u.get("tri") : "",
      };
    };
    const passe = (p, sans) =>
      (sans === "rayon" || !f.rayon || p.rayon === f.rayon) &&
      (sans === "couleur" || !f.couleur.length || p.couleurs.some((c) => f.couleur.includes(c))) &&
      p.prix <= f.max &&
      (!f.favoris || favoris.includes(p.id)) &&
      (!f.q || score(p, f.q));
    form.innerHTML = `<fieldset><legend>Rayon</legend>${[["", "Tout le catalogue"], ...Object.entries(RAYONS)].map(([k, n]) => `<label class="choix"><input type="radio" name="rayon" value="${k}"><span>${n}</span><small data-nr="${k}"></small></label>`).join("")}</fieldset>
      <fieldset><legend>Couleur</legend><div class="pastilles">${Object.entries(COULEURS).map(([k, [n, h]]) => `<label style="--c:${h}"><input type="checkbox" name="couleur" value="${k}"><i></i><span>${n}</span></label>`).join("")}</div></fieldset>
      <fieldset><legend>Prix</legend><label class="prix"><span data-max></span><input type="range" name="max" min="0" max="${PRIX.length - 1}" step="1" aria-label="Prix maximum"></label></fieldset>
      <button type="button" class="btn voir" data-voir></button>`;
    const rendre = (pousser) => {
      const u = new URLSearchParams();
      if (f.rayon) u.set("rayon", f.rayon);
      if (f.couleur.length) u.set("couleur", f.couleur.join(","));
      if (f.max < PRIX.at(-1)) u.set("max", f.max);
      if (f.q) u.set("q", f.q);
      if (f.favoris) u.set("favoris", "1");
      if (f.tri) u.set("tri", f.tri);
      if (pousser) history.replaceState(null, "", location.pathname + (u.size ? "?" + u.toString().replaceAll("%2C", ",") : ""));
      let l = base.filter((p) => passe(p));
      if (f.tri === "prix") l = l.toSorted((a, b) => a.prix - b.prix);
      if (f.tri === "-prix") l = l.toSorted((a, b) => b.prix - a.prix);
      if (f.tri === "nom") l = l.toSorted((a, b) => a.nom.localeCompare(b.nom, "fr"));
      const une = f.couleur.length === 1 ? COULEURS[f.couleur[0]] : null;
      const titre = f.favoris ? "Mes favoris" : f.q ? `« ${f.q} »` : f.rayon ? RAYONS[f.rayon] : une ? `Tout en ${une[0].toLowerCase()}` : "Tout le catalogue";
      $("[data-titre]").textContent = titre;
      document.title = `${titre}, Tapage`;
      const tete = $(".cat-tete");
      tete.style.setProperty("--fond", une ? une[1] : "#fff");
      tete.style.setProperty("--encre", une ? une[2] : "#141414");
      tete.classList.toggle("plein", !!une);
      $("[data-compte]").textContent = l.length ? pluriel(l.length, "produit") : "Aucun produit";
      $("[data-voir]").textContent = l.length ? `Voir ${l.length > 1 ? `les ${l.length} produits` : "le produit"}` : "Aucun produit";
      session("tapage-cat", location.search);
      if (l.length) ranger(l, pousser);
      else grille.innerHTML = `<div class="vide"><p>${f.favoris && !favoris.length ? "Aucun favori pour l'instant. Touchez le cœur d'un produit pour le garder ici." : "Aucun produit ne correspond à ces filtres."}</p><button type="button" class="btn" data-raz>Voir tout le catalogue</button></div>`;
      const act = [];
      if (f.rayon) act.push(["rayon", "", RAYONS[f.rayon]]);
      f.couleur.forEach((c) => act.push(["couleur", c, COULEURS[c][0]]));
      if (f.max < PRIX.at(-1)) act.push(["max", "", `Jusqu'à ${euro(f.max)}`]);
      if (f.q) act.push(["q", "", `« ${esc(f.q)} »`]);
      if (f.favoris) act.push(["favoris", "", "Favoris"]);
      $("[data-actifs]").innerHTML = act.map(([k, v, n]) => `<button type="button" data-retire="${k}" data-v="${v}" aria-label="Retirer le filtre ${n}">${n}${ic("cross")}</button>`).join("");
      $$("[name=rayon]", form).forEach((i) => (i.checked = i.value === f.rayon));
      $$("[name=couleur]", form).forEach((i) => (i.checked = f.couleur.includes(i.value)));
      form.elements.max.value = PRIX.indexOf(f.max);
      form.elements.max.setAttribute("aria-valuetext", euro(f.max));
      $("[data-max]").textContent = f.max < PRIX.at(-1) ? `Jusqu'à ${euro(f.max)}` : "Tous les prix";
      $$("[data-nr]", form).forEach((s) => (s.textContent = base.filter((p) => passe(p, "rayon") && (!s.dataset.nr || p.rayon === s.dataset.nr)).length));
      tri.value = f.tri;
      $$(".rayons a").forEach((a) => (a.dataset.rayon === f.rayon && !f.favoris && !f.q ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    };
    form.addEventListener("input", (e) => {
      const i = e.target;
      if (i.name === "rayon") f.rayon = i.value;
      if (i.name === "couleur") f.couleur = $$("[name=couleur]:checked", form).map((x) => x.value);
      if (i.name === "max") f.max = PRIX[i.value];
      rendre(true);
    });
    form.addEventListener("submit", (e) => e.preventDefault());
    tri.addEventListener("change", () => {
      f.tri = tri.value;
      rendre(true);
    });
    const plier = $("[data-filtrer]");
    plier.addEventListener("click", () => {
      const o = plier.getAttribute("aria-expanded") !== "true";
      plier.setAttribute("aria-expanded", o);
      form.classList.toggle("ouvert", o);
    });
    $("[data-voir]").addEventListener("click", () => {
      plier.click();
      plier.focus({ preventScroll: true });
      $(".cat").scrollIntoView({ behavior: "instant" });
    });
    document.addEventListener("click", (e) => {
      const r = e.target.closest("[data-retire]");
      if (r) {
        const k = r.dataset.retire;
        if (k === "couleur") f.couleur = f.couleur.filter((c) => c !== r.dataset.v);
        else f[k] = k === "max" ? PRIX.at(-1) : k === "favoris" ? false : "";
        rendre(true);
      } else if (e.target.closest("[data-raz]")) {
        f = { rayon: "", couleur: [], max: PRIX.at(-1), q: "", favoris: false, tri: "" };
        rendre(true);
      } else if (f.favoris && e.target.closest("[data-aime]")) rendre(true);
    });
    depuisUrl();
    rendre(false);
    reveler($$(".carte-photo"));
  };

  const echelle = (p) => {
    const n = (p.dim.match(/[\d,]+(?=\s*(×|cm))/g) || []).map((x) => parseFloat(x.replace(",", ".")));
    const rond = p.dim.includes("Ø");
    if (!n.length || p.dim.startsWith("Déployée")) return "";
    const w = n[0];
    const h = n.length > 2 ? n[2] : (n[1] ?? n[0]);
    const cercle = rond && n.length === 1;
    const [rw, rh, nom] = Math.max(w, h) > 58 ? [83, 204, "Une porte"] : [21, 29.7, "Une feuille A4"];
    const haut = Math.max(h, rh);
    const vw = Math.max((w + rw) * 1.35, haut * 1.9);
    const m = (vw - w - rw) / 3;
    const fs = vw * 0.036;
    const vh = haut + fs * 4.2;
    const sol = haut + fs * 0.6;
    const cm = (x) => String(x).replace(".", ",");
    const [, c] = COULEURS[TEINTES[p.id]?.[0] || p.couleurs[0]];
    const x2 = m * 2 + w;
    return `<section class="echelle" data-echelle><div><h2>Quelle taille ça fait ?</h2><p>${p.nom} à côté ${nom === "Une porte" ? "d'une porte standard" : "d'une feuille A4"}, à la même échelle.</p></div>
      <svg viewBox="0 0 ${vw.toFixed(1)} ${vh.toFixed(1)}" role="img" aria-label="${p.nom} mesure ${cm(w)} sur ${cm(h)} centimètres, ${nom.toLowerCase()} ${cm(rw)} sur ${cm(rh)}">
      <g class="pousse"><rect x="${x2}" y="${sol - rh}" width="${rw}" height="${rh}" fill="none" stroke="#141414" stroke-width="${vw * 0.004}"/>${rw > 50 ? `<circle cx="${x2 + rw * 0.86}" cy="${sol - 98}" r="3.5" fill="#141414"/>` : ""}</g>
      <g class="pousse deux">${cercle ? `<circle cx="${m + w / 2}" cy="${sol - w / 2}" r="${w / 2}" fill="${c}"/>` : `<rect x="${m}" y="${sol - h}" width="${w}" height="${h}" rx="${Math.min(w, h) * 0.06}" fill="${c}"/>`}</g>
      <path d="M0 ${sol}H${vw}" stroke="#141414" stroke-width="${vw * 0.004}"/>
      <g font-size="${fs}" text-anchor="middle"><text x="${m + w / 2}" y="${sol + fs * 1.5}" font-weight="700">${p.nom}</text><text x="${m + w / 2}" y="${sol + fs * 2.8}">${cercle ? `Ø ${cm(w)}` : `${cm(w)} × ${cm(h)}`} cm</text><text x="${x2 + rw / 2}" y="${sol + fs * 1.5}" font-weight="700">${nom}</text><text x="${x2 + rw / 2}" y="${sol + fs * 2.8}">${cm(rw)} × ${cm(rh)} cm</text></g></svg></section>`;
  };
  const produit = () => {
    const boite = $("[data-produit]");
    const p = par[new URLSearchParams(location.search).get("p")];
    boite.className = "";
    if (!p) {
      boite.innerHTML = `<div class="vide"><h1>Ce produit a filé.</h1><p>Il n'est plus au catalogue, ou l'adresse est incomplète.</p><a class="btn" href="catalogue.html">Voir le catalogue</a></div>`;
      return;
    }
    document.title = `${p.nom}, ${p.type.toLowerCase()} | Tapage`;
    $(`.rayons a[data-rayon="${p.rayon}"]`)?.setAttribute("aria-current", "page");
    const [, fond, encre] = COULEURS[TEINTES[p.id]?.[0] || p.couleurs[0]];
    const V = p.variantes;
    const autour = P.filter((x) => x !== p && x.rayon !== p.rayon && x.couleurs.includes(p.couleurs[0])).slice(0, 4);
    const meme = P.filter((x) => x !== p && x.rayon === p.rayon && !autour.includes(x)).sort((a, b) => Math.abs(a.prix - p.prix) - Math.abs(b.prix - p.prix)).slice(0, 4);
    boite.innerHTML = `<article class="fiche${p.large ? " paysage" : ""}" style="--fond:${fond};--encre:${encre}">
      <div class="galerie"><button type="button" class="grande" data-zoom aria-pressed="false" aria-label="Agrandir la photo"><img data-grande alt="${p.type} ${p.nom}"></button>
      ${p.photos.length > 1 ? `<div class="minis" role="group" aria-label="Photos">${p.photos.map((f, i) => `<button type="button" data-mini="${i}" aria-label="Photo ${i + 1}"><img src="photos/${f[0]}.webp" alt="" width="${f[1]}" height="${f[2]}" loading="lazy"></button>`).join("")}</div>` : ""}</div>
      <div class="achat"><nav aria-label="Fil d'Ariane"><a href="catalogue.html${esc(session("tapage-cat") || "")}">Catalogue</a><a href="catalogue.html?rayon=${p.rayon}">${RAYONS[p.rayon]}</a></nav>
        <h1>${p.nom}</h1><p class="achat-type">${p.type}</p><p class="achat-prix">${euro(p.prix)}</p><p class="achat-texte">${p.texte}</p>
        ${V ? `<fieldset class="variantes"><legend>Couleur : <b data-vn></b></legend>${V.map((v, i) => `<label style="--c:${v[1]}"><input type="radio" name="v" value="${i}"${i ? "" : " checked"}><i></i><span class="sr">${v[0]}</span></label>`).join("")}</fieldset>` : ""}
        <div class="acheter"><div class="qte"><button type="button" data-q="-1" aria-label="Moins">${ic("minus")}</button><output data-qn aria-label="Quantité">1</output><button type="button" data-q="1" aria-label="Plus">${ic("plus")}</button></div>
        <button type="button" class="btn" data-acheter>Ajouter au panier</button>
        <button type="button" class="aime" data-aime="${p.id}" aria-pressed="${favoris.includes(p.id)}" aria-label="Ajouter ${p.nom} aux favoris">${ic("heart")}</button></div>
        <p class="promesse">Chez vous ${livraison(grand(p))}. Vous avez trente jours pour changer d'avis.</p>
        <dl><div><dt>Dimensions</dt><dd>${p.dim}</dd></div><div><dt>Matière</dt><dd>${p.matiere}</dd></div><div><dt>Poids</dt><dd>${p.poids}</dd></div><div><dt>Livraison</dt><dd>${p.prix >= OFFERTE ? "Offerte" : `${euro(PORT)}, offerte dès ${euro(OFFERTE)}`}</dd></div></dl></div></article>
      ${echelle(p)}
      <div class="rappel" data-rappel inert><span><b>${p.nom}</b>${euro(p.prix)}</span><button type="button" class="btn" data-acheter>Ajouter au panier</button></div>
      ${autour.length > 1 ? `<section class="bloc"><h2>Dans le même ton</h2><div class="grille quatre">${autour.map((x) => carte(x, 9, true)).join("")}</div></section>` : ""}
      ${meme.length ? `<section class="bloc"><div class="tete"><h2>Au même rayon</h2><a href="catalogue.html?rayon=${p.rayon}">Voir le rayon</a></div><div class="grille quatre">${meme.map((x) => carte(x, 9, true)).join("")}</div></section>` : ""}`;
    const grande = $("[data-grande]");
    const zoom = $("[data-zoom]");
    let v = V ? 0 : null;
    let n = 1;
    const dezoomer = () => {
      zoom.setAttribute("aria-pressed", false);
    };
    let choix = 0;
    const montrer = async (i, glisser) => {
      const f = p.photos[i];
      grande.style.objectPosition = p.pos || "";
      const moi = ++choix;
      if (glisser) {
        const im = new Image();
        im.src = `photos/${f[0]}.webp`;
        await im.decode().catch(() => {});
        if (moi !== choix) return;
        animer(grande, [{ clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0)" }], 520);
      }
      grande.src = `photos/${f[0]}.webp`;
      grande.width = f[1];
      grande.height = f[2];
      dezoomer();
      $$("[data-mini]").forEach((b) => b.setAttribute("aria-pressed", Number(b.dataset.mini) === i));
    };
    const teinter = () => {
      if (!V) return;
      const [, f, e] = COULEURS[TEINTES[p.id][v]];
      $("[data-vn]").textContent = V[v][0];
      $(".fiche").style.setProperty("--fond", f);
      $(".fiche").style.setProperty("--encre", e);
    };
    $$("[data-mini]").forEach((b) =>
      b.addEventListener("click", () => {
        const i = Number(b.dataset.mini);
        montrer(i, true);
        const k = V ? V.findIndex((x) => x[2] === i) : -1;
        if (k >= 0) {
          v = k;
          $$("[name=v]")[k].checked = true;
          teinter();
        }
      })
    );
    $$("[name=v]").forEach((r) =>
      r.addEventListener("change", () => {
        v = Number(r.value);
        montrer(V[v][2], true);
        teinter();
      })
    );
    const viser = (e) => {
      const r = zoom.getBoundingClientRect();
      const x = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
      const y = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100));
      grande.style.transformOrigin = `${x}% ${y}%`;
    };
    zoom.addEventListener("click", (e) => {
      if (e.detail) viser(e);
      zoom.setAttribute("aria-pressed", zoom.getAttribute("aria-pressed") !== "true");
    });
    zoom.addEventListener("pointermove", (e) => e.pointerType === "mouse" && viser(e));
    zoom.addEventListener("pointerleave", dezoomer);
    $$("[data-q]").forEach((b) =>
      b.addEventListener("click", () => {
        n = Math.min(20, Math.max(1, n + Number(b.dataset.q)));
        $("[data-qn]").textContent = n;
      })
    );
    $$("[data-acheter]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (b.dataset.fait) return;
        ajouter(p.id, v, n);
        confirmer(b);
        await voler(grande);
        dessinerPanier();
        ouvrir("panier");
      })
    );
    const rappel = $("[data-rappel]");
    new IntersectionObserver(([e]) => {
      const oui = !e.isIntersecting && e.boundingClientRect.top < 0;
      rappel.classList.toggle("la", oui);
      rappel.inert = !oui;
    }).observe($(".acheter"));
    reveler($$(".carte-photo, [data-echelle]"));
    montrer(0);
    teinter();
  };

  addEventListener("pagereveal", (e) => {
    const de = window.navigation?.activation?.from?.url;
    if (!e.viewTransition || !de || !de.includes("produit.html") || document.body.dataset.page === "produit") return;
    const id = new URL(de).searchParams.get("p");
    const c = $$(".carte-lien").find((a) => a.href.endsWith(`?p=${id}`));
    const ph = c && $(".carte-photo", c);
    $$(".carte-photo").forEach((x) => (x.style.viewTransitionName = ""));
    if (!ph) return;
    const r = ph.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    ph.style.viewTransitionName = "produit";
    e.viewTransition.finished.finally(() => (ph.style.viewTransitionName = ""));
  });
  compteurs();
  ({ index: accueil, catalogue, produit })[document.body.dataset.page]();
  window.addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    recharger();
    dessinerPanier();
    const grande = $("[data-zoom]");
    if (grande) grande.style.viewTransitionName = "";
    $$("[data-aime]").forEach((b) => b.setAttribute("aria-pressed", favoris.includes(b.dataset.aime)));
    $$("dialog[open]").forEach((d) => d.close());
  });
})();
