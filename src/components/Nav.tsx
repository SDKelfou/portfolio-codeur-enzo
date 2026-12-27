import { useEffect, useState } from "react";
import { Card, Grid, Home, Pen, User } from "@getpapillon/papicons";
import { useLocation } from "wouter";
import { useI18n } from "../i18n";
import TLink from "./TLink";
import ThemeSwitch from "./ThemeSwitch";
import LangSwitcher from "./LangSwitcher";
import { useTracking } from "../lib/pay";

export function Mark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="mark">
      <rect x="2" y="2" width="20" height="20" rx="3" fill="var(--acid)" />
      <path d="M7 7.5h10M7 12h7M7 16.5h10" stroke="#0e0e10" strokeWidth="2.2" strokeLinecap="square" />
    </svg>
  );
}

export default function Nav() {
  const { t, note } = useI18n();
  const [location] = useLocation();
  const tracking = useTracking();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    { href: "/projets", label: t.nav.work, Icon: Grid },
    { href: "/tarifs", label: t.nav.pricing, Icon: Card },
  ];
  const here = (href: string) => (href === location ? "page" : href === "/tarifs" && location.startsWith("/offres/") ? "true" : undefined);

  return (
    <>
      <header className="site-header" data-scrolled={scrolled}>
        <div className="wrap nav-row">
          <TLink href="/" aria-label={t.nav.homeLabel} className="brand">
            <Mark />
            <span>enzo.dev</span>
          </TLink>
          <nav className="nav-links" aria-label={t.nav.menu}>
            {links.map((l) => (
              <TLink key={l.href} href={l.href} aria-current={here(l.href)}>
                {l.label}
              </TLink>
            ))}
          </nav>
          <div className="nav-tools">
            {tracking && (
              <TLink href="/suivi" className="nav-me" aria-current={here("/suivi")}>
                <User size={20} aria-hidden="true" />
                <span>{t.footer.track}</span>
              </TLink>
            )}
            <LangSwitcher />
            <ThemeSwitch />
          </div>
          <TLink href="/configurateur" className="nav-cta" aria-current={here("/configurateur")}>
            {t.nav.cta}
          </TLink>
        </div>
        {note && !["/configurateur", "/paiement", "/suivi", "/fichiers", "/retractation"].includes(location) && (
          <p className="site-note">
            <span className="wrap">{note}</span>
          </p>
        )}
      </header>
      <nav className="tabbar" aria-label={t.nav.menu}>
        {[{ href: "/", label: t.nav.home, Icon: Home }, ...links, { href: "/configurateur", label: t.nav.cta, Icon: Pen }].map(({ href, label, Icon }) => (
          <TLink key={href} href={href} aria-current={here(href)}>
            <Icon size={22} aria-hidden="true" />
            {label}
          </TLink>
        ))}
      </nav>
    </>
  );
}
