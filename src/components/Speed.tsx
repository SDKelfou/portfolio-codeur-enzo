import { useEffect, useState } from "react";
import { useI18n } from "../i18n";

const SLOW = 1950;

export default function Speed() {
  const { t, lang } = useI18n();
  const s = t.desk.speed;
  const [seen, setSeen] = useState(0);
  useEffect(() => {
    if (!window.matchMedia("(min-width: 1024px)").matches) return;
    let tries = 0;
    const read = () => {
      if (++tries === 4) window.clearInterval(id);
      const ms = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0;
      const [page] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
      if (!ms || ms > SLOW || !page?.loadEventEnd) return;
      window.clearInterval(id);
      setSeen(ms);
    };
    const id = window.setInterval(read, 1500);
    return () => window.clearInterval(id);
  }, []);
  if (!seen) return null;
  const n = Math.max(0.1, seen / 1000).toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return (
    <section id="vitesse" className="tone-base sec sec-first on-desk" aria-labelledby="vitesse-heading">
      <div className="wrap speed">
        <h2 id="vitesse-heading">
          <span>{s.title}</span>
          <b className="display tnum">{s.time.replace("{x}", n)}</b>
        </h2>
        <p>{s.text}</p>
      </div>
    </section>
  );
}
