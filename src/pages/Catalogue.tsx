import Layout from "../components/Layout";
import Projects from "../components/Projects";
import Method from "../components/Method";
import Outro from "../components/Outro";
import { useI18n } from "../i18n";
import { usePageMeta } from "../lib/head";

export default function Catalogue() {
  const { t } = useI18n();
  usePageMeta(t.pages.work.title, t.pages.work.description);
  return (
    <Layout>
      <div className="page-top" />
      <Projects headingLevel={1} full />
      <Method />
      <Outro />
    </Layout>
  );
}
