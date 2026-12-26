import type { Project } from "../lib/projects";

/* Le site sur ordinateur et sur téléphone, toujours ensemble */
export default function Duo({ p, sizes, alt, first = false }: { p: Project; sizes: string; alt: string; first?: boolean }) {
  const small = p.image.replace("-hd.webp", ".webp");
  return (
    <span className="duo">
      <img className="duo-desk" src={small} srcSet={`${small} 800w, ${p.image} 1280w`} sizes={sizes} alt={alt} width={1280} height={800} loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : undefined} decoding="async" />
      <img className="duo-tel" src={p.mobile} alt="" width={300} height={650} loading={first ? "eager" : "lazy"} decoding="async" />
    </span>
  );
}
