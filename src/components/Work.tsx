import { ArrowRight } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { bySlug } from "../lib/projects";
import ProjectCard from "./ProjectCard";
import TLink from "./TLink";

const LIST = bySlug(["leos-export", "longjour", "tapage", "boucherie-ferrand"]);

export default function Work() {
  const { t } = useI18n();
  return (
    <section id="realisations" className="tone-base sec sec-first" aria-labelledby="work-heading">
      <div className="wrap">
        <h2 id="work-heading" className="display sec-title">
          {t.work.title}
        </h2>
        <ul className="cards cards-2">
          {LIST.map((p) => (
            <ProjectCard key={p.slug} p={p} big />
          ))}
        </ul>
        <TLink href="/projets" className="btn btn-line cards-all">
          {t.work.all}
          <ArrowRight size={18} aria-hidden="true" />
        </TLink>
      </div>
    </section>
  );
}
