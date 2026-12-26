import crypto from "node:crypto";
import { config } from "./config.js";
import { siteLink } from "./link.js";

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

/* Le site s'abonne tout seul aux avis de paiement, et répare l'abonnement s'il est incomplet ou coupé. */
let hooked = "";
export async function ensureHook(again = false) {
  const c = config();
  /* en local, aucune adresse publique à donner à Stripe */
  if (!process.env.VERCEL && c.stripeApi === "https://api.stripe.com") return "local";
  const url = siteLink("/api/webhook");
  if (!again && hooked === url) return "ok";
  const list = await stripe("webhook_endpoints?limit=100");
  const mine = (list.data || []).find((h) => String(h.url).split("?")[0] === url);
  const events = Object.fromEntries(EVENTS.map((e, i) => [`enabled_events[${i}]`, e]));
  /* aperçus protégés par une connexion Vercel : Stripe passe avec le secret prévu pour ça, s'il existe */
  const pass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  let did = "ok";
  if (!mine) {
    await stripe("webhook_endpoints", { url: pass && !c.prod ? `${url}?x-vercel-protection-bypass=${pass}` : url, ...events, description: "Suivi des paiements du site" });
    did = "créé";
  } else {
    const has = mine.enabled_events || [];
    if (mine.status !== "enabled" || !(has.includes("*") || EVENTS.every((e) => has.includes(e)))) {
      const all = [...new Set([...has, ...EVENTS])];
      await stripe(`webhook_endpoints/${mine.id}`, { disabled: "false", ...(has.includes("*") ? {} : Object.fromEntries(all.map((e, i) => [`enabled_events[${i}]`, e]))) });
      did = "réparé";
    }
  }
  hooked = url;
  return did;
}

/* Sans secret de signature : on ne croit pas l'avis reçu, on redemande l'événement à Stripe avec notre clé. */
export async function askEvent(raw) {
  let id;
  try {
    id = JSON.parse(raw)?.id;
  } catch {
    return null;
  }
  if (!/^evt_\w{8,100}$/.test(id || "")) return null;
  try {
    return await stripe(`events/${id}`);
  } catch (e) {
    if (e.stripe === 404 || e.stripe === 400) return null;
    throw e;
  }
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
