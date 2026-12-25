import { ArrowRight } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import TLink from "./TLink";

export default function Pricing() {
  const { t } = useI18n();
  const o = t.offers;
  const c = t.care;
  return (
    <section id="tarifs" className="tone-base sec" aria-labelledby="pricing-heading">
      <div className="wrap">
        <div className="sec-row">
          <h2 id="pricing-heading" className="display sec-title">
            {o.title}
          </h2>
          <TLink href="/tarifs" className="more">
            {t.home.pricingLink}
            <ArrowRight size={18} aria-hidden="true" />
          </TLink>
        </div>
        <ul className="prices">
          {o.items.map((it) => (
            <li key={it.name}>
              <h3>{it.name}</h3>
              <p className="price">
                {it.price ? <span className="from">{o.from}</span> : null}
                <b className="tnum">{it.price || o.onQuote}</b>
              </p>
              <p>{it.text.split(/(?<=[.!?]) /)[0]}</p>
            </li>
          ))}
        </ul>
        <p className="price-care">
          {c.label} : {c.name}, {c.price} {c.period}
        </p>
      </div>
    </section>
  );
}
