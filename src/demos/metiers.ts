import type { Couleurs } from "./plan";

export type Metier = { id: string; nom: string; police: string; photo: string; plats: [string, string][]; carte: Couleurs };

const clair = (encre: string, eau: string, parc: string, trait: string): Couleurs => ({
  rues: [`${encre}99`, `${encre}66`, `${encre}40`],
  eau,
  parc,
  trait,
  bord: "#ffffff",
});

export const METIERS: Metier[] = [
  {
    id: "resto",
    nom: "Chez Marcel",
    police: '400 TAILLE "Young Serif"',
    photo: "terrasse",
    plats: [["poisson", "24 €"], ["plats", "19 €"], ["croissants", "9 €"]],
    carte: clair("#24372a", "#a9cbd0", "#c9d8b6", "#c4481f"),
  },
  {
    id: "coif",
    nom: "Studio Rose",
    police: 'italic 500 TAILLE "Bodoni Moda"',
    photo: "rose",
    plats: [["coupe", "42 €"], ["chignon", "65 €"], ["boucles", "58 €"]],
    carte: clair("#5a1730", "#b9cfe0", "#dcd9bd", "#b3123f"),
  },
  {
    id: "bouch",
    nom: "Maison Paul",
    police: '400 TAILLE "Anton"',
    photo: "tbone",
    plats: [["cote", "32 €/kg"], ["entrecote", "36 €/kg"], ["brochettes", "19 €/kg"]],
    carte: { rues: ["#a39a93", "#756d68", "#4f4946"], eau: "#27404f", parc: "#1d2a20", trait: "#ff4a3d", bord: "#121010" },
  },
  {
    id: "prim",
    nom: "Le Bon Panier",
    police: '400 TAILLE "Caprasimo"',
    photo: "clementines",
    plats: [["fraises", "4,50 €"], ["tomates", "3,20 €"], ["carottes", "2,10 €"]],
    carte: clair("#123a5a", "#8cc8ee", "#c4e0a4", "#d9480f"),
  },
];
