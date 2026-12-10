import { ArrowRight, Paper } from "@getpapillon/papicons";
import { useState } from "react";
import { useI18n } from "../i18n";
import { CONTACT_EMAIL } from "../lib/site";
import TLink from "./TLink";

export default function Outro({ index = "05" }: { index?: string }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="tone-acid outro" aria-labelledby="outro-heading">
      <div className="wrap">
        <p className="hud sec-index">
          <span>{index}</span>
          {t.nav.contact}
        </p>
        <h2 id="outro-heading" className="display outro-title" data-reveal="mask">
          {t.contact.title}
        </h2>
        <div className="outro-grid">
          <div>
            <p className="hud outro-kicker">{t.about.title}</p>
            <p className="outro-text">{t.about.text}</p>
          </div>
          <div className="outro-actions">
            <TLink href="/contact#contact" className="btn btn-ink">
              {t.endCta.button}
              <ArrowRight size={18} aria-hidden="true" />
            </TLink>
            <div className="outro-mail">
              <a href={`mailto:${CONTACT_EMAIL}`} className="link">
                {CONTACT_EMAIL}
              </a>
              <button type="button" onClick={copy} className="mini">
                <Paper size={14} aria-hidden="true" />
                <span aria-live="polite">{copied ? t.contact.copied : t.contact.copy}</span>
              </button>
            </div>
            <p className="hud">{t.hero.reply}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
