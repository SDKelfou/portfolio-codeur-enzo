import { useI18n } from "../i18n";

export default function Method() {
  const { t } = useI18n();
  return (
    <section id="methode" className="tone-base sheet sec method" aria-labelledby="method-heading">
      <div className="wrap">
        <h2 id="method-heading" className="display sec-title" data-reveal="mask">
          {t.method.title}
        </h2>
        <ol className="steps">
          {t.simple.steps.map(([a, b], i) => (
            <li key={a} data-reveal="rise" style={{ ["--i" as string]: i }}>
              <span className="display step-n" aria-hidden="true">
                {i + 1}
              </span>
              <h3>{a}</h3>
              <p>{b}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
