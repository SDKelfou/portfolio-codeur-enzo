import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { STRIPE_LINKS } from "../lib/site";
import { presetQuote } from "../lib/quoteEvents";
import TLink from "./TLink";

function useRoll(target: number) {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const a = from.current;
    if (a === target) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const k = still ? 1 : Math.min(1, (now - t0) / 280);
      const x = Math.round(a + (target - a) * (1 - Math.pow(1 - k, 4)));
      from.current = x;
      setV(x);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return v;
}

const euros = (s: string) => Number(s.replace(/\D/g, "")) || 0;

export default function Pricing({ page = false }: { page?: boolean }) {
  const { t } = useI18n();
  const s = t.simple;
  const o = t.offers;
  const c = t.care;
  const [pick, setPick] = useState(0);
  const [care, setCare] = useState(false);
  const it = o.items[pick];
  const amount = euros(it.price);
  const lastAmount = useRef(amount);
  useEffect(() => {
    if (amount) lastAmount.current = amount;
  }, [amount]);
  const roll = useRoll(amount || euros(o.items[1].price));
  const Title = page ? "h1" : "h2";

  return (
    <section id="tarifs" className={`tone-base sec choose${page ? " choose-page" : ""}`} aria-labelledby="pricing-heading">
      <div className="wrap choose-grid">
        <div className="choose-ask">
          <Title id="pricing-heading" className="display sec-title">
            {s.needT}
          </Title>
          <div className="picks" role="radiogroup" aria-labelledby="pricing-heading">
            {s.needs.map((n, i) => (
              <label key={n} className="pick">
                <input type="radio" name="besoin" checked={pick === i} onChange={() => setPick(i)} />
                <span>{n}</span>
              </label>
            ))}
          </div>
          <label className="care-switch">
            <input type="checkbox" role="switch" checked={care} onChange={(e) => setCare(e.target.checked)} />
            <i aria-hidden="true" />
            <span>
              <b>{s.careQ}</b>
              {s.careS}
            </span>
          </label>
        </div>
        <div className="bill" aria-live="polite" aria-atomic="true">
          <p className="bill-name">{it.name}</p>
          <p className="bill-price" key={amount ? "prix" : "devis"}>
            {amount ? <span className="from">{o.from}</span> : null}
            <b className="display tnum" aria-hidden={amount ? true : undefined}>
              {amount ? `${roll} €` : o.onQuote}
            </b>
            {amount ? <span className="sr-only">{it.price}</span> : null}
          </p>
          <p className="bill-care" data-on={care}>
            {care ? `+ ${c.price} ${c.period}` : "\u00a0"}
          </p>
          <ul className="bill-list" key={pick} aria-label={s.seeIncl}>
            {it.features.map((f, i) => (
              <li key={f} style={{ ["--i" as string]: i }}>
                <Check size={18} aria-hidden="true" />
                {f}
              </li>
            ))}
          </ul>
          <TLink href="/contact#contact" className="btn btn-ink" onClick={() => presetQuote({ offer: pick, care })}>
            {o.cta}
            <ArrowRight size={18} aria-hidden="true" />
          </TLink>
          {page && pick === 0 && STRIPE_LINKS.essentiel && (
            <a href={STRIPE_LINKS.essentiel} target="_blank" rel="noopener noreferrer" className="bill-pay">
              {o.pay}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
