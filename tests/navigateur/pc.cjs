const { chromium } = require("playwright");
const [W, H, T, tag] = [+(process.env.W || 1920), +(process.env.H || 1080), process.env.T || "dark", process.env.TAG || "a"];
(async () => { const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: W, height: H } });
  await c.addInitScript((t) => { localStorage.setItem("enzo-dev-theme", t); localStorage.setItem("enzo-dev-consent", JSON.stringify({ analytics: false, date: Date.now() })); }, T);
  const p = await c.newPage(); p.on("pageerror", (e) => console.log("ERREUR", e.message));
  await p.goto("http://localhost:4321/gestion"); await p.getByRole("button", { name: /exemple|démonstration/i }).first().click(); await p.waitForSelector(".man-tabs");
  for (let i = 0; i < 5; i++) { await p.locator(".man-tabs button").nth(i).click(); await p.waitForTimeout(1300); await p.screenshot({ path: `aud/pc-${tag}${i}.png` });
    const w = await p.evaluate(() => { const x = document.querySelector(".gx-in"); return [x.scrollWidth - x.clientWidth, x.scrollHeight]; }); console.log(i, w.join(" ")); }
  await b.close(); })().catch((e) => (console.log("PANNE", e.message.slice(0, 400)), process.exit(1)));
