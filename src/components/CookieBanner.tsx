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

  if (!bannerOpen) return null;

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
        <h2 id="cookie-title" className="sr-only">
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
                <span className="block text-xs" style={{ color: "var(--ink-2)" }}>
                  {c.necessaryDesc}
                </span>
              </span>
              <input type="checkbox" checked disabled className="mt-1 h-4 w-4 shrink-0" aria-describedby="cookie-title" />
            </label>
            <label className="flex cursor-pointer items-start justify-between gap-4">
              <span>
                <span className="font-semibold">{c.analytics}</span>
                <span className="block text-xs" style={{ color: "var(--ink-2)" }}>
                  {c.analyticsDesc}
                </span>
              </span>
              <input
                type="checkbox"
                checked={analytics}
                onChange={(e) => setAnalytics(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[#24222d]"
              />
            </label>
          </div>
        )}

        <div className="cookie-actions">
          <button type="button" onClick={() => save(false)} className="btn btn-line btn-sm">
            {c.reject}
          </button>
          {details ? (
            <button type="button" onClick={() => save(analytics)} className="btn btn-line btn-sm">
              {c.save}
            </button>
          ) : (
            <button type="button" onClick={() => setDetails(true)} className="cookie-more">
              {c.customize}
            </button>
          )}
          <button type="button" onClick={() => save(true)} className="btn btn-line btn-sm">
            {c.accept}
          </button>
        </div>
      </div>
    </div>
  );
}
