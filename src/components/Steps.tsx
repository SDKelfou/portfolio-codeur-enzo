import { useI18n } from "../i18n";

export default function Steps() {
  const { t } = useI18n();
  return (
    <div id="methode" className="steps-in">
      <h3 className="sub-title">{t.method.title}</h3>
      <ol className="steps">
        {t.simple.steps.map(([a, b], i) => (
          <li key={a}>
            <span className="display step-n" aria-hidden="true">
              {i + 1}
            </span>
            <h4>{a}</h4>
            <p>{b}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
