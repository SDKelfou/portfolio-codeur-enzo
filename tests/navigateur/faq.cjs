const { chromium } = require("playwright");
(async () => { const b = await chromium.launch(); let f = 0;
  for (const [g, r] of [["", /supprimer mon compte \?/], ["/en", /delete my account\?/], ["/es", /elimino mi cuenta\?/], ["/de", /lösche ich mein Konto\?/], ["/it", /elimino il mio account\?/], ["/pt", /elimino a minha conta\?/], ["/nl", /verwijder ik mijn account\?/]]) {
    const c = await b.newContext({ viewport: { width: 360, height: 800 }, hasTouch: true }); const p = await c.newPage(); const e = []; p.on("pageerror", (x) => e.push(x.message));
    await p.goto("http://localhost:4320" + g + "/tarifs"); await p.waitForTimeout(400);
    const n = await p.getByText(r).count(); let open = false;
    if (n) { await p.getByText(r).first().click(); await p.waitForTimeout(500); open = await p.evaluate((s) => [...document.querySelectorAll("p,dd,div")].some((x) => x.offsetHeight > 20 && new RegExp(s).test(x.textContent) && x.children.length === 0), "(mot de passe|your password|su contraseña|Ihrem Passwort|la password|palavra-passe|uw wachtwoord)"); }
    const w = await p.evaluate(() => document.documentElement.scrollWidth); const good = n > 0 && open && w <= 360 && !e.length; if (!good) f++; console.log(good ? "ok" : "ECHEC", g || "/fr", n, open, w, e.join()); await c.close(); }
  console.log("faq", f, "échec"); await b.close(); })();
