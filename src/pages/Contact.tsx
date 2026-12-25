import Layout from "../components/Layout";
import ContactCTA from "../components/ContactCTA";
import { useI18n } from "../i18n";
import { usePageMeta } from "../lib/head";

export default function Contact() {
  const { t } = useI18n();
  usePageMeta(t.pages.contact.title, t.pages.contact.description);
  return (
    <Layout>
      <ContactCTA />
    </Layout>
  );
}
