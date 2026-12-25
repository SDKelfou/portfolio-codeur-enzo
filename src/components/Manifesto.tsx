import { useEffect, useRef } from "react";
import { ArrowRight } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { trackScroll } from "../lib/motion";
import TLink from "./TLink";

export default function Manifesto() {
  const { t } = useI18n();
  const w = t.why;
  const ref = useRef<HTMLElement>(null);
  const words = w.title.split(" ");

  useEffect(() => {
    if (ref.current) return trackScroll(ref.current, "pass");
  }, []);

  return (
    <section ref={ref} className="tone-acid sheet manifesto" aria-labelledby="why-heading">
      <div className="wrap">
        <h2 id="why-heading" className="display manifesto-title" aria-label={w.title}>
          {words.map((word, i) => (
            <span key={i} className="mw" style={{ ["--k" as string]: (i / words.length).toFixed(3) }} aria-hidden="true">
              {word}{" "}
            </span>
          ))}
        </h2>
        <ul className="paths">
          {[w.noSite, w.hasSite].map((p) => (
            <li key={p.title}>
              <TLink href="/contact#contact" className="path">
                <span className="path-q">
                  <b>{p.title}</b>
                  {p.points[0]}. {p.points[2]}.
                </span>
                <span className="path-cta">
                  {p.cta}
                  <ArrowRight size={20} aria-hidden="true" />
                </span>
              </TLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
