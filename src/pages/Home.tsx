import Layout from "../components/Layout";
import Hero from "../components/Hero";
import Work from "../components/Work";
import Steps from "../components/Steps";
import { Plans } from "../components/Pricing";
import Outro from "../components/Outro";
import { useI18n } from "../i18n";
import { usePageMeta } from "../lib/head";

export default function Home() {
  const { t } = useI18n();
  usePageMeta(t.meta.title, t.meta.description);
  return (
    <Layout>
      <Hero />
      <Work />
      <section className="tone-base sec sec-first" data-measure="etapes">
        <div className="wrap">
          <Steps />
        </div>
      </section>
      <section id="prix" className="tone-base sec sec-first on-desk" aria-labelledby="prix-heading">
        <div className="wrap">
          <h2 id="prix-heading" className="display sec-title">
            {t.offers.title}
          </h2>
          <Plans as="h3" />
        </div>
      </section>
      <Outro />
    </Layout>
  );
}
