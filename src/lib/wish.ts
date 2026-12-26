/* Ce que le visiteur a déjà montré (son métier, son nom, un exemple aimé) l'attend dans sa demande. */
export interface Wish {
  sector?: string;
  name?: string;
  like?: string;
}
let wish: Wish = {};
export const makeWish = (w: Wish) => {
  wish = { ...wish, ...w };
};
export const takeWish = () => {
  const w = wish;
  wish = {};
  return w;
};
