import { useEffect, useState } from "react";
import TLink from "./TLink";
import { useConsent } from "../lib/consent";
import { useI18n } from "../i18n";

export default function CookieBanner() {
  const { consent, bannerOpen, save } = useConsent();
  const { t } = useI18n();
  const c = t.cookies;
  const [details, setDetails] = useState(false);
  const [analytics, setAnalytics] = useState(consent?.analytics ?? false);

  useEffect(() => {
    if (bannerOpen) setAnalytics(consent?.analytics ?? false);
  }, [bannerOpen, consent]);

  /* un commerce qui ouvre l'aperçu à son nom le voit d'abord : la question arrive au premier défilement, ou après cinq secondes. Rien n'est mesuré avant sa réponse. */
  const [later, setLater] = useState(() => typeof window !== "undefined" && new URLSearchParams(window.location.search).has("nom"));
  useEffect(() => {
    if (!later) return;
    const go = () => setLater(false);
    const id = window.setTimeout(go, 5000);
    window.addEventListener("scroll", go, { once: true, passive: true });
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("scroll", go);
    };
  }, [later]);

  if (!bannerOpen || later) return null;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-title"
      className="cookie"
    >
      <div
        className="cookie-in"
      >
        <h2 id="cookie-title" className="cookie-title">
          {c.title}
        </h2>
        <p className="cookie-text">
          {c.text}{" "}
          <TLink href="/confidentialite#cookies" className="underline underline-offset-2">
            {c.more}
          </TLink>
        </p>

        {details && (
          <div className="cookie-details space-y-3 text-sm">
            <label className="flex items-start justify-between gap-4">
              <span>
                <span className="font-semibold">{c.necessary}</span>
                <span className="block text-xs">
                  {c.necessaryDesc}
                </span>
              </span>
              <input type="checkbox" checked disabled className="mt-1 h-4 w-4 shrink-0" aria-describedby="cookie-title" />
            </label>
            <label className="flex cursor-pointer items-start justify-between gap-4">
              <span>
                <span className="font-semibold">{c.analytics}</span>
                <span className="block text-xs">
                  {c.analyticsDesc}
                </span>
              </span>
              <input
                type="checkbox"
                checked={analytics}
                onChange={(e) => setAnalytics(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[#0e0e10]"
              />
            </label>
          </div>
        )}

        <div className="cookie-actions">
          <button type="button" onClick={() => save(false)} className="btn cookie-pick">
            {c.reject}
          </button>
          <button type="button" onClick={() => save(true)} className="btn cookie-pick">
            {c.accept}
          </button>
          {details ? (
            <button type="button" onClick={() => save(analytics)} className="cookie-more">
              {c.save}
            </button>
          ) : (
            <button type="button" onClick={() => setDetails(true)} className="cookie-more">
              {c.customize}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
