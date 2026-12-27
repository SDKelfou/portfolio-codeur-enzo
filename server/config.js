import { TERMS_VALIDATED, TERMS_VERSION } from "./terms.js";

/* Réglages lus dans les variables Vercel. Aucune clé n'est écrite dans le code. */

/* Tolère une clé collée avec des guillemets ou des espaces, et la commande psql entière de Neon. */
const env = (k) => (process.env[k] || "").trim().replace(/^psql\s+/, "").replace(/^(["'])(.*)\1$/s, "$2").trim();
/* Hors de Vercel seulement : permet aux tests de viser de faux services. */
const base = (k, real) => (!process.env.VERCEL && env(k)) || real;

export const PROD_HOST = "portfolio-codeur-enzo.vercel.app";
export const LANGS = ["fr", "en", "es", "de", "it", "pt", "nl"];
export { TERMS_VERSION };

/* Prix de départ, en centimes : la gestion peut les changer. Le navigateur n'envoie que le numéro de la formule. */
export const OFFERS = [
  { name: "Site Essentiel", total: 79900, deposit: 24000 },
  { name: "Site Direction artistique", total: 99000, deposit: 30000 },
];
export const MIN = 5000;
export const MAX = 1000000;

export function config(validated = TERMS_VALIDATED) {
  const key = env("STRIPE_SECRET_KEY");
  const live = /^(sk|rk)_live_/.test(key);
  const test = /^(sk|rk)_test_/.test(key);
  const prod = env("VERCEL_ENV") === "production";
  const db = env("DATABASE_URL") || env("POSTGRES_URL");
  const hook = env("STRIPE_WEBHOOK_SECRET");
  /* en ligne, rien ne s'ouvre avant la validation des textes juridiques */
  const legal = !prod || validated;
  const opened = env("PAYMENTS_LIVE") === "oui";
  /* En ligne : argent réel, et seulement après ouverture volontaire. Partout ailleurs : mode test, jamais d'argent réel. */
  const allowed = prod ? live && opened && legal : test;
  return {
    key,
    live,
    test,
    prod,
    db,
    hook,
    opened,
    allowed,
    pay: Boolean(db && allowed),
    leads: Boolean(db && legal),
    legal,
    mailKey: env("RESEND_API_KEY"),
    mailFrom: env("EMAIL_FROM"),
    owner: env("NOTIFY_EMAIL") || "enzo.entreprise@hotmail.com",
    admin: env("ADMIN_PASSWORD"),
    cron: env("CRON_SECRET"),
    stripeApi: base("STRIPE_API_BASE", "https://api.stripe.com"),
    mailApi: base("RESEND_API_BASE", "https://api.resend.com"),
  };
}

export function siteHost(request) {
  const h = request.headers.get("host") || "";
  const known = [PROD_HOST, env("VERCEL_URL"), env("VERCEL_BRANCH_URL"), env("VERCEL_PROJECT_PRODUCTION_URL")];
  if (!process.env.VERCEL && /^localhost:\d+$/.test(h)) return `http://${h}`;
  return `https://${known.includes(h) ? h : env("VERCEL_PROJECT_PRODUCTION_URL") || PROD_HOST}`;
}

export const pagePath = (lang, path) => `${lang === "fr" ? "" : `/${lang}`}${path}`;
