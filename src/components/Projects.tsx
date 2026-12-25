import { useI18n } from "../i18n";
import { DEMOS, bySlug } from "../lib/projects";
import { openDemo } from "../lib/viewer";
import type { Project } from "../lib/projects";

function Card({ p, big = false, tag = false }: { p: Project; big?: boolean; tag?: boolean }) {
  const { t } = useI18n();
  const w = t.work;
  const type = p.copy === "leos" ? w.leos.type : p.copy === "pizza" ? w.pizza.type : w.items[p.copy].type;
  const kind = p.example ? w.example : p.slug === "nexus" ? w.kinds.soft : `${w.kinds.client}, ${w.inProgress.toLowerCase()}`;
  return (
    <li>
      <a href={p.href} {...(p.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="card" data-reveal="rise" onClick={p.example ? (e) => openDemo(e, p.slug) : undefined}>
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
          <img className="card-tel" src={p.mobile} alt="" width={300} height={650} loading="lazy" decoding="async" />
        </span>
        <span className="card-name">{p.name}</span>
        <span className="card-type">{tag ? kind : type.replace(/^[^·]*· /, "").replace(/^./, (c) => c.toUpperCase())}</span>
      </a>
    </li>
  );
}

export default function Projects() {
  const { t } = useI18n();
  const w = t.work;
  return (
    <>
      <section className="tone-inv sheet sec" aria-labelledby="real-heading">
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
      <section className="tone-inv sec sec-first" aria-labelledby="demo-heading">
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
