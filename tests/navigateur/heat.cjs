const { chromium } = require("playwright");
(async () => { const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1920, height: 1080 } });
 await c.addInitScript(() => { localStorage.setItem("enzo-dev-theme", "dark"); localStorage.setItem("enzo-dev-consent", JSON.stringify({ analytics: false, date: Date.now() })); });
 const p = await c.newPage(); await p.goto("http://localhost:4321/gestion"); await p.getByRole("button", { name: "Essayer avec des exemples" }).click(); await p.waitForSelector(".dk .ch-heat");
 await p.locator(".dk .ch-heat").scrollIntoViewIfNeeded(); await p.waitForTimeout(1800); await p.locator(".dk-pair").screenshot({ path: "aud/heat.png" });
 console.log("carrés visibles", await p.locator(".dk .ch-heat i").evaluateAll((l) => l.filter((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 2 && r.height > 2 && +s.opacity > 0; }).length + "/" + l.length)); await b.close(); })();
