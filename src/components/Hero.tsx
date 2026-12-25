import { ArrowRight } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import TLink from "./TLink";

export default function Hero() {
  const { t } = useI18n();
  const h = t.hero;
  return (
    <section className="tone-base hero" aria-labelledby="hero-heading">
      <div className="wrap hero-grid">
        <div>
          <h1 id="hero-heading" className="display hero-title">
            {h.title}
          </h1>
          <p className="hero-sub">{h.sub}</p>
          <div className="hero-actions">
            <TLink href="/contact#contact" className="btn btn-acid">
              {h.cta}
              <ArrowRight size={18} aria-hidden="true" />
            </TLink>
            <TLink href="/projets" className="btn btn-line">
              {h.ctaWork}
            </TLink>
          </div>
          <p className="hero-price">{h.price}</p>
        </div>
        <a href="/exemples/cafe-mistral/" className="hero-show" aria-label={`Café Mistral, ${t.work.visitExample}`}>
          <img
            className="hero-desk"
            src="/projets/cafe-mistral-hd.webp"
            srcSet="/projets/cafe-mistral.webp 800w, /projets/cafe-mistral-hd.webp 1280w"
            sizes="(min-width: 1024px) 48vw, 88vw"
            alt=""
            width={1280}
            height={800}
            fetchPriority="high"
          />
          <img className="hero-phone" src="/projets/cafe-mistral-m.webp" alt="" width={300} height={650} />
        </a>
      </div>
    </section>
  );
}
