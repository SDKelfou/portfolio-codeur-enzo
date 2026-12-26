import { useI18n } from "../i18n";
import Vitrine from "../demos/Vitrine";
import TLink from "./TLink";

export default function Hero() {
  const { t } = useI18n();
  const h = t.hero;
  return (
    <section className="tone-base hero" aria-labelledby="hero-heading">
      <div className="wrap">
        <Vitrine
          titre={
            <h1 id="hero-heading" className="display hero-title">
              {h.title}
            </h1>
          }
          prix={
            <>
              <p className="hero-price">
                <TLink href="/tarifs">{h.price}</TLink>
              </p>
              <p className="hero-sub">{h.sub}</p>
            </>
          }
        />
      </div>
    </section>
  );
}
