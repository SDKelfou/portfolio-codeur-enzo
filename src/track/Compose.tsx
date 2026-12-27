import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { ArrowUp, Check, Cross, Gallery, Link, Paper, Play, Plus, Volume } from "@getpapillon/papicons";
import Mic from "../brief/Mic";
import { readWords } from "../brief/words";
import type { Lang } from "../i18n";
import { fill } from "../lib/pay";
import { FILES } from "./fileWords";
import Transfer from "./Transfer";
import { Stop, check, kindOf, upload } from "./send";
import type { FileItem } from "./types";
import { TRACK } from "./words";

interface Item {
  key: string;
  file: File;
  url: string;
  part: number;
  got?: FileItem;
  bad?: boolean;
}
const ADD: Record<Lang, string> = { fr: "Ajouter", en: "Add", es: "Añadir", de: "Hinzufügen", it: "Aggiungi", pt: "Adicionar", nl: "Toevoegen" };
const LONG = 5 * 60;
const MANY = 40;
const clock = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;

/* Écrire, choisir des photos, joindre un fichier, parler. Les envois commencent dès le choix. */
export default function Compose({ room, enzo, demo, lang, label, word, setWord, dropped, clear, quick, send }: {
  room: string;
  enzo: boolean;
  demo: boolean;
  lang: Lang;
  label: string;
  word: string;
  setWord: (v: string) => void;
  /* fichiers déposés sur la conversation */
  dropped: File[];
  clear: () => void;
  /* phrases prêtes ou questions, rangées avec les fichiers */
  quick?: ReactNode;
  send: (x: { word: string; files: FileItem[]; link?: string }) => Promise<string>;
}) {
  const w = FILES[lang];
  const t = TRACK[lang];
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [secs, setSecs] = useState(-1);
  const [more, setMore] = useState(false);
  const [big, setBig] = useState<string | null>(null);
  const refuse = (why: string, name: string) => {
    const said = fill(why === "full" ? w.full : why === "type" ? w.type : why === "too_big" ? w.too_big : w.fail, name);
    if (!enzo && (why === "full" || why === "too_big")) setBig(said);
    else setError(said);
  };
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const stops = useRef(new Map<string, AbortController>());
  const rec = useRef<{ r: MediaRecorder; keep: boolean } | null>(null);

  const change = (key: string, x: Partial<Item>) => setItems((l) => l.map((i) => (i.key === key ? { ...i, ...x } : i)));
  const start = (key: string, file: File) => {
    const stop = new AbortController();
    stops.current.set(key, stop);
    change(key, { bad: false, part: 0 });
    /* un fichier après l'autre : le téléphone ne sature pas */
    line.current = line.current.then(async () => {
      if (stop.signal.aborted) return;
      try {
        change(key, { got: await upload(file, room, enzo, demo, stop.signal, (part) => change(key, { part })) });
      } catch (e) {
        const why = e instanceof Stop ? e.why : "fail";
        if (why === "abort") return;
        change(key, { bad: true });
        refuse(why, file.name);
      }
    });
  };
  const add = (list: File[]) => {
    setError("");
    if (list.length > MANY - items.length) {
      if (enzo) setError(w.big.many);
      else setBig(w.big.many);
    }
    for (const file of list.slice(0, Math.max(0, MANY - items.length))) {
      try {
        check(file);
      } catch (e) {
        refuse((e as Stop).why, file.name);
        continue;
      }
      const key = crypto.randomUUID();
      setItems((l) => [...l, { key, file, url: ["image", "video"].includes(kindOf(file)) ? URL.createObjectURL(file) : "", part: 0 }]);
      start(key, file);
    }
  };
  useEffect(() => {
    if (!dropped.length) return;
    add(dropped);
    clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dropped]);
  useEffect(
    () => () => {
      for (const s of stops.current.values()) s.abort();
      if (rec.current) {
        rec.current.keep = false;
        rec.current.r.stop();
      }
    },
    []
  );
  const remove = (i: Item) => {
    stops.current.get(i.key)?.abort();
    URL.revokeObjectURL(i.url);
    setItems((l) => l.filter((x) => x !== i && x.key !== i.key));
    setError("");
  };

  /* Message vocal : le micro s'ouvre au toucher et se ferme à la fin. */
  const speak = async () => {
    setError("");
    try {
      const flow = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ["audio/mp4", "audio/webm;codecs=opus", "audio/ogg;codecs=opus"].find((x) => MediaRecorder.isTypeSupported(x));
      const r = new MediaRecorder(flow, type ? { mimeType: type } : undefined);
      const bits: Blob[] = [];
      const me = { r, keep: true };
      const began = Date.now();
      const tick = window.setInterval(() => {
        const n = Math.floor((Date.now() - began) / 1000);
        setSecs(n);
        if (n >= LONG && r.state === "recording") r.stop();
      }, 250);
      r.ondataavailable = (e) => e.data.size && bits.push(e.data);
      r.onstop = () => {
        window.clearInterval(tick);
        for (const x of flow.getTracks()) x.stop();
        rec.current = null;
        setSecs(-1);
        if (!me.keep || !bits.length) return;
        const kind = (r.mimeType || "audio/mp4").split(";")[0];
        const ext = kind.includes("webm") ? "weba" : kind.includes("ogg") ? "ogg" : "m4a";
        const at = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }).replace(":", "h");
        add([new File(bits, `${w.voice.toLowerCase()}-${at}.${ext}`, { type: kind })]);
      };
      rec.current = me;
      r.start();
      setSecs(0);
    } catch {
      setError(w.mic);
    }
  };
  const quit = (keep: boolean) => {
    if (!rec.current) return;
    rec.current.keep = keep;
    rec.current.r.stop();
  };

  const up = items.filter((i) => !i.got && !i.bad);
  const can = !busy && !up.length && !items.some((i) => i.bad) && Boolean(word.trim() || items.length);
  const go = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!can) return;
    setBusy(true);
    const bad = await send({ word: word.trim(), files: items.map((i) => i.got!) }).catch(() => t.fail);
    setBusy(false);
    setError(bad);
    if (bad) return;
    for (const i of items) URL.revokeObjectURL(i.url);
    setWord("");
    setItems([]);
    setMore(false);
  };
  const input = (accept?: string) => (
    <input
      type="file"
      multiple
      accept={accept}
      onChange={(e) => {
        add(Array.from(e.target.files ?? []));
        e.target.value = "";
      }}
    />
  );

  return (
    <form method="post" className="tk-write" onSubmit={go}>
      {error && (
        <p role="alert" className="pay-err">
          {error}
        </p>
      )}
      {big !== null && <Transfer lang={lang} why={big} close={() => setBig(null)} send={(link) => send({ word: "", files: [], link }).catch(() => t.fail)} />}
      <div className="tk-box" data-rec={secs >= 0 || undefined}>
        <button type="button" className="tk-plus" aria-label={ADD[lang]} aria-expanded={more} onClick={() => setMore(!more)}>
          <Plus size={22} aria-hidden="true" />
        </button>
        {items.length > 0 && (
          <ul className="tk-chosen">
            {items.map((i) => {
              const kind = kindOf(i.file);
              return (
                <li key={i.key} data-bad={i.bad || undefined}>
                  {kind === "image" ? <img src={i.url} alt="" onError={(e) => (e.currentTarget.hidden = true)} /> : kind === "video" ? <video src={`${i.url}#t=0.1`} muted playsInline preload="metadata" /> : null}
                  {kind === "video" && <Play size={20} aria-hidden="true" />}
                  {kind === "audio" && <Volume size={22} aria-hidden="true" />}
                  {kind === "doc" && <Paper size={22} aria-hidden="true" />}
                  {kind !== "image" && kind !== "video" && <span>{i.file.name}</span>}
                  {!i.got && !i.bad && <progress value={i.part} max={1} aria-label={i.file.name} />}
                  {i.bad && (
                    <button type="button" className="tk-retry" onClick={() => (setError(""), start(i.key, i.file))}>
                      {w.retry}
                    </button>
                  )}
                  <button type="button" onClick={() => remove(i)} aria-label={fill(w.remove, i.file.name)}>
                    <Cross size={16} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {secs >= 0 ? (
          <div className="tk-rec" role="group" aria-label={w.rec}>
            <i aria-hidden="true" />
            <p role="status">{w.rec}</p>
            <b className="tnum">{clock(secs)}</b>
          </div>
        ) : (
          <div className="bf-say-in">
            <textarea
              rows={1}
              value={word}
              placeholder={label}
              aria-label={label}
              maxLength={4000}
              onChange={(e) => setWord(e.target.value)}
              onPaste={(e) => {
                const list = Array.from(e.clipboardData.files);
                if (!list.length) return;
                e.preventDefault();
                add(list);
              }}
              onKeyDown={(e) => {
                /* au clavier d'ordinateur, Entrée envoie ; Maj + Entrée passe à la ligne */
                if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || !window.matchMedia("(pointer: fine)").matches) return;
                e.preventDefault();
                go();
              }}
            />
            <Mic w={readWords(lang)} name={label} value={word} set={setWord} max={4000} />
          </div>
        )}
        {secs < 0 && (
          <button type="submit" className="tk-send" disabled={!can} aria-busy={busy || up.length > 0} aria-label={t.send}>
            <ArrowUp size={22} aria-hidden="true" />
          </button>
        )}
        <div className="tk-bar" hidden={secs < 0 && !more}>
          {secs >= 0 ? (
            <>
              <button type="button" onClick={() => quit(false)}>
                <Cross size={18} aria-hidden="true" />
                {w.cancel}
              </button>
              <button type="button" className="tk-ok" onClick={() => quit(true)}>
                <Check size={18} aria-hidden="true" />
                {w.stop}
              </button>
            </>
          ) : (
            <>
              <label className="tk-file">
                <Gallery size={20} aria-hidden="true" />
                <span>{w.photos}</span>
                {input("image/*,video/*")}
              </label>
              <label className="tk-file">
                <Paper size={20} aria-hidden="true" />
                <span>{w.file}</span>
                {input()}
              </label>
              <button type="button" onClick={() => (setMore(false), speak())}>
                <Volume size={20} aria-hidden="true" />
                <span>{w.voice}</span>
              </button>
              {!enzo && (
                <button type="button" onClick={() => (setMore(false), setBig(""))}>
                  <Link size={20} aria-hidden="true" />
                  <span>{w.big.go}</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>
      {more && secs < 0 && quick && (
        <div className="tk-quick" onClick={() => setMore(false)}>
          {quick}
        </div>
      )}
      <p role="status" className="sr-only">
        {up.length > 0 && fill(w.sending, `${items.length - up.length}/${items.length}`)}
      </p>
    </form>
  );
}
