import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Check, Dots, Folder, TextBubble } from "@getpapillon/papicons";
import { nameOf } from "../../server/track.js";
import type { Lang } from "../i18n";
import { fill } from "../lib/pay";
import { BOT } from "./bot";
import { backOn } from "./Hello";
import Compose from "./Compose";
import Face from "./Face";
import { Album, Shelf, Viewer } from "./Files";
import Ping from "./Ping";
import { FILES } from "./fileWords";
import { kindOf } from "./send";
import type { FileItem, Stage, Step } from "./types";
import { TRACK } from "./words";
import "./track.css";

const KEEP = 30;
const said = (x: Step) => Boolean(x.word || x.link || x.mock || x.files.length);
/* Enzo touche une phrase, la complète s'il veut, puis envoie */
const READY = ["Bien reçu, je m'en occupe.", "Ça avance bien, voici où j'en suis.", "Je vous montre la suite demain.", "Il me manque une information :"];
export default function Talk({ id, name, stage, version, due, at, steps, seen, since, look, tell: shown, who, face, asks = [], side, lang, speak = lang, demo, off, away, out, drop, pick, send }: {
  id: string;
  /* nom du dossier téléchargé */
  name: string;
  stage: Stage;
  version: number;
  due: string | null;
  at: string;
  steps: Step[];
  /* dernière lecture par la personne en face */
  seen?: string | null;
  /* ma dernière lecture, et ce qu'on fait quand un nouveau message est sous les yeux */
  since?: string | null;
  look?: (at: string) => void;
  /* Enzo montre-t-il qu'il a lu ? */
  tell?: boolean;
  /* la personne en face */
  who: string;
  face?: string | null;
  /* demandes prêtes, propres à ce projet */
  asks?: { tag: string; text: string }[];
  side: "me" | "client";
  /* langue de l'écran, et langue des étapes */
  lang: Lang;
  speak?: Lang;
  demo: boolean;
  off?: boolean;
  away?: string | null;
  /* espace client fermé : dernier message qu'Enzo a envoyé par ses propres moyens */
  out?: number;
  /* Enzo peut retirer un de ses messages */
  drop?: (step: number) => void;
  /* le client choisit une maquette */
  pick?: (mock: number) => Promise<string>;
  send: (x: { word: string; files: FileItem[]; link?: string }) => Promise<string>;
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
  /* ce qui était nouveau en ouvrant reste repéré tant que la page est là */
  const [mark] = useState(() => steps.findIndex((s) => s.by !== side && said(s) && (!since || s.at > since)));
  const late = look ? steps.findLast((s) => s.by !== side && (!since || s.at > since))?.at : undefined;
  const tell = useRef(look);
  useEffect(() => {
    tell.current = look;
  });
  useEffect(() => {
    if (!late) return;
    let on = false;
    const go = () => on && document.visibilityState === "visible" && tell.current?.(late);
    const eye = new IntersectionObserver(([x]) => ((on = x.isIntersecting), go()));
    eye.observe(box.current!);
    document.addEventListener("visibilitychange", go);
    return () => {
      eye.disconnect();
      document.removeEventListener("visibilitychange", go);
    };
  }, [late]);
  const stick = useRef(true);
  const was = useRef(0);
  const f = FILES[lang];
  const client = side === "client";
  const gone = away ? fill(b.away, backOn(away, lang)) : "";
  const hour = (s: string) => new Date(s).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });
  const dayOf = (s: string) => {
    const back = Math.round((new Date().setHours(12, 0, 0, 0) - new Date(s).setHours(12, 0, 0, 0)) / 864e5);
    return back < 2 ? new Intl.RelativeTimeFormat(lang, { numeric: "auto" }).format(-Math.max(0, back), "day") : new Date(s).toLocaleDateString(lang, { weekday: "long", day: "numeric", month: "long" });
  };
  const taken = steps.findLast((s) => s.by === "client" && s.mock)?.mock;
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
  /* messages qui se suivent : un seul groupe, une seule heure */
  const near = (x?: Step, y?: Step) => Boolean(x && y && said(x) && said(y) && x.by === y.by && Math.abs(+new Date(y.at) - +new Date(x.at)) < 3e5);
  const seenAt = (s: string) => (new Date(s).toDateString() === new Date().toDateString() ? fill(f.seen, hour(s)) : fill(f.seenOn, new Date(s).toLocaleString(lang, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })));
  const lastMine = steps.findLast((x) => x.by === side && said(x));
  const rows: { key: string; at: string; node: ReactNode }[] = [
    { key: "paid", at, node: <Mark text={nameOf(speak, stage === "ask" ? "ask" : "paid")} at={hour(at)} /> },
    ...(client ? [{ key: "hello", at, node: <Bot who={b.who} lines={(stage === "ask" ? b.lead : b.paid).slice(1)} /> }] : []),
    ...steps.map((s, i) => {
      const mine = s.by === side;
      const tail = !(near(s, steps[i + 1]) && !steps[i + 1].stage);
      return {
        key: `${s.at}${i}`,
        at: s.at,
        node: (
          <>
            {i === mark && i > 0 && !steps.slice(i).some((x) => x.by === side) && <p className="tk-fresh">{f.fresh}</p>}
            {s.stage && <Mark text={nameOf(speak, s.stage, s.version)} at={hour(s.at)} />}
            {said(s) && (
              <div className="tk-turn" data-mine={mine || undefined} data-tail={tail || undefined} data-near={(near(steps[i - 1], s) && !s.stage) || undefined}>
                {!mine && (tail ? <Face src={face} name={who} className="tk-face" /> : <i className="tk-face" aria-hidden="true" />)}
                <div className="tk-said">
                  <p className="sr-only">{s.by === "me" ? "Enzo" : client ? w.you : who}</p>
                  {Boolean(s.mock) && <p className="tk-mock">{fill(s.by === "me" ? w.mock : w.picked, String(s.mock))}</p>}
                  {s.files.length > 0 && <Album files={s.files} lang={lang} view={setView} />}
                  {s.word && (
                    <p className="tk-bubble" data-by={s.by}>
                      {s.word}
                    </p>
                  )}
                  {s.link && (
                    <a href={s.link} target="_blank" rel="noopener noreferrer" className="tk-link">
                      {s.stage === "review" ? fill(w.see, String(s.version)) : s.mock ? w.big : s.by === "client" ? f.big.see : w.open}
                    </a>
                  )}
                  {pick && s.by === "me" && Boolean(s.mock) && s.mock !== taken && <Choose label={w.pick} name={fill(w.mock, String(s.mock))} go={() => pick(s.mock!)} />}
                  {tail && (
                    <p className="tk-time">
                      <time dateTime={s.at}>{hour(s.at)}</time>
                      {s === lastMine && (out !== undefined && (s.id ?? 0) > out ? <Sent text="à envoyer" n={0} /> : seen && seen >= s.at ? <Sent text={seenAt(seen)} n={2} /> : <Sent text={f.sent} n={1} />)}
                      {!client && s === steps.at(-1) && !mine && since && since >= s.at && <span>{shown ? ", lu, il le voit" : ", lu, il ne le voit pas"}</span>}
                    </p>
                  )}
                </div>
                {!client && (s.word || (drop && mine && !s.stage)) && <More text={s.word} drop={drop && mine && !s.stage && s.id !== undefined ? () => drop(s.id!) : undefined} />}
              </div>
            )}
          </>
        ),
      };
    }),
  ];
  /* seuls les messages arrivés sous les yeux entrent en mouvement */
  const [born] = useState(rows.length);
  const hide = all ? 0 : Math.max(0, rows.length - KEEP);

  const ready = !client && speak === "fr" ? READY : [];
  const quick = client
    ? b.q.map((q, i) =>
        stage === "ask" && i % 2 === 0 ? null : (
          <button key={q} type="button" onClick={() => answer(i)}>
            {q}
          </button>
        )
      )
    : [...ready.map((x) => ({ tag: x, text: x })), ...asks.map((x) => ({ tag: `Demander : ${x.tag.toLowerCase()}`, text: x.text }))].map((x) => (
        <button key={x.tag} type="button" onClick={() => setWord(x.text)}>
          {x.tag}
        </button>
      ));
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
          {client && !off && gone && <p className="tk-soft">{gone}</p>}
        </div>
        <button type="button" onClick={() => setShelf(true)}>
          <Folder size={20} aria-hidden="true" />
          <b className="tk-fl">{f.files}</b>
          {files.length > 0 && <span className="tnum">{files.length}</span>}
        </button>
      </header>
      {client && !off && !demo && <Ping lang={lang} />}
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
            {rows.slice(hide).map((r, i, l) => (
              <li key={r.key} data-new={hide + i >= born || undefined}>
                {(!i || dayOf(l[i - 1].at) !== dayOf(r.at)) && <p className="tk-day">{dayOf(r.at)}</p>}
                {r.node}
              </li>
            ))}
          </ol>
          <div role="log" aria-live="polite" className="tk-feed">
            {client && !off && reply && (
              <Bot who={b.who} lines={[reply]} />
            )}
            {asked.map((x) => (
              <div key={x.q}>
                <div className="tk-turn" data-mine data-tail>
                  <div className="tk-said">
                    <p className="tk-bubble" data-by="client">
                      {x.q}
                    </p>
                  </div>
                </div>
                <Bot who={b.who} lines={[x.a]} late />
              </div>
            ))}
          </div>
        </div>
      </div>
      {!off && (
        <div className="tk-foot-in">
          <Compose room={id} enzo={!client} demo={demo} lang={lang} label={client ? w.msg : "Votre message"} word={word} setWord={setWord} dropped={dropped} clear={() => setDropped([])} quick={quick} send={send_} />
        </div>
      )}
      {over && <p className="tk-over">{f.drop}</p>}
      {view && <Viewer list={files.filter((x) => ["image", "video"].includes(kindOf(x)))} start={view} lang={lang} close={() => setView(null)} />}
      {shelf && <Shelf files={files} name={name} lang={lang} close={() => setShelf(false)} />}
    </section>
  );
}

/* Une coche : envoyé. Deux : vu par la personne en face. */
const Sent = ({ text, n }: { text: string; n: 0 | 1 | 2 }) => (
  <span className="tk-sent" data-n={n} key={n}>
    {", "}
    {text}
    {n > 0 && <Check size={14} aria-hidden="true" />}
    {n > 1 && <Check size={14} aria-hidden="true" />}
  </span>
);
/* Le choix part d'un toucher. Il se change en choisissant une autre maquette. */
function Choose({ label, name, go }: { label: string; name: string; go: () => Promise<string> }) {
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState("");
  return (
    <>
      <button type="button" className="btn btn-acid btn-sm tk-choose" aria-label={`${label}, ${name}`} disabled={busy} onClick={async () => (setBusy(true), setBad(await go()), setBusy(false))}>
        {label}
      </button>
      {bad && <p role="alert" className="pay-err">{bad}</p>}
    </>
  );
}
/* Copier ou retirer : rangé derrière un bouton discret, à côté du message. */
function More({ text, drop }: { text: string; drop?: () => void }) {
  const [open, setOpen] = useState(false);
  const [ok, setOk] = useState(false);
  return (
    <div className="tk-more-in" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <button type="button" aria-expanded={open} aria-label="Options du message" onClick={() => setOpen(!open)}>
        <Dots size={18} aria-hidden="true" />
      </button>
      {open && (
        <p>
          {text && (
            <button type="button" className="tk-copy" onClick={() => navigator.clipboard.writeText(text).then(() => (setOk(true), window.setTimeout(() => setOpen(false), 900)), () => {})}>
              {ok ? "Copié" : "Copier"}
            </button>
          )}
          {drop && (
            <button type="button" className="tk-drop" onClick={() => (setOpen(false), drop())}>
              Retirer
            </button>
          )}
        </p>
      )}
    </div>
  );
}

const Bot = ({ who, lines, late }: { who: string; lines: string[]; late?: boolean }) => (
  <div className="tk-hello tk-turn" data-tail>
    <i className="tk-face" data-bot aria-hidden="true">
      <TextBubble size={16} />
    </i>
    <div className="tk-said">
      <p className="tk-who">{who}</p>
      {lines.map((x) => (
        <p key={x} className="tk-bubble" data-by="bot" style={late ? { animationDelay: "350ms" } : undefined}>
          {x}
        </p>
      ))}
    </div>
  </div>
);

const Mark = ({ text, at }: { text: string; at: string }) => (
  <p className="tk-mark">
    <b>{text}</b> <span>{at}</span>
  </p>
);
