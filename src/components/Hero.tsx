import { useEffect, useRef } from "react";
import { ArrowRight, ArrowDown } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { useScene } from "../lib/useScene";
import TLink from "./TLink";

export default function Hero() {
  const { t } = useI18n();
  const h = t.hero;
  const secRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const pctRef = useRef<HTMLSpanElement>(null);
  useScene(secRef, canvasRef, "site");

  useEffect(() => {
    const sec = secRef.current;
    if (!sec) return;
    const on = (e: Event) => {
      const v = Math.round((e as CustomEvent<number>).detail * 100);
      if (pctRef.current) pctRef.current.textContent = String(v).padStart(3, "0");
    };
    sec.addEventListener("progress", on);
    return () => sec.removeEventListener("progress", on);
  }, []);

  return (
    <section ref={secRef} className="hero" aria-labelledby="hero-heading">
      <div className="hero-pin">
        <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" />
        <div className="wrap hero-inner">
          <p className="hud hero-kicker">
            <span className="dot" aria-hidden="true" />
            {h.role} · {h.based}
          </p>
          <h1 id="hero-heading" className="display hero-title">
            {h.title}
          </h1>
          <div className="hero-foot">
            <p className="hero-sub">{h.sub}</p>
            <div className="hero-actions">
              <TLink href="/contact#contact" className="btn btn-acid">
                {h.cta}
                <ArrowRight size={18} aria-hidden="true" />
              </TLink>
              <TLink href="/projets" className="btn btn-line">
                {h.ctaWork}
              </TLink>
            </div>
            <p className="hud hero-price">{h.price}</p>
          </div>
        </div>
        <div className="wrap hero-hud" aria-hidden="true">
          <span className="hud cap cap-a">{h.scene[0]}</span>
          <span className="hud cap cap-b">{h.scene[1]}</span>
          <span className="hud hero-build">
            <span className="hero-bar">
              <i />
            </span>
            <span ref={pctRef}>000</span>% · {h.building}
          </span>
          <span className="hud hero-scroll">
            {h.scrollHint}
            <ArrowDown size={14} />
          </span>
        </div>
      </div>
    </section>
  );
}
