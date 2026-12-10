import Layout from "../components/Layout";
import Hero from "../components/Hero";
import Manifesto from "../components/Manifesto";
import Projects from "../components/Projects";
import Method from "../components/Method";
import Pricing from "../components/Pricing";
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
      <Projects index="02" />
      <Method index="03" />
      <Pricing index="04" />
      <Outro index="05" />
    </Layout>
  );
}
