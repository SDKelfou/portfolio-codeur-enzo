import { useEffect, useRef } from "react";
import { ArrowRight, ArrowDown } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { trackScroll } from "../lib/motion";
import type { Scene } from "../lib/scene";
import TLink from "./TLink";

export default function Hero() {
  const { t } = useI18n();
  const h = t.hero;
  const secRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const sec = secRef.current;
    const canvas = canvasRef.current;
    if (!sec || !canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let scene: Scene | null = null;
    let progress = 0;
    let dead = false;

    const onProgress = (e: Event) => {
      progress = (e as CustomEvent<number>).detail;
      scene?.setProgress(progress);
    };
    sec.addEventListener("progress", onProgress);
    const untrack = trackScroll(sec, "pin");

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      scene?.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    };
    const onTheme = () => window.setTimeout(() => scene?.refreshColors(), 30);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("enzo:theme", onTheme);

    const boot = () =>
      import("../lib/scene").then((m) => {
        if (dead) return;
        scene = m.mountScene(canvas, { reduced });
        if (!scene) {
          sec.classList.add("no-gl");
          return;
        }
        scene.setProgress(progress);
      });
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const idle = w.requestIdleCallback ? w.requestIdleCallback(boot, { timeout: 1500 }) : window.setTimeout(boot, 200);

    return () => {
      dead = true;
      if (!w.requestIdleCallback) window.clearTimeout(idle);
      sec.removeEventListener("progress", onProgress);
      untrack();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("enzo:theme", onTheme);
      scene?.destroy();
    };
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
          <span className="hud hero-scroll">
            {h.scrollHint}
            <ArrowDown size={14} />
          </span>
        </div>
      </div>
    </section>
  );
}
