import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, Mail, Paper, Plus } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { CONTACT_EMAIL } from "../lib/site";
import { onQuotePreset } from "../lib/quoteEvents";
import { newKey, post, siteState } from "../lib/pay";
import TLink from "./TLink";

export default function ContactCTA() {
  const { t, lang } = useI18n();
  const s = t.simple;
  const c = t.contact;
  const f = t.form;
  const [step, setStep] = useState(0);
  const [trade, setTrade] = useState(-1);
  const [goals, setGoals] = useState<number[]>([]);
  const [offer, setOffer] = useState(-1);
  const [care, setCare] = useState(false);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState<"email" | "message" | null>(null);
  const [sent, setSent] = useState(false);
  const [contact, setContact] = useState("");
  const [trap, setTrap] = useState("");
  const [direct, setDirect] = useState(false);
  const [phase, setPhase] = useState<"" | "busy" | "ok" | "bad" | "fail">("");
  const key = useRef("");
  const head = useRef<HTMLHeadingElement>(null);
  const user = useRef(false);

  useEffect(
    () =>
      onQuotePreset((p) => {
        if (typeof p.offer === "number") setOffer(p.offer);
        if (p.care) setCare(true);
        if (p.like) setMessage(t.viewer.like.replace("{x}", p.like));
        if (p.shop) setMessage(t.tryit.ask.replace("{x}", p.shop));
        if (typeof p.trade === "number") {
          setTrade(p.trade);
          setStep(1);
        }
      }),
    [t]
  );

  useEffect(() => {
    if (!user.current) return;
    head.current?.focus({ preventScroll: true });
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: "instant" });
  }, [step]);

  useEffect(() => {
    siteState().then((x) => setDirect(x.leads));
  }, []);

  useEffect(() => {
    if (phase !== "ok") return;
    head.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [phase]);

  const go = (n: number) => {
    user.current = true;
    setStep(n);
  };

  const lbl = (l: string) => l.replace(/\s*[?¿]\s*/g, "").trim();
  const job = trade >= 0 ? s.trades[trade] : "";
  const offerName = offer >= 0 ? t.offers.items[offer].name : f.offerUnsure;
  const subject = [c.subject, job].filter(Boolean).join(" - ");
  const body = [
    f.hello,
    "",
    ...(message.trim() ? [message.trim(), ""] : []),
    ...(job ? [`${lbl(f.business)} : ${job}`] : []),
    ...(goals.length ? [`${lbl(s.needT)} : ${goals.map((g) => s.goals[g]).join(", ")}`] : []),
    `${lbl(f.offer)} : ${offerName}`,
    `${f.careLabel} : ${care ? f.yes : f.no}`,
    "",
    f.bye,
    name,
  ].join("\n");
  const enc = encodeURIComponent;
  const links = {
    mailto: `mailto:${CONTACT_EMAIL}?subject=${enc(subject)}&body=${enc(body)}`,
    gmail: `https://mail.google.com/mail/?view=cm&fs=1&to=${enc(CONTACT_EMAIL)}&su=${enc(subject)}&body=${enc(body)}`,
    outlook: `https://outlook.live.com/mail/0/deeplink/compose?to=${enc(CONTACT_EMAIL)}&subject=${enc(subject)}&body=${enc(body)}`,
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (step < 2) return go(step + 1);
    if (direct) {
      if (phase === "busy") return;
      setPhase("busy");
      key.current ||= newKey();
      try {
        const r = await post<{ ok?: boolean }>("/api/lead", {
          key: key.current,
          name,
          contact,
          trade: job,
          goals: goals.map((g) => s.goals[g]).join(", "),
          offer: offer >= 0 ? offerName : "",
          care,
          message,
          lang,
          site: trap,
        });
        setPhase(r.ok ? "ok" : r.error === "invalid" ? "bad" : "fail");
      } catch {
        setPhase("fail");
      }
      return;
    }
    window.location.href = links.mailto;
    setSent(true);
  };
  const copy = async (what: "email" | "message") => {
    try {
      await navigator.clipboard.writeText(what === "email" ? CONTACT_EMAIL : `${subject}\n\n${body}`);
      setCopied(what);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  };
  const toggle = (i: number) => setGoals((g) => (g.includes(i) ? g.filter((x) => x !== i) : [...g, i]));

  if (phase === "ok")
    return (
      <section id="contact" className="tone-base ask" aria-label={t.nav.contact}>
        <div className="wrap ask-in ask-ok" role="status">
          <Check size={44} aria-hidden="true" />
          <h1 ref={head} tabIndex={-1} className="display ask-q">
            {f.okT}
          </h1>
          <p className="outro-text">{f.okS}</p>
          <TLink href="/" className="btn btn-acid">
            {t.nav.home}
          </TLink>
        </div>
      </section>
    );

  return (
    <>
      <section id="contact" className="tone-base ask" aria-label={t.nav.contact}>
        <form onSubmit={submit} className="wrap ask-in">
          <h1 className="sr-only">{c.title}</h1>
          <p className="ask-bar" role="img" aria-label={`${step + 1} / 3`}>
            {[0, 1, 2].map((i) => (
              <i key={i} data-on={i <= step} />
            ))}
          </p>
          <div key={step} className="ask-step">
            <h2 ref={head} tabIndex={-1} className="display ask-q">
              {[s.startT, s.q2, s.q3][step]}
            </h2>
            {step === 0 && (
              <>
                <p className="outro-text">{s.startS}</p>
                <ul className="chips chips-pair">
                  {s.trades.map((x, i) => (
                    <li key={x} style={{ ["--i" as string]: i }}>
                      <button
                        type="button"
                        className="chip"
                        aria-pressed={trade === i}
                        onClick={() => {
                          setTrade(i);
                          go(1);
                        }}
                      >
                        {x}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {step === 1 && (
              <ul className="chips chips-check">
                {s.goals.map((x, i) => (
                  <li key={x} style={{ ["--i" as string]: i }}>
                    <button type="button" className="chip" aria-pressed={goals.includes(i)} onClick={() => toggle(i)}>
                      {goals.includes(i) ? <Check size={22} aria-hidden="true" /> : <Plus size={22} aria-hidden="true" />}
                      {x}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {step === 2 && (
              <div className="ask-fields">
                <label>
                  {f.name}
                  <input value={name} onChange={(e) => setName(e.target.value)} placeholder={f.namePh} autoComplete="name" required={direct} maxLength={80} />
                </label>
                {direct && (
                  <>
                    <label>
                      {f.contact}
                      <input value={contact} onChange={(e) => setContact(e.target.value)} autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} required maxLength={160} aria-invalid={phase === "bad"} />
                    </label>
                    <label className="ask-trap" aria-hidden="true">
                      Site
                      <input value={trap} onChange={(e) => setTrap(e.target.value)} tabIndex={-1} autoComplete="off" />
                    </label>
                  </>
                )}
                <label>
                  {f.message} <small>({s.optional})</small>
                  <textarea rows={message ? 3 : 2} value={message} onChange={(e) => setMessage(e.target.value)} />
                </label>
              </div>
            )}
          </div>
          <div className="ask-nav">
            {step > 0 && (
              <button type="button" className="ask-back" onClick={() => go(step - 1)}>
                <ArrowLeft size={18} aria-hidden="true" />
                {s.back}
              </button>
            )}
            {step === 1 && (
              <button type="submit" className="btn btn-acid">
                {s.cont}
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            )}
            {step === 2 && (
              <button type="submit" className="btn btn-acid" disabled={phase === "busy"} aria-busy={phase === "busy"}>
                {direct ? <ArrowRight size={18} aria-hidden="true" /> : <Mail size={18} aria-hidden="true" />}
                {direct ? f.now : f.send}
              </button>
            )}
          </div>
          {step === 2 && (
            <div className="ask-alt">
              {(phase === "bad" || phase === "fail") && (
                <p role="alert" className="pay-err">
                  {phase === "bad" ? f.contactErr : f.fail}
                </p>
              )}
              {sent && (
                <p role="status">
                  <b>{f.opened}</b>
                </p>
              )}
              {(!direct || phase === "fail") && (
                <p>
                  {f.webmail}{" "}
                  {direct && <a href={links.mailto}>E-mail</a>}
                  <a href={links.gmail} target="_blank" rel="noopener noreferrer">
                    Gmail
                  </a>
                  <a href={links.outlook} target="_blank" rel="noopener noreferrer">
                    Outlook
                  </a>
                  <button type="button" onClick={() => copy("message")}>
                    <span aria-live="polite">{copied === "message" ? f.copied : f.copy}</span>
                  </button>
                </p>
              )}
              <p>{direct ? f.stored : f.privacy}</p>
            </div>
          )}
        </form>
      </section>
      <section className="tone-base sec contact-more" aria-label={t.about.title}>
        <div className="wrap">
          <div>
            <h2 className="sub-title">{t.about.title}</h2>
            <p className="sub-lead">{t.hero.reply}</p>
            <p className="contact-mail">
              <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
              <button type="button" onClick={() => copy("email")} className="btn btn-line btn-sm">
                <Paper size={14} aria-hidden="true" />
                <span aria-live="polite">{copied === "email" ? c.copied : c.copy}</span>
              </button>
            </p>
          </div>
          <details className="faq-item prep-item" id="preparer">
            <summary>
              <span>{t.prep.link}</span>
              <Plus size={18} className="plus" aria-hidden="true" />
            </summary>
            <div className="prep-body">
              {t.prep.groups.map((g) => (
                <div key={g.title}>
                  <h3>{g.title}</h3>
                  <ul>
                    {g.items.map((it) => (
                      <li key={it}>{it}</li>
                    ))}
                  </ul>
                </div>
              ))}
              <p>{t.prep.setup}</p>
              <p className="meta">{t.prep.disclaimer}</p>
            </div>
          </details>
        </div>
      </section>
    </>
  );
}
