import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { ArrowUp, Camera, Cross } from "@getpapillon/papicons";
import { nameOf } from "../../server/track.js";
import type { Lang } from "../i18n";
import { prepare, toDataUrl } from "../brief/files";
import Mic from "../brief/Mic";
import { readWords } from "../brief/words";
import { fill } from "../lib/pay";
import { BOT } from "./bot";
import { backOn } from "./Hello";
import type { Stage, Step } from "./types";
import { TRACK } from "./words";
import "./track.css";

export const picUrl = (p: string) => (/^(data:|\/)/.test(p) ? p : `/api/file?suivi=1&id=${p}`);

/* L'image est allégée sur le téléphone, puis envoyée seule. En démonstration, elle ne quitte pas l'appareil. */
async function sendPic(blob: Blob, order: string, demo: boolean, enzo: boolean) {
  if (demo) return toDataUrl(blob);
  const r = await fetch(`/api/file?suivi=${order}${enzo ? "&gestion=1" : ""}`, { method: "POST", body: blob });
  const d = await r.json();
  if (!r.ok || !d.id) throw new Error(d.error);
  return String(d.id);
}

const KEEP = 8;
/* Enzo touche une phrase, la complète s'il veut, puis envoie */
const READY = ["Bien reçu, je m'en occupe.", "Ça avance bien, voici où j'en suis.", "Je vous montre la suite demain.", "Il me manque une information :"];
export default function Talk({ id, stage, version, due, at, steps, side, lang, speak = lang, demo, off, away, drop, send }: {
  id: string;
  stage: Stage;
  version: number;
  due: string | null;
  at: string;
  steps: Step[];
  side: "me" | "client";
  /* langue de l'écran, et langue des étapes */
  lang: Lang;
  speak?: Lang;
  demo: boolean;
  off?: boolean;
  away?: string | null;
  /* Enzo peut retirer un de ses messages */
  drop?: (step: number) => void;
  send: (x: { word: string; pic: string }) => Promise<string>;
}) {
  const w = TRACK[lang];
  const b = BOT[lang];
  const [all, setAll] = useState(false);
  const [word, setWord] = useState("");
  const [pic, setPic] = useState<{ blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [asked, setAsked] = useState<{ q: string; a: string }[]>([]);
  const end = useRef<HTMLDivElement>(null);
  const client = side === "client";
  const gone = away ? fill(b.away, backOn(away, lang)) : "";
  const when = (s: string) => new Date(s).toLocaleString(lang, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  useEffect(() => () => void (pic && URL.revokeObjectURL(pic.url)), [pic]);

  const choose = async (f?: File) => {
    if (!f) return;
    setError("");
    try {
      const blob = await prepare(f);
      if (!blob.type.startsWith("image/")) throw new Error("type");
      setPic({ blob, url: URL.createObjectURL(blob) });
    } catch {
      setError(b.badPic);
    }
  };
  const go = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || (!word.trim() && !pic)) return;
    setBusy(true);
    let bad: string;
    try {
      bad = await send({ word: word.trim(), pic: pic ? await sendPic(pic.blob, id, demo, !client) : "" });
    } catch {
      bad = w.fail;
    }
    setBusy(false);
    setError(bad);
    if (bad) return;
    setWord("");
    setPic(null);
    setAsked([]);
  };
  const answer = (i: number) => {
    const date = due ? ` ${fill(w.due, new Date(`${due}T12:00`).toLocaleDateString(lang, { day: "numeric", month: "long" }))}.` : "";
    const a = [`${nameOf(lang, stage, version)}. ${w.say[stage]}${date}`, b.next[stage], b.change, gone || b.reach][i];
    setAsked((x) => [...x.filter((y) => y.q !== b.q[i]), { q: b.q[i], a }]);
    requestAnimationFrame(() => end.current?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }));
  };

  const last = steps.at(-1);
  const reply = last?.by === "client" && last.stage !== "balance" ? (last.stage === "fix" ? b.changed : last.stage === "launch" ? b.approved : gone || b.got) : "";
  const rows: { key: string; node: ReactNode }[] = [
    { key: "paid", node: <Mark text={nameOf(speak, "paid")} at={when(at)} /> },
    ...(client ? [{ key: "hello", node: <div className="tk-hello"><p className="tk-who">{b.who}</p>{b.paid.map((x) => <p key={x} className="tk-bubble" data-by="bot">{x}</p>)}</div> }] : []),
    ...steps.map((s, i) => ({
      key: `${s.at}${i}`,
      node: (
        <>
          {s.stage && <Mark text={nameOf(speak, s.stage, s.version)} at={when(s.at)} />}
          {(s.word || s.link || s.pic) && (
            <div className="tk-turn" data-mine={s.by === side || undefined}>
              <p className="tk-who">
                {s.by === "me" ? "Enzo" : client ? w.you : "Client"} <time dateTime={s.at}>{when(s.at)}</time>
              </p>
              {s.pic && (
                <a href={picUrl(s.pic)} target="_blank" rel="noopener noreferrer" className="tk-pic" aria-label={b.zoom}>
                  <img src={picUrl(s.pic)} alt="" loading="lazy" />
                </a>
              )}
              {s.word && (
                <p className="tk-bubble" data-by={s.by}>
                  {s.word}
                </p>
              )}
              {s.link && (
                <a href={s.link} target="_blank" rel="noopener noreferrer" className="tk-link">
                  {s.stage === "review" ? fill(w.see, String(s.version)) : w.open}
                </a>
              )}
              {drop && s.by === "me" && !s.stage && s.id !== undefined && (
                <button type="button" className="tk-drop" onClick={() => drop(s.id!)}>
                  Retirer
                </button>
              )}
            </div>
          )}
        </>
      ),
    })),
  ];
  const hide = all ? 0 : Math.max(0, rows.length - KEEP);

  return (
    <section className="tk-talk">
      <h2>{client ? b.talk : "Conversation"}</h2>
      {client && !off && <p className="tk-soft">{b.talkS}</p>}
      {hide > 0 && (
        <button type="button" className="tk-all" onClick={() => setAll(true)}>
          {b.seeAll}
        </button>
      )}
      <ol className="tk-feed">
        {rows.slice(hide).map((r) => (
          <li key={r.key}>{r.node}</li>
        ))}
      </ol>
      <div role="log" aria-live="polite" className="tk-feed">
        {client && !off && reply && (
          <div className="tk-hello">
            <p className="tk-who">{b.who}</p>
            <p className="tk-bubble" data-by="bot">
              {reply}
            </p>
          </div>
        )}
        {asked.map((x) => (
          <div key={x.q}>
            <div className="tk-turn" data-mine>
              <p className="tk-bubble" data-by="client">
                {x.q}
              </p>
            </div>
            <div className="tk-hello">
              <p className="tk-who">{b.who}</p>
              <p className="tk-bubble" data-by="bot" style={{ animationDelay: "350ms" }}>
                {x.a}
              </p>
            </div>
          </div>
        ))}
        <div ref={end} className="tk-end" />
      </div>
      {!off && (
        <>
          {client && (
            <div className="tk-quick" role="group" aria-label={b.ask}>
              {b.q.map((q, i) => (
                <button key={q} type="button" onClick={() => answer(i)}>
                  {q}
                </button>
              ))}
            </div>
          )}
          {!client && speak === "fr" && (
            <div className="tk-quick" role="group" aria-label="Phrases prêtes">
              {READY.map((x) => (
                <button key={x} type="button" onClick={() => setWord(x)}>
                  {x}
                </button>
              ))}
            </div>
          )}
          <form className="tk-write" onSubmit={go}>
            {pic && (
              <p className="tk-chosen">
                <img src={pic.url} alt="" />
                <button type="button" onClick={() => setPic(null)} aria-label={b.drop}>
                  <Cross size={18} aria-hidden="true" />
                </button>
              </p>
            )}
            <div className="bf-say-in">
              <label className="bf-field">
                <span>{client ? w.msg : "Message ou nouvelle du jour"}</span>
                <textarea rows={2} value={word} onChange={(e) => setWord(e.target.value)} maxLength={4000} />
              </label>
              <Mic w={readWords(lang)} name={w.msg} value={word} set={setWord} max={4000} />
            </div>
            <div className="tk-row">
              <label className="btn btn-line tk-file">
                <Camera size={18} aria-hidden="true" />
                {b.photo}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    choose(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              <button type="submit" className="btn btn-acid" disabled={busy || (!word.trim() && !pic)} aria-busy={busy}>
                {w.send}
                <ArrowUp size={18} aria-hidden="true" />
              </button>
            </div>
            {error && (
              <p role="alert" className="pay-err">
                {error}
              </p>
            )}
          </form>
        </>
      )}
    </section>
  );
}

const Mark = ({ text, at }: { text: string; at: string }) => (
  <p className="tk-mark">
    <b>{text}</b> <span>{at}</span>
  </p>
);
