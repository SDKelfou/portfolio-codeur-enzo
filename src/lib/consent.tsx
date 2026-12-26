import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

const STORAGE_KEY = "enzo-dev-consent";
const VERSION = 2;
const MAX_AGE_MS = 1000 * 60 * 60 * 24 * 182;

export interface Consent {
  analytics: boolean;
  date: number;
  /* ce qui a été accepté : la version 2 décrit la mesure de lecture */
  v?: number;
}

interface ConsentApi {
  consent: Consent | null;
  bannerOpen: boolean;
  save: (analytics: boolean) => void;
  openBanner: () => void;
}

const ConsentCtx = createContext<ConsentApi | null>(null);

function readConsent(): Consent | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Consent;
    if (typeof parsed.analytics !== "boolean" || Date.now() - parsed.date > MAX_AGE_MS) return null;
    /* un ancien accord ne vaut pas pour une nouvelle mesure ; un refus reste un refus */
    if (parsed.analytics && parsed.v !== VERSION) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function ConsentProvider({ children }: { children: ReactNode }) {

  const [consent, setConsent] = useState<Consent | null>(null);
  const [bannerOpen, setBannerOpen] = useState(false);

  useEffect(() => {
    const stored = readConsent();
    setConsent(stored);
    if (!stored) {
      const t = window.setTimeout(() => setBannerOpen(true), 700);
      return () => window.clearTimeout(t);
    }
  }, []);

  const save = useCallback((analytics: boolean) => {
    const next = { analytics, date: Date.now(), v: VERSION };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
    }
    setConsent(next);
    setBannerOpen(false);
  }, []);

  const openBanner = useCallback(() => setBannerOpen(true), []);

  const value = useMemo(() => ({ consent, bannerOpen, save, openBanner }), [consent, bannerOpen, save, openBanner]);
  return <ConsentCtx.Provider value={value}>{children}</ConsentCtx.Provider>;
}

export function useConsent() {
  const ctx = useContext(ConsentCtx);
  if (!ctx) throw new Error("useConsent must be used within ConsentProvider");
  return ctx;
}
