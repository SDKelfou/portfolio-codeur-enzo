import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { ArrowLeft, ArrowRight } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { bySlug } from "../lib/projects";
import { openDemo } from "../lib/viewer";
import TLink from "./TLink";

const SHOWN = bySlug(["atelier-lune", "boucherie-ferrand", "tapage", "soleiade", "longjour", "escalade", "oeuvres-rouges"]);

export default function Rail() {
  const { t } = useI18n();
  const s = t.simple;
  const ref = useRef<HTMLUListElement>(null);
  const drag = useRef({ on: false, moved: false, x: 0, left: 0, v: 0, last: 0, raf: 0 });
  const [edge, setEdge] = useState<"start" | "mid" | "end">("start");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const d = drag.current;
    let t = 0;
    const look = () => {
      t = 0;
      const mid = el.scrollLeft + el.clientWidth / 2;
      for (const li of Array.from(el.children) as HTMLElement[]) {
        const k = Math.min(1, Math.abs(li.offsetLeft + li.offsetWidth / 2 - mid) / el.clientWidth);
        li.style.setProperty("--k", k.toFixed(3));
      }
      setEdge(el.scrollLeft < 8 ? "start" : el.scrollLeft > el.scrollWidth - el.clientWidth - 8 ? "end" : "mid");
    };
    const on = () => (t ||= requestAnimationFrame(look));
    el.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    look();
    return () => {
      el.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      cancelAnimationFrame(t);
      cancelAnimationFrame(d.raf);
    };
  }, []);

  const go = (dir: number) => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(drag.current.raf);
    el.classList.remove("is-free");
    const w = (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft;
    el.scrollBy({ left: dir * w, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const down = (e: PointerEvent<HTMLUListElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const d = drag.current;
    cancelAnimationFrame(d.raf);
    Object.assign(d, { on: true, moved: false, x: e.clientX, left: e.currentTarget.scrollLeft, v: 0, last: e.clientX });
  };
  const move = (e: PointerEvent<HTMLUListElement>) => {
    const d = drag.current;
    if (!d.on) return;
    if (!d.moved && Math.abs(e.clientX - d.x) > 5) {
      d.moved = true;
      e.currentTarget.classList.add("is-free");
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (!d.moved) return;
    d.v = d.v * 0.6 + (d.last - e.clientX) * 0.4;
    d.last = e.clientX;
    e.currentTarget.scrollLeft = d.left + d.x - e.clientX;
  };
  const up = (e: PointerEvent<HTMLUListElement>) => {
    const d = drag.current;
    if (!d.on) return;
    d.on = false;
    if (!d.moved) return;
    const el = e.currentTarget;
    const slide = () => {
      d.v *= 0.94;
      el.scrollLeft += d.v;
      if (Math.abs(d.v) > 0.6) d.raf = requestAnimationFrame(slide);
      else el.classList.remove("is-free");
    };
    d.raf = requestAnimationFrame(slide);
  };

  return (
    <section id="realisations" className="tone-base sec rail-sec" aria-labelledby="work-heading">
      <div className="wrap rail-head">
        <div>
          <h2 id="work-heading" className="display sec-title">
            {s.workT}
          </h2>
          <p className="sub-lead">{s.workS}</p>
        </div>
        <div className="rail-nav">
          <button type="button" onClick={() => go(-1)} disabled={edge === "start"} aria-label={s.prev}>
            <ArrowLeft size={24} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => go(1)} disabled={edge === "end"} aria-label={s.next}>
            <ArrowRight size={24} aria-hidden="true" />
          </button>
        </div>
      </div>
      <ul
        ref={ref}
        className="rail"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClickCapture={(e) => {
          if (drag.current.moved) {
            e.preventDefault();
            e.stopPropagation();
            drag.current.moved = false;
          }
        }}
        onDragStart={(e) => e.preventDefault()}
      >
        {SHOWN.map((p) => (
          <li key={p.slug}>
            <a href={p.href} draggable={false} onClick={(e) => openDemo(e, p.slug)}>
              <span className="rail-shot">
                <img className="rail-desk" src={p.image} srcSet={`${p.image.replace("-hd.webp", ".webp")} 800w, ${p.image} 1280w`} sizes="(min-width: 1024px) 58vw, 84vw" alt="" width={1280} height={800} loading="lazy" draggable={false} />
                <img className="rail-tel" src={p.mobile} alt="" width={300} height={650} loading="lazy" draggable={false} />
              </span>
              <span className="rail-cap">
                <b>{p.name}</b>
                <span>{t.viewer.open}</span>
              </span>
            </a>
          </li>
        ))}
        <li className="rail-end">
          <TLink href="/projets" draggable={false}>
            <span className="display">{t.work.all}</span>
            <ArrowRight size={36} aria-hidden="true" />
          </TLink>
        </li>
      </ul>
    </section>
  );
}
