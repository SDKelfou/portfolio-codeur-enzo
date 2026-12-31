import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { ArrowRight, Check, ChevronDown } from "@getpapillon/papicons";
import ThemeSwitch from "../components/ThemeSwitch";
import { OWNER_NAME } from "../lib/site";
import { Count, Tank } from "./Charts";
import Cheer from "./Cheer";
import type { Visits } from "./Cheer";
import type { Numbers } from "./Stats";
import { euro } from "../lib/pay";

type Act = (x: Record<string, unknown>) => Promise<boolean>;
export function Goal({ total, trial, goal, act, busy }: { total: number; trial: boolean; goal: number; act: Act; busy: boolean }) {
  const [edit, setEdit] = useState(false);
  const part = goal ? Math.min(1, total / goal) : 0;
  return (
      <div className="hq-month">
        <p>
          {trial ? "Encaissés ce mois, en essai" : "Encaissés ce mois"}
          {goal > 0 && `, sur ${euro(goal)}`}
        </p>
        {goal > 0 && (
          <Tank part={part}>
            <progress className="sr-only" max={1} value={part} aria-label="Objectif du mois" />
            <b className="tnum"><Count n={Math.round(part * 100)} show={(n) => `${n}\u00a0%`} /></b>
          </Tank>
        )}
        {goal > 0 && <p>{part === 1 ? "Objectif atteint." : `Encore ${euro(goal - total)} pour votre objectif.`}</p>}
        {edit ? (
          <form method="post"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await act({ do: "site", goal: Math.round(Number(new FormData(e.currentTarget).get("goal"))) })) setEdit(false);
            }}
          >
            <label>
              Objectif du mois (€)
              <input name="goal" type="number" inputMode="numeric" min={0} max={1000000} required defaultValue={goal || ""} autoFocus />
            </label>
            <button type="submit" className="btn btn-acid" disabled={busy}>
              Garder
            </button>
          </form>
        ) : (
          <button type="button" className="hq-edit" onClick={() => setEdit(true)}>
            {goal ? "Changer l'objectif" : "Fixer un objectif du mois"}
          </button>
        )}
      </div>
  );
}
export function Steps({ asks, clients, online }: { asks: number; clients: number; online: number }) {
  const steps: [string, boolean][] = [
    ["Première demande", asks > 0],
    ["Premier client", clients > 0],
    ["Premier site en ligne", online > 0],
    ["5 clients", clients >= 5],
    ["10 clients", clients >= 10],
    ["25 clients", clients >= 25],
  ];
  const goalNext = steps.find(([, ok]) => !ok)?.[0];
  const got = steps.filter(([, ok]) => ok);
  return (
      <ul className="hq-steps" aria-label="Paliers">
        {got.slice(-3).map(([x]) => (
          <li key={x}>
            <Check size={16} aria-hidden="true" />
            {x}
          </li>
        ))}
        {goalNext && <li data-next>Prochain palier : {goalNext.toLowerCase()}</li>}
      </ul>
  );
}

/* L'accueil de la gestion : où en est le mois, et le prochain palier. Seulement de vrais chiffres. */
export default function Today({ jobs, day, next, go, badge, total, trial, goal, asks, clients, online, visits, stats, act, busy, widgets }: { widgets: ReactNode; jobs: number; day: ReactNode; next?: { name: string; title: string; n: number; total: number }; go: () => void; badge: boolean; total: number; trial: boolean; goal: number; asks: number; clients: number; online: number; visits: Visits; stats: () => Promise<Numbers>; act: (x: Record<string, unknown>) => Promise<boolean>; busy: boolean }) {
  /* le nombre de choses à faire, sur l'icône de l'application quand l'appareil le permet */
  useEffect(() => {
    if (!badge) return;
    const nav = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
    (jobs ? nav.setAppBadge?.(jobs) : nav.clearAppBadge?.())?.catch(() => {});
  }, [badge, jobs]);
  const [bar, setBar] = useState(-1);
  const top = Math.max(1, ...visits.week.map((v) => v.n));
  const seen = visits.week[bar];
  const n = seen ? seen.n : visits.week.reduce((a, v) => a + v.n, 0);
  const name = (d: string, weekday: "long" | "narrow") => (d ? new Date(`${d}T12:00:00`).toLocaleDateString("fr-FR", { weekday }) : "");
  const hour = new Date().getHours();
  return (
    <header className="hq">
      <ThemeSwitch className="hq-theme" />
      <h1>{hour >= 18 || hour < 5 ? "Bonsoir" : "Bonjour"} {OWNER_NAME}</h1>
      {next ? (
        <button type="button" className="hq-next" onClick={go}>
          <small>{next.name}</small>
          <b>{next.title}</b>
          <ArrowRight size={26} aria-hidden="true" />
        </button>
      ) : (
        <p>Aucun client ne vous attend.</p>
      )}
      {day}
      {widgets}
      <details className="hq-more" open>
        <summary>
          Mon mois en détail
          <ChevronDown size={22} aria-hidden="true" />
        </summary>
      <div className="hq-two">
      <Goal total={total} trial={trial} goal={goal} act={act} busy={busy} />
      <div className="hq-visits">
        <p aria-live="polite">
          <b className="hq-sum tnum">{n}</b> visite{n > 1 ? "s" : ""} {!seen ? "en 7 jours" : bar === 6 ? "aujourd'hui" : name(seen.day, "long")}
        </p>
        <div className="hq-bars" role="group" aria-label="Visites des sept derniers jours">
          {visits.week.map((v, i) => (
            <button key={v.day} type="button" aria-pressed={i === bar} aria-label={`${name(v.day, "long")} : ${v.n}`} onClick={() => setBar(i === bar ? -1 : i)} onPointerEnter={(e) => e.pointerType === "mouse" && setBar(i)}>
              <i style={{ height: `${(v.n / top) * 100}%` }} />
              <span aria-hidden="true">{name(v.day, "narrow")}</span>
            </button>
          ))}
        </div>
        {trial && <p>Sur le site d'essai.</p>}
        <Cheer visits={visits} stats={stats} />
      </div>
      </div>
      <Steps asks={asks} clients={clients} online={online} />
      </details>
    </header>
  );
}
