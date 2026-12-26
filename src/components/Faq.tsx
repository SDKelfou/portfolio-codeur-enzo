import { Plus } from "@getpapillon/papicons";
import { useI18n } from "../i18n";

export default function Faq({ pick, short = false }: { pick: readonly number[]; short?: boolean }) {
  const { t } = useI18n();
  const c = t.care;
  const items = [
    ...pick.map((i) => t.faq.items[i]).filter(Boolean),
    ...(short ? [] : [{ q: `${c.name}, ${c.price} ${c.period}`, a: `${c.text} ${c.features.join(". ")}.` },
    { q: t.offers.noteLabel, a: t.offers.note }]),
  ];
  return (
    <section id="faq" className="tone-base faq" aria-labelledby="faq-heading">
      <div className="wrap faq-grid">
        <div className="sec-head">
          <h2 id="faq-heading" className="display sec-title">
            {t.faq.title}
          </h2>
        </div>
        <div className="faq-list">
          {items.map((item) => (
            <details key={item.q} className="faq-item">
              <summary>
                <span>{item.q}</span>
                <Plus size={18} className="plus" aria-hidden="true" />
              </summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
