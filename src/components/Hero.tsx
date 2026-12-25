import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { bySlug } from "../lib/projects";
import { openDemo } from "../lib/viewer";
import TLink from "./TLink";

const SITES = bySlug(["longjour", "tapage", "boucherie-ferrand"]);

export default function Hero() {
  const { t } = useI18n();
  const h = t.hero;
  const [on, setOn] = useState(0);
  const [warm, setWarm] = useState(false);
  const touched = useRef(false);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stage.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let seen = false;
    const io = new IntersectionObserver(([e]) => (seen = e.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    const id = window.setInterval(() => {
      if (touched.current) return window.clearInterval(id);
      if (!seen || document.hidden || el.matches(":hover, :focus-within")) return;
      setWarm(true);
      setOn((i) => (i + 1) % SITES.length);
    }, 4200);
    return () => {
      window.clearInterval(id);
      io.disconnect();
    };
  }, []);

  const p = SITES[on];
  return (
    <section className="tone-base hero" aria-labelledby="hero-heading">
      <div className="wrap hero-grid">
        <div className="hero-text">
          <h1 id="hero-heading" className="display hero-title">
            {h.title}
          </h1>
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
          <p className="hero-price">
            <TLink href="/tarifs">{h.price}</TLink>
          </p>
        </div>
        <div className="hero-stage" ref={stage} onPointerEnter={() => setWarm(true)}>
          <a href={p.href} className="hero-shots" onClick={(e) => openDemo(e, p.slug)} aria-label={`${t.viewer.open} ${p.name}, ${t.work.example}`}>
            {SITES.map((s, i) =>
              i === 0 || warm || i === on ? (
                <span key={s.slug} className="hero-shot" data-on={i === on} aria-hidden="true">
                  <img
                    className="hero-desk"
                    src={`/projets/${s.slug}-large.webp`}
                    srcSet={`/projets/${s.slug}-moyen.webp 800w, /projets/${s.slug}-large.webp 1280w`}
                    sizes="(min-width: 1024px) 56vw, 92vw"
                    alt=""
                    width={1280}
                    height={764}
                    fetchPriority={i === 0 ? "high" : "auto"}
                  />
                  <img className="hero-tel" src={`/projets/${s.slug}-tel.webp`} alt="" width={640} height={1149} />
                </span>
              ) : null
            )}
          </a>
          <div className="hero-tabs">
            {SITES.map((s, i) => (
              <button
                key={s.slug}
                type="button"
                aria-pressed={i === on}
                onClick={() => {
                  touched.current = true;
                  setWarm(true);
                  setOn(i);
                }}
              >
                {s.name}
              </button>
            ))}
            <span>{t.work.demos}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
