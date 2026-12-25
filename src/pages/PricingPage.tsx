import Layout from "../components/Layout";
import PageHero from "../components/PageHero";
import Offers from "../components/Offers";
import Faq from "../components/Faq";
import Outro from "../components/Outro";
import { useI18n } from "../i18n";
import { usePageMeta } from "../lib/head";
import { PRICING_FAQ } from "../lib/faqSets";

export default function PricingPage() {
  const { t } = useI18n();
  usePageMeta(t.pages.pricing.title, t.pages.pricing.description);
  return (
    <Layout>
      <PageHero title={t.offers.title} lead={t.offers.intro} />
      <Offers />
      <Faq pick={PRICING_FAQ} />
      <Outro />
    </Layout>
  );
}
