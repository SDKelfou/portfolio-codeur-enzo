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
    slug: "bullo",
    name: "Bullo",
    href: "/exemples/bullo/",
    external: false,
    example: true,
    copy: 3,
    image: "/projets/bullo-hd.webp",
    mobile: "/projets/bullo-m.webp",
    tech: ["WebGL2", "3D", "JS"],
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
    tech: ["WebGL2", "3D", "JS"],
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
