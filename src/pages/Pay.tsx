import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, Lock, Mail } from "@getpapillon/papicons";
import Layout from "../components/Layout";
import TLink from "../components/TLink";
import { useI18n } from "../i18n";
import { usePageMeta } from "../lib/head";
import { DEPOSITS, TOTALS, attemptKey, euro, fill, post, siteState } from "../lib/pay";
import type { SiteState } from "../lib/pay";
import { CONTACT_EMAIL } from "../lib/site";
import Hello from "../track/Hello";
import { Line, Tick } from "../track/Line";
import { setClient } from "../track/types";
import { nameOf } from "../../server/track.js";

type Done = null | "checking" | "unsure" | { status: string; amount: number; ref: string; test: boolean; mine: boolean; rest: boolean };
interface Quote {
  code: string;
  title: string;
  detail: string;
  amount: number;
  until: string;
  state: "open" | "paid" | "closed";
}

const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

async function follow(id: string): Promise<Done> {
  for (let i = 0; i < 6; i++) {
    try {
      const r = await fetch(`/api/order?id=${encodeURIComponent(id)}`);
      const s = await r.json();
      if (r.status === 404) return "unsure";
      if (r.ok && s.status !== "pending") return s;
    } catch {
      /* réseau coupé : on réessaie */
    }
    await wait(1200 + i * 500);
  }
  return "unsure";
}

export default function Pay() {
  const { t, lang } = useI18n();
  const p = t.pay;
  usePageMeta(`${p.meta} | enzo.dev`, p.sub);
  const [pick, setPick] = useState(0);
  const [care, setCare] = useState(false);
  const [ref, setRef] = useState("");
  const [found, setFound] = useState<Quote | null>(null);
  const [terms, setTerms] = useState(false);
  const [site, setSite] = useState<SiteState | null>(null);
  const [test, setTest] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<Done>(null);

  const search = async (code: string) => {
    setError("");
    setFound(null);
    setBusy(true);
    try {
      const r = await fetch(`/api/quote?code=${encodeURIComponent(code)}`);
      const d = await r.json();
      if (!r.ok) setError(r.status === 404 ? p.unknown : r.status === 429 ? p.slow : p.err);
      else if (d.state === "paid") setError(p.already);
      else if (d.state === "closed") setError(p.closed);
      else setFound(d);
    } catch {
      setError(p.err);
    }
    setBusy(false);
  };

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("formule") === "1") setPick(1);
    if (q.get("option") === "1") setCare(true);
    const code = q.get("devis");
    if (code) {
      setPick(2);
      setRef(code);
    }
    const order = q.get("commande");
    if (order) {
      setDone("checking");
      follow(order).then((s) => {
        setDone(s);
        if (s && typeof s === "object" && s.status === "paid" && s.mine) setClient(true);
      });
    }
    siteState().then((s) => {
      setSite(s);
      setTest(s.test);
      if (code && (s.quotes ?? s.ready) && !order) search(code);
    });
    /* retour arrière depuis Stripe : le bouton doit resservir */
    const back = () => setBusy(false);
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);

  const quote = pick === 2;
  const ready = site && (quote ? (site.quotes ?? site.ready) : site.ready);
  const value = quote ? (found?.amount ?? 0) : DEPOSITS[pick];
  const label = quote ? `${p.ref} ${ref.trim()}` : t.offers.items[pick].name;
  const shown = value > 0 ? euro(value) : "";
  const look = quote && ready && !found;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (look) return search(ref);
    setError("");
    if (!ready) {
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`${p.meta} - ${label}`)}&body=${encodeURIComponent(
        `${t.form.hello}\n\n${fill(p.mailBody, shown || "…", label)}\n\n${t.form.bye}`
      )}`;
      return;
    }
    setBusy(true);
    try {
      const s = await post<{ url?: string; paid?: boolean; order?: string }>(
        "/api/checkout",
        quote ? { kind: "quote", code: found?.code, key: attemptKey(found?.code ?? ""), terms, lang } : { kind: "offer", offer: pick, care, key: attemptKey("formule"), terms, lang }
      );
      if (s.paid && s.order) {
        setDone("checking");
        setDone(await follow(s.order));
        setError(p.already);
        return;
      }
      if (!s.url) {
        setBusy(false);
        return setError(s.error === "slow_down" ? p.slow : s.error === "quote_closed" ? p.closed : s.error === "quote_unknown" ? p.unknown : p.err);
      }
      window.location.href = s.url;
    } catch {
      setBusy(false);
      setError(p.err);
    }
  };

  if (done) {
    const o = typeof done === "object" ? done : null;
    const paid = o?.status === "paid";
    const lost = o?.status === "failed" || o?.status === "expired";
    const title = done === "checking" ? p.wait : paid ? (o.rest ? `${nameOf(lang, "balance")}.` : p.doneT) : p.meta;
    const words = done === "checking" ? "" : !o ? p.unsure : paid ? fill(o.rest ? p.restS : p.doneS, euro(o.amount)) : lost ? p.failed : o.status === "refunded" ? p.refunded : p.processing;
    return (
      <Layout>
        <section className="tone-base pay">
          <div className="wrap pay-done tk-won" role="status">
            {paid && <Tick />}
            <h1 className="display sec-title">{title}</h1>
            {words && <p className="hero-sub">{words}</p>}
            {paid && !o.rest && <Line stage="learn" lang={lang} />}
            {paid && !o.rest && <Hello lang={lang} kind="paid" />}
            {lost ? (
              <a href={window.location.pathname} className="btn btn-acid">
                {p.retry}
              </a>
            ) : (
              done !== "checking" && (
                <TLink href={paid ? "/suivi" : "/contact"} className="btn btn-acid">
                  {paid ? p.track : t.nav.contact}
                </TLink>
              )
            )}
            {o && <p className="pay-ref tnum">{fill(p.order, o.ref)}</p>}
            {paid && error && <p className="pay-small">{error}</p>}
            {o?.test && <p className="pay-test">{p.test}</p>}
          </div>
        </section>
      </Layout>
    );
  }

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
              <div className="pay-fields pay-fields-one">
                <label>
                  {p.ref}
                  <input
                    value={ref}
                    onChange={(e) => {
                      setRef(e.target.value);
                      setFound(null);
                      setError("");
                    }}
                    required
                    maxLength={20}
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    placeholder="D-7KQ4M-X9TPA"
                  />
                </label>
                {found ? (
                  <div className="pay-quote">
                    <b>{found.title}</b>
                    {found.detail && <p>{found.detail}</p>}
                    <small>{fill(p.until, new Date(`${found.until}T12:00`).toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" }))}</small>
                  </div>
                ) : (
                  <p className="pay-small">{p.quoteNo}</p>
                )}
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
            {test && <p className="pay-test">{p.test}</p>}
            <label className="pay-terms" hidden={Boolean(look)}>
              <input type="checkbox" required={!look} checked={terms} onChange={(e) => setTerms(e.target.checked)} />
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
              {look ? <ArrowRight size={18} aria-hidden="true" /> : ready ? <Lock size={18} aria-hidden="true" /> : <Mail size={18} aria-hidden="true" />}
              {look ? p.find : ready ? fill(p.pay, shown) : p.mail}
            </button>
            <p className="pay-small">{ready ? p.secure : p.mailInfo}</p>
            <p className="pay-small">
              {p.collected} {p.withdraw}
            </p>
          </div>
          <TLink href="/contact" className="pay-free">
            {p.first}
            <ArrowRight size={18} aria-hidden="true" />
          </TLink>
        </form>
      </section>
    </Layout>
  );
}
