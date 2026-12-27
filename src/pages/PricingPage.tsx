import Layout from "../components/Layout";
import Pricing from "../components/Pricing";
import Compare from "../components/Compare";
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
      <Pricing />
      <Compare />
      <Faq pick={PRICING_FAQ} />
      <Outro />
    </Layout>
  );
}
