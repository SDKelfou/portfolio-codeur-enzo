import crypto from "node:crypto";
import { config } from "./config.js";

/* Avis attendus de Stripe : la même liste que dans onEvent. */
export const EVENTS = ["checkout.session.completed", "checkout.session.expired", "checkout.session.async_payment_succeeded", "checkout.session.async_payment_failed", "charge.refunded", "charge.dispute.created"];

/* La carte est saisie chez Stripe, jamais ici. */
export async function stripe(path, params, idempotencyKey) {
  const c = config();
  if (!c.allowed) throw new Error("stripe_ferme");
  const r = await fetch(`${c.stripeApi}/v1/${path}`, {
    method: params ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${c.key}`,
      "Stripe-Version": "2024-06-20",
      ...(params ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: params ? new URLSearchParams(params) : undefined,
    signal: AbortSignal.timeout(9000),
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(out?.error?.code || out?.error?.type || `stripe_${r.status}`), { stripe: r.status });
  return out;
}

/* Prouve qu'un avis de paiement vient bien de Stripe, et qu'il est récent. */
export function readEvent(raw, header, secret, now = Date.now()) {
  const parts = String(header || "").split(",").map((p) => p.trim().split("="));
  const t = parts.find(([k]) => k === "t")?.[1];
  if (!t || !/^\d+$/.test(t) || Math.abs(now / 1000 - Number(t)) > 300) return null;
  const good = crypto.createHmac("sha256", secret).update(`${t}.${raw}`).digest();
  const ok = parts.some(([k, v]) => {
    if (k !== "v1" || !/^[0-9a-f]{64}$/.test(v || "")) return false;
    return crypto.timingSafeEqual(good, Buffer.from(v, "hex"));
  });
  if (!ok) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
