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
    if (!ref.current) return;
    return trackScroll(ref.current, "pass");
  }, []);

  const paths = [
    { q: w.noSite.title, cta: w.noSite.cta },
    { q: w.hasSite.title, cta: w.hasSite.cta },
  ];

  return (
    <section ref={ref} className="tone-acid manifesto" aria-labelledby="why-heading">
      <div className="wrap">
        <p className="hud sec-index">
          <span>01</span>
          {t.nav.why}
        </p>
        <h2 id="why-heading" className="display manifesto-title" aria-label={w.title}>
          {words.map((word, i) => (
            <span key={i} className="mw" style={{ ["--k" as string]: (i / words.length).toFixed(3) }} aria-hidden="true">
              {word}{" "}
            </span>
          ))}
        </h2>
        <ul className="paths">
          {paths.map((p, i) => (
            <li key={p.q} data-reveal="rise" style={{ ["--i" as string]: i }}>
              <TLink href="/contact#contact" className="path">
                <span className="path-q">{p.q}</span>
                <span className="path-cta">
                  {p.cta}
                  <ArrowRight size={18} aria-hidden="true" />
                </span>
              </TLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
