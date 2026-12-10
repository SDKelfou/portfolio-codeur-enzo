import Layout from "../components/Layout";
import Hero from "../components/Hero";
import Manifesto from "../components/Manifesto";
import Projects from "../components/Projects";
import Method from "../components/Method";
import Offers from "../components/Offers";
import Faq from "../components/Faq";
import Outro from "../components/Outro";
import { useI18n } from "../i18n";
import { usePageMeta } from "../lib/head";

export default function Home() {
  const { t } = useI18n();
  usePageMeta(t.meta.title, t.meta.description);
  return (
    <Layout>
      <Hero />
      <Manifesto />
      <Projects />
      <Method />
      <Offers />
      <Faq limit={5} />
      <Outro />
    </Layout>
  );
}
