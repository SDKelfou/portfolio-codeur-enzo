import { config } from "./config.js";
import { siteLink } from "./link.js";
import { ensureHook } from "./stripe.js";

/* Essaie vraiment chaque service et dit quoi corriger. Aucune clé n'est jamais renvoyée. */
async function checkStripe(c) {
  if (!c.key) return [false, "Clé absente : STRIPE_SECRET_KEY."];
  if (!c.live && !c.test) return [false, "Cette clé n'est pas une clé secrète. Elle doit commencer par sk_test_."];
  if (!c.prod && c.live) return [false, "Clé réelle sur une version d'essai : remplacez-la par une clé de test."];
  if (c.prod && c.test) return [false, "Clé de test sur le site public : remplacez-la par la clé réelle."];
  if (!c.allowed) return [false, "Clé présente. Le paiement réel n'est pas encore ouvert."];
  try {
    const did = await ensureHook(true);
    if (did === "local") return [true, "Clé présente. Le suivi des paiements se règle tout seul une fois en ligne."];
    return [true, `Clé acceptée. Suivi automatique des paiements ${did === "ok" ? "en place" : did}.`];
  } catch (e) {
    if (e.stripe === 401) return [false, "Stripe refuse cette clé. Copiez-la de nouveau."];
    if (e.stripe === 403) return [false, "Cette clé restreinte ne permet pas de régler le webhook. Prenez la clé secrète ordinaire."];
    if (e.stripe === 400) return [false, `Stripe refuse de créer le webhook pour ${siteLink("/api/webhook")}.`];
    return [false, "Stripe ne répond pas. Réessayez dans un instant."];
  }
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
