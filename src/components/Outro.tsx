import { useI18n } from "../i18n";
import { CONTACT_EMAIL } from "../lib/site";
import { presetQuote } from "../lib/quoteEvents";
import TLink from "./TLink";

export default function Outro() {
  const { t } = useI18n();
  const s = t.simple;
  return (
    <section className="tone-acid outro" aria-labelledby="outro-heading">
      <div className="wrap">
        <h2 id="outro-heading" className="display outro-title">
          {s.startT}
        </h2>
        <p className="outro-text">{s.startS}</p>
        <ul className="chips chips-pair">
          {s.trades.map((x, i) => (
            <li key={x}>
              <TLink href="/contact#contact" className="chip" onClick={() => presetQuote({ trade: i })}>
                {x}
              </TLink>
            </li>
          ))}
        </ul>
        <a href={`mailto:${CONTACT_EMAIL}`} className="outro-mail">
          {CONTACT_EMAIL}
        </a>
      </div>
    </section>
  );
}
