import { useSyncExternalStore } from "react";

/* Ce que le visiteur a déjà montré (son métier, son nom, un exemple aimé) l'attend dans sa demande. Rien n'est gardé après la visite. */
export interface Wish {
  sector?: string;
  name?: string;
  like?: string;
}
let wish: Wish = {};
const ears = new Set<() => void>();
const tell = () => ears.forEach((f) => f());
export const makeWish = (w: Wish) => {
  wish = { ...wish, ...w };
  tell();
};
export const takeWish = () => {
  const w = wish;
  wish = {};
  tell();
  return w;
};
const listen = (f: () => void) => {
  ears.add(f);
  return () => ears.delete(f);
};
export const useWishName = () => useSyncExternalStore(listen, () => wish.name ?? "", () => "");
