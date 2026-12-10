import Layout from "../components/Layout";
import PageHero from "../components/PageHero";
import Projects from "../components/Projects";
import Outro from "../components/Outro";
import ProjectRing from "../components/ProjectRing";
import { useI18n } from "../i18n";
import { usePageMeta } from "../lib/head";

export default function Catalogue() {
  const { t } = useI18n();
  usePageMeta(t.pages.work.title, t.pages.work.description);
  return (
    <Layout>
      <PageHero index="01" label={t.nav.work} title={t.work.title} lead={t.work.lead} stage={<ProjectRing />} />
      <Projects page />
      <Outro index="02" />
    </Layout>
  );
}
