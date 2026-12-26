import { useI18n } from "../i18n";

export default function Steps() {
  const { t } = useI18n();
  return (
    <div id="methode" className="steps-in">
      <h2 className="sub-title">{t.method.title}</h2>
      <ol className="steps">
        {t.simple.steps.map(([a, b], i) => (
          <li key={a}>
            <span className="display step-n" aria-hidden="true">
              {i + 1}
            </span>
            <h3>{a}</h3>
            <p>{b}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
