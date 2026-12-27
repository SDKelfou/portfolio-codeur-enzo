(() => {
  const NS = "http://www.w3.org/2000/svg";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else if (k === "style") for (const [a, b] of Object.entries(v)) n.style.setProperty(a, b);
      else n.setAttribute(k, v === true ? "" : v);
    }
    kids.flat(3).forEach((c) => c !== null && c !== undefined && c !== false && n.append(c));
    return n;
  };
  const icon = (id, size = 20) => {
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("width", size);
    s.setAttribute("height", size);
    s.setAttribute("aria-hidden", "true");
    s.classList.add("ic");
    const u = document.createElementNS(NS, "use");
    u.setAttribute("href", "../_kit/icones.svg#" + id);
    s.append(u);
    return s;
  };
  const euro = (v) => v.toLocaleString("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: v % 1 ? 2 : 0 });
  const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  function init(cfg) {
    const byId = new Map(cfg.products.map((p) => [p.id, p]));
    const key = "demo-panier-" + cfg.id;
    const store = {
      read(k) {
        try {
          const v = JSON.parse(localStorage.getItem(k) || "[]");
          return Array.isArray(v) ? v : [];
        } catch {
          return [];
        }
      },
      write(k, v) {
        try {
          localStorage.setItem(k, JSON.stringify(v));
        } catch {
          return;
        }
      },
    };
    let cart = store.read(key).filter((l) => l && byId.has(l.id) && Number.isInteger(l.q) && l.q > 0 && l.q < 100 && typeof l.o === "string");
    let likes = store.read(key + "-favoris").filter((i) => byId.has(i));
    const ship = { free: 60, fee: 5.9, pickup: "Retrait gratuit en boutique", ...cfg.ship };
    const words = { add: "Ajouter au panier", cart: "Votre panier", ...cfg.words };
    const count = () => cart.reduce((s, l) => s + l.q, 0);
    const total = () => cart.reduce((s, l) => s + l.q * price(byId.get(l.id), l.o), 0);
    const price = (p, o) => p.p + (p.plus && o ? Object.entries(p.plus).reduce((s, [k, v]) => s + (o.split(", ").includes(k) ? v : 0), 0) : 0);
    const img = (p, i = 0, big = false) => {
      const src = (p.imgs || [p.img])[i];
      return el("img", { src, alt: i ? "" : p.n, width: 800, height: 800, loading: big ? "eager" : "lazy", decoding: "async" });
    };

    const live = el("p", { class: "k-sr", role: "status", "aria-live": "polite" });
    document.body.append(live);
    const say = (t) => {
      live.textContent = "";
      requestAnimationFrame(() => (live.textContent = t));
    };

    const dialog = (cls, label) => {
      const d = el("dialog", { class: "k-dialog " + cls, "aria-label": label });
      d.addEventListener("click", (e) => e.target === d && d.close());
      d.addEventListener("close", () => {
        document.documentElement.classList.toggle("k-lock", !!document.querySelector("dialog[open]"));
        if (d === sheet && location.hash.startsWith("#/p/")) history.replaceState(null, "", location.pathname + location.search);
      });
      document.body.append(d);
      return d;
    };
    const show = (d) => {
      if (!d.open) d.showModal();
      d.scrollTop = 0;
      document.documentElement.classList.add("k-lock");
    };
    const closer = (d) => el("button", { type: "button", class: "k-close", "aria-label": "Fermer", onclick: () => d.close() }, icon("croix", 22));
    const sheet = dialog("k-sheet", "Fiche article");
    const drawer = dialog("k-drawer", words.cart);
    const till = dialog("k-till", "Commande");

    const save = () => {
      store.write(key, cart);
      const n = count();
      document.querySelectorAll("[data-cart-n]").forEach((x) => {
        x.textContent = n;
        x.hidden = !n;
      });
      document.querySelectorAll("[data-cart-open]").forEach((x) => x.setAttribute("aria-label", `${words.cart}, ${n} article${n > 1 ? "s" : ""}`));
      if (cfg.onCart) cfg.onCart(cart, total());
    };
    const fly = (from) => {
      const to = [...document.querySelectorAll("[data-cart-open]")].find((x) => x.offsetParent);
      const pic = from && from.querySelector("img");
      if (reduce || !to || !pic || !pic.animate) return;
      const a = pic.getBoundingClientRect(), b = to.getBoundingClientRect();
      const c = pic.cloneNode();
      c.className = "k-fly";
      Object.assign(c.style, { left: a.left + "px", top: a.top + "px", width: a.width + "px", height: a.height + "px" });
      (from.closest("dialog") || document.body).append(c);
      const s = 34 / a.width;
      c.animate(
        [{ transform: "none" }, { transform: `translate(${(b.left - a.left) * 0.6}px,${b.top - a.top - 60}px) scale(${s * 2.2})`, offset: 0.6 }, { transform: `translate(${b.left - a.left + b.width / 2 - a.width / 2}px,${b.top - a.top + b.height / 2 - a.height / 2}px) scale(${s})` }],
        { duration: 620, easing: "cubic-bezier(.3,.7,.2,1)" }
      ).onfinish = () => {
        c.remove();
        to.animate([{ transform: "scale(1)" }, { transform: "scale(1.18)" }, { transform: "scale(1)" }], { duration: 260 });
      };
    };
    const add = (id, o = "", q = 1, from) => {
      const p = byId.get(id);
      if (!p) return;
      if (p.opt && !o) o = Object.values(p.opt).map((v) => v[0]).join(", ");
      const l = cart.find((x) => x.id === id && x.o === o);
      if (l) l.q = Math.min(99, l.q + q);
      else cart.push({ id, o, q });
      save();
      fly(from);
      say(`${p.n} ajouté au panier`);
    };
    const like = (id) => {
      likes = likes.includes(id) ? likes.filter((x) => x !== id) : [...likes, id];
      store.write(key + "-favoris", likes);
      document.querySelectorAll(`[data-like="${id}"]`).forEach((b) => b.setAttribute("aria-pressed", likes.includes(id)));
    };
    const heart = (p) => el("button", { type: "button", class: "k-like", "data-like": p.id, "aria-pressed": String(likes.includes(p.id)), "aria-label": `Garder ${p.n} en favori`, onclick: () => like(p.id) }, icon("coeur", 20));

    const card = (p) => {
      const c = el("article", { class: "k-card", "data-id": p.id, style: p.tone ? { "--tone": p.tone } : {} });
      const pic = el("a", { class: "k-pic", href: "#/p/" + p.id, tabindex: "-1", "aria-hidden": "true" }, img(p), p.imgs && p.imgs[1] ? img(p, 1) : null);
      c.append(
        pic,
        heart(p),
        p.tag ? el("span", { class: "k-tag" }, p.tag) : "",
        el("div", { class: "k-info" }, el("h3", {}, el("a", { href: "#/p/" + p.id }, p.n)), el("p", { class: "k-sub" }, p.s || ""), el("p", { class: "k-price" }, euro(p.p), p.u ? el("small", {}, " " + p.u) : "")),
        p.opt && !p.quick
          ? el("a", { class: "k-add", href: "#/p/" + p.id }, "Choisir")
          : el("button", { type: "button", class: "k-add", "aria-label": `Ajouter ${p.n} au panier`, onclick: () => add(p.id, "", 1, pic) }, icon("plus", 18), el("span", {}, "Ajouter"))
      );
      return c;
    };
    const fill = (host, list) => {
      host.replaceChildren(...list.map(card));
      if (!reduce) [...host.children].forEach((c, i) => c.animate && c.animate([{ transform: "translateY(18px)" }, { transform: "none" }], { duration: 380, delay: Math.min(i, 8) * 35, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" }));
    };

    document.querySelectorAll("[data-grid]").forEach((g) => {
      const ids = (g.dataset.grid || "").split(" ").filter(Boolean);
      g.classList.add("k-grid");
      g.replaceChildren(...ids.map((i) => byId.get(i)).filter(Boolean).map(card));
    });

    const shops = [];
    document.querySelectorAll("[data-shop]").forEach((host) => {
      const st = { cat: "tout", q: "", sort: "0" };
      const grid = el("div", { class: "k-grid" });
      const info = el("p", { class: "k-count", role: "status" });
      const cats = [["tout", "Tout voir"], ...Object.entries(cfg.cats), ["favoris", "Mes favoris"]];
      const chips = el("div", { class: "k-cats", role: "group", "aria-label": "Rayons" }, cats.map(([k, n]) => el("button", { type: "button", "data-cat": k, "aria-pressed": String(k === "tout"), onclick: () => set({ cat: k }) }, n)));
      const input = el("input", { type: "search", placeholder: "Chercher un article", "aria-label": "Chercher un article", oninput: (e) => set({ q: e.target.value }) });
      const sort = el("select", { "aria-label": "Trier", onchange: (e) => set({ sort: e.target.value }) }, [["0", "Notre sélection"], ["1", "Prix croissant"], ["2", "Prix décroissant"], ["3", "Nom, de A à Z"]].map(([v, n]) => el("option", { value: v }, n)));
      const wanted = new URLSearchParams(location.search).get("rayon");
      if (cfg.cats[wanted]) st.cat = wanted;
      const set = (n) => {
        Object.assign(st, n);
        chips.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === st.cat)));
        const q = plain(st.q.trim());
        const list = cfg.products.filter((p) => (st.cat === "tout" || (st.cat === "favoris" ? likes.includes(p.id) : p.c === st.cat)) && (!q || plain([p.n, p.s, p.d, cfg.cats[p.c]].join(" ")).includes(q)));
        if (st.sort === "1") list.sort((a, b) => a.p - b.p);
        if (st.sort === "2") list.sort((a, b) => b.p - a.p);
        if (st.sort === "3") list.sort((a, b) => a.n.localeCompare(b.n, "fr"));
        fill(grid, list);
        info.textContent = list.length ? `${list.length} article${list.length > 1 ? "s" : ""}` : st.cat === "favoris" ? "Touchez le cœur d'un article pour le retrouver ici." : "Aucun article ne correspond. Essayez un autre mot.";
      };
      host.append(el("div", { class: "k-bar" }, chips, el("div", { class: "k-tools" }, el("label", { class: "k-search" }, icon("loupe", 18), input), sort)), info, grid);
      set({});
      shops.push({ host, set });
    });
    document.querySelectorAll("[data-goto-cat]").forEach((a) =>
      a.addEventListener("click", () => {
        shops.forEach((s) => s.set({ cat: a.dataset.gotoCat, q: "" }));
      })
    );

    const stepper = (get, put) => {
      const out = el("output", {}, String(get()));
      const b = (d, i, t) => el("button", { type: "button", "aria-label": t, onclick: () => { put(get() + d); out.textContent = get(); } }, icon(i, 16));
      return el("div", { class: "k-step" }, b(-1, "moins", "Un de moins"), out, b(1, "plus", "Un de plus"));
    };

    const openProduct = (id) => {
      const p = byId.get(id);
      if (!p) return;
      let q = 1;
      const choice = {};
      const main = el("div", { class: "k-stage", style: p.tone ? { "--tone": p.tone } : {} }, img(p, 0, true));
      const thumbs = (p.imgs || []).length > 1 ? el("div", { class: "k-thumbs" }, p.imgs.map((s, i) => el("button", { type: "button", "aria-label": `Photo ${i + 1}`, "aria-pressed": String(!i), onclick: (e) => { main.replaceChildren(img(p, i, true)); thumbs.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === e.currentTarget))); } }, el("img", { src: s, alt: "", width: 80, height: 80 })))) : null;
      const cost = el("p", { class: "k-price big" });
      const cta = el("button", { type: "button", class: "k-btn", onclick: () => { add(p.id, sel(), q, main); cta.replaceChildren(icon("ok", 20), "Ajouté"); setTimeout(paint, 1400); } });
      const sel = () => Object.values(choice).join(", ");
      const paint = () => {
        const v = price(p, sel());
        cost.replaceChildren(euro(v), p.u ? el("small", {}, " " + p.u) : "");
        cta.replaceChildren(icon("sac", 20), `${words.add}, ${euro(v * q)}`);
      };
      const opts = Object.entries(p.opt || {}).map(([name, vals], oi) => {
        choice[name] = vals[0];
        return el("fieldset", { class: "k-opt" }, el("legend", {}, name), vals.map((v, i) => el("label", {}, el("input", { type: "radio", name: "o" + oi, checked: !i, onchange: () => { choice[name] = v; const k = p.optImg && p.optImg[v]; if (k) main.replaceChildren(el("img", { src: k, alt: `${p.n}, ${v}`, width: 800, height: 800 })); paint(); } }), el("span", {}, v))));
      });
      const same = cfg.products.filter((x) => x.id !== p.id && x.c === p.c).concat(cfg.products.filter((x) => x.c !== p.c)).slice(0, 4);
      sheet.setAttribute("aria-label", p.n);
      sheet.replaceChildren(
        closer(sheet),
        el("div", { class: "k-two" }, el("div", { class: "k-gal" }, main, thumbs),
          el("div", { class: "k-buy" }, el("p", { class: "k-crumb" }, cfg.cats[p.c]), el("h2", {}, p.n), cost, el("p", { class: "k-desc" }, p.d), opts,
            el("div", { class: "k-row" }, stepper(() => q, (v) => { q = Math.max(1, Math.min(20, v)); paint(); }), cta, heart(p)),
            el("ul", { class: "k-trust" }, el("li", {}, icon("camion", 18), `Livraison offerte dès ${euro(ship.free)}`), el("li", {}, icon("lieu", 18), ship.pickup), el("li", {}, icon("cadenas", 18), cfg.trust || "Paiement sécurisé")),
            Object.entries(p.more || {}).map(([k, v], i) => el("details", { class: "k-more", open: !i }, el("summary", {}, k, icon("plus", 16)), el("p", {}, v))))),
        el("section", { class: "k-same" }, el("h3", {}, "Vous aimerez aussi"), el("div", { class: "k-grid" }, same.map(card)))
      );
      paint();
      show(sheet);
    };

    const progress = () => {
      const t = total(), left = ship.free - t;
      return el("div", { class: "k-free" }, el("p", {}, left > 0 ? `Plus que ${euro(Math.round(left * 100) / 100)} pour la livraison offerte` : "Livraison offerte"), el("i", {}, el("b", { style: { "--w": Math.min(1, t / ship.free) } })));
    };
    const drawCart = () => {
      const lines = cart.map((l) => {
        const p = byId.get(l.id);
        return el("li", {}, el("a", { href: "#/p/" + p.id, class: "k-mini", style: p.tone ? { "--tone": p.tone } : {}, "aria-label": p.n }, img(p)), el("div", {}, el("b", {}, p.n), l.o ? el("p", {}, l.o) : "", stepper(() => l.q, (v) => { l.q = Math.min(99, v); if (l.q < 1) cart = cart.filter((x) => x !== l); save(); drawCart(); })), el("div", { class: "k-end" }, el("b", {}, euro(l.q * price(p, l.o))), el("button", { type: "button", class: "k-del", "aria-label": `Retirer ${p.n}`, onclick: () => { cart = cart.filter((x) => x !== l); save(); drawCart(); } }, icon("poubelle", 18))));
      });
      drawer.replaceChildren(
        el("div", { class: "k-head" }, el("h2", {}, words.cart), closer(drawer)),
        cart.length ? progress() : "",
        cart.length ? el("ul", { class: "k-lines" }, lines) : el("div", { class: "k-empty" }, icon("sac", 44), el("p", {}, "Votre panier est vide."), el("button", { type: "button", class: "k-btn", onclick: () => { drawer.close(); const s = document.querySelector("[data-shop]"); if (s) s.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); else location.href = "boutique.html"; } }, "Voir les articles")),
        cart.length ? el("div", { class: "k-foot" }, el("p", { class: "k-total" }, "Sous-total", el("b", {}, euro(total()))), el("button", { type: "button", class: "k-btn", onclick: () => { drawer.close(); checkout(0); } }, "Commander"), el("p", { class: "k-hint" }, "Vous vérifiez tout avant de payer.")) : ""
      );
    };
    const openCart = () => {
      drawCart();
      show(drawer);
    };

    const form = { nom: "", mail: "", adresse: "", ville: "", mode: "livraison", jour: "" };
    const days = () => Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i + 2); return d; }).filter((d) => d.getDay() !== 0).slice(0, 4).map((d) => d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }));
    const checkout = (step) => {
      const fee = form.mode === "retrait" || total() >= ship.free ? 0 : ship.fee;
      const field = (k, label, extra = {}) => el("label", { class: "k-field" }, label, el("input", { value: form[k], required: true, oninput: (e) => (form[k] = e.target.value), ...extra }));
      const radio = (k, v, t, s) => el("label", { class: "k-pick" }, el("input", { type: "radio", name: k, value: v, checked: form[k] === v, onchange: () => { form[k] = v; checkout(1); } }), el("span", {}, el("b", {}, t), el("small", {}, s)));
      const names = ["Vous", "Livraison", "Vérification"];
      const views = [
        () => [el("h2", {}, "À qui envoyons-nous la commande ?"), el("button", { type: "button", class: "k-link", onclick: () => { Object.assign(form, { nom: "Camille Martin", mail: "camille@exemple.fr", adresse: "12 rue des Lilas", ville: "26000 Valmont" }); checkout(0); } }, "Remplir avec un exemple"), field("nom", "Nom et prénom", { autocomplete: "off" }), field("mail", "E-mail", { type: "email", autocomplete: "off" })],
        () => {
          const d = days();
          if (!d.includes(form.jour)) form.jour = d[0];
          return [el("h2", {}, "Comment la recevez-vous ?"), el("div", { class: "k-picks" }, radio("mode", "livraison", "Livraison à domicile", total() >= ship.free ? "Offerte" : euro(ship.fee)), radio("mode", "retrait", ship.pickup, "Gratuit")), form.mode === "livraison" ? [field("adresse", "Adresse", { autocomplete: "off" }), field("ville", "Code postal et ville", { autocomplete: "off" })] : "", el("p", { class: "k-label" }, "Quel jour ?"), el("div", { class: "k-picks" }, d.map((x) => radio("jour", x, x[0].toUpperCase() + x.slice(1), "")))];
        },
        () => [el("h2", {}, "Tout est bon ?"), el("ul", { class: "k-recap" }, cart.map((l) => el("li", {}, `${l.q} × ${byId.get(l.id).n}${l.o ? ", " + l.o : ""}`, el("b", {}, euro(l.q * price(byId.get(l.id), l.o))))), el("li", {}, form.mode === "retrait" ? "Retrait" : "Livraison", el("b", {}, fee ? euro(fee) : "Offert"))), el("p", { class: "k-total" }, "Total", el("b", {}, euro(total() + fee))), el("p", { class: "k-box" }, `${form.nom}, ${form.mode === "retrait" ? ship.pickup.toLowerCase() : `${form.adresse}, ${form.ville}`}, ${form.jour}.`), el("p", { class: "k-hint" }, "Démonstration : aucun paiement, rien n'est envoyé ni conservé.")],
      ];
      const f = el("form", { onsubmit: (e) => { e.preventDefault(); if (step < 2) checkout(step + 1); else done(); } }, views[step](), el("div", { class: "k-nav" }, step ? el("button", { type: "button", class: "k-link", onclick: () => checkout(step - 1) }, "Retour") : el("span"), el("button", { class: "k-btn" }, step < 2 ? "Continuer" : `Valider, ${euro(total() + fee)}`)));
      till.replaceChildren(closer(till), el("ol", { class: "k-steps" }, names.map((n, i) => el("li", { "aria-current": i === step ? "step" : null, class: i < step ? "ok" : "" }, n))), f);
      show(till);
    };
    const done = () => {
      till.replaceChildren(closer(till), el("div", { class: "k-done" }, icon("ok", 56), el("h2", {}, "C'est commandé."), el("p", {}, `Merci ${form.nom.split(" ")[0]}. Sur un site en service, vous recevriez maintenant l'e-mail de confirmation, et le commerçant votre commande.`), el("a", { class: "k-btn", href: `/contact?modele=${encodeURIComponent(cfg.id)}#contact` }, "Je veux ce site pour mon activité"), el("button", { type: "button", class: "k-link", onclick: () => till.close() }, "Continuer la visite")));
      cart = [];
      save();
      Object.assign(form, { nom: "", mail: "", adresse: "", ville: "" });
    };

    document.addEventListener("click", (e) => {
      const o = e.target.closest("[data-cart-open]");
      if (o) return openCart();
      const a = e.target.closest("[data-add]");
      if (a) {
        add(a.dataset.add, a.dataset.opt || "", Number(a.dataset.q) || 1, a.closest("[data-from]"));
        if ("ouvre" in a.dataset) openCart();
      }
    });
    const route = () => {
      const m = location.hash.match(/^#\/p\/([\w-]+)$/);
      if (m) {
        if (drawer.open) drawer.close();
        openProduct(m[1]);
      } else if (sheet.open) sheet.close();
    };
    addEventListener("hashchange", route);
    save();
    route();
    return { add, openCart, checkout, card, byId, euro, el, icon, set: (n) => shops.forEach((s) => s.set(n)) };
  }

  function page(c) {
    const here = location.pathname.split("/").pop() || "index.html";
    const link = ([href, text]) => el("a", { href, "aria-current": href.split("?")[0] === here ? "page" : null }, text);
    const nav = el("nav", { id: "k-nav", "aria-label": "Navigation" }, c.nav.map(link));
    const burger = el("button", { type: "button", class: "k-burger", "aria-expanded": "false", "aria-controls": "k-nav", "aria-label": "Menu" }, icon("menu", 24));
    burger.addEventListener("click", () => burger.setAttribute("aria-expanded", String(nav.classList.toggle("open"))));
    const logo = () => el("a", { class: "logo", href: "index.html", "aria-label": c.name + ", accueil" }, c.mark ? el("img", { src: c.mark, alt: "", width: 34, height: 34 }) : "", c.name);
    const ask = "/configurateur";
    document.body.prepend(
      el("aside", { class: "k-demo", "aria-label": "À propos de ce site" }, el("p", {}, c.notice || "Site de démonstration : l'entreprise est inventée, rien n'est vendu."), el("a", { href: ask }, "Je veux ce site"), el("a", { href: "/projets", class: "alt" }, "Voir les autres")),
      el("header", { class: "k-top" }, el("div", { class: "wrap" }, logo(), nav, c.bag === false ? "" : el("button", { type: "button", class: "k-bag", "data-cart-open": true }, icon("sac", 20), el("span", { class: "lbl" }, c.bagName || "Panier"), el("span", { "data-cart-n": true, hidden: true }, "0")), burger))
    );
    document.body.append(
      el("footer", { class: "k-site-foot" }, el("div", { class: "wrap k-foot-in" },
        el("div", {}, logo(), el("p", {}, c.foot)),
        el("ul", {}, c.nav.map((n) => el("li", {}, link(n)))),
        el("ul", {}, (c.infos || []).map((t) => el("li", {}, t))),
        el("div", { class: "k-foot-cta" }, el("p", {}, "Entreprise inventée par Enzo pour montrer ce qu'un site peut faire."), el("a", { class: "k-btn", href: ask }, "Je veux un site comme ça"))))
    );
  }
  document.querySelectorAll("[data-ic]").forEach((n) => n.prepend(icon(n.dataset.ic, Number(n.dataset.size) || 20)));

  function spin(canvas, frames, opts = {}) {
    const g = canvas.getContext("2d");
    const cache = new Map();
    let set = frames, pos = opts.start || 0, vel = 0, drag = null, seen = true, last = 0, drawn = "";
    const load = (list) => {
      if (!cache.has(list[0])) cache.set(list[0], list.map((s) => { const i = new Image(); i.decoding = "async"; i.src = s; return i; }));
      return cache.get(list[0]);
    };
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * d);
      canvas.height = Math.round(canvas.clientHeight * d);
      drawn = "";
    };
    new ResizeObserver(size).observe(canvas);
    new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe(canvas);
    load(set);
    if (opts.drag !== false) {
      canvas.style.touchAction = "pan-y";
      canvas.addEventListener("pointerdown", (e) => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); vel = 0; });
      canvas.addEventListener("pointermove", (e) => { if (drag === null) return; vel = ((e.clientX - drag) / canvas.clientWidth) * set.length * (opts.sens || 1); pos += vel; drag = e.clientX; });
      ["pointerup", "pointercancel"].forEach((t) => canvas.addEventListener(t, () => (drag = null)));
    }
    const api = { scroll: 0, warm: load, set(list) { set = list; load(list); drawn = ""; }, nudge(v) { vel += v; }, get pos() { return pos; }, to: null };
    const tick = (now) => {
      requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!seen || document.hidden) return;
      if (drag === null) {
        if (api.to !== null) pos += (api.to - pos) * Math.min(1, dt * 7);
        else {
          pos += vel;
          vel *= Math.pow(0.02, dt);
          if (!reduce) pos += (opts.auto || 0) * dt;
        }
      }
      const n = set.length;
      let i = opts.clamp ? Math.max(0, Math.min(n - 1, Math.round(pos + api.scroll))) : ((Math.round(pos + api.scroll) % n) + n) % n;
      const list = load(set);
      if (!list[i].complete || !list[i].naturalWidth) i = list.findIndex((x) => x.complete && x.naturalWidth);
      if (i < 0 || drawn === list[i].src) return;
      const im = list[i], k = Math.min(canvas.width / im.naturalWidth, canvas.height / im.naturalHeight);
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.drawImage(im, (canvas.width - im.naturalWidth * k) / 2, (canvas.height - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
      drawn = im.src;
    };
    requestAnimationFrame(tick);
    return api;
  }

  window.Boutique = { init, spin, page, el, icon, euro, reduce };
})();
