import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, Check, Mail } from "@getpapillon/papicons";
import Layout from "../components/Layout";
import TLink from "../components/TLink";
import { useI18n } from "../i18n";
import { usePageMeta } from "../lib/head";
import { fill, newKey, post, siteState } from "../lib/pay";
import { CONTACT_EMAIL } from "../lib/site";

export default function Withdraw() {
  const { t, lang } = useI18n();
  const w = t.withdraw;
  usePageMeta(`${w.link} | enzo.dev`, w.sub);
  const [direct, setDirect] = useState<boolean | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [ref, setRef] = useState("");
  const [step, setStep] = useState<"form" | "check" | "busy">("form");
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ at: string; mailed: boolean } | null>(null);
  const key = useRef("");
  const head = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    siteState().then((s) => setDirect(s.leads));
  }, []);
  useEffect(() => {
    if (!moved.current || step === "busy") return;
    head.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step, done]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    moved.current = true;
    setError("");
    if (step === "form") return setStep("check");
    if (!direct) {
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`${w.link} ${ref}`)}&body=${encodeURIComponent(`${fill(w.statement, ref)}\n\n${name}\n${email}`)}`;
      return;
    }
    setStep("busy");
    key.current ||= newKey();
    try {
      const r = await post<{ ok?: boolean; at: string; mailed: boolean }>("/api/withdraw", { key: key.current, name, email, ref, lang });
      if (r.ok) return setDone(r);
      setError(r.error === "slow_down" ? t.pay.slow : w.err);
    } catch {
      setError(t.form.fail);
    }
    setStep("form");
  };

  if (done)
    return (
      <Layout>
        <section className="tone-base pay">
          <div className="wrap pay-done" role="status">
            <Check size={44} aria-hidden="true" />
            <h1 ref={head} tabIndex={-1} className="display sec-title">
              {w.okT}
            </h1>
            <p className="hero-sub">{fill(w.okS, new Date(done.at).toLocaleString(lang, { dateStyle: "long", timeStyle: "short" }))}</p>
            <p className="font-bold">{fill(w.statement, ref)}</p>
            <p className="pay-small">{done.mailed ? fill(w.mailed, email) : w.keep}</p>
            <TLink href="/" className="btn btn-acid">
              {t.nav.home}
            </TLink>
          </div>
        </section>
      </Layout>
    );

  return (
    <Layout>
      <section className="tone-base pay">
        <form method="post" className="wrap pay-narrow" onSubmit={submit}>
          <h1 ref={head} tabIndex={-1} className="display sec-title">
            {step === "form" ? w.title : w.check}
          </h1>
          {step === "form" ? (
            <>
              <p className="sub-lead">{w.sub}</p>
              <div className="pay-fields pay-fields-one">
                <label>
                  {w.name}
                  <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} autoComplete="name" />
                </label>
                <label>
                  {w.email}
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={160} autoComplete="email" />
                </label>
                <label>
                  {w.ref}
                  <input value={ref} onChange={(e) => setRef(e.target.value)} required minLength={3} maxLength={40} autoComplete="off" spellCheck={false} aria-describedby="ref-aide" />
                </label>
                <p id="ref-aide" className="pay-small">
                  {w.refHint}
                </p>
              </div>
            </>
          ) : (
            <div className="pay-quote">
              <b>{fill(w.statement, ref)}</b>
              <p>
                {name}
                <br />
                {email}
              </p>
            </div>
          )}
          {error && (
            <p role="alert" className="pay-err">
              {error}
            </p>
          )}
          <button type="submit" className="btn btn-acid pay-btn" disabled={step === "busy" || direct === null} aria-busy={step === "busy"}>
            {step === "form" ? <ArrowRight size={18} aria-hidden="true" /> : direct ? <Check size={18} aria-hidden="true" /> : <Mail size={18} aria-hidden="true" />}
            {step === "form" ? w.next : direct ? w.confirm : w.mail}
          </button>
          {step === "check" && (
            <button type="button" className="ask-back" onClick={() => setStep("form")}>
              {w.edit}
            </button>
          )}
        </form>
      </section>
    </Layout>
  );
}
