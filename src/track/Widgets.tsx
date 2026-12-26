import { useEffect, useState } from "react";
import { Check } from "@getpapillon/papicons";
import type { Numbers } from "./Stats";

export interface Widget {
  k: string;
  name: string;
  /* absent : lu dans les chiffres des sept derniers jours */
  value?: string;
  from?: (s: Numbers) => string;
  to: () => void;
}
const KEPT = "enzo-dev-widgets";
const FIRST = ["mois", "visites"];
const MAX = 4;

/* L'accueil montre deux à quatre chiffres, ceux que l'on choisit. */
export default function Widgets({ all, stats }: { all: Widget[]; stats: () => Promise<Numbers> }) {
  const [on, setOn] = useState<string[]>(() => {
    try {
      const l = (JSON.parse(localStorage.getItem(KEPT) ?? "") as string[]).filter((k) => all.some((w) => w.k === k));
      if (l.length) return l;
    } catch {
      /* rien de choisi */
    }
    return FIRST;
  });
  const [s, setS] = useState<Numbers | null>(null);
  const need = all.some((w) => w.from && on.includes(w.k));
  useEffect(() => {
    let live = true;
    if (need) stats().then((x) => live && setS(x), () => {});
    return () => {
      live = false;
    };
  }, [need, stats]);
  const pick = (k: string) => {
    const l = on.includes(k) ? on.filter((x) => x !== k) : [...on, k];
    if (!l.length || l.length > MAX) return;
    setOn(l);
    try {
      localStorage.setItem(KEPT, JSON.stringify(l));
    } catch {
      /* choix gardé jusqu'à la fermeture */
    }
  };
  return (
    <div className="wg">
      <ul>
        {on.map((k) => {
          const w = all.find((x) => x.k === k)!;
          return (
            <li key={k}>
              <button type="button" onClick={w.to}>
                <b className="tnum">{w.value ?? (s ? w.from!(s) : "…")}</b>
                <span>{w.name}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <details>
        <summary>Choisir mes widgets</summary>
        <div role="group" aria-label="Widgets, quatre au plus">
          {all.map((w) => (
            <button key={w.k} type="button" aria-pressed={on.includes(w.k)} disabled={!on.includes(w.k) && on.length >= MAX} onClick={() => pick(w.k)}>
              <i aria-hidden="true">{on.includes(w.k) && <Check size={16} />}</i>
              {w.name}
            </button>
          ))}
        </div>
        <p>Quatre au plus.</p>
      </details>
    </div>
  );
}
