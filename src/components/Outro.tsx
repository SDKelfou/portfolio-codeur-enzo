import { ArrowRight } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { CONTACT_EMAIL } from "../lib/site";
import TLink from "./TLink";

export default function Outro() {
  const { t } = useI18n();
  return (
    <section className="tone-acid outro" aria-labelledby="outro-heading">
      <div className="wrap outro-grid">
        <div>
          <h2 id="outro-heading" className="display outro-title">
            {t.contact.title}
          </h2>
          <p className="outro-text">{t.contact.text}</p>
        </div>
        <div className="outro-actions">
          <TLink href="/contact#contact" className="btn btn-ink">
            {t.endCta.button}
            <ArrowRight size={18} aria-hidden="true" />
          </TLink>
          <a href={`mailto:${CONTACT_EMAIL}`} className="outro-mail">
            {CONTACT_EMAIL}
          </a>
        </div>
      </div>
    </section>
  );
}
