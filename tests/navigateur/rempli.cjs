const { chromium } = require("playwright");
const V = "http://localhost:4320";
let f = 0;
const ok = (n, x, m = "") => {
  if (!x) f++;
  console.log(x ? "ok" : "ECHEC", n, x ? "" : m);
};
const pick = () => {
  for (const s of document.querySelectorAll(".bf-in .bf-set, .bf-in ul")) if (!s.querySelector("[aria-pressed=true], [aria-checked=true]")) s.querySelector("[aria-pressed], [aria-checked]")?.click();
};
async function one(b, known) {
  const c = await b.newContext({ viewport: { width: 384, height: 800 }, hasTouch: true });
  await c.addInitScript(() => localStorage.setItem("enzo-dev-consent", JSON.stringify({ analytics: false, date: Date.now() })));
  const k = await c.newPage();
  k.setDefaultTimeout(9000);
  if (known) {
    await k.goto(V + "/suivi");
    await k.waitForSelector(".ac-door");
    await k.fill("[name=nick]", "Léa Fleurs");
    await k.fill("[name=email]", "lea@example.com");
    await k.fill("[name=password]", "motdepasse1");
    await k.locator(".tk-form [type=submit]").click();
    await k.waitForSelector(".ac-start");
  }
  await k.goto(V + "/configurateur");
  await k.getByRole("button", { name: /Commencer/ }).click();
  let id = "";
  for (let i = 0; i < 30; i++) {
    await k.waitForTimeout(260);
    id = await k.evaluate(() => document.querySelector(".bf-in")?.dataset.step);
    console.log("ok", id);
    if (id === "contact") break;
    for (const q of await k.$$(".bf-in input:not([type=file]):not([type=checkbox]):not([type=radio]), .bf-in textarea")) if ((await q.isVisible()) && !(await q.inputValue())) await q.fill((await q.getAttribute("type")) === "url" ? "https://example.com" : "Un site simple pour ma boulangerie").catch(() => {});
    await k.evaluate(pick);
    await k.locator(".bf-foot .btn").last().click({ timeout: 3000 }).catch(() => {});
  }
  await k.waitForSelector("#bf-nom");
  await k.waitForTimeout(700);
  const v = [await k.inputValue("#bf-nom"), await k.inputValue("#bf-contact")];
  if (!known) return ok("visiteur : champs vides", v.join("") === "", v.join("|"));
  ok("connecté : nom et e-mail proposés", v[0] === "Léa Fleurs" && v[1] === "lea@example.com", v.join("|"));
  await k.fill("#bf-nom", "Autre nom");
  await k.waitForTimeout(400);
  ok("reste modifiable", (await k.inputValue("#bf-nom")) === "Autre nom");
}
(async () => {
  const b = await chromium.launch();
  for (const known of [true, false]) await one(b, known).catch((e) => ok("panne", false, e.message.slice(0, 300)));
  console.log("rempli", f, "échec");
  await b.close();
})();
