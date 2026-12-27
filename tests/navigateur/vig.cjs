const { chromium } = require("playwright"); const V = "http://localhost:4321";
(async () => { const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] }); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); let bad = 0; const im = new Set(); p.on("response", (r) => { const u = r.url(); if (/\/(projets|styles)\/.*webp/.test(u)) { im.add(u); if (r.status() >= 400) { bad++; console.log("ECHEC", r.status(), u); } } });
 await p.addInitScript(() => { localStorage.setItem("enzo-dev-theme", "dark"); localStorage.setItem("enzo-dev-consent", JSON.stringify({ analytics: false, date: Date.now() })); });
 await p.goto(V + "/projets"); await p.locator(".cards-all").click(); for (let y = 0; y < 9000; y += 500) { await p.mouse.wheel(0, 500); await p.waitForTimeout(120); } await p.waitForTimeout(800);
 const n = await p.locator(".cards img").evaluateAll((l) => l.filter((i) => !i.naturalWidth).length); if (n) { bad++; console.log("ECHEC images vides", n); }
 const old = [...im].filter((u) => !/\?v=[0-9a-f]{8}$/.test(u)); if (old.length) { bad++; console.log("ECHEC sans marque", old); }
 await p.screenshot({ path: "aud/vig.png", fullPage: true }); console.log("images", im.size);
 const q = await b.newPage({ viewport: { width: 1440, height: 900 } }); await q.goto(V + "/exemples/nadir/"); await q.waitForTimeout(16000); await q.screenshot({ path: "aud/nadir.png" });
 console.log("vig", bad, "échec"); await b.close(); })();
