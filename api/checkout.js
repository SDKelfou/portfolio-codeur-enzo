import { welcome } from "../server/client.js";
import { LANGS, config, siteHost } from "../server/config.js";
import { Refus, body, ip, isKey, json, limit, route, sameOrigin } from "../server/http.js";
import { checkout } from "../server/orders.js";
import { doorOpen, publicContent, siteSet } from "../server/site.js";

/* Ce que le site a le droit de proposer en ce moment. */
export const GET = route("etat", async () => {
  const c = config();
  const [set, content] = await Promise.all([siteSet(), publicContent()]);
  const ready = c.pay && !set.hold;
  return json({ ready, test: c.pay && !c.live, quotes: c.pay, leads: doorOpen(set, c), away: set.away, content });
});

export const POST = route("commande", async (request) => {
  if (!config().pay) throw new Refus(503, "not_ready");
  sameOrigin(request);
  const input = await body(request);
  if (!isKey(input.key)) throw new Refus(400, "invalid");
  await limit(ip(request), "commande", 20, 10);
  const lang = LANGS.includes(input.lang) ? input.lang : "fr";
  /* On ne paie qu'un devis accepté. La vente directe reste fermée, sauf pour les essais. */
  if (input.kind === "offer" && (process.env.VENTE_DIRECTE !== "oui" || (await siteSet()).hold)) throw new Refus(503, "not_ready");
  const { who, headers } = await welcome(request);
  return json(await checkout(input, { key: input.key, lang, origin: siteHost(request), who }), 200, headers);
});
