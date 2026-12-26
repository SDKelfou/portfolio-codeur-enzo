import Layout from "../components/Layout";
import Hero from "../components/Hero";
import Work from "../components/Work";
import Steps from "../components/Steps";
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
      <Outro />
    </Layout>
  );
}
