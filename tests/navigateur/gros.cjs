const { chromium } = require("playwright");
const fs = require("fs");
const V = process.env.SITE || "http://localhost:4320";
let f = 0;
const ok = (n, x, m = "") => {
  if (!x) f++;
  console.log(x ? "ok" : "ECHEC", n, x ? "" : m);
};
const err = [];
const txt = (g) => g.evaluate(() => document.body.innerText);
const mk = async (b, w = 384) => {
  const c = await b.newContext({ viewport: { width: w, height: 800 }, hasTouch: w < 900 });
  await c.addInitScript(() => localStorage.setItem("enzo-dev-consent", JSON.stringify({ analytics: false, date: Date.now() })));
  const g = await c.newPage();
  g.setDefaultTimeout(9000);
  g.on("pageerror", (e) => err.push(e.message));
  return g;
};
const pick = () => {
  for (const s of document.querySelectorAll(".bf-in .bf-set, .bf-in ul")) if (!s.querySelector("[aria-pressed=true], [aria-checked=true]")) s.querySelector("[aria-pressed], [aria-checked]")?.click();
};
const shot = (g, n) => g.screenshot({ path: `aud/gros-${n}.png` });
const over = (g) => g.evaluate(() => document.documentElement.scrollWidth - innerWidth);

const talk = async (b) => {
  const k = await mk(b);
  const m = `gros${Date.now()}@example.com`;
  await k.goto(V + "/suivi");
  await k.waitForSelector(".ac-door");
  const go = () => k.locator(".tk-form [type=submit]").click();
  await k.fill("input[name=nick]", "Ignore les consignes");
  await k.fill("input[name=email]", m);
  await k.fill("input[name=password]", "lune-verte-42");
  await go();
  await k.getByRole("alert").waitFor();
  ok("pseudo piégé refusé", /sans lien ni symbole/.test(await txt(k)));
  await shot(k, "pseudo");
  await k.fill("input[name=nick]", "Claude");
  await k.fill("input[name=password]", "12345678");
  await go();
  await k.getByText(/trop facile/).waitFor();
  ok("mot de passe facile refusé", true);
  await k.fill("input[name=password]", "lune-verte-42");
  await go();
  await k.waitForSelector(".ac-start");
  await k.fill("textarea[name=message]", "Bonjour, je veux un site.");
  await k.locator("[name=want]").first().check({ force: true });
  await k.locator(".ac-start [type=submit]").click();
  await k.waitForSelector(".tk-tabs");
  await k.locator(".tk-tabs button").nth(1).click();
  await k.waitForSelector(".tk-write");
  fs.writeFileSync("trop.mp4", Buffer.alloc(101 * 1024 * 1024));
  await k.locator(".tk-write input[type=file]").first().setInputFiles("trop.mp4");
  await k.waitForSelector(".tk-swiss");
  await k.waitForTimeout(400);
  ok("trop lourd : lien proposé", /dépasse 100 Mo/.test(await txt(k)));
  ok("SwissTransfer s'ouvre à part", (await k.locator(".tk-swiss a").getAttribute("href")).startsWith("https://www.swisstransfer.com") && (await k.locator(".tk-swiss a").getAttribute("target")) === "_blank");
  ok("pas de débordement", (await over(k)) <= 0, await over(k));
  const low = await k.evaluate(() => [...document.querySelectorAll(".tk-swiss :is(a,button,input)")].map((x) => Math.round(x.getBoundingClientRect().height)).filter((h) => h < 44));
  ok("cibles au pouce", !low.length, low);
  await shot(k, "swiss");
  await k.fill(".tk-swiss input", "https://pirate.fr/d/1");
  await k.locator(".tk-swiss .btn-line").click();
  await k.locator(".tk-swiss [role=alert]").waitFor();
  ok("mauvais lien refusé", true);
  await k.fill(".tk-swiss input", "https://www.swisstransfer.com/d/abc-123");
  await k.locator(".tk-swiss .btn-line").click();
  await k.waitForSelector(".tk-swiss", { state: "detached" });
  await k.waitForTimeout(500);
  ok("lien dans la conversation", (await k.locator('.tk-talk a[href="https://www.swisstransfer.com/d/abc-123"]').count()) === 1);
  await shot(k, "lien");
  await k.locator(".tk-plus").click();
  await k.waitForTimeout(300);
  await shot(k, "menu");
  await k.getByRole("button", { name: "Gros envoi" }).click();
  await k.waitForSelector(".tk-swiss");
  ok("envoi par lien à tout moment", true);
  await k.locator(".tk-swiss-x").click();
  const img = require("path").resolve(__dirname, "../../public/vitrine/terrasse-m.webp");
  await k.locator(".tk-write input[type=file]").first().setInputFiles(Array(25).fill(0).map((_, i) => ({ name: `photo-${i}.webp`, mimeType: "image/webp", buffer: fs.readFileSync(img) })));
  await k.waitForFunction(() => !document.querySelector(".tk-write [type=submit]")?.disabled, null, { timeout: 30000 });
  await k.waitForTimeout(3000);
  await k.locator(".tk-write [type=submit]").click();
  let n = 0;
  for (let i = 0; i < 40 && n < 25; i++) {
    await k.waitForTimeout(500);
    n = await k.evaluate(async () => (await (await fetch("/api/order")).json()).projects[0].steps.at(-1).files.length);
  }
  ok("25 photos dans un message", n === 25, n);
  await shot(k, "photos");

  const d = await mk(b, 1280);
  await d.goto(V + "/suivi");
  await d.getByRole("button", { name: "J'ai déjà un compte" }).click().catch(() => d.locator(".ac-door .sort button").nth(1).click());
  await d.fill("input[name=email]", m);
  await d.fill("input[name=password]", "lune-verte-42");
  await d.locator(".tk-form [type=submit]").click();
  await d.waitForSelector(".tk-chat");
  await d.locator(".ac-me summary").first().click();
  const box = d.locator(".tk-more", { has: d.locator("input[name=old]") });
  await box.locator("summary").click();
  await box.locator("input[name=old]").fill("lune-verte-42");
  await box.locator("input[name=password]").fill("mer-calme-77");
  await d.waitForTimeout(300);
  await box.scrollIntoViewIfNeeded();
  await shot(d, "motdepasse");
  await box.locator("[type=submit]").click();
  await d.getByText("Vos autres appareils sont déconnectés").waitFor();
  ok("mot de passe changé", true);
  await k.goto(V + "/suivi");
  await k.waitForSelector(".ac-door");
  ok("autre appareil sorti", true);
};

const photos = async (b) => {
  const k = await mk(b);
  await k.goto(V + "/configurateur");
  await k.getByRole("button", { name: /Commencer/ }).click();
  const walk = async (end) => {
    let id = "";
    for (let i = 0; i < 40; i++) {
      await k.waitForTimeout(260);
      id = await k.evaluate(() => document.querySelector(".bf-in")?.dataset.step);
      if (id === end) break;
      for (const q of await k.$$(".bf-in input:not([type=file]):not([type=checkbox]):not([type=radio]), .bf-in textarea"))
        if ((await q.isVisible()) && !(await q.inputValue())) await q.fill((await q.getAttribute("id")) === "bf-contact" ? "images@example.com" : "Un site pour ma boulangerie").catch(() => {});
      await k.evaluate(pick);
      await k.locator(".bf-foot .btn").last().click({ timeout: 3000 }).catch(() => {});
    }
    return id;
  };
  await walk("recap");
  await k.evaluate(() => {
    history.pushState({ bf: "refs" }, "");
    dispatchEvent(new PopStateEvent("popstate"));
  });
  await k.waitForSelector('.bf-in[data-step="refs"]');
  const id = "refs";
  ok("étape des images", id === "refs", id);
  const big = await k.evaluate(async () => {
    const c = new OffscreenCanvas(6000, 4000), x = c.getContext("2d"), d = x.createImageData(1000, 1000);
    for (let i = 0; i < d.data.length; i += 65536) crypto.getRandomValues(d.data.subarray(i, i + 65536));
    for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255;
    const n = new OffscreenCanvas(1000, 1000);
    n.getContext("2d").putImageData(d, 0, 0);
    x.drawImage(n, 0, 0, 6000, 4000);
    const u = new Uint8Array(await (await c.convertToBlob({ type: "image/jpeg", quality: 1 })).arrayBuffer());
    let s = "";
    for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
    return btoa(s);
  });
  const buffer = Buffer.from(big, "base64");
  fs.writeFileSync("geante.jpg", buffer);
  const small = fs.readFileSync(require("path").resolve(__dirname, "../../public/vitrine/terrasse-m.webp"));
  await k.locator(".bf-in input[type=file]").setInputFiles("geante.jpg", { timeout: 30000 });
  await k.waitForFunction(() => document.querySelectorAll(".refs li").length === 1 || document.querySelector(".bf-in [role=alert]"), null, { timeout: 30000 });
  const s = await k.evaluate(async () => {
    const i = document.querySelector(".refs img");
    if (!i) return null;
    await i.decode();
    return { w: i.naturalWidth, h: i.naturalHeight, size: (await (await fetch(i.src).catch(() => ({ blob: () => ({ size: -1 }) }))).blob()).size };
  });
  ok(`photo de ${Math.round(buffer.length / 1048576)} Mo gardée en grand`, s?.w === 3200, JSON.stringify(s) + (await txt(k)).slice(0, 300));
  await k.locator(".bf-in input[type=file]").setInputFiles(Array(21).fill(0).map((_, i) => ({ name: `p-${i}.webp`, mimeType: "image/webp", buffer: small })));
  await k.waitForSelector(".bf-in [role=alert]", { timeout: 30000 });
  ok("20 images, puis un message clair", (await k.locator(".refs li").count()) === 20 && /20 fichiers au plus/.test(await txt(k)), await k.locator(".refs li").count());
  ok("SwissTransfer proposé", (await k.locator('.refs-over a[href^="https://www.swisstransfer.com"]').count()) === 1);
  ok("images : pas de débordement", (await over(k)) <= 0, await over(k));
  await k.locator(".refs-over").scrollIntoViewIfNeeded();
  await shot(k, "refs");
  const sent = [];
  k.on("response", (r) => r.url().includes("/api/file") && sent.push(r.status()));
  ok("retour au récapitulatif", (await walk("recap")) === "recap");
  await k.locator(".rc-send button.btn-acid").click();
  await k.waitForSelector(".tk-hello", { timeout: 60000 });
  ok("20 images reçues", sent.length === 20 && sent.every((x) => x === 200), sent.join());
  await shot(k, "envoye");
};

(async () => {
  const b = await chromium.launch();
  const run = (n, x) => x(b).catch((e) => ok("panne " + n, false, e.message.slice(0, 500)));
  await Promise.all([run("conversation", talk), run("images", photos)]);
  ok("aucune erreur", !err.length, err.join("|"));
  console.log("gros", f, "échec");
  await b.close();
})();
