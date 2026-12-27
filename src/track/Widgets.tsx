import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { Check } from "@getpapillon/papicons";
import { Count, Spark } from "./Charts";
import type { Numbers } from "./Stats";

export interface Widget {
  k: string;
  name: string;
  /* absent : lu dans les chiffres des sept derniers jours */
  n?: number;
  from?: (s: Numbers) => number | null;
  show?: (n: number) => string;
  list?: number[];
  list7?: (s: Numbers) => number[];
  to: () => void;
}
const KEPT = "enzo-dev-widgets";
const FIRST = ["mois", "visites", "demandes", "temps", "lu", "maintenant"];
const MAX = 8;

/* L'accueil montre jusqu'à huit chiffres, ceux que l'on choisit. */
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
    const load = () => need && document.visibilityState === "visible" && void stats().then((x) => live && setS(x), () => {});
    load();
    /* accueil ouvert ou retrouvé : les chiffres restent ceux du moment */
    const id = window.setInterval(load, 60000);
    document.addEventListener("visibilitychange", load);
    return () => {
      live = false;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", load);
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
        {on.map((k, i) => {
          const w = all.find((x) => x.k === k)!;
          const n = w.n ?? (s ? w.from!(s) : undefined);
          const list = w.list ?? (s && w.list7?.(s));
          return (
            <li key={k} style={{ "--d": `${i * 45}ms` } as CSSProperties}>
              <button type="button" onClick={w.to}>
                <b className="tnum">{n === undefined ? "…" : n === null ? "–" : <Count n={n} show={w.show} />}</b>
                <span>{w.name}</span>
                {list && <Spark list={list} />}
              </button>
            </li>
          );
        })}
      </ul>
      <details>
        <summary>Choisir mes widgets</summary>
        <div role="group" aria-label="Widgets, huit au plus">
          {all.map((w) => (
            <button key={w.k} type="button" aria-pressed={on.includes(w.k)} disabled={!on.includes(w.k) && on.length >= MAX} onClick={() => pick(w.k)}>
              <i aria-hidden="true">{on.includes(w.k) && <Check size={16} />}</i>
              {w.name}
            </button>
          ))}
        </div>
        <p>Huit au plus.</p>
      </details>
    </div>
  );
}
