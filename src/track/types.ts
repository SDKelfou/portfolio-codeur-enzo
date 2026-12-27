import type { Answers } from "../brief/model";

/* « ask » : une demande qui n'est pas encore une commande */
export type Stage = "ask" | "learn" | "sketch" | "build" | "review" | "fix" | "launch" | "online";
export interface FileItem {
  id: string;
  name: string;
  type: string;
  size: number;
  /* petite image : gardée au serveur (vrai), ou dessinée ici en démonstration */
  thumb: boolean | string;
}
export interface Step {
  id?: number;
  stage: Stage | "balance" | "";
  version: number;
  /* maquette montrée, ou choisie par le client */
  mock?: number;
  by: "me" | "client";
  word: string;
  link: string;
  files: FileItem[];
  at: string;
}
export interface Project {
  id: string;
  ref: string;
  label: string;
  status: string;
  test: boolean;
  at: string;
  stage: Stage;
  version: number;
  due: string | null;
  paused?: boolean;
  /* demande : acceptée ou refusée par Enzo */
  verdict?: "yes" | "no" | null;
  /* dernière lecture des messages par le client */
  seen?: string | null;
  /* et par Enzo, s'il a choisi de le montrer */
  read?: string | null;
  /* démonstration : le côté d'Enzo */
  own?: string | null;
  tell?: boolean;
  hush?: boolean;
  steps: Step[];
  pays: { ref: string; label: string; amount: number; refunded: number; at: string }[];
  rest: { code: string; amount: number } | null;
  brief: Answers | null;
  files: string | null;
  /* pour rouvrir une demande ailleurs */
  link?: string;
}
export interface Space {
  mail: boolean;
  email: string | null;
  name?: string | null;
  /* sa photo, et celle d'Enzo */
  face?: string | null;
  enzo?: string | null;
  away?: string | null;
  suggest?: string | null;
  /* adresse laissée dans une demande : proposée, jamais imposée */
  hint?: string | null;
  projects: Project[];
}
