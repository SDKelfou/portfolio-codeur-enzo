import Layout from "../components/Layout";
import Offers from "../components/Offers";
import ContactCTA from "../components/ContactCTA";
import Faq from "../components/Faq";
import Prep from "../components/Prep";
import { useI18n } from "../i18n";
import { usePageMeta } from "../lib/head";

export default function Contact() {
  const { t } = useI18n();
  usePageMeta(t.pages.contact.title, t.pages.contact.description);
  return (
    <Layout>
      <section className="tone-acid page-hero">
        <div className="wrap">
          <p className="hud sec-index">
            <span>enzo.dev</span>
            {t.nav.contact}
          </p>
          <h1 className="display page-title">{t.contact.title}</h1>
          <p className="page-lead">{t.contact.text}</p>
        </div>
      </section>
      <ContactCTA />
      <Offers index="02" onPage />
      <Prep />
      <Faq index="04" />
    </Layout>
  );
}
