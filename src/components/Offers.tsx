import { Lock, ArrowRight, Plus } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { STRIPE_LINKS } from "../lib/site";
import { presetQuote } from "../lib/quoteEvents";
import TLink from "./TLink";

const FEATURED = 1;

export default function Offers({ index = "04", onPage = false }: { index?: string; onPage?: boolean }) {
  const { t } = useI18n();
  const o = t.offers;
  const c = t.care;

  const choose = (i: number) => presetQuote({ offer: i });

  return (
    <section id="tarifs" className="tone-base offers scroll-mt-20" aria-labelledby="pricing-heading">
      <div className="wrap">
        <div className="sec-head">
          <p className="hud sec-index">
            <span>{index}</span>
            {t.nav.pricing}
          </p>
          <h2 id="pricing-heading" className="display sec-title">
            {o.title}
          </h2>
          <p className="sec-lead">{o.intro}</p>
        </div>

        <ol className="plans">
          {o.items.map((offer, i) => {
            const featured = i === FEATURED;
            const stripe = i === 0 ? STRIPE_LINKS.essentiel : "";
            const Cta = onPage ? (
              <button type="button" onClick={() => choose(i)} className={`btn ${featured ? "btn-acid" : "btn-line"}`}>
                {o.cta}
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            ) : (
              <TLink href="/contact#contact" onClick={() => choose(i)} className={`btn ${featured ? "btn-acid" : "btn-line"}`}>
                {o.cta}
                <ArrowRight size={16} aria-hidden="true" />
              </TLink>
            );
            return (
              <li key={offer.name} className="plan" data-featured={featured} data-reveal="rise" style={{ ["--i" as string]: i }}>
                <div className="plan-top">
                  <h3 className="plan-name">{offer.name}</h3>
                  {featured && <span className="hud plan-flag">{o.popular}</span>}
                </div>
                <p className="plan-price">
                  {offer.price ? <span className="hud">{o.from}</span> : null}
                  <span className="display tnum">{offer.price || o.onQuote}</span>
                </p>
                <p className="plan-text">{offer.text}</p>
                <ul className="plan-feats">
                  {offer.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <div className="plan-cta">
                  {Cta}
                  {stripe && (
                    <a href={stripe} target="_blank" rel="noopener noreferrer" className="link mt-3 inline-flex items-center gap-1.5 text-sm font-semibold">
                      <Lock size={13} aria-hidden="true" />
                      {o.pay}
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        <details className="note">
          <summary>
            <span>{o.noteLabel}</span>
            <Plus size={16} className="plus" aria-hidden="true" />
          </summary>
          <p>{o.note}</p>
        </details>

        <div className="care tone-inv" data-reveal="rise">
          <div className="care-head">
            <p className="hud care-label">{c.label}</p>
            <h3 className="care-name">
              {c.name}
              <span className="display tnum">
                {c.price}
                <small>{c.period}</small>
              </span>
            </h3>
            <p className="care-text">{c.text}</p>
          </div>
          <ul className="care-feats">
            {c.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          {onPage ? (
            <button type="button" onClick={() => presetQuote({ care: true })} className="btn btn-acid">
              {c.cta}
            </button>
          ) : (
            <TLink href="/contact#contact" onClick={() => presetQuote({ care: true })} className="btn btn-acid">
              {c.cta}
            </TLink>
          )}
        </div>
      </div>
    </section>
  );
}
