import { ArrowRight } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import TLink from "./TLink";

export default function Pricing({ index = "04" }: { index?: string }) {
  const { t } = useI18n();
  const o = t.offers;
  const c = t.care;
  return (
    <section id="tarifs" className="tone-inv pricing scroll-mt-20" aria-labelledby="pricing-heading">
      <div className="wrap">
        <div className="sec-head">
          <p className="hud sec-index">
            <span>{index}</span>
            {t.nav.pricing}
          </p>
          <h2 id="pricing-heading" className="display sec-title" data-reveal="mask">
            {o.title}
          </h2>
          <p className="sec-lead">{t.home.pricingLead}</p>
        </div>
        <ul className="ptiles">
          {o.items.map((it, i) => (
            <li key={it.name} className="ptile" data-featured={i === 1} data-reveal="rise" style={{ ["--i" as string]: i }}>
              <p className="ptile-name">{it.name}</p>
              <p className="ptile-price">
                {it.price ? <span className="hud">{o.from}</span> : null}
                <span className="display tnum">{it.price || o.onQuote}</span>
              </p>
            </li>
          ))}
        </ul>
        <p className="hud ptile-care">
          + {c.name} · {c.price} {c.period}
        </p>
        <TLink href="/tarifs" className="btn btn-acid sec-more">
          {t.home.pricingLink}
          <ArrowRight size={18} aria-hidden="true" />
        </TLink>
      </div>
    </section>
  );
}
