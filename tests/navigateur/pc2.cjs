const { chromium, devices } = require("playwright");
(async () => { const b = await chromium.launch(); let bad = 0;
  const go = async (o, tag, t) => { const c = await b.newContext(o); await c.addInitScript((t) => { localStorage.setItem("enzo-dev-theme", t); localStorage.setItem("enzo-dev-consent", JSON.stringify({ analytics: false, date: Date.now() })); }, t);
    const p = await c.newPage(); p.on("pageerror", (e) => (bad++, console.log("ERREUR", tag, e.message)));
    await p.goto("http://localhost:4321/gestion"); await p.getByRole("button", { name: "Essayer avec des exemples" }).click(); await p.waitForSelector(".man-tabs");
    for (let i = 0; i < 5; i++) { await p.locator(".man-tabs > button:not(.gx-theme)").nth(i).click(); await p.waitForTimeout(1100);
      const w = await p.evaluate(() => { const r = document.querySelector(".gx-in"); const R = r.getBoundingClientRect(); const o = [...r.querySelectorAll("*")].filter((e) => { const q = e.getBoundingClientRect(); return q.width && q.right > R.right + 2 && !e.closest("svg,.sr-only,.cl-side,.man-states"); }).slice(0, 3).map((e) => e.tagName + "." + e.className); return [Math.max(r.scrollWidth - r.clientWidth, document.documentElement.scrollWidth - innerWidth), document.querySelectorAll(".gx-pay[open]").length + "/" + document.querySelectorAll(".gx-pay").length, o.join(",")]; });
      if (w[0] > 0 || w[2]) { bad++; } console.log(tag, i, w.join(" "));
      if (i === 0 && !o.isMobile) { await p.evaluate(() => { const x = document.querySelector(".gx-in"); x.style.overflow = "visible"; const m = document.querySelector(".man.gx"); m.style.height = "auto"; m.style.overflow = "visible"; }); await p.screenshot({ path: `aud/pc-${tag}0.png`, fullPage: true }); await p.evaluate(() => { document.querySelector(".gx-in").style = ""; document.querySelector(".man.gx").style = ""; }); }
      else await p.screenshot({ path: `aud/pc-${tag}${i}.png`, fullPage: !!o.isMobile }); }
    await c.close(); };
  await Promise.all([go({ viewport: { width: 1920, height: 1080 } }, "g", "dark"), go({ viewport: { width: 1366, height: 768 } }, "p", "light"), go({ viewport: { width: 1024, height: 768 } }, "t", "light"), go({ viewport: { width: 2560, height: 1300 } }, "x", "dark"), go({ ...devices["Pixel 7"], deviceScaleFactor: 1 }, "m", "dark")]);
  console.log("pc2", bad, "échec"); await b.close(); })();
