/* derniers écrans du configurateur : contenu, envoi, relecture */
const { chromium } = require("playwright");
const faults = () => {
  const W = document.documentElement.clientWidth;
  const skip = ".live, .sr-only, [aria-hidden=true], .media-steps, .sort, svg, .bf-sum, .bf-fan";
  const out = [];
  for (const e of document.querySelectorAll(".bf *")) {
    if (!e.checkVisibility() || e.closest(skip)) continue;
    const r = e.getBoundingClientRect();
    if (r.width < 3) continue;
    const cut = /^(BUTTON|H1|H2|H3|LABEL|A|P)$/.test(e.tagName) && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== "inline";
    if (r.right > W + 1 || r.left < -1 || cut) out.push(e.tagName + "." + e.className + "<" + e.parentElement.className + ":" + e.textContent.slice(0, 22));
  }
  return out.slice(0, 8);
};
const why = () => [
  document.querySelector(".bf-say")?.textContent,
  [...document.querySelectorAll(".bf-in [aria-invalid=true], .bf-in [role=alert]")].map((e) => (e.id || e.name || "") + e.textContent.slice(0, 80)),
  [...document.querySelectorAll(".bf-in legend, .bf-in label")].map((e) => e.textContent.slice(0, 40)),
];
const pick = () => {
  for (const s of document.querySelectorAll(".bf-in .bf-set, .bf-in ul")) if (!s.querySelector("[aria-pressed=true], [aria-checked=true]")) s.querySelector("[aria-pressed], [aria-checked]")?.click();
};
const VALUE = { email: "a@example.com", tel: "0612345678", url: "https://example.com" };
async function walk(b, w, z) {
  const c = await b.newContext({ viewport: { width: w, height: 800 }, hasTouch: true, reducedMotion: "reduce" });
  await c.addInitScript((v) => document.addEventListener("DOMContentLoaded", () => { if (v > 100) document.documentElement.style.fontSize = v + "%"; }), z);
  const g = await c.newPage();
  await g.goto("http://localhost:4320/configurateur");
  await g.getByRole("button", { name: /Commencer/ }).click();
  let was = "";
  let same = 0;
  for (let i = 0; i < 24; i++) {
    await g.waitForTimeout(250);
    const id = await g.evaluate(() => document.querySelector(".bf-in")?.dataset.step);
    same = id === was ? same + 1 : 0;
    was = id;
    const r = await g.evaluate(faults);
    if (r.length && !same) console.log(w, z, id, r.join(" | "));
    if (!same) await g.screenshot({ path: "aud/bout-" + w + "-" + z + "-" + id + ".png", fullPage: id === "recap" || id === "contact" });
    if (id === "recap") break;
    if (same > 2) { console.log(w, z, "bloqué", id, JSON.stringify(await g.evaluate(why))); break; }
    for (const q of await g.$$(".bf-in input:not([type=file]):not([type=checkbox]):not([type=radio]), .bf-in textarea"))
      if ((await q.isVisible()) && !(await q.inputValue())) await q.fill(VALUE[(await q.getAttribute("id")) === "bf-contact" ? "email" : await q.getAttribute("type")] || "Un site simple pour montrer mes pains").catch(() => {});
    await g.evaluate(pick);
    await g.locator(".bf-foot .btn").last().click({ timeout: 3000 }).catch((e) => console.log(id, e.message.slice(0, 200)));
  }
  console.log(w, z, "fin", was);
  await c.close();
}
(async () => {
  const b = await chromium.launch();
  await Promise.all([[390, 100], [390, 200], [360, 200]].map(([w, z]) => walk(b, w, z).catch((e) => console.log(w, z, "ARRET", e.message.slice(0, 200)))));
  await b.close();
})();
