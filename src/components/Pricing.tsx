import { ArrowRight, Check } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { DEPOSITS, fill } from "../lib/pay";
import { presetQuote } from "../lib/quoteEvents";
import { offerPath } from "../lib/offers";
import Steps from "./Steps";
import TLink from "./TLink";

export default function Pricing({ page = false }: { page?: boolean }) {
  const { t } = useI18n();
  const o = t.offers;
  const c = t.care;
  const Title = page ? "h1" : "h2";
  return (
    <section id="tarifs" className={`tone-base sec pricing${page ? " pricing-page" : " sec-first"}`} aria-labelledby="pricing-heading">
      <div className="wrap">
        <div className="sec-top">
          <Title id="pricing-heading" className="display sec-title">
            {o.title}
          </Title>
          <p className="sec-lead">{t.home.pricingLead}</p>
        </div>
        <ul className="plans">
          {o.items.map((it, i) => (
            <li key={it.name} className="plan" data-best={i === 1 || undefined}>
              <h3 className="plan-name">
                {it.name}
                {i === 1 && <span className="plan-tag">{o.popular}</span>}
              </h3>
              <p className="plan-for">{t.simple.needs[i]}</p>
              <p className="plan-price">
                <span className="from">{it.price ? o.from : "\u00a0"}</span>
                <b className="display tnum">{it.price || o.onQuote}</b>
              </p>
              <ul className="plan-feats">
                {it.features.map((f) => (
                  <li key={f}>
                    <Check size={18} aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
              <TLink href={offerPath(i)} className="plan-more" aria-label={`${t.formula.more}, ${it.name}`}>
                {t.formula.more}
              </TLink>
              <div className="plan-go">
                <TLink href="/contact#contact" className={`btn ${i === 1 ? "btn-acid" : "btn-line"}`} onClick={() => presetQuote({ offer: i })}>
                  {t.nav.cta}
                  <ArrowRight size={18} aria-hidden="true" />
                </TLink>
                {it.price ? (
                  <TLink href={`/paiement?formule=${i}`} className="plan-pay">
                    {fill(t.pay.book, `${DEPOSITS[i]}\u00a0€`)}
                  </TLink>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
        <div className="care">
          <h3 className="plan-name">{c.name}</h3>
          <p>
            {t.simple.careS} {c.label}.
          </p>
          <p className="care-price">
            <b className="display tnum">{c.price}</b> {c.period}
          </p>
          <TLink href="/contact#contact" className="btn btn-line" onClick={() => presetQuote({ care: true })}>
            {c.cta}
          </TLink>
        </div>
        <Steps />
      </div>
    </section>
  );
}
