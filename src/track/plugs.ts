import { PLUGS as ALL } from "../../server/plugs.js";

/* Ce que chaque demande ajoute au parcours : quoi demander, quoi faire, et que faire si le client ne peut pas. */
export interface Plug {
  k: string;
  title: string;
  /* petit nom, pour les phrases prêtes de la conversation */
  tag: string;
  /* avant ou après la construction du site */
  when: "before" | "after";
  /* message prêt pour le client */
  ask: string;
  /* ce qu'Enzo fait, dans l'ordre */
  todo: string[];
  /* le client ne peut pas, ou ne veut pas */
  else: { say: string; ask: string };
  /* consigne technique pour Claude */
  tech: string;
}

export const PLUGS = ALL as Plug[];
