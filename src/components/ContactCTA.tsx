import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, Mail, Paper, Plus, TextBubble } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { CONTACT_EMAIL } from "../lib/site";
import { onQuotePreset } from "../lib/quoteEvents";
import { fill, newKey, post, reachable, siteState } from "../lib/pay";
import Hello from "../track/Hello";
import { FILES } from "../track/fileWords";
import TLink from "./TLink";

const DRAFT = "enzo-demande";
const LAST = 3;

/* Une page rechargée ne fait rien perdre. Le nom et le contact ne sont jamais gardés. */
interface Draft {
  step: number;
  trade: number;
  goals: number[];
  when: number;
  offer: number;
  care: boolean;
  message: string;
  current: string;
}

function readDraft(): Draft | null {
  try {
    const d = JSON.parse(sessionStorage.getItem(DRAFT) ?? "null");
    return d && Array.isArray(d.goals) && typeof d.trade === "number" ? d : null;
  } catch {
    return null;
  }
}

function writeDraft(d: Draft | null) {
  try {
    if (d) sessionStorage.setItem(DRAFT, JSON.stringify(d));
    else sessionStorage.removeItem(DRAFT);
  } catch {
    /* navigation privée : le brouillon n'est pas gardé */
  }
}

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
  const [when, setWhen] = useState(-1);
  const [current, setCurrent] = useState("");
  const [bad, setBad] = useState<{ name?: boolean; contact?: boolean }>({});
  const [no, setNo] = useState("");
  const [mailed, setMailed] = useState(false);
  const loaded = useRef(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const contactRef = useRef<HTMLInputElement>(null);
  const [trap, setTrap] = useState("");
  const [direct, setDirect] = useState(false);
  const [phase, setPhase] = useState<"" | "busy" | "ok" | "bad" | "fail">("");
  const key = useRef("");
  const head = useRef<HTMLHeadingElement>(null);
  const user = useRef(false);

  useEffect(() => {
    const d = readDraft();
    if (d) {
      setTrade(d.trade);
      setGoals(d.goals);
      setWhen(d.when ?? -1);
      setOffer(d.offer ?? -1);
      setCare(d.care === true);
      setMessage(d.message ?? "");
      setCurrent(d.current ?? "");
      setStep(Math.min(LAST, Math.max(0, d.step | 0)));
    }
  }, []);

  useEffect(() => {
    /* le premier passage laisse le temps au brouillon d'arriver */
    if (!loaded.current) {
      loaded.current = true;
      return;
    }
    if (phase !== "ok") writeDraft({ step, trade, goals, when, offer, care, message, current });
  }, [step, trade, goals, when, offer, care, message, current, phase]);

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
    ...(when >= 0 ? [`${lbl(f.deadline)} : ${f.deadlines[when]}`] : []),
    ...(current.trim() ? [`${f.site} : ${current.trim()}`] : []),
    ...(goals.length ? [`${f.needs} : ${goals.map((g) => s.goals[g]).join(", ")}`] : []),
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
    if (step < LAST) return go(step + 1);
    if (direct) {
      const wrong = { name: !name.trim(), contact: !reachable(contact) };
      setBad(wrong);
      if (wrong.name) return nameRef.current?.focus();
      if (wrong.contact) return contactRef.current?.focus();
    }
    if (direct) {
      if (phase === "busy") return;
      setPhase("busy");
      key.current ||= newKey();
      try {
        const r = await post<{ ok?: boolean; ref?: string; mailed?: boolean }>("/api/lead", {
          key: key.current,
          name,
          contact,
          trade: job,
          goals: goals.map((g) => s.goals[g]).join(", "),
          offer: offer >= 0 ? offerName : "",
          care,
          when: when >= 0 ? f.deadlines[when] : "",
          current,
          message,
          lang,
          site: trap,
        });
        if (r.ok) {
          writeDraft(null);
          setNo(r.ref ?? "");
          setMailed(Boolean(r.mailed));
        }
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
          <Hello lang={lang} kind="lead" />
          {no && <p className="pay-ref tnum">{fill(f.refLine, no)}</p>}
          {mailed && <p>{fill(f.mailed, contact.trim())}</p>}
          <div className="ask-prep">
            <h2 className="sub-title">{f.prepT}</h2>
            <ul>
              {t.prep.groups[3].items.slice(1, 5).map((x) => (
                <li key={x}>
                  <Check size={18} aria-hidden="true" />
                  {x}
                </li>
              ))}
            </ul>
          </div>
          <p>{FILES[lang].talkS}</p>
          <TLink href="/suivi" className="btn btn-acid">
            <TextBubble size={18} aria-hidden="true" />
            {FILES[lang].talk}
          </TLink>
        </div>
      </section>
    );

  const recap: [string, string, number][] = [
    [lbl(f.business), job, 0],
    [f.needs, goals.map((g) => s.goals[g]).join(", "), 1],
    [lbl(f.deadline), when >= 0 ? f.deadlines[when] : "", 2],
  ];
  const summary = (
    <aside className="ask-sum" aria-label={f.recapT}>
      <h2>{f.recapT}</h2>
      {recap.some(([, v]) => v) || offer >= 0 || care ? (
        <dl>
          {recap.map(([k, v, n]) =>
            v ? (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
                <button type="button" onClick={() => go(n)} aria-label={`${t.withdraw.edit}, ${k}`}>
                  {t.withdraw.edit}
                </button>
              </div>
            ) : null
          )}
          {offer >= 0 && (
            <div>
              <dt>{f.offer}</dt>
              <dd>
                {offerName}
                {t.offers.items[offer].price ? `, ${t.offers.from} ${t.offers.items[offer].price}` : `, ${t.offers.onQuote.toLowerCase()}`}
              </dd>
            </div>
          )}
          {care && (
            <div>
              <dt>{f.careLabel}</dt>
              <dd>
                {t.care.price} {t.care.period}
              </dd>
            </div>
          )}
        </dl>
      ) : (
        <p>{f.recapS}</p>
      )}
    </aside>
  );

  return (
    <>
      <section id="contact" className="tone-base ask" aria-label={t.nav.contact}>
        <form onSubmit={submit} className="wrap ask-in" noValidate data-last={step === LAST || undefined}>
          <h1 className="sr-only">{c.title}</h1>
          <p className="ask-bar" role="img" aria-label={`${step + 1} / ${LAST + 1}`}>
            {[0, 1, 2, 3].map((i) => (
              <i key={i} data-on={i <= step} />
            ))}
          </p>
          <div key={step} className="ask-step" data-moved={user.current || undefined}>
            <h2 ref={head} tabIndex={-1} className="display ask-q">
              {[s.startT, s.q2, f.deadline, s.q3][step]}
            </h2>
            {step === 0 && (
              <>
                <p className="outro-text">{s.startS}</p>
                <p className="ask-draw">
                  {t.brief.t}{" "}
                  <TLink href="/configurateur" className="outro-draw">
                    {t.brief.go}
                    <ArrowRight size={18} aria-hidden="true" />
                  </TLink>
                </p>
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
              <ul className="chips chips-pair chips-when">
                {f.deadlines.map((x, i) => (
                  <li key={x} style={{ ["--i" as string]: i }}>
                    <button
                      type="button"
                      className="chip"
                      aria-pressed={when === i}
                      onClick={() => {
                        setWhen(i);
                        go(3);
                      }}
                    >
                      {x}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {step === LAST && (
              <div className="ask-fields">
                <label>
                  {f.name}
                  <input ref={nameRef} value={name} onChange={(e) => setName(e.target.value)} placeholder={f.namePh} autoComplete="name" required={direct} maxLength={80} aria-invalid={bad.name || undefined} aria-describedby={bad.name ? "err-nom" : undefined} />
                  {bad.name && (
                    <span id="err-nom" role="alert" className="ask-err">
                      {f.nameErr}
                    </span>
                  )}
                </label>
                {direct && (
                  <>
                    <label>
                      {f.contact}
                      <input ref={contactRef} value={contact} onChange={(e) => setContact(e.target.value)} autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} required maxLength={160} aria-invalid={bad.contact || undefined} aria-describedby={bad.contact ? "err-contact" : undefined} />
                      {bad.contact && (
                        <span id="err-contact" role="alert" className="ask-err">
                          {f.contactErr}
                        </span>
                      )}
                    </label>
                    <label className="ask-trap" aria-hidden="true">
                      Site
                      <input value={trap} onChange={(e) => setTrap(e.target.value)} tabIndex={-1} autoComplete="off" />
                    </label>
                  </>
                )}
                {goals.includes(4) && (
                  <label>
                    {f.site} <small>({s.optional})</small>
                    <input value={current} onChange={(e) => setCurrent(e.target.value)} inputMode="url" autoComplete="url" autoCapitalize="none" spellCheck={false} maxLength={200} />
                  </label>
                )}
                <label>
                  {f.message} <small>({s.optional})</small>
                  <textarea rows={message ? 3 : 2} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={3000} />
                </label>
                <label className="ask-pick">
                  {f.offer}
                  <select value={offer} onChange={(e) => setOffer(Number(e.target.value))}>
                    <option value={-1}>{f.offerUnsure}</option>
                    {t.offers.items.map((o, i) => (
                      <option key={o.name} value={i}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="pay-terms">
                  <input type="checkbox" checked={care} onChange={(e) => setCare(e.target.checked)} />
                  <span>{f.care}</span>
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
            {(step === 1 || step === 2) && (
              <button type="submit" className="btn btn-acid">
                {s.cont}
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            )}
            {step === LAST && (
              <button type="submit" className="btn btn-acid" disabled={phase === "busy"} aria-busy={phase === "busy"}>
                {direct ? <ArrowRight size={18} aria-hidden="true" /> : <Mail size={18} aria-hidden="true" />}
                {direct ? f.now : f.send}
              </button>
            )}
          </div>
          {step === LAST && (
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
          {summary}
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
