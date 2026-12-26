import { welcome } from "../server/client.js";
import { LANGS, config, siteHost } from "../server/config.js";
import { Refus, body, ip, isKey, json, limit, route, sameOrigin } from "../server/http.js";
import { checkout } from "../server/orders.js";

/* Ce que le site a le droit de proposer en ce moment. */
export const GET = route("etat", async () => {
  const c = config();
  return json({ ready: c.pay, test: c.pay && !c.live, leads: c.leads });
});

export const POST = route("commande", async (request) => {
  if (!config().pay) throw new Refus(503, "not_ready");
  sameOrigin(request);
  const input = await body(request);
  if (!isKey(input.key)) throw new Refus(400, "invalid");
  await limit(ip(request), "commande", 20, 10);
  const lang = LANGS.includes(input.lang) ? input.lang : "fr";
  const { who, headers } = await welcome(request);
  return json(await checkout(input, { key: input.key, lang, origin: siteHost(request), who }), 200, headers);
});
