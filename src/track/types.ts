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
  away?: string | null;
  suggest?: string | null;
  projects: Project[];
}

/* Cet appareil a déjà une commande : le raccourci vers le suivi apparaît dans l'en-tête. */
const SEEN = "enzo-suivi";
export const isClient = () => {
  try {
    return localStorage.getItem(SEEN) === "1";
  } catch {
    return false;
  }
};
export const setClient = (on: boolean) => {
  try {
    if (on) localStorage.setItem(SEEN, "1");
    else localStorage.removeItem(SEEN);
  } catch {
    /* navigation privée */
  }
  window.dispatchEvent(new Event("suivi"));
};
