import * as Q from "../../server/quest.js";
import type { Answers } from "../brief/model";
import type { Lead, Order } from "./Client";
import type { Plug } from "./plugs";
import type { Stage, Step } from "./types";

/* Ce qu'Enzo a coché : étape faite, maquette choisie de vive voix, branchement ajouté ou retiré (« +pay »). */
export type Path = Record<string, boolean | number>;
export interface Work {
  id: string;
  name: string;
  stage: Stage;
  version: number;
  steps: Step[];
  lang: string;
  rest: number | null;
  /* commande payée, ou demande reçue */
  at: string;
  /* devis ou solde en attente de paiement */
  bill?: { code: string; link: string; amount: number };
  /* devis parti par e-mail */
  quoted?: boolean;
  path: Path;
  brief: Answers | null;
  info?: Record<string, unknown>;
  /* sans projet dessiné : ce que la personne a dit */
  facts: [string, string][];
}
export interface Stop {
  k: string;
  title: string;
  done: boolean;
  /* c'est au client de jouer */
  wait?: boolean;
  plug?: Plug;
  /* prêt trop tôt : l'heure conseillée pour l'envoyer */
  hold?: number;
  /* le client attend depuis trop longtemps, en jours */
  late?: number;
}

export interface Bill { code: string; link: string; amount: number; state: string; lead: string | null; order?: string | null }
export interface Turn { id: string; name: string; k: string; title: string; talk: boolean; wait: boolean; hold: number; late: number; at: string; n: number; total: number }

export const told = Q.told as (x: Work) => boolean;
export const plugsOf = Q.plugsOf as (x: Work) => Plug[];
export const pickOf = Q.pickOf as (x: Work) => number;
export const questOf = Q.questOf as (x: Work) => { list: Stop[]; now: number };
export const leadWork = Q.leadWork as (l: Lead, bills?: Bill[]) => Work;
export const orderWork = Q.orderWork as (o: Order, l?: Lead, bills?: Bill[]) => Work;
export const ended = Q.ended as (o: Order) => boolean;
export const agenda = Q.agenda as (x: { orders: Order[]; leads: Lead[]; quotes: Bill[] }) => { running: Work[]; works: Turn[]; todo: Turn[]; later: Turn[]; waiting: Turn[] };
