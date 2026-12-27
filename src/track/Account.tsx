import { useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, TextBubble } from "@getpapillon/papicons";
import TLink from "../components/TLink";
import { useI18n } from "../i18n";
import { act as mark } from "../lib/measure";
import { fill, post } from "../lib/pay";
import { ACCOUNT } from "./accountWords";
import { FacePick } from "./Face";
import { TRACK } from "./words";

const mailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim());

/* Un seul mot de passe à taper : on peut le relire au lieu de le répéter. */
export function Secret({ fresh, name = "password", label }: { fresh?: boolean; name?: string; label?: string }) {
  const { lang } = useI18n();
  const w = TRACK[lang];
  const a = ACCOUNT[lang];
  const id = useId();
  const [seen, setSeen] = useState(false);
  return (
    <div className="ac-pass">
      <label htmlFor={id}>{label ?? w.pass}</label>
      <span>
        <input id={id} type={seen ? "text" : "password"} name={name} required minLength={fresh ? 8 : undefined} maxLength={200} autoComplete={fresh ? "new-password" : "current-password"} autoCapitalize="none" spellCheck={false} aria-describedby={fresh ? `${id}s` : undefined} />
        <button type="button" onClick={() => setSeen(!seen)} aria-label={`${seen ? a.hide : a.show}, ${label ?? w.pass}`}>
          {seen ? a.hide : a.show}
        </button>
      </span>
      {fresh && <small id={`${id}s`}>{w.passS}</small>}
    </div>
  );
}

function Nick({ value = "" }: { value?: string }) {
  const a = ACCOUNT[useI18n().lang];
  return (
    <label>
      {a.nick}
      <input name="nick" defaultValue={value} required minLength={2} maxLength={40} autoComplete="nickname" />
      <small>{a.nickS}</small>
    </label>
  );
}

/* Qui est connecté, et son pseudo, qu'il change quand il veut. */
export function Me({ email, name, face, done, children }: { email: string; name: string; face?: string | null; done: () => void; children: React.ReactNode }) {
  const { lang } = useI18n();
  const w = TRACK[lang];
  const a = ACCOUNT[lang];
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nick = String(new FormData(e.currentTarget).get("nick"));
    setBusy(true);
    const r = await post("/api/order", { do: "name", name: nick }).catch(() => ({ error: "fail" }));
    setBusy(false);
    setError(!r.error ? "" : r.error === "slow_down" ? w.slow : r.error === "name" ? a.nickBad : w.fail);
    if (r.error) return;
    setOpen(false);
    done();
  };
  return (
    <div className="tk-foot ac-me">
      <FacePick src={face} name={name || email} words={a.face} done={done} />
      {name && <b>{name}</b>}
      <p>{fill(a.as, email)}</p>
      <details className="tk-more" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary>{a.nickGo}</summary>
        <form method="post" className="tk-form" onSubmit={send}>
          <div className="pay-fields pay-fields-one">
            <Nick key={name} value={name} />
          </div>
          {error && (
            <p role="alert" className="pay-err">
              {error}
            </p>
          )}
          <button type="submit" className="btn btn-line" disabled={busy} aria-busy={busy}>
            {a.save}
          </button>
        </form>
      </details>
      <Renew email={email} />
      <Leave />
      {children}
    </div>
  );
}

function Renew({ email }: { email: string }) {
  const { lang } = useI18n();
  const w = TRACK[lang];
  const a = ACCOUNT[lang].secret;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState(false);
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy(true);
    setOk(false);
    const r = await post("/api/order", { do: "secret", old: String(f.get("old")), password: String(f.get("password")) }).catch(() => ({ error: "fail" }));
    setBusy(false);
    setError(!r.error ? "" : r.error === "login" ? ACCOUNT[lang].leave.bad : r.error === "weak" ? a.weak : r.error === "short" ? w.passS : r.error === "slow_down" ? w.slow : w.fail);
    if (r.error) return;
    form.reset();
    setOk(true);
  };
  return (
    <details className="tk-more">
      <summary>{a.t}</summary>
      <form method="post" className="tk-form" onSubmit={send}>
        <input type="email" name="email" value={email} autoComplete="username" readOnly hidden />
        <div className="pay-fields pay-fields-one">
          <Secret name="old" label={a.old} />
          <Secret fresh label={a.fresh} />
        </div>
        {error && (
          <p role="alert" className="pay-err">
            {error}
          </p>
        )}
        {ok && <p role="status">{a.ok}</p>}
        <button type="submit" className="btn btn-line" disabled={busy} aria-busy={busy}>
          {a.go}
        </button>
      </form>
    </details>
  );
}

/* Partir, sans demander la permission : le mot de passe suffit. */
function Leave() {
  const { lang } = useI18n();
  const w = TRACK[lang];
  const a = ACCOUNT[lang];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password"));
    setBusy(true);
    const r = await post("/api/order", { do: "leave", password }).catch(() => ({ error: "fail" }));
    setBusy(false);
    if (r.error) return setError(r.error === "login" ? a.leave.bad : r.error === "slow_down" ? w.slow : w.fail);
    sessionStorage.setItem("enzo-dev-parti", "1");
    window.location.reload();
  };
  return (
    <details className="tk-more">
      <summary>{a.leave.t}</summary>
      <form method="post" className="tk-form" onSubmit={send}>
        <p>{a.leave.s}</p>
        <div className="pay-fields pay-fields-one">
          <Secret />
        </div>
        {error && (
          <p role="alert" className="pay-err">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-ink" disabled={busy} aria-busy={busy}>
          {a.leave.go}
        </button>
      </form>
    </details>
  );
}

export function Signup({ email = "", done, enter }: { email?: string; done: () => void; enter?: (email: string) => void }) {
  const { lang } = useI18n();
  const w = TRACK[lang];
  const a = ACCOUNT[lang];
  const [who, setWho] = useState(email);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [taken, setTaken] = useState(false);
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!mailOk(who)) return setError(a.mailBad);
    setBusy(true);
    const r = await post("/api/order", { do: "signup", name: String(f.get("nick")), email: who, password: String(f.get("password")), site: String(f.get("site")) }).catch(() => ({ error: "fail" }));
    setBusy(false);
    setTaken(r.error === "exists");
    if (r.error) return setError(r.error === "exists" ? a.exists : r.error === "email" ? a.mailBad : r.error === "name" ? a.nickBad : r.error === "short" ? w.passS : r.error === "weak" ? a.secret.weak : r.error === "slow_down" ? w.slow : w.fail);
    mark("compte créé");
    done();
  };
  return (
    <form method="post" className="tk-form" onSubmit={send}>
      <div className="pay-fields pay-fields-one">
        <Nick />
        <label>
          {w.mail}
          <input type="email" name="email" value={who} onChange={(e) => setWho(e.target.value)} required maxLength={160} autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false} />
          <small>{a.mailS}</small>
        </label>
        <Secret fresh />
        <input type="text" name="site" tabIndex={-1} autoComplete="off" aria-hidden="true" className="ac-trap" />
      </div>
      {error && (
        <p role="alert" className="pay-err">
          {error}
        </p>
      )}
      <div className="tk-row">
        <button type="submit" className="btn btn-acid" disabled={busy} aria-busy={busy}>
          {a.make}
        </button>
        {taken && enter && (
          <button type="button" className="btn btn-line" onClick={() => enter(who)}>
            {w.enter}
          </button>
        )}
      </div>
      <p className="ac-free">
        {a.free}{" "}
        <TLink href="/confidentialite" className="link">
          {a.data}
        </TLink>
      </p>
    </form>
  );
}

export function How() {
  const { lang } = useI18n();
  const a = ACCOUNT[lang];
  return (
    <div className="ac-how">
      <h2>{a.howT}</h2>
      <ol>
        {a.how.map(([title, text]) => (
          <li key={title}>
            <b>{title}</b>
            <span>{text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* Compte neuf : dessiner son site, ou écrire tout de suite. */
export function Start({ email, name, done }: { email: string; name: string; done: () => void }) {
  const { lang } = useI18n();
  const w = TRACK[lang];
  const a = ACCOUNT[lang];
  const key = useRef(crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const message = String(f.get("message")).trim();
    if (!message) return;
    setBusy(true);
    const r = await post("/api/lead", { key: key.current, name: name || email.split("@")[0], contact: email, message, lang, talk: true, want: String(f.get("want") ?? "") }).catch(() => ({ error: "fail" }));
    setBusy(false);
    if (r.error) return setError(r.error === "slow_down" ? w.slow : w.fail);
    done();
  };
  return (
    <div className="ac-start">
      <div>
        <h2>{a.drawT}</h2>
        <p>{a.drawS}</p>
        <TLink href="/configurateur" className="btn btn-acid">
          {a.drawT}
          <ArrowRight size={18} aria-hidden="true" />
        </TLink>
      </div>
      <form method="post" className="tk-form" onSubmit={send}>
        <h2>{a.askT}</h2>
        <p>{a.askS}</p>
        <fieldset className="ac-want">
          <legend>{a.wantT}</legend>
          {Object.entries(a.wants).map(([k, x]) => (
            <label key={k}>
              <input type="radio" name="want" value={k} required />
              <span>{x}</span>
            </label>
          ))}
        </fieldset>
        <div className="pay-fields pay-fields-one">
          <label>
            {a.msg}
            <textarea name="message" rows={4} required maxLength={3000} />
          </label>
        </div>
        {error && (
          <p role="alert" className="pay-err">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-line" disabled={busy} aria-busy={busy}>
          <TextBubble size={18} aria-hidden="true" />
          {busy ? a.sending : a.send}
        </button>
      </form>
    </div>
  );
}
