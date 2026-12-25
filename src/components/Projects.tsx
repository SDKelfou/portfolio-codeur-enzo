import { ArrowRight } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { PROJECTS } from "../lib/projects";
import type { Project } from "../lib/projects";
import TLink from "./TLink";

const HOME = ["leos-export", "atelier-lune", "boucherie-ferrand", "tapage"];
const DEMOS = [
  "cafe-mistral",
  "atelier-lune",
  "boucherie-ferrand",
  "soleiade",
  "tapage",
  "longjour",
  "escalade",
  "oeuvres-rouges",
  "calanque",
  "montre-rose",
  "radio",
  "bullo",
  "ecume",
];

const bySlug = (slugs: string[]) => slugs.map((s) => PROJECTS.find((p) => p.slug === s)).filter((p): p is Project => !!p);

function Card({ p, big = false, tag = false }: { p: Project; big?: boolean; tag?: boolean }) {
  const { t } = useI18n();
  const w = t.work;
  const type = p.copy === "leos" ? w.leos.type : p.copy === "pizza" ? w.pizza.type : w.items[p.copy].type;
  const kind = p.example ? w.example : p.slug === "nexus" ? w.kinds.soft : `${w.kinds.client}, ${w.inProgress.toLowerCase()}`;
  return (
    <li>
      <a href={p.href} {...(p.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="card">
        <span className="card-shot">
          <img
            src={p.image.replace("-hd.webp", ".webp")}
            srcSet={`${p.image.replace("-hd.webp", ".webp")} 800w, ${p.image} 1280w`}
            sizes={big ? "(min-width: 768px) 46vw, 92vw" : "(min-width: 1024px) 30vw, 46vw"}
            alt=""
            width={1280}
            height={800}
            loading="lazy"
            decoding="async"
          />
        </span>
        <span className="card-name">{p.name}</span>
        <span className="card-type">{tag ? kind : type.replace(/^[^·]*· /, "").replace(/^./, (c) => c.toUpperCase())}</span>
      </a>
    </li>
  );
}

export function HomeProjects() {
  const { t } = useI18n();
  return (
    <section id="realisations" className="tone-base sec" aria-labelledby="work-heading">
      <div className="wrap">
        <div className="sec-row">
          <h2 id="work-heading" className="display sec-title">
            {t.work.title}
          </h2>
          <TLink href="/projets" className="more">
            {t.work.all}
            <ArrowRight size={18} aria-hidden="true" />
          </TLink>
        </div>
        <ul className="cards cards-2">
          {bySlug(HOME).map((p) => (
            <Card key={p.slug} p={p} big tag />
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function Projects() {
  const { t } = useI18n();
  const w = t.work;
  return (
    <>
      <section className="tone-base sec sec-first" aria-labelledby="real-heading">
        <div className="wrap">
          <h2 id="real-heading" className="sub-title">
            {w.real}
          </h2>
          <ul className="cards cards-2">
            {bySlug(["leos-export", "nexus"]).map((p) => (
              <Card key={p.slug} p={p} big tag />
            ))}
          </ul>
        </div>
      </section>
      <section className="tone-base sec" aria-labelledby="demo-heading">
        <div className="wrap">
          <h2 id="demo-heading" className="sub-title">
            {w.demos}
          </h2>
          <p className="sub-lead">{w.demosLead}</p>
          <ul className="cards cards-3">
            {bySlug(DEMOS).map((p, i) => (
              <Card key={p.slug} p={p} big={i < 4} />
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
