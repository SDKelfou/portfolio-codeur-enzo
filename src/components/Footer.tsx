import { ArrowUp } from "@getpapillon/papicons";
import { useLocation } from "wouter";
import { useConsent } from "../lib/consent";
import { useI18n } from "../i18n";
import { CONTACT_EMAIL } from "../lib/site";
import TLink from "./TLink";
import { scrollToTop } from "../lib/motion";

export default function Footer() {
  const { t } = useI18n();
  const { openBanner } = useConsent();
  const f = t.footer;
  const [location] = useLocation();

  const showCta = !["/", "/contact", "/projets", "/methode", "/tarifs"].includes(location);

  return (
    <footer className="tone-inv site-footer">
      <div className="wrap">
        {showCta && (
          <div className="foot-cta">
            <p className="display foot-cta-title">{t.endCta.text}</p>
            <div className="foot-cta-row">
              <TLink href="/contact#contact" className="btn btn-acid">
                {t.endCta.button}
              </TLink>
              <a href={`mailto:${CONTACT_EMAIL}`} className="link break-all font-bold">
                {CONTACT_EMAIL}
              </a>
            </div>
          </div>
        )}
        <p className="wordmark" aria-hidden="true">
          enzo.dev
        </p>
        <div className="foot-bar">
          <p className="hud">
            © {new Date().getFullYear()} enzo.dev · {f.tagline} {f.made}
          </p>
          <nav aria-label={f.legal} className="foot-links hud">
            <TLink href="/mentions-legales" className="link">
              {f.legal}
            </TLink>
            <TLink href="/confidentialite" className="link">
              {f.privacy}
            </TLink>
            <TLink href="/cgv" className="link">
              {f.terms}
            </TLink>
            <button type="button" onClick={openBanner} className="link cursor-pointer">
              {f.cookies}
            </button>
            <a href="#top" className="link inline-flex items-center gap-1" onClick={(e) => (e.preventDefault(), scrollToTop())}>
              {f.top}
              <ArrowUp size={14} aria-hidden="true" />
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
