import { ArrowRight, Check, Cross } from "@getpapillon/papicons";
import Layout from "../components/Layout";
import Steps from "../components/Steps";
import Faq from "../components/Faq";
import Outro from "../components/Outro";
import ProjectCard from "../components/ProjectCard";
import TLink from "../components/TLink";
import NotFound from "./NotFound";
import { useI18n } from "../i18n";
import { usePageMeta } from "../lib/head";
import { OFFERS, START, offerPath, price } from "../lib/offers";
import { bySlug } from "../lib/projects";
import { DEPOSITS, fill } from "../lib/pay";
import { presetQuote } from "../lib/quoteEvents";

function Sheet({ i }: { i: number }) {
  const { t, lang } = useI18n();
  const f = t.formula;
  const it = f.items[i];
  const plan = t.offers.items[i];
  const [first, ...like] = bySlug([...OFFERS[i].like]);
  usePageMeta(it.title, it.desc);
  const ask = (
    <TLink href="/contact#contact" className="btn btn-acid" onClick={() => presetQuote({ offer: i })}>
      {t.hero.cta}
      <ArrowRight size={18} aria-hidden="true" />
    </TLink>
  );
  return (
    <Layout>
      <section className="tone-base phero offer-top" aria-labelledby="page-heading">
        <div className="wrap offer-hero">
          <div>
            <p className="offer-name">{plan.name}</p>
            <h1 id="page-heading" className="display phero-title">
              {it.h1}
            </h1>
            <p className="phero-lead">{it.lead}</p>
            <p className="offer-price">
              {plan.price ? <span className="from">{t.offers.from}</span> : null}
              <b className="display tnum">{plan.price || t.offers.onQuote}</b>
            </p>
            {i === 2 && <p className="plan-start tnum">{fill(t.offers.more, price(START[2], lang), price(START[3], lang))}</p>}
            <div className="offer-go">
              {ask}
              {plan.price ? (
                <TLink href={`/paiement?formule=${i}`} className="plan-pay">
                  {fill(t.pay.book, `${DEPOSITS[i]}\u00a0€`)}
                </TLink>
              ) : null}
            </div>
          </div>
          <ul>
            <ProjectCard p={first} big first />
          </ul>
        </div>
      </section>
      <section className="tone-base sec sec-first" aria-labelledby="inc-heading">
        <div className="wrap offer-grid">
          <div>
            <h2 className="sub-title">{f.whoT}</h2>
            <ul className="offer-who">
              {it.who.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 id="inc-heading" className="sub-title">
              {f.incT}
            </h2>
            <ul className="offer-inc">
              {plan.features.map((x, n) => (
                <li key={x}>
                  <Check size={20} aria-hidden="true" />
                  <h3>{x}</h3>
                  <p>{it.inc[n]}</p>
                </li>
              ))}
            </ul>
            <h2 className="offer-no-t">{f.notT}</h2>
            <ul className="offer-no">
              {it.not.map((x) => (
                <li key={x}>
                  <Cross size={16} aria-hidden="true" />
                  {x}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <section className="tone-base sec sec-first" aria-labelledby="like-heading">
        <div className="wrap">
          <h2 id="like-heading" className="sub-title">
            {f.likeT}
          </h2>
          <ul className="cards cards-2">
            {like.map((p) => (
              <ProjectCard key={p.slug} p={p} big />
            ))}
          </ul>
          <Steps />
        </div>
      </section>
      <Faq pick={OFFERS[i].faq} short />
      <section className="tone-base sec sec-first" aria-labelledby="other-heading">
        <div className="wrap">
          <h2 id="other-heading" className="sub-title">
            {f.otherT}
          </h2>
          <ul className="offer-other">
            {t.offers.items.map((o, n) =>
              n === i ? null : (
                <li key={o.name}>
                  <TLink href={offerPath(n)}>
                    <b>{o.name}</b>
                    <span>{t.simple.needs[n]}</span>
                    <span className="tnum">{o.price ? `${t.offers.from} ${o.price}` : t.offers.onQuote}</span>
                    <ArrowRight size={22} aria-hidden="true" />
                  </TLink>
                </li>
              )
            )}
          </ul>
        </div>
      </section>
      <Outro />
    </Layout>
  );
}

export default function Offer({ slug }: { slug: string }) {
  const i = OFFERS.findIndex((o) => o.slug === slug);
  return i < 0 ? <NotFound /> : <Sheet key={slug} i={i} />;
}
