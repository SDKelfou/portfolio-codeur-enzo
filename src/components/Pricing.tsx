import { ArrowRight, Check } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { fill } from "../lib/pay";
import { START, offerPath, price } from "../lib/offers";
import TLink from "./TLink";

/* Les trois formules, sur la page Tarifs et, sur ordinateur, sur l'accueil. */
export function Plans({ as: H = "h2" }: { as?: "h2" | "h3" }) {
  const { t, lang } = useI18n();
  const o = t.offers;
  return (
    <>
      <ul className="plans">
        {o.items.map((it, i) => (
          <li key={it.name} className="plan" data-best={i === 1 || undefined}>
            <H className="plan-name">
              {it.name}
              {i === 1 && <span className="plan-tag">{o.popular}</span>}
            </H>
            <p className="plan-for">{t.simple.needs[i]}</p>
            <p className="plan-price">
              <span className="from">{it.price ? o.from : "\u00a0"}</span>
              <b className="display tnum">{it.price || o.onQuote}</b>
            </p>
            {i === 2 && <p className="plan-start tnum">{fill(t.offers.more, price(START[2], lang), price(START[3], lang))}</p>}
            <ul className="plan-feats">
              {it.features.map((f, n) => (
                <li key={f} className={n > 2 ? "on-desk" : undefined}>
                  <Check size={18} aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
            <TLink href={offerPath(i)} className="plan-more" aria-label={`${t.formula.more}, ${it.name}`}>
              {t.formula.more}
            </TLink>
          </li>
        ))}
      </ul>
      <div className="plans-go">
        <TLink href="/configurateur" className="btn btn-acid">
          {t.nav.cta}
          <ArrowRight size={18} aria-hidden="true" />
        </TLink>
      </div>
    </>
  );
}

export default function Pricing() {
  const { t } = useI18n();
  const o = t.offers;
  const c = t.care;
  return (
    <section id="tarifs" className="tone-base sec pricing pricing-page" aria-labelledby="pricing-heading">
      <div className="wrap">
        <div className="sec-top">
          <h1 id="pricing-heading" className="display sec-title">
            {o.title}
          </h1>
          <p className="sec-lead">{t.home.pricingLead}</p>
        </div>
        <Plans />
        <div className="care">
          <h2 className="plan-name">{c.name}</h2>
          <p>
            {t.simple.careS} {c.label}.
          </p>
          <p className="care-price">
            <b className="display tnum">{c.price}</b> {c.period}
          </p>
          <details className="care-more">
            <summary>
              {t.formula.more}
              <span className="sr-only">, {c.name}</span>
            </summary>
            <ul className="plan-feats">
              {c.features.map((f) => (
                <li key={f}>
                  <Check size={18} aria-hidden="true" />
                  {f}
                </li>
              ))}
            </ul>
          </details>
        </div>
      </div>
    </section>
  );
}
