import { useLocation } from "wouter";
import { useConsent } from "../lib/consent";
import { useI18n } from "../i18n";
import { CONTACT_EMAIL } from "../lib/site";
import { offerPath } from "../lib/offers";
import TLink from "./TLink";

export default function Footer() {
  const { t } = useI18n();
  const { openBanner } = useConsent();
  const f = t.footer;
  const [location] = useLocation();

  const showCta = !location.startsWith("/offres/") && !["/", "/contact", "/configurateur", "/projets", "/tarifs", "/paiement", "/retractation", "/suivi"].includes(location);

  return (
    <footer className="tone-inv sheet site-footer">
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
        <p className="display foot-name" aria-hidden="true">
          enzo.dev
        </p>
        <div className="foot-bar">
          <p>
            © {new Date().getFullYear()} enzo.dev · {f.tagline}
          </p>
          <nav aria-label={t.offers.title} className="foot-links foot-offers">
            {t.offers.items.map((o, i) => (
              <TLink key={o.name} href={offerPath(i)} className="link">
                {o.name}
              </TLink>
            ))}
            <TLink href="/suivi" className="link">
              {f.track}
            </TLink>
          </nav>
          <nav aria-label={f.legal} className="foot-links">
            <TLink href="/mentions-legales" className="link">
              {f.legal}
            </TLink>
            <TLink href="/confidentialite" className="link">
              {f.privacy}
            </TLink>
            <TLink href="/cgv" className="link">
              {f.terms}
            </TLink>
            <TLink href="/retractation" className="link">
              {t.withdraw.link}
            </TLink>
            <button type="button" onClick={openBanner} className="link cursor-pointer">
              {f.cookies}
            </button>
          </nav>
        </div>
      </div>
    </footer>
  );
}
