/* Une arrivée sur le site : ni rechargement, ni passage d'une page à l'autre, ni la gestion. Rien n'est lu ni gardé sur l'appareil. */
export function countVisit() {
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (nav && nav.type !== "navigate") return;
  if (document.referrer.startsWith(window.location.origin) || window.location.pathname.startsWith("/gestion")) return;
  window.setTimeout(() => void fetch("/api/visit", { method: "POST", keepalive: true }).catch(() => {}), 1500);
}
