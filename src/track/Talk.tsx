import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Folder } from "@getpapillon/papicons";
import { nameOf } from "../../server/track.js";
import type { Lang } from "../i18n";
import { fill } from "../lib/pay";
import { BOT } from "./bot";
import { backOn } from "./Hello";
import Compose from "./Compose";
import { Album, Shelf, Viewer } from "./Files";
import { FILES } from "./fileWords";
import { kindOf } from "./send";
import type { FileItem, Stage, Step } from "./types";
import { TRACK } from "./words";
import "./track.css";

const KEEP = 30;
/* Enzo touche une phrase, la complète s'il veut, puis envoie */
const READY = ["Bien reçu, je m'en occupe.", "Ça avance bien, voici où j'en suis.", "Je vous montre la suite demain.", "Il me manque une information :"];
export default function Talk({ id, name, stage, version, due, at, steps, side, lang, speak = lang, demo, off, away, drop, send }: {
  id: string;
  /* nom du dossier téléchargé */
  name: string;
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
  send: (x: { word: string; files: FileItem[] }) => Promise<string>;
}) {
  const w = TRACK[lang];
  const b = BOT[lang];
  const [all, setAll] = useState(false);
  const [word, setWord] = useState("");
  const [view, setView] = useState<FileItem | null>(null);
  const [shelf, setShelf] = useState(false);
  const [dropped, setDropped] = useState<File[]>([]);
  const [over, setOver] = useState(false);
  const [asked, setAsked] = useState<{ q: string; a: string }[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const was = useRef(0);
  const f = FILES[lang];
  const client = side === "client";
  const gone = away ? fill(b.away, backOn(away, lang)) : "";
  const when = (s: string) => new Date(s).toLocaleString(lang, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const files = steps.flatMap((s) => s.files);

  /* la conversation reste sur le dernier message, sauf si on relit plus haut */
  useEffect(() => {
    const el = box.current!;
    const down = () => stick.current && el.scrollTo({ top: el.scrollHeight });
    const look = new ResizeObserver(down);
    look.observe(el);
    look.observe(el.firstElementChild!);
    down();
    return () => look.disconnect();
  }, []);
  /* clavier du téléphone ouvert : la conversation se range au-dessus */
  useEffect(() => {
    const seen = window.visualViewport;
    const root = document.documentElement;
    if (!seen) return;
    const fit = () => {
      const open = seen.scale < 1.05 && window.innerHeight - seen.height > 120 && box.current!.clientHeight > 0 && document.activeElement?.tagName === "TEXTAREA";
      root.toggleAttribute("data-keys", open);
      root.style.setProperty("--seen", open ? `${Math.round(seen.height)}px` : "100dvh");
      if (open && window.innerWidth < 1000) window.scrollTo(0, 0);
    };
    seen.addEventListener("resize", fit);
    return () => {
      seen.removeEventListener("resize", fit);
      root.removeAttribute("data-keys");
      root.style.removeProperty("--seen");
    };
  }, []);
  const send_: typeof send = async (x) => {
    stick.current = true;
    const bad = await send(x);
    if (!bad) setAsked([]);
    return bad;
  };
  const answer = (i: number) => {
    const date = due ? ` ${fill(w.due, new Date(`${due}T12:00`).toLocaleDateString(lang, { day: "numeric", month: "long" }))}.` : "";
    const a = [`${nameOf(lang, stage, version)}. ${w.say[stage]}${date}`, b.next[stage], b.change, gone || b.reach][i];
    setAsked((x) => [...x.filter((y) => y.q !== b.q[i]), { q: b.q[i], a }]);
    stick.current = true;
  };

  const last = steps.at(-1);
  const reply = last?.by === "client" && last.stage !== "balance" ? (last.stage === "fix" ? b.changed : last.stage === "launch" ? b.approved : gone || b.got) : "";
  const rows: { key: string; node: ReactNode }[] = [
    { key: "paid", node: <Mark text={nameOf(speak, stage === "ask" ? "ask" : "paid")} at={when(at)} /> },
    ...(client ? [{ key: "hello", node: <div className="tk-hello"><p className="tk-who">{b.who}</p>{(stage === "ask" ? b.lead : b.paid).map((x) => <p key={x} className="tk-bubble" data-by="bot">{x}</p>)}</div> }] : []),
    ...steps.map((s, i) => ({
      key: `${s.at}${i}`,
      node: (
        <>
          {s.stage && <Mark text={nameOf(speak, s.stage, s.version)} at={when(s.at)} />}
          {(s.word || s.link || s.files.length > 0) && (
            <div className="tk-turn" data-mine={s.by === side || undefined}>
              <p className="tk-who">
                {s.by === "me" ? "Enzo" : client ? w.you : "Client"} <time dateTime={s.at}>{when(s.at)}</time>
              </p>
              {s.files.length > 0 && <Album files={s.files} lang={lang} view={setView} />}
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

  const ready = !client && speak === "fr" ? READY : [];
  return (
    <section
      className="tk-talk"
      data-over={over || undefined}
      onDragOver={(e) => {
        if (off || !e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false)}
      onDrop={(e) => {
        if (off || !e.dataTransfer.files.length) return;
        e.preventDefault();
        setOver(false);
        setDropped(Array.from(e.dataTransfer.files));
      }}
    >
      <header className="tk-top">
        <div>
          <h2>{client ? b.talk : "Conversation"}</h2>
          {client && !off && <p className="tk-soft">{gone || b.talkS}</p>}
        </div>
        <button type="button" onClick={() => setShelf(true)}>
          <Folder size={20} aria-hidden="true" />
          {f.files}
          {files.length > 0 && <span className="tnum">{files.length}</span>}
        </button>
      </header>
      <div
        ref={box}
        className="tk-scroll"
        tabIndex={0}
        role="region"
        aria-label={f.msgs}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (!el.clientHeight) return;
          /* seule une remontée voulue décroche : une image qui se charge ne compte pas */
          if (el.scrollHeight - el.scrollTop - el.clientHeight < 80) stick.current = true;
          else if (el.scrollTop < was.current) stick.current = false;
          was.current = el.scrollTop;
        }}
      >
        <div>
          {hide > 0 && (
            <button type="button" className="tk-all" onClick={() => ((stick.current = false), setAll(true))}>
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
          </div>
        </div>
      </div>
      {!off && (
        <div className="tk-foot-in">
          <div className="tk-quick" role="group" aria-label={client ? b.ask : "Phrases prêtes"}>
            {client
              ? b.q.map((q, i) =>
                  stage === "ask" && i % 2 === 0 ? null : (
                    <button key={q} type="button" onClick={() => answer(i)}>
                      {q}
                    </button>
                  )
                )
              : ready.map((x) => (
                  <button key={x} type="button" onClick={() => setWord(x)}>
                    {x}
                  </button>
                ))}
          </div>
          <Compose room={id} enzo={!client} demo={demo} lang={lang} label={client ? w.msg : "Votre message"} word={word} setWord={setWord} dropped={dropped} clear={() => setDropped([])} send={send_} />
        </div>
      )}
      {over && <p className="tk-over">{f.drop}</p>}
      {view && <Viewer list={files.filter((x) => ["image", "video"].includes(kindOf(x)))} start={view} lang={lang} close={() => setView(null)} />}
      {shelf && <Shelf files={files} name={name} lang={lang} close={() => setShelf(false)} />}
    </section>
  );
}

const Mark = ({ text, at }: { text: string; at: string }) => (
  <p className="tk-mark">
    <b>{text}</b> <span>{at}</span>
  </p>
);
