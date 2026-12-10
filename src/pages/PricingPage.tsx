import Layout from "../components/Layout";
import PageHero from "../components/PageHero";
import Offers from "../components/Offers";
import Faq from "../components/Faq";
import Outro from "../components/Outro";
import { useI18n } from "../i18n";
import { usePageMeta } from "../lib/head";
import { FAQ_SETS } from "../lib/faqSets";

export default function PricingPage() {
  const { t } = useI18n();
  usePageMeta(t.pages.pricing.title, t.pages.pricing.description);
  return (
    <Layout>
      <PageHero index="01" label={t.nav.pricing} title={t.offers.title} lead={t.offers.intro} pose="pillars" />
      <Offers />
      <Faq index="02" pick={[...FAQ_SETS.pricing]} />
      <Outro index="03" />
    </Layout>
  );
}
