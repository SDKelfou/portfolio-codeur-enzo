import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Un nombre qui monte jusqu'à sa valeur. Les lecteurs d'écran ne lisent que la valeur finale. */
export function Count({ n, show = (x) => String(x) }: { n: number; show?: (n: number) => string }) {
  const [at, setAt] = useState(n);
  const from = useRef(0);
  useEffect(() => {
    const start = from.current;
    from.current = n;
    if (calm() || start === n) return setAt(n);
    let id = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0) / 650));
      setAt(p === 1 ? n : Math.round(start + (n - start) * (1 - (1 - p) ** 4)));
      if (p < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [n]);
  return (
    <>
      <span aria-hidden="true">{show(at)}</span>
      <span className="sr-only">{show(n)}</span>
    </>
  );
}

/* Le graphique se dessine quand il arrive sous les yeux. */
export function Seen({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver((l) => l.some((e) => e.isIntersecting) && (setOn(true), o.disconnect()), { threshold: 0.2 });
    o.observe(ref.current!);
    return () => o.disconnect();
  }, []);
  return (
    <div ref={ref} className={`ch ${className ?? ""}`} data-seen={on || undefined}>
      {children}
    </div>
  );
}

/* Courbe souple qui ne dépasse jamais les vraies valeurs. */
function path(l: number[], max: number, low = 96, high = 6) {
  const p = l.map((n, i) => [((i + 0.5) / l.length) * 100, low - (n / max) * (low - high)]);
  return p.map(([x, y], i) => (i ? `C${(p[i - 1][0] + x) / 2},${p[i - 1][1]} ${(p[i - 1][0] + x) / 2},${y} ${x},${y}` : `M${x},${y}`)).join("");
}
export function Spark({ list }: { list: number[] }) {
  if (list.length < 2 || !list.some(Boolean)) return null;
  const d = path(list, Math.max(...list), 92, 10);
  return (
    <svg className="ch-spark" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path d={`${d}V100H${50 / list.length}Z`} />
      <path d={d} />
    </svg>
  );
}

export interface Point {
  name: string;
  n: number;
  was?: number;
}
/* Deux périodes sur le même axe : pleine, celle-ci ; pointillée, celle d'avant. */
export function Area({ list, on, pick, label }: { list: Point[]; on: number; pick: (i: number) => void; label: string }) {
  const was = list.some((p) => p.was) ? list.map((p) => p.was ?? 0) : null;
  const max = Math.max(1, ...list.map((p) => p.n), ...(was ?? []));
  const d = path(list.map((p) => p.n), max);
  return (
    <div className="ch-area">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path className="ch-fill" d={`${d}V100H${50 / list.length}Z`} />
        {was && <path className="ch-was" d={path(was, max)} />}
        <path className="ch-line" d={d} />
      </svg>
      <div className="sx-bars" role="group" aria-label={label} onPointerLeave={(e) => e.pointerType === "mouse" && pick(-1)}>
        {list.map((p, i) => (
          <button key={p.name} type="button" aria-pressed={i === on} aria-label={`${p.name} : ${p.n}`} onClick={(e) => pick(i === on && (e.nativeEvent as PointerEvent).pointerType !== "mouse" ? -1 : i)} onPointerEnter={(e) => e.pointerType === "mouse" && pick(i)}>
            <i style={{ bottom: `${100 - (96 - (p.n / max) * 90)}%` }} />
          </button>
        ))}
      </div>
    </div>
  );
}

/* Jaune, blanc, gris : clair et foncé alternent, les parts voisines restent distinctes sans la couleur. */
const INKS = ["#fff010", "#8f8f96", "#f4f3ee", "#66666e", "#c2a800"];
export interface Slice {
  k: string;
  name: string;
  n: number;
}
export function Donut({ title, list, unit, top }: { title: string; list: Slice[]; unit: string; top?: boolean }) {
  const [on, setOn] = useState(0);
  /* cinq parts au plus : au-delà, on ne lit plus rien */
  const few = list.length > 5 ? [...list.slice(0, 4), { k: "autres", name: "Autres", n: list.slice(4).reduce((n, x) => n + x.n, 0) }] : list;
  const all = few.reduce((n, x) => n + x.n, 0);
  if (!all) return null;
  const share = (n: number) => (n / all) * 100;
  const H = top ? "h2" : "h3";
  const now = few[Math.min(on, few.length - 1)];
  return (
    <Seen className="ch-pie">
      <H>{title}</H>
      <div>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          {few.map((x, i) => {
            const before = few.slice(0, i).reduce((n, y) => n + share(y.n), 0);
            const size = Math.max(0.6, share(x.n) - (few.length > 1 ? 1.2 : 0));
            return <circle key={x.k} cx="60" cy="60" r="46" pathLength={100} stroke={INKS[i]} data-on={x === now || undefined} style={{ "--v": size, "--from": -before, "--d": `${i * 90}ms` } as React.CSSProperties} onClick={() => setOn(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)} />;
          })}
        </svg>
        <p className="tnum" key={now.k} aria-hidden="true">
          <b>{Math.round(share(now.n))}{"\u00a0"}%</b>
        </p>
      </div>
      <ul>
        {few.map((x, i) => (
          <li key={x.k}>
            <button type="button" aria-pressed={x === now} onClick={() => setOn(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)}>
              <i style={{ background: INKS[i] }} aria-hidden="true" />
              <span>{x.name}</span>
              <b className="tnum">
                {Math.round(share(x.n))}{"\u00a0"}%<span className="sr-only">, {x.n} {unit}</span>
              </b>
            </button>
          </li>
        ))}
      </ul>
    </Seen>
  );
}

/* De plus en plus étroit : là où ça se resserre, on perd du monde. */
export function Funnel({ list }: { list: Slice[] }) {
  const max = Math.max(1, list[0]?.n ?? 1);
  return (
    <Seen>
      <ol className="ch-funnel">
        {list.map((x, i) => (
          <li key={x.k} style={{ "--d": `${i * 110}ms` } as React.CSSProperties}>
            <i aria-hidden="true" style={{ width: `${Math.max(2, (x.n / max) * 100)}%` }} />
            <span>{x.name}</span>
            <b className="tnum">
              <Count n={x.n} />
            </b>
          </li>
        ))}
      </ol>
    </Seen>
  );
}

const DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
/* Sept jours, huit tranches de trois heures : plus c'est jaune, plus il y a de monde. */
export function Heat({ grid }: { grid: number[][] }) {
  const cells = grid.map((day) => Array.from({ length: 8 }, (_, i) => day.slice(i * 3, i * 3 + 3).reduce((a, b) => a + b, 0)));
  const max = Math.max(1, ...cells.flat());
  const d0 = cells.findIndex((r) => r.includes(max));
  const [on, setOn] = useState<[number, number] | null>(null);
  const [d, h] = on ?? [Math.max(0, d0), Math.max(0, cells[d0]?.indexOf(max) ?? 0)];
  const n = cells[d][h];
  return (
    <Seen>
      <p className="ch-read" aria-live="polite">
        <b>{on ? `${DAYS[d][0].toUpperCase()}${DAYS[d].slice(1)}` : `Surtout le ${DAYS[d]}`}</b>, de {h * 3} h à {h * 3 + 3} h : {n} visite{n > 1 ? "s" : ""}
      </p>
      <div className="ch-heat" role="group" aria-label="Visites par jour et par heure">
        {cells.map((row, i) => (
          <div key={i}>
            <span aria-hidden="true">{DAYS[i].slice(0, 3)}</span>
            {row.map((x, j) => (
              <button key={j} type="button" aria-pressed={i === d && j === h} aria-label={`${DAYS[i]}, ${j * 3} h à ${j * 3 + 3} h : ${x}`} onClick={() => setOn([i, j])} onPointerEnter={(e) => e.pointerType === "mouse" && setOn([i, j])}>
                <i style={{ opacity: x ? 0.2 + (x / max) * 0.8 : 0.07, "--d": `${(i + j) * 22}ms` } as React.CSSProperties} />
              </button>
            ))}
          </div>
        ))}
        <div aria-hidden="true">
          <span />
          {["0 h", "3 h", "6 h", "9 h", "12 h", "15 h", "18 h", "21 h"].map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
      </div>
    </Seen>
  );
}

/* Barres simples, une valeur à la fois : on touche un mois pour le lire. */
export function Columns({ list, show, label }: { list: Point[]; show: (n: number) => string; label: string }) {
  const [on, setOn] = useState(list.length - 1);
  const max = Math.max(1, ...list.map((x) => x.n));
  return (
    <Seen>
      <p className="ch-read" aria-live="polite">
        <b>{show(list[on].n)}</b> en {list[on].name}
      </p>
      <div className="ch-cols" role="group" aria-label={label}>
        {list.map((x, i) => (
          <button key={x.name} type="button" aria-pressed={i === on} aria-label={`${x.name} : ${show(x.n)}`} onClick={() => setOn(i)} onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)}>
            <i style={{ height: `${(x.n / max) * 100}%`, "--d": `${i * 30}ms` } as React.CSSProperties} />
            <span aria-hidden="true">{x.name[0].toUpperCase()}</span>
          </button>
        ))}
      </div>
    </Seen>
  );
}

/* Le mois se remplit comme un réservoir. */
export function Tank({ part, children }: { part: number; children: ReactNode }) {
  return (
    <Seen className="ch-tank">
      <div aria-hidden="true" style={{ "--p": Math.max(0.02, Math.min(1, part)) } as React.CSSProperties}>
        <svg viewBox="0 0 200 12" preserveAspectRatio="none">
          <path d="M0 6Q12.5 0 25 6T50 6T75 6T100 6T125 6T150 6T175 6T200 6V12H0Z" />
        </svg>
      </div>
      {children}
    </Seen>
  );
}
