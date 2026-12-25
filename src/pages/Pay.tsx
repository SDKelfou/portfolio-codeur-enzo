import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, Check, Lock, Mail } from "@getpapillon/papicons";
import Layout from "../components/Layout";
import TLink from "../components/TLink";
import { useI18n } from "../i18n";
import { usePageMeta } from "../lib/head";
import { DEPOSITS, TOTALS, euro, fill, payState } from "../lib/pay";
import { CONTACT_EMAIL } from "../lib/site";

type Done = null | "checking" | "failed" | { amount: number };

export default function Pay() {
  const { t, lang } = useI18n();
  const p = t.pay;
  usePageMeta(`${p.meta} | enzo.dev`, p.sub);
  const [pick, setPick] = useState(0);
  const [care, setCare] = useState(false);
  const [ref, setRef] = useState("");
  const [amount, setAmount] = useState("");
  const [terms, setTerms] = useState(false);
  const [ready, setReady] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<Done>(null);

  useEffect(() => {
    payState().then((s) => setReady(s.ready));
    const q = new URLSearchParams(window.location.search);
    if (q.get("formule") === "1") setPick(1);
    if (q.get("option") === "1") setCare(true);
    if (q.get("devis")) {
      setPick(2);
      setRef(q.get("devis") ?? "");
      setAmount(q.get("montant") ?? "");
    }
    const session = q.get("session");
    if (session) {
      setDone("checking");
      fetch(`/api/checkout?session=${encodeURIComponent(session)}`)
        .then((r) => r.json())
        .then((s) => setDone(s.paid ? { amount: s.amount } : "failed"))
        .catch(() => setDone("failed"));
    }
    /* retour arrière depuis Stripe : le bouton doit resservir */
    const back = () => setBusy(false);
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);

  const quote = pick === 2;
  const value = quote ? Number(amount.replace(",", ".")) : DEPOSITS[pick];
  const valid = !quote || (/^[\p{L}\p{N} ._/-]{2,40}$/u.test(ref.trim()) && value >= 50 && value <= 10000);
  const label = quote ? `${p.ref} ${ref.trim()}` : t.offers.items[pick].name;
  const shown = value > 0 ? euro(value) : "";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return setError(p.check);
    setError("");
    if (!ready) {
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`${p.meta} - ${label}`)}&body=${encodeURIComponent(
        `${t.form.hello}\n\n${fill(p.mailBody, shown, label)}\n\n${t.form.bye}`
      )}`;
      return;
    }
    setBusy(true);
    try {
      const r = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(quote ? { kind: "quote", ref: ref.trim(), amount: value, terms, lang } : { kind: "offer", offer: pick, care, terms, lang }),
      });
      const s = await r.json();
      if (!s.url) throw new Error();
      window.location.href = s.url;
    } catch {
      setBusy(false);
      setError(p.err);
    }
  };

  if (done)
    return (
      <Layout>
        <section className="tone-base pay">
          <div className="wrap pay-done" role="status">
            {typeof done === "object" && <Check size={44} aria-hidden="true" />}
            <h1 className="display sec-title">{done === "checking" ? p.wait : done === "failed" ? p.meta : p.doneT}</h1>
            {done !== "checking" && <p className="hero-sub">{done === "failed" ? p.err : fill(p.doneS, euro(done.amount))}</p>}
            {done !== "checking" && (
              <TLink href={done === "failed" ? "/contact" : "/"} className="btn btn-acid">
                {done === "failed" ? t.nav.contact : t.nav.home}
              </TLink>
            )}
          </div>
        </section>
      </Layout>
    );

  return (
    <Layout>
      <section className="tone-base pay">
        <form className="wrap pay-grid" onSubmit={submit}>
          <div>
            <h1 className="display sec-title">{p.title}</h1>
            <p className="sub-lead">{p.sub}</p>
            <div className="pay-picks" role="radiogroup" aria-label={p.title}>
              {[t.offers.items[0], t.offers.items[1]].map((o, i) => (
                <label key={o.name} className="pay-pick">
                  <input type="radio" name="commande" checked={pick === i} onChange={() => setPick(i)} />
                  <i aria-hidden="true" />
                  <b>{o.name}</b>
                  <span>
                    {t.offers.from} {o.price}
                  </span>
                </label>
              ))}
              <label className="pay-pick">
                <input type="radio" name="commande" checked={quote} onChange={() => setPick(2)} />
                <i aria-hidden="true" />
                <b>{p.quote}</b>
              </label>
            </div>
            {quote && (
              <div className="pay-fields">
                <label>
                  {p.ref}
                  <input value={ref} onChange={(e) => setRef(e.target.value)} maxLength={40} autoComplete="off" placeholder="D-2027-01" />
                </label>
                <label>
                  {p.amount} (€)
                  <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" autoComplete="off" placeholder="450" />
                </label>
              </div>
            )}
          </div>
          <div className="pay-sum">
            <p className="pay-line pay-now">
              <span>{quote ? p.amount : p.today}</span>
              <b className="display tnum">{shown || "–"}</b>
            </p>
            {!quote && (
              <p className="pay-line">
                <span>
                  {p.later}
                  <small>{p.rest}</small>
                </span>
                <b className="tnum">{euro(TOTALS[pick] - DEPOSITS[pick])}</b>
              </p>
            )}
            {care && !quote && <p className="pay-small">{p.care}</p>}
            <label className="pay-terms">
              <input type="checkbox" required checked={terms} onChange={(e) => setTerms(e.target.checked)} />
              <span>
                {p.accept} (
                <TLink href="/cgv" target="_blank" onClick={(e) => e.stopPropagation()}>
                  {t.footer.terms}
                </TLink>
                )
              </span>
            </label>
            {error && (
              <p role="alert" className="pay-err">
                {error}
              </p>
            )}
            <button type="submit" className="btn btn-acid pay-btn" disabled={busy || ready === null} aria-busy={busy}>
              {ready ? <Lock size={18} aria-hidden="true" /> : <Mail size={18} aria-hidden="true" />}
              {ready ? fill(p.pay, shown) : p.mail}
            </button>
            <p className="pay-small">{ready ? p.secure : p.mailInfo}</p>
            <p className="pay-small">
              {p.collected} {p.withdraw}
            </p>
          </div>
          <ol className="pay-next">
            {p.next.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ol>
          <TLink href="/contact" className="pay-free">
            {p.first}
            <ArrowRight size={18} aria-hidden="true" />
          </TLink>
        </form>
      </section>
    </Layout>
  );
}
