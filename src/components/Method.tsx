import { useEffect, useRef, useState } from "react";
import { Check } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { scrollToY, trackScroll } from "../lib/motion";

const SLICES = [0, 1, 2, 3, 4, 5];

export default function Method() {
  const { t } = useI18n();
  const s = t.simple;
  const ref = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const on = (e: Event) => {
      const p = (e as CustomEvent<number>).detail;
      el.style.setProperty("--q", String(Math.min(1, Math.max(0, (p - 0.3) / 0.28)).toFixed(3)));
      setStep(p < 0.3 ? 0 : p < 0.7 ? 1 : 2);
    };
    el.addEventListener("progress", on);
    const off = trackScroll(el, "pin");
    return () => {
      el.removeEventListener("progress", on);
      off();
    };
  }, []);

  const jump = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    scrollToY(top + (el.offsetHeight - window.innerHeight) * [0.12, 0.6, 0.9][i]);
  };

  return (
    <section id="methode" ref={ref} className="tone-base play" data-step={step} aria-labelledby="method-heading">
      <div className="play-pin">
        <div className="wrap play-grid">
          <div className="play-text">
            <h2 id="method-heading" className="display sec-title">
              {s.stepsT}
            </h2>
            <ol className="play-steps">
              {s.steps.map(([a, b], i) => (
                <li key={a} data-on={i === step}>
                  <button type="button" onClick={() => jump(i)} aria-current={i === step ? "step" : undefined}>
                    {a}
                  </button>
                  <p>{b}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className="phone" aria-hidden="true">
            <div className="phone-in">
              <div className="talk">
                {s.chat.map((c, i) => (
                  <p key={c} className={i === 1 ? "me" : undefined} style={{ ["--i" as string]: i }}>
                    {c}
                  </p>
                ))}
                <p className="pics" style={{ ["--i" as string]: 3 }}>
                  <img src="/exemples/cafe-mistral/photos/plats.webp" alt="" loading="lazy" />
                  <img src="/exemples/cafe-mistral/photos/terrasse-m.webp" alt="" loading="lazy" />
                </p>
              </div>
              <div className="built">
                {SLICES.map((i) => (
                  <span key={i} style={{ ["--i" as string]: i, ["--d" as string]: i % 2 ? 1 : -1 }}>
                    <img src="/projets/accueil-tel.webp" alt="" width={780} height={1688} loading="lazy" />
                  </span>
                ))}
              </div>
              <div className="ding">
                <Check size={22} />
                <p>
                  <b>{s.notif[0]}</b>
                  {s.notif[1]}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
