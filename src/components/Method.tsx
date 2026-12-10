import { useI18n } from "../i18n";

export default function Method({ index = "03" }: { index?: string }) {
  const { t } = useI18n();
  const m = t.method;
  return (
    <section id="methode" className="tone-base method scroll-mt-20" aria-labelledby="method-heading">
      <div className="wrap">
        <div className="sec-head">
          <p className="hud sec-index">
            <span>{index}</span>
            {t.nav.method}
          </p>
          <h2 id="method-heading" className="display sec-title">
            {m.title}
          </h2>
          <p className="sec-lead">{m.intro}</p>
        </div>
        <ol className="steps">
          {m.steps.map((s, i) => (
            <li key={s.title} className="step" data-reveal="rise" style={{ ["--i" as string]: i }}>
              <span className="display step-n">{String(i + 1).padStart(2, "0")}</span>
              <p className="hud step-when">{s.when}</p>
              <h3 className="step-title">{s.title}</h3>
              <p className="step-text">{s.text}</p>
            </li>
          ))}
        </ol>
        <div className="spec" data-reveal="rise">
          <p className="hud spec-title">{m.specTitle}</p>
          <ul className="spec-list">
            {m.specs.map((s) => (
              <li key={s} className="hud">
                {s}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
