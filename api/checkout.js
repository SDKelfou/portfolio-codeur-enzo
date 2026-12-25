/* Paiement par Stripe Checkout. La carte est saisie chez Stripe, jamais ici.
   Il suffit d'ajouter STRIPE_SECRET_KEY dans les variables du projet Vercel. */

const KEY = process.env.STRIPE_SECRET_KEY || "";
const API = "https://api.stripe.com/v1/checkout/sessions";
const PROD = "portfolio-codeur-enzo.vercel.app";
const LANGS = ["fr", "en", "es", "de", "it", "pt", "nl"];

/* Seuls prix acceptés, en centimes : le navigateur n'envoie que le numéro de la formule. */
const OFFERS = [
  { name: "Site Essentiel", total: 79900, deposit: 24000 },
  { name: "Site Direction artistique", total: 99000, deposit: 30000 },
];
const MIN = 5000;
const MAX = 1000000;

function host(req) {
  const h = String(req.headers.host || "");
  const known = [PROD, process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL];
  return known.includes(h) ? h : PROD;
}

async function stripe(url, body) {
  const r = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${KEY}`, ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
    body,
    signal: AbortSignal.timeout(9000),
  });
  const json = await r.json();
  if (!r.ok) throw new Error(json?.error?.code || json?.error?.type || `stripe_${r.status}`);
  return json;
}

export function order(input) {
  if (input?.kind === "offer" && OFFERS[input.offer] && Number.isInteger(input.offer)) {
    const o = OFFERS[input.offer];
    return {
      amount: o.deposit,
      name: `${o.name}, acompte`,
      text: `Prix de départ ${o.total / 100} €. Solde à la livraison.`,
      back: `formule=${input.offer}`,
      ref: o.name,
    };
  }
  if (input?.kind === "quote") {
    const ref = String(input.ref ?? "").trim();
    const amount = Math.round(Number(input.amount) * 100);
    if (!/^[\p{L}\p{N} ._/-]{2,40}$/u.test(ref) || !(amount >= MIN && amount <= MAX)) return null;
    return { amount, name: `Devis ${ref}`, text: "Règlement selon le devis accepté.", back: `devis=${encodeURIComponent(ref)}&montant=${amount / 100}`, ref };
  }
  return null;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") {
      const id = String(req.query?.session || "");
      if (!id) return res.status(200).json({ ready: Boolean(KEY), test: !/^(sk|rk)_live_/.test(KEY) });
      if (!KEY || !/^cs_[A-Za-z0-9_]{10,200}$/.test(id)) return res.status(400).json({ error: "invalid" });
      const s = await stripe(`${API}/${id}`);
      return res.status(200).json({ paid: s.payment_status === "paid", amount: s.amount_total / 100 });
    }
    if (req.method !== "POST") {
      res.setHeader("Allow", "GET, POST");
      return res.status(405).json({ error: "method" });
    }
    if (!KEY) return res.status(503).json({ error: "not_ready" });
    const origin = req.headers.origin;
    if (!origin || new URL(origin).host !== req.headers.host) return res.status(403).json({ error: "origin" });
    const input = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const o = order(input);
    if (!o || input.terms !== true) return res.status(400).json({ error: "invalid" });
    const lang = LANGS.includes(input.lang) ? input.lang : "fr";
    const page = `https://${host(req)}${lang === "fr" ? "" : `/${lang}`}/paiement`;
    const body = new URLSearchParams({
      mode: "payment",
      locale: lang,
      success_url: `${page}?session={CHECKOUT_SESSION_ID}`,
      cancel_url: `${page}?${o.back}`,
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": "eur",
      "line_items[0][price_data][unit_amount]": String(o.amount),
      "line_items[0][price_data][product_data][name]": o.name,
      "line_items[0][price_data][product_data][description]": o.text,
      "phone_number_collection[enabled]": "true",
      "metadata[commande]": o.ref,
      "metadata[option_technique]": input.care ? "oui" : "non",
      "metadata[cgv_acceptees]": new Date().toISOString(),
      "payment_intent_data[description]": o.name,
      "payment_intent_data[metadata][commande]": o.ref,
    });
    const s = await stripe(API, body);
    return res.status(200).json({ url: s.url });
  } catch (e) {
    console.error("checkout", e instanceof Error ? e.message : "error");
    return res.status(502).json({ error: "stripe" });
  }
}
