import { useEffect, useRef, useState } from "react";
import { TextBubble } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import type { Words } from "./words";

/* Dictée : le navigateur transforme la voix en texte. Le site ne reçoit jamais le son. */
interface Heard {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}
interface Ear {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: Heard) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
const maker = () => {
  const g = window as unknown as Record<string, (new () => Ear) | undefined>;
  return g.SpeechRecognition ?? g.webkitSpeechRecognition;
};
const VOICES = { fr: "fr-FR", en: "en-GB", es: "es-ES", de: "de-DE", it: "it-IT", pt: "pt-PT", nl: "nl-NL" };

const join = (before: string, said: string) => {
  const s = said.replace(/\s+/g, " ").trim();
  if (!s) return before;
  const starts = !before.trim() || /[.!?\n]\s*$/.test(before);
  return `${before}${before && !/\s$/.test(before) ? " " : ""}${starts ? s[0].toUpperCase() + s.slice(1) : s}`;
};

/* une seule écoute à la fois dans la page */
let hush: (() => void) | null = null;

export default function Mic({ w, name, value, set, max, big }: { w: Words; name: string; value: string; set: (v: string) => void; max: number; big?: boolean }) {
  const { lang } = useI18n();
  const [can, setCan] = useState(false);
  const [on, setOn] = useState(false);
  const [bad, setBad] = useState(false);
  const ear = useRef<Ear | null>(null);
  const written = useRef("");
  /* textes dictés pas encore affichés : tout autre changement vient du clavier */
  const mine = useRef<string[]>([]);
  const stopper = useRef<(() => void) | null>(null);
  const latest = useRef({ value, set });
  useEffect(() => {
    latest.current = { value, set };
    /* le client reprend le clavier ou efface : la dictée s'arrête et n'écrase rien */
    if (!ear.current) return;
    const seen = mine.current.lastIndexOf(value);
    if (seen >= 0) mine.current.splice(0, seen);
    else {
      ear.current = null;
      stopper.current?.();
    }
  });
  useEffect(() => {
    setCan(Boolean(maker()));
    const away = () => document.hidden && ear.current?.stop();
    document.addEventListener("visibilitychange", away);
    return () => {
      document.removeEventListener("visibilitychange", away);
      const e = ear.current;
      ear.current = null;
      if (e) {
        e.onresult = e.onend = e.onerror = null;
        e.abort();
      }
    };
  }, []);
  if (!can) return null;

  const start = () => {
    hush?.();
    setBad(false);
    const e = new (maker()!)();
    /* sur Android, l'écoute continue répète les phrases : on écoute phrase par phrase */
    const phrase = /Android/i.test(navigator.userAgent);
    let base = latest.current.value;
    let live = true;
    let quiet = 0;
    let heard = false;
    e.lang = VOICES[lang];
    e.continuous = !phrase;
    e.interimResults = true;
    written.current = base;
    mine.current = [base];
    const end = () => {
      live = false;
      if (ear.current === e) ear.current = null;
      if (hush === stop) hush = null;
      setOn(false);
    };
    const stop = () => {
      live = false;
      e.stop();
    };
    e.onresult = (r) => {
      if (ear.current !== e) return;
      heard = true;
      written.current = Array.from(r.results, (x) => x[0].transcript)
        .reduce(join, base)
        .slice(0, max);
      mine.current.push(written.current);
      latest.current.set(written.current);
    };
    e.onerror = (x) => {
      if (x.error === "no-speech") return;
      live = false;
      if (x.error !== "aborted") setBad(true);
    };
    e.onend = () => {
      quiet = heard ? 0 : quiet + 1;
      heard = false;
      if (!live || quiet > 1 || document.hidden || written.current.length >= max) return end();
      base = written.current;
      try {
        e.start();
      } catch {
        end();
      }
    };
    try {
      e.start();
      ear.current = e;
      hush = stop;
      setOn(true);
      stopper.current = stop;
    } catch {
      setBad(true);
    }
  };

  return (
    <div className="mic" data-big={big || undefined}>
      <button type="button" className={big ? "btn btn-line" : undefined} data-on={on || undefined} aria-pressed={on} aria-label={big ? undefined : `${w.mic.go}, ${name}`} onClick={() => (on ? stopper.current?.() : start())}>
        <TextBubble size={20} aria-hidden="true" />
        {big && <span>{on ? w.mic.on : w.mic.go}</span>}
      </button>
      <p role="status" className="mic-say">
        {bad ? w.mic.no : on && !big ? w.mic.on : ""}
      </p>
      {(on || big) && <p className="bf-hint">{w.mic.note}</p>}
    </div>
  );
}
