import { config } from "../server/config.js";
import { Refus, ip, json, limit, route } from "../server/http.js";
import { flush } from "../server/mails.js";
import { onEvent } from "../server/orders.js";
import { ring } from "../server/push.js";
import { askEvent, readEvent } from "../server/stripe.js";

/* Stripe prévient ici de chaque paiement. En cas d'erreur, il réessaie tout seul pendant plusieurs jours. */
export const POST = route("webhook", async (request) => {
  const c = config();
  if (!c.db || !c.allowed) throw new Refus(503, "not_ready");
  const raw = await request.text();
  let event = c.hook ? readEvent(raw, request.headers.get("stripe-signature"), c.hook) : null;
  if (!event) {
    /* de faux avis ne doivent pas nous faire interroger Stripe sans fin */
    await limit(ip(request), "avis", 300, 5);
    event = await askEvent(raw);
  }
  if (!event?.id) throw new Refus(400, "signature");
  if (Boolean(event.livemode) !== c.live) throw new Refus(400, "mode");
  const r = await onEvent(event);
  await Promise.all([flush(), r === "ok" && /^checkout\.session\.(completed|async_payment_succeeded)$/.test(event.type) && ring()]);
  return json({ received: true, repeat: r !== "ok" });
});
