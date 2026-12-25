import { ArrowRight } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import Compare from "./Compare";
import TLink from "./TLink";

export default function Hero() {
  const { t } = useI18n();
  const h = t.hero;
  return (
    <section className="tone-base hero" aria-labelledby="hero-heading">
      <div className="wrap hero-grid">
        <div className="hero-text">
          <div className="hero-head">
          <h1 id="hero-heading" className="display hero-title">
            {t.simple.title}
          </h1>
          <p className="hero-sub">{t.simple.sub}</p>
          </div>
          <div className="hero-foot">
          <div className="hero-actions">
            <TLink href="/contact#contact" className="btn btn-acid">
              {h.cta}
              <ArrowRight size={18} aria-hidden="true" />
            </TLink>
          </div>
          <p className="hero-price">{h.price}</p>
          </div>
        </div>
        <Compare />
      </div>
    </section>
  );
}
