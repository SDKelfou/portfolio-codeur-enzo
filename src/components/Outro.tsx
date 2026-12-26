import { ArrowRight } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { CONTACT_EMAIL } from "../lib/site";
import TLink from "./TLink";

export default function Outro() {
  const { t } = useI18n();
  return (
    <section className="tone-acid sheet sec outro" aria-labelledby="outro-heading">
      <div className="wrap">
        <h2 id="outro-heading" className="display outro-title" data-reveal="mask">
          {t.contact.title}
        </h2>
        <div className="outro-grid">
          <p className="outro-text">{t.about.text}</p>
          <div className="outro-go">
            <TLink href="/contact#contact" className="btn btn-ink">
              {t.hero.cta}
              <ArrowRight size={18} aria-hidden="true" />
            </TLink>
            <a href={`mailto:${CONTACT_EMAIL}`} className="outro-mail">
              {CONTACT_EMAIL}
            </a>
            <p>{t.hero.reply}</p>
            <TLink href="/configurateur" className="outro-draw">
              {t.brief.go}
              <ArrowRight size={18} aria-hidden="true" />
            </TLink>
          </div>
        </div>
      </div>
    </section>
  );
}
