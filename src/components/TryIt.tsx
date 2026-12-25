import { useEffect, useRef, useState } from "react";
import type { ComponentType } from "react";
import { useI18n } from "../i18n";

export default function TryIt() {
  const { t } = useI18n();
  const x = t.tryit;
  const [on, setOn] = useState(0);
  const [Demos, setDemos] = useState<ComponentType<{ on: number }> | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        import("../demos").then((m) => setDemos(() => m.default));
      },
      { rootMargin: "700px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section id="essayer" className="tone-base sec sec-first" aria-labelledby="try-heading">
      <div className="wrap">
        <h2 id="try-heading" className="display sec-title">
          {x.title}
        </h2>
        <p className="sub-lead">{x.lead}</p>
        <div className="lab-tabs" role="group" aria-label={x.title}>
          {x.tabs.map((n, i) => (
            <button key={n} type="button" aria-pressed={i === on} onClick={() => setOn(i)}>
              {n}
            </button>
          ))}
        </div>
        <p className="lab-hint">{x.hints[on]}</p>
        <div className="lab-box" ref={ref}>
          {Demos && <Demos on={on} />}
        </div>
      </div>
    </section>
  );
}
