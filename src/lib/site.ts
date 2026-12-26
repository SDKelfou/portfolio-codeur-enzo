export const SITE_URL = "https://portfolio-codeur-enzo.vercel.app";
export const CONTACT_EMAIL = "enzo.entreprise@hotmail.com";
export const OWNER_NAME = "Enzo";

/* À compléter avec les vraies informations. Une ligne vide n'apparaît pas sur le site. */
export const LEGAL_NAME = ""; // prénom et nom, suivis de EI
export const ADDRESS = "";
export const PHONE = "";
export const SIRET = "";
export const VAT = ""; // numéro de TVA, ou "TVA non applicable, art. 293 B du CGI"
export const DATA_HOSTS = ""; // hébergeur de la base et service d'e-mails, avec leur pays
export const MEDIATOR = ""; // nom, adresse et site du médiateur de la consommation

export function mailto(subject: string) {
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`;
}
