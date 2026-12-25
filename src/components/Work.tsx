import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowRightUp } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { bySlug } from "../lib/projects";
import type { Project } from "../lib/projects";
import { openDemo } from "../lib/viewer";
import TLink from "./TLink";

const LIST = bySlug(["leos-export", "montre-rose", "calanque", "oeuvres-rouges", "atelier-lune"]);
const desk = (p: Project) => (p.external ? p.image : `/projets/${p.slug}-large.webp`);

export default function Work() {
  const { t } = useI18n();
  const w = t.work;
  const [on, setOn] = useState(0);
  const [warm, setWarm] = useState(false);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stage.current;
    if (!el || !window.matchMedia("(min-width: 1024px)").matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setWarm(true);
        io.disconnect();
      },
      { rootMargin: "600px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const open = (p: Project) => (p.external ? { target: "_blank", rel: "noopener noreferrer" } : { onClick: (e: React.MouseEvent<HTMLAnchorElement>) => openDemo(e, p.slug) });

  return (
    <section id="realisations" className="tone-inv sheet sec work" aria-labelledby="work-heading">
      <div className="wrap">
        <div className="sec-top">
          <h2 id="work-heading" className="display sec-title" data-reveal="mask">
            {w.title}
          </h2>
          <p className="sec-lead">{w.lead}</p>
        </div>
        <div className="work-grid">
          <ul className="work-list">
            {LIST.map((p, i) => {
              const c = p.copy === "leos" ? w.leos : w.items[p.copy as number];
              return (
                <li key={p.slug} data-on={i === on} onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)}>
                  <a href={p.href} {...open(p)} onFocus={() => setOn(i)}>
                    <img className="work-pic" src={p.external ? p.image : `/projets/${p.slug}-tel.webp`} alt="" width={640} height={1149} loading="lazy" data-wide={p.external || undefined} />
                    <span className="work-name">{p.name}</span>
                    <span className="work-kind" data-real={!p.example || undefined}>
                      {p.example ? w.example : w.kinds.client}
                    </span>
                    <span className="work-gain">{c.gain}</span>
                    <ArrowRightUp size={24} className="work-go" aria-hidden="true" />
                  </a>
                </li>
              );
            })}
          </ul>
          <div className="work-stage" ref={stage} aria-hidden="true">
            {warm &&
              LIST.map((p, i) => (
                <img key={p.slug} src={desk(p)} alt="" width={1280} height={764} data-on={i === on} />
              ))}
          </div>
        </div>
        <TLink href="/projets" className="btn btn-acid">
          {w.all}
          <ArrowRight size={18} aria-hidden="true" />
        </TLink>
      </div>
    </section>
  );
}
