import { config } from "../server/config.js";
import { Refus, json, route } from "../server/http.js";
import { flush } from "../server/mails.js";
import { onEvent } from "../server/orders.js";
import { readEvent } from "../server/stripe.js";

/* Stripe prévient ici de chaque paiement. En cas d'erreur, il réessaie tout seul pendant plusieurs jours. */
export const POST = route("webhook", async (request) => {
  const c = config();
  if (!c.db || !c.hook || !c.allowed) throw new Refus(503, "not_ready");
  const event = readEvent(await request.text(), request.headers.get("stripe-signature"), c.hook);
  if (!event?.id) throw new Refus(400, "signature");
  if (Boolean(event.livemode) !== c.live) throw new Refus(400, "mode");
  const r = await onEvent(event);
  await flush();
  return json({ received: true, repeat: r !== "ok" });
});
