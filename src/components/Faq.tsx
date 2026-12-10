import { Plus, ArrowRight } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import TLink from "./TLink";

export default function Faq({ index = "05", limit }: { index?: string; limit?: number }) {
  const { t } = useI18n();
  const items = limit ? t.faq.items.slice(0, limit) : t.faq.items;
  return (
    <section id="faq" className="tone-base faq scroll-mt-20" aria-labelledby="faq-heading">
      <div className="wrap faq-grid">
        <div className="sec-head">
          <p className="hud sec-index">
            <span>{index}</span>
            {t.nav.faq}
          </p>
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
          {limit && limit < t.faq.items.length && (
            <TLink href="/contact#faq" className="link faq-more">
              {t.faq.all}
              <ArrowRight size={16} aria-hidden="true" />
            </TLink>
          )}
        </div>
      </div>
    </section>
  );
}
