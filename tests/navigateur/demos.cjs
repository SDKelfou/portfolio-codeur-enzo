const { chromium, devices } = require("playwright"); const V = "http://localhost:4321";
const D = ["longjour","nadir","tantine","boucherie-ferrand","vespree","soleiade","cafe-mistral","tapage","atelier-lune","escalade","oeuvres-rouges","calanque","montre-rose","radio","bullo","ecume"];
(async () => { const b = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] }); let bad = 0; const q = D.flatMap((d) => [[d, 0], [d, 1]]);
 const work = async () => { for (let j; (j = q.shift()); ) { const [d, m] = j; const c = await b.newContext(m ? { ...devices["Pixel 7"], deviceScaleFactor: 1 } : { viewport: { width: 1440, height: 900 } }); const p = await c.newPage(); const e = [];
  p.on("pageerror", (x) => e.push("JS " + x.message.slice(0, 120))); p.on("response", (r) => r.status() >= 400 && e.push(r.status() + " " + r.url().slice(21)));
  try { await p.goto(`${V}/exemples/${d}/`, { waitUntil: "load", timeout: 30000 }); await p.waitForTimeout(4500); await p.screenshot({ path: `aud/d-${d}-${m}.png`, timeout: 30000 });
   const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 1) e.push("déborde " + o); } catch (x) { e.push("panne " + x.message.slice(0, 120)); }
  if (e.length) { bad++; console.log("ECHEC", d, m ? "tel" : "pc", [...new Set(e)].slice(0, 5).join(" | ")); } await c.close(); } };
 await Promise.all([work(), work(), work()]); console.log("demos", bad, "échec"); await b.close(); })();
