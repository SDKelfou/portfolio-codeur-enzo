export type Enseigne = { lignes: string[]; taille: number };

const feuille = () => document.createElement("canvas").getContext("2d")!;

export function enseigne(nom: string, police: string, largeur: number, hauteur: number): Enseigne {
  const mots = nom.trim().split(/\s+/);
  const encre = feuille();
  encre.font = police.replace("TAILLE", "100px");

  let mieux: Enseigne = { lignes: [nom], taille: 0 };
  for (let coupes = 0; coupes < 2 ** (mots.length - 1); coupes++) {
    const lignes = [mots[0]];
    mots.slice(1).forEach((mot, i) => {
      const alaLigne = coupes & (1 << i);
      if (alaLigne) lignes.push(mot);
      else lignes[lignes.length - 1] += ` ${mot}`;
    });

    const plusLongue = Math.max(...lignes.map((l) => encre.measureText(l).width));
    const taille = Math.min((largeur / plusLongue) * 100, hauteur / lignes.length);
    if (taille > mieux.taille) mieux = { lignes, taille };
  }
  return mieux;
}
