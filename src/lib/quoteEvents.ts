export interface QuotePreset {
  offer?: number;
  care?: boolean;
  trade?: number;
  like?: string;
}

const EVENT = "enzo:quote-preset";
let pending: QuotePreset | null = null;

export function presetQuote(preset: QuotePreset) {
  pending = { ...pending, ...preset };
  window.dispatchEvent(new CustomEvent<QuotePreset>(EVENT, { detail: preset }));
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
