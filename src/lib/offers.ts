export { START } from "../../server/brief/catalog.js";
export const OFFERS = [
  { slug: "essentiel", like: ["cafe-mistral", "atelier-lune", "boucherie-ferrand"], faq: [3, 5, 6] },
  { slug: "direction-artistique", like: ["longjour", "oeuvres-rouges", "escalade"], faq: [3, 7, 6] },
  { slug: "creation-totale", like: ["tapage", "calanque", "soleiade"], faq: [4, 7, 8] },
] as const;

export const offerPath = (i: number) => `/offres/${OFFERS[i].slug}`;

export const price = (n: number, lang: string) => `${n.toLocaleString(lang).replace(/\s/g, "\u00a0")}\u00a0€`;
