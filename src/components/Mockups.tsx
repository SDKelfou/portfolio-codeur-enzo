import { useState } from "react";
import { ArrowRight } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import TLink from "./TLink";

export default function Mockups({ index = "02", tone = "inv" }: { index?: string; tone?: "inv" | "base" }) {
  const { t } = useI18n();
  const m = t.mockups;
  const [cur, setCur] = useState(0);
  return (
    <section id="maquettes" className={`tone-${tone} mockups scroll-mt-20`} aria-labelledby="mockups-heading">
      <div className="wrap">
        <div className="sec-head">
          <p className="hud sec-index">
            <span>{index}</span>
            {m.link}
          </p>
          <h2 id="mockups-heading" className="display sec-title sec-title-m" data-reveal="mask">
            {m.title}
          </h2>
          <p className="sec-lead">{m.intro}</p>
        </div>

        <div className="mk-tabs mt-12" role="tablist" aria-label={m.link}>
          {m.items.map(([label], i) => (
            <button
              key={label}
              type="button"
              role="tab"
              id={`mk-tab-${i}`}
              aria-selected={cur === i}
              aria-controls="mk-panel"
              className="mk-tab"
              onClick={() => setCur(i)}
            >
              <span className="hud tnum">{String(i + 1).padStart(2, "0")}</span>
              {label}
            </button>
          ))}
        </div>

        <figure id="mk-panel" role="tabpanel" aria-labelledby={`mk-tab-${cur}`} className="mk-stage mt-6" data-reveal="rise">
          {m.items.map(([label], i) => (
            <img
              key={label}
              src={`/projets/maquettes/leos-${i + 1}.webp`}
              srcSet={`/projets/maquettes/leos-${i + 1}-s.webp 900w, /projets/maquettes/leos-${i + 1}.webp 1600w`}
              sizes="(min-width: 1280px) 1200px, 94vw"
              width={1600}
              height={935}
              alt={`${m.alt} : ${label}`}
              loading="lazy"
              decoding="async"
              className={i === cur ? "on" : ""}
              aria-hidden={i !== cur}
            />
          ))}
          <figcaption className="mk-cap">
            <span>{m.items[cur][1]}</span>
            <span className="muted">{m.note}</span>
          </figcaption>
        </figure>

        <div className="mk-offer mt-12">
          <p className="display mk-offer-text">{m.offer}</p>
          <TLink href="/contact#contact" className="btn btn-acid">
            {m.cta}
            <ArrowRight size={18} aria-hidden="true" />
          </TLink>
        </div>
      </div>
    </section>
  );
}
