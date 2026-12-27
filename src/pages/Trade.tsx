import { ArrowRight, Check } from "@getpapillon/papicons";
import { Redirect } from "wouter";
import Layout from "../components/Layout";
import Steps from "../components/Steps";
import Faq from "../components/Faq";
import Outro from "../components/Outro";
import ProjectCard from "../components/ProjectCard";
import TLink from "../components/TLink";
import Vitrine from "../demos/Vitrine";
import { useI18n } from "../i18n";
import { usePageMeta } from "../lib/head";
import { bySlug } from "../lib/projects";
import { TRADES, TRADE_FAQ } from "../lib/trades";

function Sheet({ i }: { i: number }) {
  const { t, priced } = useI18n();
  const x = priced(TRADES[i]);
  usePageMeta(x.title, x.desc);
  const titre = (
    <h1 id="hero-heading" className="display hero-title">
      {x.h1}
    </h1>
  );
  return (
    <Layout>
      <section className={`tone-base ${x.demo === "none" ? "phero" : "hero"}`} aria-labelledby="hero-heading">
        <div className="wrap">
          {x.demo === "none" ? (
            <div className="trade-top">
              {titre}
              <p className="phero-lead">{x.desc}</p>
              <TLink href="/configurateur" className="btn btn-acid">
                {t.nav.cta}
                <ArrowRight size={18} aria-hidden="true" />
              </TLink>
            </div>
          ) : (
            <Vitrine
              depart={x.demo === "job" ? i : undefined}
              titre={titre}
              prix={
                <p className="hero-price">
                  <TLink href="/tarifs">{t.hero.price}</TLink>
                </p>
              }
            />
          )}
        </div>
      </section>
      <section className="tone-base sec sec-first" aria-labelledby="besoins-heading">
        <div className="wrap offer-grid">
          <div>
            <h2 id="besoins-heading" className="sub-title">
              {x.leadT}
            </h2>
            <ul className="offer-inc">
              {x.points.map(([a, b]) => (
                <li key={a}>
                  <Check size={20} aria-hidden="true" />
                  <h3>{a}</h3>
                  <p>{b}</p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="sub-title">{x.likeT ?? "Un exemple à visiter"}</h2>
            <ul className="trade-like">
              {bySlug([x.like]).map((p) => (
                <ProjectCard key={p.slug} p={p} big />
              ))}
            </ul>
          </div>
        </div>
      </section>
      <section className="tone-base sec sec-first" aria-labelledby="prix-heading">
        <div className="wrap trade-cost">
          <h2 id="prix-heading" className="sub-title">
            {x.priceT}
          </h2>
          <p className="trade-price">{x.price}</p>
          <TLink href="/tarifs" className="btn btn-line">
            Voir les tarifs
            <ArrowRight size={18} aria-hidden="true" />
          </TLink>
          <Steps />
        </div>
      </section>
      <Faq pick={TRADE_FAQ} />
      <Outro />
    </Layout>
  );
}

/* écrite en français seulement : une autre langue retrouve son accueil */
export default function Trade({ i }: { i: number }) {
  const { lang } = useI18n();
  return lang === "fr" ? <Sheet key={i} i={i} /> : <Redirect to="/" replace />;
}
