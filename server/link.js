import { PROD_HOST } from "./config.js";

export function siteLink(path) {
  const h = process.env.VERCEL_ENV === "production" ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL;
  return `https://${h || PROD_HOST}${path}`;
}
