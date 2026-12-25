import { useI18n } from "../i18n";

export default function Method() {
  const { t } = useI18n();
  const m = t.method;
  return (
    <section id="methode" className="tone-base sec" aria-labelledby="method-heading">
      <div className="wrap">
        <h2 id="method-heading" className="display sec-title">
          {m.title}
        </h2>
        <ol className="steps">
          {m.steps.map((s) => (
            <li key={s.title}>
              <h3>{s.title}</h3>
              <p className="step-when">{s.when}</p>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
