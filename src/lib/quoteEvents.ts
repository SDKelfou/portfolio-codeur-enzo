export interface QuotePreset {
  offer?: number;
  care?: boolean;
}

const EVENT = "enzo:quote-preset";
let pending: QuotePreset | null = null;

export function presetQuote(preset: QuotePreset) {
  pending = { ...pending, ...preset };
  window.dispatchEvent(new CustomEvent<QuotePreset>(EVENT, { detail: preset }));
  const el = document.getElementById("contact");
  if (el) import("./motion").then((m) => m.scrollToEl(el, true));
}

export function onQuotePreset(cb: (p: QuotePreset) => void) {
  if (pending) {
    cb(pending);
    pending = null;
  }
  const handler = (e: Event) => {
    pending = null;
    cb((e as CustomEvent<QuotePreset>).detail);
  };
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}
