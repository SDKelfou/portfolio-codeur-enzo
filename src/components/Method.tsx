import { useEffect, useRef } from "react";
import { ArrowRight } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { trackScroll } from "../lib/motion";
import TLink from "./TLink";

export default function Method({ index = "03", page = false }: { index?: string; page?: boolean }) {
  const { t } = useI18n();
  const m = t.method;
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (!el || !page) return;
    return trackScroll(el, "pass");
  }, [page]);

  if (!page) {
    return (
      <section id="methode" className="tone-base method scroll-mt-20" aria-labelledby="method-heading">
        <div className="wrap">
          <div className="sec-head">
            <p className="hud sec-index">
              <span>{index}</span>
              {t.nav.method}
            </p>
            <h2 id="method-heading" className="display sec-title" data-reveal="mask">
              {m.title}
            </h2>
            <p className="sec-lead">{m.intro}</p>
          </div>
          <ol className="steps">
            {m.steps.map((s, i) => (
              <li key={s.title} className="step" data-reveal="rise" style={{ ["--i" as string]: i }}>
                <span className="display step-n">{String(i + 1).padStart(2, "0")}</span>
                <p className="hud step-when">{s.when}</p>
                <h3 className="step-title">{s.title}</h3>
              </li>
            ))}
          </ol>
          <TLink href="/methode" className="btn btn-line sec-more">
            {t.home.methodLink}
            <ArrowRight size={18} aria-hidden="true" />
          </TLink>
        </div>
      </section>
    );
  }

  return (
    <section className="tone-base method method-page" aria-label={m.title}>
      <div className="wrap">
        <ol ref={listRef} className="timeline">
          {m.steps.map((s, i) => (
            <li key={s.title} className="tl-step" data-reveal="rise">
              <span className="display tl-n" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="tl-body">
                <p className="hud step-when">{s.when}</p>
                <h2 className="display tl-title">{s.title}</h2>
                <p className="tl-text">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="spec" data-reveal="rise">
          <p className="hud spec-title">{m.specTitle}</p>
          <ul className="spec-list">
            {m.specs.map((s) => (
              <li key={s} className="hud">
                {s}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
