import { useI18n } from "../i18n";
import { DEMOS, bySlug } from "../lib/projects";
import ProjectCard from "./ProjectCard";

export default function Projects() {
  const { t } = useI18n();
  const w = t.work;
  return (
    <section className="tone-base sec sec-first">
      <div className="wrap">
        <h2 className="sub-title">{w.real}</h2>
        <ul className="cards cards-2">
          {bySlug(["leos-export", "nexus"]).map((p) => (
            <ProjectCard key={p.slug} p={p} big />
          ))}
        </ul>
        <h2 className="sub-title cards-next">{w.demos}</h2>
        <p className="sub-lead">{w.demosLead}</p>
        <ul className="cards cards-3">
          {bySlug(DEMOS).map((p, i) => (
            <ProjectCard key={p.slug} p={p} big={i < 4} />
          ))}
        </ul>
      </div>
    </section>
  );
}
