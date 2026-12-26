import { useEffect, useRef, useState } from "react";
import { Globe } from "@getpapillon/papicons";
import { useLocation } from "wouter";
import { LANGS, localizedPath, useI18n } from "../i18n";

export default function LangSwitcher() {
  const { lang, t } = useI18n();
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`${lang.toUpperCase()}, ${t.nav.language}`}
        className="lang-btn"
      >
        <Globe size={16} aria-hidden="true" />
        {lang}
      </button>
      {open && (
        <ul
          className="lang-list"
        >
          {LANGS.map((l) => (
            <li key={l.code}>
              <a
                href={localizedPath(l.code, location)}
                hrefLang={l.code}
                lang={l.code}
                aria-current={l.code === lang ? "true" : undefined}
                onClick={() => setOpen(false)}
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
