import type { MouseEvent } from "react";

const EVENT = "enzo:demo";

/* Ouvre une démo dans le portfolio ; le lien reste un vrai lien (nouvel onglet, sans JavaScript) */
export function openDemo(e: MouseEvent, slug: string) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  window.dispatchEvent(new CustomEvent<string>(EVENT, { detail: slug }));
}

export function onOpenDemo(cb: (slug: string) => void) {
  const h = (e: Event) => cb((e as CustomEvent<string>).detail);
  window.addEventListener(EVENT, h);
  return () => window.removeEventListener(EVENT, h);
}
