import { useI18n } from "../i18n";
import type { Project } from "../lib/projects";
import { openDemo } from "../lib/viewer";
import Duo from "./Duo";

export default function ProjectCard({ p, big = false, off = false, first = false }: { p: Project; big?: boolean; off?: boolean; first?: boolean }) {
  const { t } = useI18n();
  const w = t.work;
  const c = p.copy === "leos" ? w.leos : p.copy === "pizza" ? w.pizza : w.items[p.copy];
  const type = c.type.replace(/^[^·]*· /, "").replace(/^./, (x) => x.toUpperCase());
  const kind = p.example ? w.example : p.slug === "nexus" ? w.kinds.soft : w.kinds.client;
  return (
    <li hidden={off} style={{ "--vt": `demo-${p.slug}` } as React.CSSProperties}>
      <a href={p.href} {...(p.external ? { target: "_blank", rel: "noopener" } : {})} className="card" data-reveal={first ? undefined : "rise"} onClick={p.example ? (e) => openDemo(e, p.slug) : undefined}>
        <Duo p={p} alt={`${p.name}, ${type}`} first={first} sizes={big ? "(min-width: 640px) 46vw, 92vw" : "(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 92vw"} />
        <span className="card-name">{p.name}</span>
        <span className="card-type">
          {type} · <span data-real={!p.example || undefined}>{kind}</span>
        </span>
      </a>
    </li>
  );
}
