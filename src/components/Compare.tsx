import { useRef } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { ArrowLeft, ArrowRight } from "@getpapillon/papicons";
import { useI18n } from "../i18n";

const line = { fill: "none", stroke: "currentColor", strokeWidth: 4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function SketchWide({ k }: { k: string[] }) {
  return (
    <svg viewBox="0 0 1280 800" className="sketch sketch-wide" aria-hidden="true">
      <g {...line}>
        <path d="M66 116c70-8 150 6 236-3" />
        <path d="M1002 131c176-9 318 128 312 311-6 180-140 318-318 312-170-6-312-140-306-316 6-168 142-300 322-309" />
        <path d="M790 610l128-150 84 92 74-70 134 140M890 330c4-34 58-36 60 2 2 36-58 36-60-2z" />
        <path d="M66 480c140-7 290 5 438-3M66 540c150 5 300-7 436 1M66 600c120-6 330 6 438-2" />
        <path d="M84 644c120-9 206-8 262-2 26 5 27 62 0 66-80 8-200 7-262 1-26-4-27-60 0-65z" />
      </g>
      <g className="sketch-t">
        <text x="66" y="96" fontSize="64">{k[0]}</text>
        <text x="62" y="282" fontSize="100">{k[1]}</text>
        <text x="62" y="386" fontSize="100">{k[2]}</text>
        <text x="66" y="462" fontSize="44">{k[3]}</text>
        <text x="1000" y="250" fontSize="58" textAnchor="middle">{k[4]}</text>
        <text x="215" y="692" fontSize="50" textAnchor="middle">{k[5]}</text>
      </g>
    </svg>
  );
}

function SketchTall({ k }: { k: string[] }) {
  return (
    <svg viewBox="0 0 390 500" className="sketch sketch-tall" aria-hidden="true">
      <g {...line} strokeWidth={2.5}>
        <path d="M20 92c50-5 96 3 156-2" />
        <path d="M400 112c-120-8-250-6-300 14-60 34-56 118-6 152 50 26 200 20 306 18" />
        <path d="M130 262l58-70 42 44 36-34 62 60M176 168c2-18 30-18 30 0s-30 18-30 0z" />
        <path d="M22 344c110-4 230 4 346-2M22 372c120 4 220-4 340 1" />
        <path d="M188 440c70-5 140-4 178 0 16 4 16 46 0 49-56 5-130 4-178 0-16-4-16-45 0-49z" />
      </g>
      <g className="sketch-t">
        <text x="20" y="80" fontSize="36">{k[0]}</text>
        <text x="236" y="150" fontSize="27" textAnchor="middle">{k[4]}</text>
        <text x="22" y="332" fontSize="26">{k[3]}</text>
        <text x="20" y="418" fontSize="40">{k[1]}</text>
        <text x="277" y="474" fontSize="30" textAnchor="middle">{k[5]}</text>
      </g>
    </svg>
  );
}

export default function Compare() {
  const { t } = useI18n();
  const s = t.simple;
  const ref = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLButtonElement>(null);
  const grab = useRef<{ x: number; y: number; on: boolean } | null>(null);

  const set = (v: number) => {
    const c = Math.round(Math.min(96, Math.max(4, v)));
    ref.current?.style.setProperty("--c", `${c}%`);
    ref.current?.setAttribute("data-touched", "");
    knob.current?.setAttribute("aria-valuenow", String(c));
  };
  const at = (x: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (r) set(((x - r.left) / r.width) * 100);
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    grab.current = { x: e.clientX, y: e.clientY, on: e.pointerType === "mouse" };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (e.pointerType === "mouse") at(e.clientX);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const g = grab.current;
    if (!g) return;
    if (!g.on && Math.abs(e.clientX - g.x) > 4) g.on = true;
    if (g.on) at(e.clientX);
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (grab.current && !grab.current.on && e.type === "pointerup") at(e.clientX);
    grab.current = null;
  };
  const key = (e: KeyboardEvent) => {
    const now = Number(knob.current?.getAttribute("aria-valuenow") ?? 42);
    const next = { ArrowLeft: now - 6, ArrowDown: now - 6, ArrowRight: now + 6, ArrowUp: now + 6, Home: 4, End: 96 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    set(next);
  };

  return (
    <div ref={ref} className="cmp" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <picture>
        <source media="(max-width: 1023px)" srcSet="/projets/accueil-court.webp" width={780} height={1000} />
        <img className="cmp-site" src="/projets/accueil-large.webp" alt={`Café Mistral, ${t.work.example}`} width={1600} height={1000} fetchPriority="high" draggable={false} />
      </picture>
      <div className="cmp-note">
        <SketchWide k={s.sk} />
        <SketchTall k={s.sk} />
      </div>
      <span className="cmp-tag cmp-tag-a">{s.before}</span>
      <span className="cmp-tag cmp-tag-b">{s.after}</span>
      <div className="cmp-bar">
        <button ref={knob} type="button" role="slider" className="cmp-knob" aria-label={`${s.before} / ${s.after}`} aria-valuemin={4} aria-valuemax={96} aria-valuenow={42} onKeyDown={key}>
          <ArrowLeft size={20} aria-hidden="true" />
          <ArrowRight size={20} aria-hidden="true" />
        </button>
        <span className="cmp-hint" aria-hidden="true">
          {s.drag}
        </span>
      </div>
    </div>
  );
}
