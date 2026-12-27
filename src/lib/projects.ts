export interface Project {
  slug: string;
  name: string;
  href: string;
  external: boolean;
  example: boolean;
  inProgress?: boolean;
  mockup?: boolean;

  copy: number | "leos" | "pizza";
  image: string;

  mobile: string;

  tech: string[];
}

export const PROJECTS: Project[] = [
  {
    slug: "leos-export",
    name: "LEOS Export Consulting",
    href: "https://leos-export-consulting.vercel.app/",
    external: true,
    example: false,
    inProgress: true,
    copy: "leos",
    image: "/projets/leos-export-hd.webp",
    mobile: "/projets/leos-export-m.webp",
    tech: [],
  },
  {
    slug: "nexus",
    name: "NEXUS",
    href: "https://nexus-multitools.nexus-multitools.workers.dev/",
    external: true,
    example: false,
    copy: 0,
    image: "/projets/nexus-hd.webp",
    mobile: "/projets/nexus-m.webp",
    tech: [],
  },
  {
    slug: "longjour",
    name: "Longjour",
    href: "/exemples/longjour/",
    external: false,
    example: true,
    copy: 13,
    image: "/projets/longjour-hd.webp",
    mobile: "/projets/longjour-m.webp",
    tech: ["WebGL2", "3D", "JS"],
  },
  {
    slug: "tantine",
    name: "Tantine",
    href: "/exemples/tantine/",
    external: false,
    example: true,
    copy: 14,
    image: "/projets/tantine-hd.webp",
    mobile: "/projets/tantine-m.webp",
    tech: ["WebGL", "three.js", "JS"],
  },
  {
    slug: "tapage",
    name: "Tapage",
    href: "/exemples/tapage/",
    external: false,
    example: true,
    copy: 12,
    image: "/projets/tapage-hd.webp",
    mobile: "/projets/tapage-m.webp",
    tech: ["HTML", "CSS", "JS"],
  },
  {
    slug: "montre-rose",
    name: "Aurèle",
    href: "/exemples/montre-rose/",
    external: false,
    example: true,
    copy: 8,
    image: "/projets/montre-rose-hd.webp",
    mobile: "/projets/montre-rose-m.webp",
    tech: ["3D", "HTML", "JS"],
  },
  {
    slug: "oeuvres-rouges",
    name: "Dix œuvres rouges",
    href: "/exemples/oeuvres-rouges/",
    external: false,
    example: true,
    copy: 10,
    image: "/projets/oeuvres-rouges-hd.webp",
    mobile: "/projets/oeuvres-rouges-m.webp",
    tech: ["HTML", "CSS", "JS"],
  },
  {
    slug: "escalade",
    name: "Dévers",
    href: "/exemples/escalade/",
    external: false,
    example: true,
    copy: 11,
    image: "/projets/escalade-hd.webp",
    mobile: "/projets/escalade-m.webp",
    tech: ["HTML", "CSS", "SVG"],
  },
  {
    slug: "radio",
    name: "Grésil 94.6",
    href: "/exemples/radio/",
    external: false,
    example: true,
    copy: 9,
    image: "/projets/radio-hd.webp",
    mobile: "/projets/radio-m.webp",
    tech: ["HTML", "CSS", "Web Audio"],
  },
  {
    slug: "bullo",
    name: "Bullo",
    href: "/exemples/bullo/",
    external: false,
    example: true,
    copy: 3,
    image: "/projets/bullo-hd.webp",
    mobile: "/projets/bullo-m.webp",
    tech: ["3D", "HTML", "JS"],
  },
  {
    slug: "ecume",
    name: "Écume Studio",
    href: "/exemples/ecume/",
    external: false,
    example: true,
    copy: 4,
    image: "/projets/ecume-hd.webp",
    mobile: "/projets/ecume-m.webp",
    tech: ["3D", "HTML", "JS"],
  },
  {
    slug: "calanque",
    name: "Calanque Piscines",
    href: "/exemples/calanque/",
    external: false,
    example: true,
    copy: 7,
    image: "/projets/calanque-hd.webp",
    mobile: "/projets/calanque-m.webp",
    tech: ["WebGL", "3D", "JS"],
  },
  {
    slug: "boucherie-ferrand",
    name: "Maison Ferrand",
    href: "/exemples/boucherie-ferrand/",
    external: false,
    example: true,
    copy: 5,
    image: "/projets/boucherie-ferrand-hd.webp",
    mobile: "/projets/boucherie-ferrand-m.webp",
    tech: ["HTML", "SVG", "JS"],
  },
  {
    slug: "vespree",
    name: "Vesprée",
    href: "/exemples/vespree/",
    external: false,
    example: true,
    copy: 15,
    image: "/projets/vespree-hd.webp",
    mobile: "/projets/vespree-m.webp",
    tech: ["three.js", "Blender", "JS"],
  },
  {
    slug: "soleiade",
    name: "Soleiade",
    href: "/exemples/soleiade/",
    external: false,
    example: true,
    copy: 6,
    image: "/projets/soleiade-hd.webp",
    mobile: "/projets/soleiade-m.webp",
    tech: ["HTML", "CSS", "JS"],
  },
  {
    slug: "cafe-mistral",
    name: "Café Mistral",
    href: "/exemples/cafe-mistral/",
    external: false,
    example: true,
    copy: 1,
    image: "/projets/cafe-mistral-hd.webp",
    mobile: "/projets/cafe-mistral-m.webp",
    tech: ["HTML", "CSS", "SVG"],
  },
  {
    slug: "atelier-lune",
    name: "Atelier Lune",
    href: "/exemples/atelier-lune/",
    external: false,
    example: true,
    copy: 2,
    image: "/projets/atelier-lune-hd.webp",
    mobile: "/projets/atelier-lune-m.webp",
    tech: ["HTML", "CSS", "JS"],
  },
];

export const DEMOS = ["longjour", "tantine", "boucherie-ferrand", "vespree", "soleiade", "cafe-mistral", "tapage", "atelier-lune", "escalade", "oeuvres-rouges", "calanque", "montre-rose", "radio", "bullo", "ecume"];

/* Même ordre que work.cats dans les traductions */
export const KINDS = [
  ["boucherie-ferrand", "soleiade", "cafe-mistral", "bullo"],
  ["tantine", "tapage", "vespree", "montre-rose", "ecume"],
  ["longjour", "atelier-lune", "calanque"],
  ["escalade", "oeuvres-rouges", "radio"],
];

export const bySlug = (slugs: string[]) => slugs.map((s) => PROJECTS.find((p) => p.slug === s)).filter((p): p is Project => !!p);
