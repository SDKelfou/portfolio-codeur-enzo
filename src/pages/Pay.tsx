import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, Lock, Mail } from "@getpapillon/papicons";
import Layout from "../components/Layout";
import TLink from "../components/TLink";
import { useI18n } from "../i18n";
import { usePageMeta } from "../lib/head";
import { attemptKey, euro, fill, post, siteState } from "../lib/pay";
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
  usePageMeta(`${p.meta} | enzo.dev`, p.quoteNo);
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
    const code = q.get("devis");
    if (code) setRef(code);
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

  const ready = site && (site.quotes ?? site.ready);
  const value = found?.amount ?? 0;
  const label = `${p.ref} ${ref.trim()}`;
  const shown = value > 0 ? euro(value) : "";
  const look = ready && !found;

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
        { kind: "quote", code: found?.code, key: attemptKey(found?.code ?? ""), terms, lang }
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
                paid ? (
                  <TLink href="/suivi" className="btn btn-acid">
                    {p.track}
                  </TLink>
                ) : (
                  <a href={`mailto:${CONTACT_EMAIL}`} className="btn btn-acid">
                    {CONTACT_EMAIL}
                  </a>
                )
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
          </div>
          <div className="pay-sum">
            <p className="pay-line pay-now" hidden={!shown}>
              <span>{p.amount}</span>
              <b className="display tnum">{shown}</b>
            </p>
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
        </form>
      </section>
    </Layout>
  );
}
