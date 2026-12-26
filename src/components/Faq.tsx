import { Plus } from "@getpapillon/papicons";
import { useI18n } from "../i18n";

export default function Faq({ pick, note = false }: { pick: readonly number[]; note?: boolean }) {
  const { t } = useI18n();
  const items = [...pick.map((i) => t.faq.items[i]).filter(Boolean), ...(note ? [{ q: t.offers.noteLabel, a: t.offers.note }] : [])];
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
