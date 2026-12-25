import { ArrowRight } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { bySlug } from "../lib/projects";
import { openDemo } from "../lib/viewer";
import TLink from "./TLink";

const [SHOW] = bySlug(["longjour"]);

export default function Hero() {
  const { t } = useI18n();
  const h = t.hero;
  const label = `${SHOW.name} · ${t.work.example}`;
  return (
    <section className="tone-base hero" aria-labelledby="hero-heading">
      <div className="wrap hero-grid">
        <div className="hero-text">
          <h1 id="hero-heading" className="display hero-title">
            {h.title}
          </h1>
          <p className="hero-sub">{h.sub}</p>
          <div className="hero-actions">
            <TLink href="/contact#contact" className="btn btn-acid">
              {h.cta}
              <ArrowRight size={18} aria-hidden="true" />
            </TLink>
          </div>
          <p className="hero-price">
            <TLink href="/tarifs">{h.price}</TLink>
          </p>
        </div>
        <a href={SHOW.href} className="hero-shot" onClick={(e) => openDemo(e, SHOW.slug)}>
          <img
            className="hero-desk"
            src="/projets/longjour-large.webp"
            srcSet="/projets/longjour-moyen.webp 800w, /projets/longjour-large.webp 1280w"
            sizes="(min-width: 1024px) 56vw, 92vw"
            alt=""
            width={1280}
            height={764}
            fetchPriority="high"
          />
          <img className="hero-tel" src="/projets/longjour-tel.webp" alt="" width={640} height={1149} />
          <span className="hero-cap">
            {t.viewer.open} {label}
          </span>
        </a>
      </div>
    </section>
  );
}
