import { use, useEffect, useRef, useState } from "react";
import { ArrowRight } from "@getpapillon/papicons";
import Layout from "../components/Layout";
import TLink from "../components/TLink";
import { useI18n } from "../i18n";
import { usePageMeta } from "../lib/head";
import Media from "../brief/Media";
import Mic from "../brief/Mic";
import { picked } from "../brief/model";
import type { Answers } from "../brief/model";
import { loadWords, readWords } from "../brief/words";
import "../brief/brief.css";

/* Page ouverte depuis le lien personnel envoyé au client : #laissez-passer. */
export default function Files() {
  const { t, lang } = useI18n();
  if (!readWords(lang)) use(loadWords(lang));
  const w = readWords(lang);
  const s = w.share;
  usePageMeta(`${s.h1} | enzo.dev`, s.lead);
  const [pass, setPass] = useState<string | null>(null);
  const [a, setA] = useState<Answers>({});
  const [note, setNote] = useState("");
  const [trap, setTrap] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const read = () => setPass(window.location.hash.slice(1));
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  useEffect(() => {
    if (!done) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    head.current?.focus({ preventScroll: true });
  }, [done]);

  const send = async () => {
    if (!a.drive) return setError(w.refs.badLink);
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/drive", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pass, url: a.drive, assets: picked(a, "assets"), note, site: trap }) });
      if (r.ok) setDone(true);
      else setError(r.status === 403 ? s.old : r.status === 429 ? w.recap.slow : r.status === 400 ? w.refs.badLink : s.fail);
    } catch {
      setError(s.fail);
    }
    setBusy(false);
  };

  return (
    <Layout>
      <section className="tone-base phero files">
        <div className="wrap">
          <h1 ref={head} tabIndex={-1} className="display phero-title">
            {done ? s.okT : s.h1}
          </h1>
          <p className="phero-lead">{done ? s.okS : s.lead}</p>
          {done ? (
            <TLink href="/" className="btn btn-acid files-go">
              {t.nav.home}
            </TLink>
          ) : (
            <>
              <Media a={a} w={w} set={(k, v) => (setError(""), setA((x) => ({ ...x, [k]: v })))} toggle={(k, id) => setA((x) => ({ ...x, [k]: picked(x, k).includes(id) ? picked(x, k).filter((y) => y !== id) : [...picked(x, k), id] }))} />
              {pass === "" ? (
                <p className="bf-note">{s.need}</p>
              ) : (
                <>
                  <div className="bf-say-in">
                    <label className="bf-field">
                      <span>
                        {s.note} <small>({w.ui.optional})</small>
                      </span>
                      <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} />
                    </label>
                    <Mic w={w} name={s.note} value={note} set={setNote} max={2000} />
                  </div>
                  <label className="ask-trap" aria-hidden="true">
                    Site
                    <input value={trap} onChange={(e) => setTrap(e.target.value)} tabIndex={-1} autoComplete="off" />
                  </label>
                  {error && (
                    <p role="alert" className="pay-err">
                      {error}
                    </p>
                  )}
                  <button type="button" className="btn btn-acid files-go" onClick={send} disabled={busy || pass === null} aria-busy={busy}>
                    
                    {s.send}
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </section>
    </Layout>
  );
}
