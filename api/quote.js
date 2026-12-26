import { config } from "../server/config.js";
import { Refus, ip, json, limit, route } from "../server/http.js";
import { findQuote } from "../server/orders.js";

/* Affiche un devis à partir de son numéro, sans le nom du client. */
export const GET = route("devis", async (request) => {
  if (!config().pay) throw new Refus(503, "not_ready");
  await limit(ip(request), "devis", 20, 10);
  const d = await findQuote(new URL(request.url).searchParams.get("code"));
  return json({ code: d.code, title: d.title, detail: d.detail, amount: d.amount / 100, until: d.valid_until.toLocaleDateString("sv-SE"), state: d.state });
});
