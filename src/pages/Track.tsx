import { use, useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, Check, Folder, Globe, TextBubble } from "@getpapillon/papicons";
import { nameOf } from "../../server/track.js";
import Layout from "../components/Layout";
import TLink from "../components/TLink";
import Mic from "../brief/Mic";
import { loadWords, readWords } from "../brief/words";
import { useI18n } from "../i18n";
import type { Lang } from "../i18n";
import { usePageMeta } from "../lib/head";
import { euro, fill, post } from "../lib/pay";
import { CONTACT_EMAIL } from "../lib/site";
import { How, Me, Secret, Signup, Start } from "../track/Account";
import { ACCOUNT } from "../track/accountWords";
import { BOT } from "../track/bot";
import { FILES } from "../track/fileWords";
import Hello from "../track/Hello";
import { Line, Tick } from "../track/Line";
import Now from "../track/Now";
import Talk from "../track/Talk";
import type { FileItem, Project, Space } from "../track/types";
import { TRACK } from "../track/words";
import "../brief/brief.css";
import "../track/track.css";

/* vrai seulement hors du site en ligne */
declare const __PREVIEW__: boolean;

type State = "load" | "closed" | "error" | "in" | "won" | "demo";
type Act = (x: Record<string, unknown>) => Promise<string>;

export default function Track() {
  const { t, lang } = useI18n();
  if (!readWords(lang)) use(loadWords(lang));
  const w = TRACK[lang];
  const a = ACCOUNT[lang];
  usePageMeta(`${w.title} | enzo.dev`, a.sum);
  const [state, setState] = useState<State>("load");
  const [space, setSpace] = useState<Space | null>(null);
  const [pick, setPick] = useState("");
  const [link, setLink] = useState("");
  const [stale, setStale] = useState(false);
  /* lien d'une demande sans compte : il faut dire qui on est */
  const [ask, setAsk] = useState("");
  const [locked, setLocked] = useState(false);
  /* compte supprimé à l'instant : on le dit une fois */
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem("enzo-dev-parti")) setGone(true);
    sessionStorage.removeItem("enzo-dev-parti");
  }, []);
  const head = useRef<HTMLHeadingElement>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/order");
      if (r.status === 503 || r.status === 404 || !r.headers.get("content-type")?.includes("json")) return setState((s) => (s === "load" ? "closed" : s));
      if (!r.ok) return setState((s) => (s === "in" ? s : "error"));
      const d: Space = await r.json();
      setSpace(d);
      setState("in");
    } catch {
      setState((s) => (s === "in" ? s : "error"));
    }
  }, []);
  useEffect(() => {
    const read = async () => {
      const pass = window.location.hash.slice(1);
      if (__PREVIEW__ && pass === "exemple") {
        /* depuis l'essai de la gestion : le même exemple, vu par le client */
        history.replaceState(null, "", window.location.pathname);
        const d = await import("../track/demo");
        setSpace(d.demoSpace(d.readDemo()));
        return setState("demo");
      }
      if (!pass.startsWith("demande.")) return setLink(pass);
      /* lien d'une demande : il s'ouvre seul sur l'appareil du client, jamais ailleurs */
      history.replaceState(null, "", window.location.pathname);
      const r = await post("/api/order", { do: "open", pass }).catch(() => ({ error: "fail" }));
      setAsk(r.error === "check" ? pass : "");
      setLocked(r.error === "account");
      setStale(Boolean(r.error) && !["check", "account"].includes(r.error ?? ""));
      setPick(pass.split(".")[1]);
      load();
    };
    const own = window.location.hash;
    read();
    if (!own.startsWith("#demande.") && !(__PREVIEW__ && own === "#exemple")) load();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [load]);
  /* l'étape change toute seule pendant que la page est ouverte */
  useEffect(() => {
    if (state !== "in") return;
    const look = () => document.visibilityState === "visible" && load();
    const id = window.setInterval(look, 20000);
    document.addEventListener("visibilitychange", look);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", look);
    };
  }, [state, load]);

  const demo = state === "demo" || state === "won";
  const show = async (won: boolean) => {
    if (!__PREVIEW__) return;
    const d = await import("../track/demo");
    setSpace(d.demoSpace(won ? d.resetDemo() : d.readDemo()));
    setState(won ? "won" : "demo");
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const act: Act = async (x) => {
    if (__PREVIEW__ && demo) {
      const d = await import("../track/demo");
      setSpace(d.demoSpace(d.actDemo(x)));
      return "";
    }
    const r = await post("/api/order", x).catch(() => ({ error: "fail" }));
    if (!r.error || r.error === "stage" || r.error === "login") await load();
    return !r.error ? "" : r.error === "stage" ? w.stage : r.error === "slow_down" ? w.slow : w.fail;
  };
  const entered = async () => {
    history.replaceState(null, "", window.location.pathname);
    setLink("");
    setAsk("");
    setLocked(false);
    setStale(false);
    await load();
    requestAnimationFrame(() => head.current?.focus());
  };

  const list = space?.projects ?? [];
  const p = list.find((x) => x.id === pick) ?? list[0];

  if (state === "won")
    return (
      <Layout>
        <section className="tone-base pay">
          <div className="wrap pay-done tk-won" role="status">
            <Tick />
            <h1 className="display sec-title">{t.pay.doneT}</h1>
            <p className="hero-sub">{fill(t.pay.doneS, euro(240))}</p>
            <Line stage="learn" lang={lang} />
            <Hello lang={lang} kind="paid" />
            <button type="button" className="btn btn-acid" onClick={() => show(false)}>
              {t.pay.track}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
            <p className="pay-small">{w.demo}</p>
          </div>
        </section>
      </Layout>
    );

  return (
    <Layout>
      <section className="tone-base tk" aria-busy={state === "load"}>
        <div className="wrap">
          {demo && (
            <div className="tk-demo">
              <p>{w.demo}</p>
              <button type="button" className="btn btn-ink btn-sm" onClick={() => (p?.stage === "online" ? show(true) : act({ do: "next" }))}>
                {p?.stage === "online" ? w.demoAgain : w.demoNext}
              </button>
            </div>
          )}
          {list.length > 1 && !link && !ask && !locked && (
            <div className="sort tk-list">
              {list.map((x) => (
                <button key={x.id} type="button" aria-pressed={x === p} onClick={() => setPick(x.id)}>
                  {x.label}, {x.ref}
                </button>
              ))}
            </div>
          )}
          {link || ask || locked || !p || !space ? (
            <>
              <h1 ref={head} tabIndex={-1} className="display phero-title">
                {link ? w.newT : ask ? a.youT : locked ? w.title : space?.email && state === "in" ? (space.name ? fill(a.hi, space.name) : a.okT) : w.title}
              </h1>
              {gone && (
                <p role="status" className="phero-lead">
                  {a.leave.ok}
                </p>
              )}
              {stale && (
                <p role="alert" className="pay-err">
                  {w.old}
                </p>
              )}
              {link ? (
                <Fresh pass={link} done={entered} />
              ) : ask ? (
                <Claim pass={ask} done={entered} />
              ) : locked ? (
                <>
                  <p role="alert" className="phero-lead">
                    {a.locked}
                  </p>
                  {space?.email && <p>{fill(a.as, space.email)}</p>}
                  <Enter mail={Boolean(space?.mail)} wait={state === "load"} done={entered} />
                </>
              ) : state === "closed" ? (
                <>
                  <p className="phero-lead">{w.closed}</p>
                  <div className="tk-row">
                    <a className="btn btn-acid" href={`mailto:${CONTACT_EMAIL}`}>
                      {w.write}
                    </a>
                    {__PREVIEW__ && (
                      <button type="button" className="btn btn-line" onClick={() => show(true)}>
                        {w.demoGo}
                      </button>
                    )}
                  </div>
                  <NoSite />
                </>
              ) : state === "error" ? (
                <p className="phero-lead">{w.fail}</p>
              ) : space?.email ? (
                <>
                  <p className="phero-lead">
                    {a.okT}. {a.okS}
                  </p>
                  <Start email={space.email} name={space.name ?? ""} done={entered} />
                  <Me email={space.email} name={space.name ?? ""} face={space.face} done={load}>
                    <Out done={load} />
                  </Me>
                </>
              ) : (
                <>
                  <p className="phero-lead">{a.sum}</p>
                  <Door mail={Boolean(space?.mail)} wait={state === "load"} old={stale} done={entered} />
                  <How />
                </>
              )}
            </>
          ) : (
            <View key={p.id} p={p} act={act} head={head} space={space} demo={demo} done={entered} next={() => (setPick(""), entered(), window.scrollTo({ top: 0, behavior: "instant" }))} reload={load} />
          )}
        </div>
      </section>
    </Layout>
  );
}

function View({ p, act, head, space, demo, done, next, reload }: { p: Project; act: Act; head: React.Ref<HTMLHeadingElement>; space: Space; demo: boolean; done: () => void; next: () => void; reload: () => void }) {
  const { lang } = useI18n();
  const w = TRACK[lang];
  const a = ACCOUNT[lang];
  const b = BOT[lang];
  const f = FILES[lang];
  const off = p.status !== "paid";
  const ask = p.stage === "ask";
  const no = ask && p.verdict === "no";
  const yes = ask && p.verdict === "yes" && !p.rest;
  /* sur téléphone : le site d'un côté, les messages de l'autre */
  const [tab, setTab] = useState(0);
  const [copied, setCopied] = useState(false);
  const go = (n: number) => {
    setTab(n);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const date = (s: string) => new Date(s).toLocaleDateString(lang, { day: "numeric", month: "long" });
  /* messages pas encore lus, et lecture notée quand ils sont à l'écran */
  const fresh = p.steps.filter((s) => s.by === "me" && (!p.seen || s.at > p.seen)).length;
  const [wide] = useState(() => window.matchMedia("(min-width: 1000px)").matches);
  useEffect(() => {
    if (!fresh || off || !(tab === 1 || wide)) return;
    const read = () => document.visibilityState === "visible" && act({ do: "seen", id: p.id, at: p.steps.findLast((s) => s.by === "me")?.at });
    read();
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fresh, tab, p.id]);
  const online = p.stage === "online" ? p.steps.findLast((s) => s.stage === "online" && s.link)?.link : "";
  const say = (x: { word: string; files: FileItem[]; link?: string }) => act({ do: "say", id: p.id, word: x.word, link: x.link, files: demo ? x.files : x.files.map((y) => y.id) });
  return (
    <div className="tk-app" data-tab={tab}>
      <div className="tk-main">
        <p className="tk-ref">
          {ask ? p.ref : fill(w.order, p.ref)}
          {p.label && `, ${p.label}`}
        </p>
        <div role="status">
          <h1 ref={head} tabIndex={-1} className="display phero-title tk-now" key={`${p.stage}${p.version}${p.verdict ?? ""}`}>
            {no ? a.noT : yes ? a.yesT : off ? w.refunded : p.paused ? b.pauseT : ask && p.rest ? f.offerT : nameOf(lang, p.stage, p.version)}
          </h1>
          <p className="phero-lead">{no ? a.noS : yes ? a.yesS : off ? w.refundedS : p.paused ? b.pauseS : ask && p.rest ? fill(f.offerS, euro(p.rest.amount)) : w.say[p.stage]}</p>
          {p.due && !off && !p.paused && <p className="tk-due">{fill(w.due, date(`${p.due}T12:00`))}</p>}
        </div>
        {!off && !ask && <Line stage={p.stage} lang={lang} />}
        {!off && p.stage === "review" && <Review p={p} act={act} />}
        {online && !off && (
          <a className="btn btn-acid tk-go" href={online} target="_blank" rel="noopener noreferrer">
            {w.visit}
            <ArrowRight size={18} aria-hidden="true" />
          </a>
        )}
        {p.rest && !ask && (
          <div className="tk-ask">
            <h2>{w.rest}</h2>
            <p>{fill(w.restS, euro(p.rest.amount))}</p>
            {demo ? null : (
              <TLink href={`/paiement?devis=${p.rest.code}`} className="btn btn-acid">
                {fill(w.restGo, euro(p.rest.amount))}
              </TLink>
            )}
          </div>
        )}
        {ask && (
          <div className="tk-row tk-go">
            {p.rest && (
              <TLink href={`/paiement?devis=${p.rest.code}`} className="btn btn-acid">
                {f.offerGo}
                <ArrowRight size={18} aria-hidden="true" />
              </TLink>
            )}
            <button type="button" className={`btn tk-open ${p.rest ? "btn-line" : "btn-acid"}`} onClick={() => go(1)}>
              <TextBubble size={18} aria-hidden="true" />
              {no ? f.msgs : f.talk}
            </button>
          </div>
        )}
        {ask && !demo && !space.email && !space.suggest && <Mine email={space.hint ?? ""} done={done} />}
        <div className="tk-grid">
          {(!ask || p.brief) && <Now p={p} lang={lang} />}
          <div className="tk-side">
            {!p.brief && !off && !no && ["ask", "learn", "sketch"].includes(p.stage) && (
              <div>
                <h2>{w.drawNo}</h2>
                <p>{w.drawS}</p>
                <TLink href="/configurateur" className="btn btn-line">
                  {w.drawGo}
                </TLink>
              </div>
            )}
            {p.files && !off && p.stage !== "online" && (
              <TLink href={p.files} className="btn btn-line">
                <Folder size={18} aria-hidden="true" />
                {w.files}
              </TLink>
            )}
            {p.link && !space.email && (
              <div>
                <h2>{f.keepT}</h2>
                <p>{f.keepS}</p>
                <button type="button" className="btn btn-line" onClick={() => navigator.clipboard.writeText(p.link!).then(() => setCopied(true), () => {})}>
                  {copied ? f.copied : f.keepGo}
                </button>
              </div>
            )}
            {p.pays.length > 0 && (
              <details className="tk-fold">
                <summary>{w.pays}</summary>
                <ul className="tk-pays">
                  {p.pays.map((x) => (
                    <li key={x.ref}>
                      <span>
                        {x.label}
                        <small>
                          {x.ref}, {date(x.at)}
                          {x.refunded > 0 && `, ${fill(w.back$, euro(x.refunded))}`}
                        </small>
                      </span>
                      <b className="tnum">{euro(x.amount)}</b>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </div>
        {!space.email && space.suggest && <Keep email={space.suggest} done={done} />}
        {space.email && !demo && (
          <details className="tk-fold tk-again">
            <summary>{a.again}</summary>
            <Start email={space.email} name={space.name ?? ""} done={next} />
          </details>
        )}
        {ask && !demo && <Drop act={act} id={p.id} />}
        {space.email && !demo && (
          <Me email={space.email} name={space.name ?? ""} face={space.face} done={reload}>
            <Out done={reload} />
          </Me>
        )}
      </div>
      <div className="tk-chat">
        {tab === 1 && <h1 className="sr-only">{f.msgs}</h1>}
        <Talk id={p.id} name={p.ref} stage={p.stage} version={p.version} due={p.due} at={p.at} steps={p.steps} seen={p.read} since={p.seen} who="Enzo" face={space.enzo} side="client" lang={lang} demo={demo} off={off || no} away={space.away} send={say} pick={off || no || !["ask", "learn", "sketch", "build"].includes(p.stage) ? undefined : (mock) => act({ do: "pick", id: p.id, mock })} />
      </div>
      <div className="tk-tabs" role="group" aria-label={w.title}>
        <button type="button" aria-pressed={tab === 0} onClick={() => go(0)}>
          <Globe size={22} aria-hidden="true" />
          {ask ? f.mine : f.site}
        </button>
        <button type="button" aria-pressed={tab === 1} onClick={() => go(1)}>
          <TextBubble size={22} aria-hidden="true" />
          {f.msgs}
          {fresh > 0 && tab === 0 && <mark className="tnum">{fresh}</mark>}
        </button>
      </div>
    </div>
  );
}

function Review({ p, act }: { p: Project; act: Act }) {
  const { lang } = useI18n();
  const w = TRACK[lang];
  const [mode, setMode] = useState<"" | "ok" | "fix">("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const v = String(p.version);
  const link = p.steps.findLast((s) => s.stage === "review" && s.link)?.link;
  const go = async (x: Record<string, unknown>) => {
    setBusy(true);
    setError(await act({ id: p.id, version: p.version, ...x }));
    setBusy(false);
  };
  return (
    <div className="tk-ask">
      {link && (
        <a className="btn btn-acid" href={link} target="_blank" rel="noopener noreferrer">
          {fill(w.see, v)}
          <ArrowRight size={18} aria-hidden="true" />
        </a>
      )}
      {mode === "ok" ? (
        <div className="tk-step">
          <p>
            <b>{fill(w.sure, v)}</b>
          </p>
          <div className="tk-row">
            <button type="button" className="btn btn-ink" disabled={busy} aria-busy={busy} onClick={() => go({ do: "ok" })} autoFocus>
              <Check size={18} aria-hidden="true" />
              {w.sureYes}
            </button>
            <button type="button" className="btn btn-line" onClick={() => setMode("")}>
              {w.back}
            </button>
          </div>
        </div>
      ) : mode === "fix" ? (
        <Write label={w.what} send={(word) => go({ do: "fix", word })} busy={busy} back={() => setMode("")} />
      ) : (
        <div className="tk-row">
          <button type="button" className="btn btn-line" onClick={() => setMode("ok")}>
            <Check size={18} aria-hidden="true" />
            {w.yes}
          </button>
          <button type="button" className="btn btn-line" onClick={() => setMode("fix")}>
            {w.no}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="pay-err">
          {error}
        </p>
      )}
    </div>
  );
}

/* Rien n'est payé : la personne efface sa demande quand elle veut. */
function Drop({ id, act }: { id: string; act: Act }) {
  const { lang } = useI18n();
  const a = ACCOUNT[lang];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <details className="tk-more">
      <summary>{a.drop.t}</summary>
      <p>{a.drop.s}</p>
      {error && (
        <p role="alert" className="pay-err">
          {error}
        </p>
      )}
      <button
        type="button"
        className="btn btn-line"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(await act({ do: "drop", id }));
          setBusy(false);
        }}
      >
        {a.drop.go}
      </button>
    </details>
  );
}

/* visiteur arrivé ici sans projet : il repart vers la demande */
function NoSite() {
  const { t } = useI18n();
  return (
    <p className="tk-new">
      <TLink href="/configurateur" className="link">
        {t.nav.cta}
      </TLink>
    </p>
  );
}

function Write({ label, send, busy, back }: { label: string; send: (word: string) => void; busy: boolean; back: () => void }) {
  const { lang } = useI18n();
  const w = TRACK[lang];
  const [word, setWord] = useState("");
  return (
    <form method="post"
      className="tk-step"
      onSubmit={(e) => {
        e.preventDefault();
        if (word.trim()) send(word);
      }}
    >
      <div className="bf-say-in">
        <label className="bf-field">
          <span>{label}</span>
          <textarea rows={4} value={word} onChange={(e) => setWord(e.target.value)} maxLength={4000} required autoFocus />
        </label>
        <Mic w={readWords(lang)} name={label} value={word} set={setWord} max={4000} />
      </div>
      <div className="tk-row">
        <button type="submit" className="btn btn-ink" disabled={busy} aria-busy={busy}>
          {w.send}
        </button>
        <button type="button" className="btn btn-line" onClick={back}>
          {w.back}
        </button>
      </div>
    </form>
  );
}

const errorOf = (w: (typeof TRACK)["fr"], e: string, lang: Lang) => (e === "login" ? w.bad : e === "slow_down" ? w.slow : e === "exists" ? w.exists : e === "link" ? w.old : e === "short" ? w.passS : e === "weak" ? ACCOUNT[lang].secret.weak : w.fail);

/* L'e-mail est posé dans le formulaire pour que le téléphone propose d'enregistrer les deux. */
function Pass({ email, ask, go, extra }: { email: string; ask?: boolean; go: string; extra: Record<string, unknown> & { done: () => void } }) {
  const { lang } = useI18n();
  const w = TRACK[lang];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { done, ...rest } = extra;
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const r = await post("/api/order", { do: "join", password: String(f.get("password")), email: String(f.get("email")), ...rest }).catch(() => ({ error: "fail" }));
    setBusy(false);
    if (r.error) return setError(r.error === "contact" ? ACCOUNT[lang].freshNo : errorOf(w, r.error, lang));
    done();
  };
  return (
    <form method="post" className="tk-form" onSubmit={send}>
      {!ask && <input type="email" name="email" value={email} autoComplete="username" readOnly hidden />}
      <div className="pay-fields pay-fields-one">
        {ask && (
          <label>
            {w.mail}
            <input type="email" name="email" required maxLength={160} autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false} />
          </label>
        )}
        <Secret fresh />
      </div>
      {error && (
        <p role="alert" className="pay-err">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-ink" disabled={busy} aria-busy={busy}>
        {go}
      </button>
    </form>
  );
}

/* Première visite : créer son compte. Déjà un compte : entrer. */
function Door({ mail, wait, old, done }: { mail: boolean; wait: boolean; old: boolean; done: () => void }) {
  const { lang } = useI18n();
  const a = ACCOUNT[lang];
  const [on, setOn] = useState(0);
  const [who, setWho] = useState("");
  const enter = on === 1 || (on === 0 && old);
  return (
    <div className="ac-door">
      <div className="sort" role="group" aria-label={TRACK[lang].title}>
        <button type="button" aria-pressed={!enter} onClick={() => setOn(2)}>
          {a.make}
        </button>
        <button type="button" aria-pressed={enter} onClick={() => setOn(1)}>
          {a.have}
        </button>
      </div>
      {enter ? <Enter key={who} mail={mail} wait={wait} done={done} email={who} /> : <Signup done={done} enter={(x) => (setWho(x), setOn(1))} />}
    </div>
  );
}

/* Une demande déjà envoyée : le compte la rend disponible partout. */
function Mine({ email, done }: { email: string; done: () => void }) {
  const { lang } = useI18n();
  const a = ACCOUNT[lang];
  const [who, setWho] = useState<string | null>(null);
  return (
    <div className="tk-ask">
      <h2>{who === null ? a.make : a.have}</h2>
      <p>{a.keepS}</p>
      {who === null ? <Signup email={email} done={done} enter={setWho} /> : <Enter mail={false} wait={false} done={done} email={who} bare />}
      <button type="button" className="ask-back" onClick={() => setWho(who === null ? email : null)}>
        {who === null ? a.have : a.make}
      </button>
    </div>
  );
}

function Keep({ email, done }: { email: string; done: () => void }) {
  const { lang } = useI18n();
  const w = TRACK[lang];
  return (
    <div className="tk-ask">
      <h2>{w.keepT}</h2>
      <p>{fill(w.keepS, email)}</p>
      <Pass email={email} go={w.keep} extra={{ done }} />
      <Lost first={w.have} done={done} email={email} />
    </div>
  );
}

/* Une adresse déjà connue : le client entre avec son mot de passe, sans quitter la page. */
function Lost({ first, email, done }: { first: string; email: string; done: () => void }) {
  return (
    <details className="tk-more">
      <summary>{first}</summary>
      <Enter mail={false} wait={false} done={done} email={email} bare />
    </details>
  );
}

/* Un lien transmis à quelqu'un d'autre n'ouvre rien : il faut les coordonnées de la demande. */
function Claim({ pass, done }: { pass: string; done: () => void }) {
  const { lang } = useI18n();
  const w = TRACK[lang];
  const a = ACCOUNT[lang];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const contact = String(new FormData(e.currentTarget).get("contact"));
    setBusy(true);
    const r = await post("/api/order", { do: "open", pass, contact }).catch(() => ({ error: "fail" }));
    setBusy(false);
    if (r.error) return setError(r.error === "contact" || r.error === "check" ? a.youNo : r.error === "account" ? a.locked : errorOf(w, r.error, lang));
    done();
  };
  return (
    <>
      <p className="phero-lead">{a.youS}</p>
      <form method="post" className="tk-form" onSubmit={send}>
        <div className="pay-fields pay-fields-one">
          <label>
            {a.youL}
            <input name="contact" required maxLength={160} autoComplete="email" autoCapitalize="none" spellCheck={false} />
          </label>
        </div>
        {error && (
          <p role="alert" className="pay-err">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-acid" disabled={busy} aria-busy={busy}>
          {a.youGo}
        </button>
      </form>
    </>
  );
}

function Fresh({ pass, done }: { pass: string; done: () => void }) {
  const { lang } = useI18n();
  const w = TRACK[lang];
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    post<{ email?: string }>("/api/order", { do: "peek", pass }).then(
      (r) => (r.email ? setEmail(r.email) : setError(errorOf(w, r.error ?? "", lang))),
      () => setError(w.fail)
    );
  }, [pass, w, lang]);
  if (error)
    return (
      <>
        <p role="alert" className="phero-lead">
          {error}
        </p>
        <div className="tk-row">
          <a className="btn btn-acid" href={`mailto:${CONTACT_EMAIL}`}>
            {w.write}
          </a>
          <button type="button" className="btn btn-line" onClick={done}>
            {w.enter}
          </button>
        </div>
      </>
    );
  if (!email) return null;
  return (
    <>
      <p className="phero-lead">{fill(ACCOUNT[lang].freshS, email)}</p>
      <Pass email="" ask go={w.enter} extra={{ pass, done }} />
    </>
  );
}

function Enter({ mail, wait, done, email = "", bare }: { mail: boolean; wait: boolean; done: () => void; email?: string; bare?: boolean }) {
  const { lang } = useI18n();
  const w = TRACK[lang];
  const [who, setWho] = useState(email);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [said, setSaid] = useState("");
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password"));
    setBusy(true);
    const r = await post("/api/order", { do: "login", email: who, password }).catch(() => ({ error: "fail" }));
    setBusy(false);
    if (r.error) return setError(errorOf(w, r.error, lang));
    setError("");
    done();
  };
  const forgot = async () => {
    setBusy(true);
    const r = await post<{ mail?: boolean }>("/api/order", { do: "forgot", email: who }).catch(() => ({ error: "fail", mail: false }));
    setBusy(false);
    setSaid(r.error ? (r.error === "email" ? w.bad : errorOf(w, r.error, lang)) : r.mail ? w.lostOk : w.lostNo);
  };
  return (
    <form method="post" className="tk-form" onSubmit={send}>
      <div className="pay-fields pay-fields-one">
        <label>
          {w.mail}
          <input type="email" name="email" value={who} onChange={(e) => setWho(e.target.value)} required maxLength={160} autoComplete="username" inputMode="email" />
        </label>
        <Secret />
      </div>
      {error && (
        <p role="alert" className="pay-err">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-acid" disabled={busy || wait} aria-busy={busy}>
        {w.enter}
      </button>
      {!bare && (
        <details className="tk-more">
          <summary>{w.lost}</summary>
          {mail ? (
            <button type="button" className="btn btn-line" onClick={forgot} disabled={busy || !who}>
              {w.lostGo}
            </button>
          ) : (
            <p>
              {w.lostNo} <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            </p>
          )}
          <p role="status">{said}</p>
        </details>
      )}
    </form>
  );
}

function Out({ done }: { done: () => void }) {
  const { lang } = useI18n();
  return (
    <button
      type="button"
      className="ask-back"
      onClick={async () => {
        await post("/api/order", { do: "logout" }).catch(() => null);
        done();
      }}
    >
      {TRACK[lang].out}
    </button>
  );
}
