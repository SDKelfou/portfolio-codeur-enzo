import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n";
import { plan } from "./plan";
import type { Trajet } from "./plan";

const DEPARTS: [string, number, number][] = [
  ["Gare Matabiau", 2640, 687],
  ["Capitole", 1876, 1527],
  ["Saint-Cyprien", 937, 2226],
  ["Jardin des Plantes", 2522, 2794],
];

export default function Carte() {
  const { t } = useI18n();
  const m = t.tryit.map;
  const hote = useRef<HTMLDivElement>(null);
  const moteur = useRef<Awaited<ReturnType<typeof plan>> | null>(null);
  const [trajet, setTrajet] = useState<Trajet | null>(null);
  const [choix, setChoix] = useState(0);
  const [panne, setPanne] = useState(false);

  useEffect(() => {
    const el = hote.current;
    if (!el) return;
    let vivant = true;
    let io: IntersectionObserver | undefined;
    plan(el, window.matchMedia("(prefers-reduced-motion: reduce)").matches, (x) => {
      setTrajet(x);
      setChoix(DEPARTS.findIndex((d) => Math.hypot(d[1] - x.x, d[2] - x.y) < 60));
    })
      .then((p) => {
        if (!vivant) return p.fin();
        moteur.current = p;
        io = new IntersectionObserver(
          ([e]) => {
            if (!e.isIntersecting) return;
            io?.disconnect();
            p.ouvrir(DEPARTS[0][1], DEPARTS[0][2]);
          },
          { threshold: 0.35 }
        );
        io.observe(el);
      })
      .catch(() => vivant && setPanne(true));
    return () => {
      vivant = false;
      io?.disconnect();
      moteur.current?.fin();
      moteur.current = null;
    };
  }, []);

  return (
    <div className="map">
      <div className="map-view" ref={hote}>
        <span data-pin="commerce" className="pin pin-shop" aria-hidden="true">
          <b>{m.shop}</b>
        </span>
        <span data-pin="depart" className="pin pin-from" role="slider" tabIndex={0} aria-label={m.move} aria-valuenow={Math.round(trajet?.metres ?? 0)} aria-valuemin={0} aria-valuemax={4000} aria-valuetext={trajet ? `${trajet.rue}, ${Math.round(trajet.metres)} m` : ""} />
        {panne && <p className="map-off">{m.off}</p>}
        <a className="map-src" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()}>
          © OpenStreetMap, Overture Maps
        </a>
      </div>
      <div className="map-info">
        <p className="map-time">
          <b className="display tnum">{trajet ? Math.max(1, Math.round(trajet.metres / 75)) : "–"} min</b>
          <span>
            {m.walk}
            {trajet ? `, ${Math.round(trajet.metres / 10) * 10} m` : ""}
            <br />
            {trajet?.rue || "\u00a0"}
          </span>
        </p>
        <div className="map-from" role="group" aria-label={m.from}>
          {DEPARTS.map((d, i) => (
            <button key={d[0]} type="button" aria-pressed={choix === i} onClick={() => moteur.current?.partir(d[1], d[2])}>
              {d[0]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
