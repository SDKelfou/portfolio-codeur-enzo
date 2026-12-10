import Layout from "../components/Layout";
import PageHero from "../components/PageHero";
import ContactCTA from "../components/ContactCTA";
import { useI18n } from "../i18n";
import { usePageMeta } from "../lib/head";

export default function Contact() {
  const { t } = useI18n();
  usePageMeta(t.pages.contact.title, t.pages.contact.description);
  return (
    <Layout>
      <PageHero index="01" label={t.nav.contact} title={t.contact.title} lead={t.contact.text} pose="orbit" />
      <ContactCTA />
    </Layout>
  );
}
