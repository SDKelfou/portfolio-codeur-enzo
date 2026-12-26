import { useState } from "react";
import { flushSync } from "react-dom";
import { useI18n } from "../i18n";
import { DEMOS, KINDS, bySlug } from "../lib/projects";
import { fill } from "../lib/pay";
import ProjectCard from "./ProjectCard";

const FIRST = 6;

/* Les cartes gardées glissent vers leur nouvelle place */
function shuffle(update: () => void) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };
  if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return update();
  const root = document.documentElement;
  root.classList.add("vt-sort");
  doc
    .startViewTransition(() => flushSync(update))
    .finished.catch(() => {})
    .finally(() => root.classList.remove("vt-sort"));
}

export default function Projects() {
  const { t } = useI18n();
  const w = t.work;
  const [cat, setCat] = useState(-1);
  const [all, setAll] = useState(false);
  const list = cat < 0 ? DEMOS : KINDS[cat];
  const shown = cat < 0 && !all ? list.slice(0, FIRST) : list;
  return (
    <section className="tone-base sec sec-first" data-measure="projets">
      <div className="wrap">
        <h2 className="sub-title">{w.real}</h2>
        <ul className="cards cards-2">
          {bySlug(["leos-export", "nexus"]).map((p, i) => (
            <ProjectCard key={p.slug} p={p} big first={i === 0} />
          ))}
        </ul>
        <h2 className="sub-title cards-next">{w.demos}</h2>
        <p className="sub-lead">{w.demosLead}</p>
        <div className="sort" role="group" aria-label={w.demos}>
          {[w.filterAll, ...w.cats].map((x, i) => (
            <button key={x} type="button" aria-pressed={cat === i - 1} onClick={() => shuffle(() => setCat(i - 1))}>
              {x}
            </button>
          ))}
        </div>
        <ul className="cards cards-2">
          {bySlug(DEMOS).map((p) => (
            <ProjectCard key={p.slug} p={p} big off={!shown.includes(p.slug)} />
          ))}
        </ul>
        {shown.length < list.length && (
          <button type="button" className="btn btn-line cards-all" onClick={() => shuffle(() => setAll(true))}>
            {fill(w.more, String(list.length - shown.length))}
          </button>
        )}
      </div>
    </section>
  );
}
