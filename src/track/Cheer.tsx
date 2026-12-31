import { useEffect, useState } from "react";
import type { Numbers } from "./Stats";

export interface Visits {
  week: { day: string; n: number }[];
  month: number;
  total: number;
  since: string | null;
  best: { day: string; n: number } | null;
}
const GOALS = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
const LOOKED: [string, string][] = [
  ["projets", "vos réalisations"],
  ["tarifs", "vos tarifs"],
  ["configurateur", "la demande de site"],
];
const long = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

export default function Cheer({ visits, stats }: { visits: Visits; stats: () => Promise<Numbers> }) {
  const [s, setS] = useState<Numbers | null>(null);
  useEffect(() => {
    let live = true;
    void stats().then((x) => live && setS(x), () => {});
    return () => {
      live = false;
    };
  }, [stats]);
  const { total, best, since } = visits;
  const goal = GOALS.find((g) => g > total);
  const looked = LOOKED.map(([k, name]) => ({ name, n: s?.acts.find((a) => a.k === k)?.n ?? 0 })).filter((x) => x.n);
  if (!total) return null;
  return (
    <div className="cheer">
      {goal && (
        <>
          <p>
            <b>
              Encore {goal - total} visite{goal - total > 1 ? "s" : ""} avant la {goal.toLocaleString("fr-FR")}<sup>e</sup>
            </b>
          </p>
          <progress max={goal} value={total} aria-label={`${total} visites sur ${goal}`} />
        </>
      )}
      <ul>
        {since && (
          <li>
            {total.toLocaleString("fr-FR")} visite{total > 1 ? "s" : ""} depuis le {new Date(`${since}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}
          </li>
        )}
        {best && best.n > 1 && (
          <li>
            Votre record : {best.n} visites, {long(best.day)}
          </li>
        )}
        {looked.length > 0 && <li>Ouverts en 7 jours : {looked.map((x) => `${x.name} ${x.n} fois`).join(", ")}</li>}
        {s && s.asks > 0 && (
          <li>
            {s.asks} demande{s.asks > 1 ? "s" : ""} de site en 7 jours
          </li>
        )}
      </ul>
    </div>
  );
}
