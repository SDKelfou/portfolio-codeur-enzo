import { useEffect, useRef, useState } from "react";
import type { PointerEvent as RPointerEvent } from "react";
import { ArrowRight, Check, Lock } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import TLink from "./TLink";

const SITES = [
  { url: "leos-export-consulting.vercel.app", img: "/projets/leos-export-hd.webp" },
  { url: "nexus-multitools.workers.dev", img: "/projets/nexus-hd.webp" },
  { url: "enzo.dev/exemples/cafe-mistral", img: "/projets/cafe-mistral-hd.webp" },
  { url: "enzo.dev/exemples/atelier-lune", img: "/projets/atelier-lune-hd.webp" },
];

const REGIONS: [number, number, number, number][] = [
  [0, 0, 100, 11],
  [0, 11, 53, 40],
  [53, 11, 47, 52],
  [0, 51, 53, 24],
  [0, 63, 100, 37],
];

const STEPS = REGIONS.length + 1;
const STEP_MS = 900;
const HOLD_MS = 2600;
const RESET_MS = 450;

const center = (r: [number, number, number, number]) => [r[0] + r[2] * 0.62, r[1] + r[3] * 0.55] as const;

function Cursor({ x, y, color, label }: { x: number; y: number; color: string; label: string }) {
  return (
    <div className="mock-cursor" style={{ left: `${x}%`, top: `${y}%` }} aria-hidden="true">
      <svg width="20" height="22" viewBox="0 0 20 22">
        <path d="M2 1.5 17.5 11l-7 1.6L7 20Z" fill={color} stroke="#24222d" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
      <span style={{ background: color, color: "#24222d" }}>{label}</span>
    </div>
  );
}

export default function Hero() {
  const { t } = useI18n();
  const h = t.hero;
  const b = t.build;
  const [step, setStep] = useState(0);
  const [site, setSite] = useState(0);
  const [resetting, setResetting] = useState(false);
  const [reduced, setReduced] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const tilt = (e: RPointerEvent<HTMLElement>) => {
    const el = stageRef.current;
    if (!el || e.pointerType !== "mouse" || reduced) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
    const y = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
    el.style.setProperty("--ry", `${(x * 14).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${(-y * 10).toFixed(2)}deg`);
  };
  const untilt = () => {
    stageRef.current?.style.setProperty("--ry", "-6deg");
    stageRef.current?.style.setProperty("--rx", "3deg");
  };

  useEffect(() => {
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(rm);
    if (rm) {
      setStep(STEPS);
      return;
    }
    let s = 0;
    let v = 0;
    let timer = 0;
    let visible = true;
    let paused = false;
    const preload = (i: number) => {
      const img = new Image();
      img.src = SITES[i % SITES.length].img;
    };
    const tick = () => {
      if (!visible || document.hidden) {
        paused = true;
        return;
      }
      if (s < STEPS) {
        s += 1;
        setStep(s);
        if (s === 2) preload(v + 1);
        timer = window.setTimeout(tick, s === STEPS ? HOLD_MS : STEP_MS);
      } else {
        setResetting(true);
        timer = window.setTimeout(() => {
          s = 0;
          v = (v + 1) % SITES.length;
          setSite(v);
          setStep(0);
          setResetting(false);
          timer = window.setTimeout(tick, 450);
        }, RESET_MS);
      }
    };
    const resume = () => {
      if (paused && visible && !document.hidden) {
        paused = false;
        timer = window.setTimeout(tick, 300);
      }
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      resume();
    });
    const el = document.querySelector(".mock");
    if (el) io.observe(el);
    document.addEventListener("visibilitychange", resume);
    timer = window.setTimeout(tick, 500);
    return () => {
      window.clearTimeout(timer);
      io.disconnect();
      document.removeEventListener("visibilitychange", resume);
    };
  }, []);

  const s = SITES[site];
  const live = step >= STEPS && !resetting;
  const activeIndex = !resetting && step >= 1 && step <= REGIONS.length ? step - 1 : -1;
  const target = activeIndex >= 0 ? center(REGIONS[activeIndex]) : live ? ([86, 90] as const) : ([48, 48] as const);
  const other = activeIndex >= 0 ? center(REGIONS[(activeIndex + 2) % REGIONS.length]) : ([72, 78] as const);

  return (
    <section className="relative overflow-x-clip" aria-labelledby="hero-heading" onPointerMove={tilt} onPointerLeave={untilt}>
      <div className="hero-glow" aria-hidden="true" />
      <div className="wrap relative grid items-center gap-12 pb-16 pt-28 sm:pt-32 lg:min-h-[min(100svh,64rem)] lg:grid-cols-12 lg:gap-16 lg:pb-20">
        <div className="lg:col-span-6 xl:col-span-7">
          <h1 id="hero-heading" className="font-display text-[clamp(3.1rem,6.6vw,8rem)] leading-[0.92] tracking-[-0.028em]">
            {h.title}
          </h1>
          <p className="mt-6 max-w-[36rem] text-[clamp(1.08rem,1.5vw,1.28rem)] leading-relaxed" style={{ color: "var(--ink-2)" }}>
            {h.sub}
          </p>
          <p className="mt-5 inline-flex items-center gap-2 rounded-full px-4 py-2 text-[0.95rem] font-bold" style={{ background: "var(--lav)", color: "#24222d" }}>
            {h.price}
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
            <TLink href="/contact#contact" className="btn btn-light">
              {h.cta}
              <ArrowRight size={18} aria-hidden="true" />
            </TLink>
            <TLink href="/projets" className="btn btn-line">
              {h.ctaWork}
            </TLink>
          </div>
        </div>

        <div className="mock-stage lg:col-span-6 xl:col-span-5" ref={stageRef}>
          <figure className="mock" aria-label={b.label}>
            <div className="mock-bar" aria-hidden="true">
              <span className="dots">
                <i />
                <i />
                <i />
              </span>
              <span className="url">
                <Lock size={11} />
                {s.url}
              </span>
            </div>
            <div className="mock-canvas shot-canvas" aria-hidden="true">
              {REGIONS.map((r, i) => (
                <div
                  key={`${site}-${i}`}
                  className={`shot${step >= i + 1 && !resetting ? " is-built" : ""}`}
                  style={{
                    backgroundImage: `url(${s.img})`,
                    clipPath: `inset(${r[1]}% ${100 - r[0] - r[2]}% ${100 - r[1] - r[3]}% ${r[0]}% round 6px)`,
                  }}
                />
              ))}
              <div className={`shot shot-full${live ? " is-built" : ""}`} style={{ backgroundImage: `url(${s.img})` }} />
              {activeIndex >= 0 && (
                <div
                  className="shot-frame"
                  data-tag={b.steps[activeIndex]}
                  style={{
                    left: `${REGIONS[activeIndex][0]}%`,
                    top: `${REGIONS[activeIndex][1]}%`,
                    width: `${REGIONS[activeIndex][2]}%`,
                    height: `${REGIONS[activeIndex][3]}%`,
                  }}
                />
              )}
              <div className={`mock-toast${live ? " is-built" : ""}`}>
                <Check size={14} />
                {b.live}
              </div>
              {!reduced && (
                <>
                  <Cursor x={target[0]} y={target[1]} color="#fff010" label="Enzo" />
                  <Cursor x={other[0]} y={other[1]} color="#c4b1f5" label={b.you} />
                </>
              )}
            </div>
          </figure>
          <ol className="mock-rail" aria-hidden="true">
            {b.steps.map((st, i) => (
              <li key={st} data-on={step >= i + 1 && !resetting} data-current={(activeIndex === i || (live && i === b.steps.length - 1)) && !resetting}>
                {st}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
