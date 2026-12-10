import { useEffect, useRef, useState } from "react";
import { ArrowRightUp } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { PROJECTS } from "../lib/projects";
import type { Project } from "../lib/projects";

type Kind = "client" | "soft" | "demo";

function kindOf(p: Project): Kind {
  if (p.example) return "demo";
  if (p.slug === "nexus") return "soft";
  return "client";
}

function Media({ p, label, eager = false }: { p: Project; label: string; eager?: boolean }) {
  return (
    <div className="pm">
      <div className="pm-desk">
        <div className="pm-bar" aria-hidden="true">
          <i />
          <i />
          <i />
          <span>{p.href.replace(/^https?:\/\//, "").replace(/\/$/, "")}</span>
        </div>
        <img src={p.image} alt={`${p.name}, ${label}`} width={1280} height={800} loading={eager ? "eager" : "lazy"} decoding="async" />
      </div>
      <img className="pm-phone" src={p.mobile} alt="" width={300} height={650} loading={eager ? "eager" : "lazy"} decoding="async" />
    </div>
  );
}

export default function Projects({ headingLevel = 2, full = false }: { headingLevel?: 1 | 2; full?: boolean }) {
  const { t } = useI18n();
  const w = t.work;
  const H = headingLevel === 1 ? "h1" : "h2";
  const [active, setActive] = useState(0);
  const [warm, setWarm] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setWarm(true);
          io.disconnect();
        }
      },
      { rootMargin: "800px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const rows = Array.from(listRef.current?.querySelectorAll<HTMLElement>("[data-row]") ?? []);
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.row));
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );
    rows.forEach((r) => io.observe(r));
    return () => io.disconnect();
  }, []);

  const copyOf = (p: Project) => (p.copy === "leos" ? w.leos : p.copy === "pizza" ? { ...w.pizza, role: "", gain: "" } : w.items[p.copy]);

  return (
    <section id="realisations" className="tone-inv work scroll-mt-20" aria-labelledby="work-heading">
      <div className="wrap">
        <div className="sec-head">
          <p className="hud sec-index">
            <span>02</span>
            {t.nav.work}
          </p>
          <H id="work-heading" className="display sec-title">
            {w.title}
            <sup className="hud count">({String(PROJECTS.length).padStart(2, "0")})</sup>
          </H>
          <p className="sec-lead">{w.lead}</p>
          <ul className="legend hud" aria-label={w.legendLabel}>
            <li><i data-k="client" />{w.kinds.client}</li>
            <li><i data-k="soft" />{w.kinds.soft}</li>
            <li><i data-k="demo" />{w.kinds.demo}</li>
          </ul>
        </div>

        <div className="work-grid">
          <ol ref={listRef} className="work-list">
            {PROJECTS.map((p, i) => {
              const c = copyOf(p);
              const k = kindOf(p);
              return (
                <li
                  key={p.slug}
                  data-row={i}
                  data-on={active === i}
                  className="wrow"
                  onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
                >
                  <a href={p.href} {...(p.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="wrow-link" onFocus={() => setActive(i)}>
                    <span className="hud wrow-idx">{String(i + 1).padStart(2, "0")}</span>
                    <span className="wrow-main">
                      <span className="tag" data-k={k}>
                        {w.kinds[k]}
                        {p.inProgress ? ` · ${w.inProgress}` : ""}
                      </span>
                      <span className="display wrow-name">{p.name}</span>
                      <span className="wrow-type">{c.type}</span>
                    </span>
                    <ArrowRightUp size={22} className="wrow-go" aria-hidden="true" />
                  </a>
                  <div className="wrow-media">
                    <Media p={p} label={w.preview} />
                  </div>
                  <dl className="wrow-facts">
                    <div>
                      <dt className="hud">{w.roleLabel}</dt>
                      <dd>{c.role}</dd>
                    </div>
                    <div>
                      <dt className="hud">{w.gainLabel}</dt>
                      <dd>{c.gain}</dd>
                    </div>
                  </dl>
                  {full && <p className="wrow-text">{c.text}</p>}
                </li>
              );
            })}
          </ol>

          <div className="work-stage" aria-hidden="true" ref={stageRef}>
            <div className="work-stage-in">
              {PROJECTS.map((p, i) => (
                <div key={p.slug} className="stage-item" data-on={active === i}>
                  <Media p={p} label={w.preview} eager={warm} />
                </div>
              ))}
              <p className="hud stage-cap">
                <span>{String(active + 1).padStart(2, "0")}</span> / {String(PROJECTS.length).padStart(2, "0")} · {PROJECTS[active].name}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
