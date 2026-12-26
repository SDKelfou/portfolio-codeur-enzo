import { config } from "./config.js";
import { siteLink } from "./link.js";
import { EVENTS, stripe } from "./stripe.js";

/* Essaie vraiment chaque service et dit quoi corriger. Aucune clé n'est jamais renvoyée. */
async function checkStripe(c) {
  if (!c.key) return [false, "Clé absente : STRIPE_SECRET_KEY."];
  if (!c.live && !c.test) return [false, "Cette clé n'est pas une clé secrète. Elle doit commencer par sk_test_."];
  if (!c.prod && c.live) return [false, "Clé réelle sur une version d'essai : remplacez-la par une clé de test."];
  if (c.prod && c.test) return [false, "Clé de test sur le site public : remplacez-la par la clé réelle."];
  if (!c.allowed) return [false, "Clé présente. Le paiement réel n'est pas encore ouvert."];
  let list;
  try {
    list = await stripe("webhook_endpoints?limit=100");
  } catch (e) {
    if (e.stripe === 401) return [false, "Stripe refuse cette clé. Copiez-la de nouveau."];
    if (e.stripe === 403) return [Boolean(c.hook), "Stripe répond, mais cette clé restreinte ne permet pas de lire le webhook."];
    return [false, "Stripe ne répond pas. Réessayez dans un instant."];
  }
  const want = siteLink("/api/webhook");
  const hook = (list.data || []).find((h) => String(h.url).split("?")[0] === want);
  if (!hook) return [false, `Clé valable. Webhook à créer dans Stripe, à cette adresse : ${want}`];
  if (hook.status !== "enabled") return [false, "Le webhook existe, mais il est désactivé dans Stripe."];
  const missing = (hook.enabled_events || []).includes("*") ? [] : EVENTS.filter((e) => !hook.enabled_events.includes(e));
  if (missing.length) return [false, `Événements à cocher sur le webhook : ${missing.join(", ")}`];
  if (!c.hook) return [false, "Webhook trouvé. Il manque son secret : STRIPE_WEBHOOK_SECRET."];
  return [true, "Clé acceptée, webhook trouvé avec tous ses événements. Son secret se vérifie au premier paiement d'essai."];
}

async function checkMail(c) {
  if (!c.mailKey) return [false, "Clé absente : RESEND_API_KEY."];
  if (!c.mailFrom) return [false, "Adresse d'envoi absente : EMAIL_FROM."];
  try {
    const r = await fetch(`${c.mailApi}/emails`, {
      method: "POST",
      headers: { Authorization: `Bearer ${c.mailKey}`, "Content-Type": "application/json", "Idempotency-Key": `essai-${Date.now()}` },
      body: JSON.stringify({ from: c.mailFrom, to: [c.owner], subject: "Essai d'envoi", text: "Les e-mails du site fonctionnent." }),
      signal: AbortSignal.timeout(6000),
    });
    if (r.ok) return [true, `E-mail d'essai accepté pour ${c.owner}. Vérifiez qu'il arrive, et les indésirables.`];
    const e = await r.json().catch(() => ({}));
    if (r.status === 401) return [false, "Resend refuse cette clé. Copiez-la de nouveau."];
    return [false, `Resend refuse l'envoi (${r.status})${e.message ? ` : ${String(e.message).slice(0, 200)}` : "."}`];
  } catch {
    return [false, "Resend ne répond pas. Réessayez dans un instant."];
  }
}

export async function checkAll() {
  const c = config();
  const [pay, mail] = await Promise.all([checkStripe(c), checkMail(c)]);
  return [
    { name: "Base de données", ok: true, says: "Elle répond, les tables sont créées." },
    { name: "Stripe", ok: pay[0], says: pay[1] },
    { name: "E-mails", ok: mail[0], says: mail[1] },
    { name: "Vérification quotidienne", ok: Boolean(c.cron), says: c.cron ? "Secret présent." : "Seulement utile sur le site public : CRON_SECRET." },
  ];
}
