import { useEffect, useState } from "react";
import { Menu, Cross, ArrowRight } from "@getpapillon/papicons";
import { useLocation } from "wouter";
import { useI18n } from "../i18n";
import TLink from "./TLink";
import ThemeSwitch from "./ThemeSwitch";
import { lockScroll } from "../lib/motion";
import LangSwitcher from "./LangSwitcher";

export function Mark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="mark">
      <rect x="2" y="2" width="20" height="20" rx="3" fill="var(--acid)" />
      <path d="M7 7.5h10M7 12h7M7 16.5h10" stroke="#0e0e10" strokeWidth="2.2" strokeLinecap="square" />
    </svg>
  );
}

export default function Nav() {
  const { t } = useI18n();
  const [location] = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.body.style.overflow = "hidden";
    lockScroll(true);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      lockScroll(false);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => setOpen(false), [location]);

  const links = [
    { href: "/projets", label: t.nav.work },
    { href: "/tarifs", label: t.nav.pricing },
    { href: "/contact", label: t.nav.contact },
  ];

  return (
    <>
      <header className="site-header" data-scrolled={scrolled} data-open={open}>
        <nav className="wrap nav-row" aria-label={t.nav.menu}>
          <TLink href="/" aria-label={t.nav.homeLabel} className="brand">
            <Mark />
            <span>enzo.dev</span>
          </TLink>

          <ul className="nav-links hidden md:flex">
            {links.map((l) => (
              <li key={l.href}>
                <TLink
                  href={l.href}
                  className="link"
                  aria-current={l.href === location ? "page" : undefined}
                >
                  {l.label}
                </TLink>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <LangSwitcher />
            </div>
            <div className="hidden sm:block">
              <ThemeSwitch />
            </div>
            <TLink href="/contact#contact" className="btn btn-acid btn-sm hidden md:inline-flex">
              {t.nav.cta}
            </TLink>
            <button
              type="button"
              className="menu-btn md:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <Cross size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
              <span aria-hidden="true">{t.nav.menu}</span>
            </button>
          </div>
        </nav>
      </header>

      {open && (
        <div id="mobile-menu" className="mobile-panel md:hidden" role="dialog" aria-modal="true" aria-label={t.nav.menu}>
          <ul className="flex flex-col gap-2">
            {[{ href: "/", label: t.nav.home }, ...links].map((l, i) => (
              <li key={l.href}>
                <TLink href={l.href} className="big" style={{ ["--i" as string]: i }} onClick={() => setOpen(false)}>
                  {l.label}
                </TLink>
              </li>
            ))}
          </ul>
          <div className="mt-auto flex flex-wrap items-center gap-3 pt-8">
            <TLink href="/contact#contact" className="btn btn-acid flex-1" onClick={() => setOpen(false)}>
              {t.nav.cta}
              <ArrowRight size={18} aria-hidden="true" />
            </TLink>
            <ThemeSwitch />
            <LangSwitcher up onPick={() => setOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
