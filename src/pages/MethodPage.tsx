import Layout from "../components/Layout";
import PageHero from "../components/PageHero";
import Method from "../components/Method";
import Prep from "../components/Prep";
import Faq from "../components/Faq";
import Outro from "../components/Outro";
import { useI18n } from "../i18n";
import { usePageMeta } from "../lib/head";
import { FAQ_SETS } from "../lib/faqSets";

export default function MethodPage() {
  const { t } = useI18n();
  usePageMeta(t.pages.method.title, t.pages.method.description);
  return (
    <Layout>
      <PageHero index="01" label={t.nav.method} title={t.method.title} lead={t.method.intro} pose="steps" />
      <Method page />
      <Prep index="02" />
      <Faq index="03" pick={[...FAQ_SETS.method]} />
      <Outro index="04" />
    </Layout>
  );
}
