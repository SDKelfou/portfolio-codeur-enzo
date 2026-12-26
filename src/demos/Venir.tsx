import { useEffect, useRef, useState } from "react";
import { useI18n } from "../i18n";
import { plan } from "./plan";
import type { Couleurs, Trajet } from "./plan";

const DEPARTS: [string, number, number][] = [
  ["Gare Matabiau", 2560, 800],
  ["Capitole", 1876, 1527],
  ["Saint-Cyprien", 937, 2226],
];

export default function Venir({ nom, teinte }: { nom: string; teinte: Couleurs }) {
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
    plan(el, window.matchMedia("(prefers-reduced-motion: reduce)").matches, teinte, (x) => {
      setTrajet(x);
      setChoix(DEPARTS.findIndex((d) => Math.hypot(d[1] - x.x, d[2] - x.y) < 60));
    })
      .then((p) => {
        if (!vivant) return p.fin();
        moteur.current = p;
        p.ouvrir(DEPARTS[0][1], DEPARTS[0][2]);
      })
      .catch(() => vivant && setPanne(true));
    return () => {
      vivant = false;
      moteur.current?.fin();
      moteur.current = null;
    };
  }, [teinte]);

  return (
    <div className="map">
      <div className="map-view" ref={hote}>
        <span data-pin="commerce" className="pin pin-shop" aria-hidden="true">
          <b>{nom}</b>
        </span>
        <span data-pin="depart" className="pin pin-from" role="slider" tabIndex={0} aria-label={m.move} aria-valuenow={Math.round(trajet?.metres ?? 0)} aria-valuemin={0} aria-valuemax={4000} aria-valuetext={trajet ? `${trajet.rue}, ${Math.round(trajet.metres)} m` : ""} />
        {panne && <p className="map-off">{m.off}</p>}
        <a className="map-src" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">
          © OpenStreetMap, Overture Maps
        </a>
      </div>
      <div className="map-info">
        <p className="map-time">
          <b className="tnum">{trajet ? Math.max(1, Math.round(trajet.metres / 75)) : "–"} min</b>
          <span>
            {m.walk}
            {trajet?.rue ? `, ${trajet.rue}` : ""}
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
