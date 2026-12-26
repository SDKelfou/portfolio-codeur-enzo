import { useEffect, useRef, useState } from "react";
import type { ReactNode, SyntheticEvent } from "react";
import { ArrowDown, Check, ChevronLeft, ChevronRight, Cross, Paper, Play, Volume } from "@getpapillon/papicons";
import type { Lang } from "../i18n";
import { fill } from "../lib/pay";
import { FILES } from "./fileWords";
import { bring, fileUrl, kindOf, saveAs, thumbUrl, weight, zip } from "./send";
import type { FileItem } from "./types";

const seen = (f: FileItem) => kindOf(f) === "image" || kindOf(f) === "video";

/* Une image, une vidéo ou, à défaut d'aperçu, son nom. */
function Thumb({ f }: { f: FileItem }) {
  const [bad, setBad] = useState(false);
  const src = bad ? "" : thumbUrl(f);
  const kind = kindOf(f);
  return (
    <>
      {src ? <img src={src} alt="" loading="lazy" onError={() => setBad(true)} /> : <span className="fl-name">{f.name}</span>}
      {kind === "video" && (
        <i aria-hidden="true">
          <Play size={22} />
        </i>
      )}
    </>
  );
}

function Doc({ f, lang }: { f: FileItem; lang: Lang }) {
  const w = FILES[lang];
  return (
    <a className="fl-doc" href={fileUrl(f, "dl")} download={f.name} aria-label={`${w.get} ${f.name}`}>
      <Paper size={22} aria-hidden="true" />
      <span>
        <b>{f.name}</b>
        <small>{weight(f.size, lang)}</small>
      </span>
      <ArrowDown size={18} aria-hidden="true" />
    </a>
  );
}

/* Les fichiers d'un message : images et vidéos côte à côte, sons à écouter, documents à prendre. */
export function Album({ files, lang, view }: { files: FileItem[]; lang: Lang; view: (f: FileItem) => void }) {
  const w = FILES[lang];
  const pics = files.filter(seen);
  const shown = pics.slice(0, pics.length > 4 ? 4 : pics.length);
  return (
    <>
      {pics.length > 0 && (
        <div className="fl-album" data-n={shown.length}>
          {shown.map((f, i) => (
            <button key={f.id} type="button" onClick={() => view(f)} aria-label={`${w.zoom}, ${f.name}`}>
              <Thumb f={f} />
              {i === 3 && pics.length > 4 && <b>+{pics.length - 4}</b>}
            </button>
          ))}
        </div>
      )}
      {files
        .filter((f) => kindOf(f) === "audio")
        .map((f) => (
          <audio key={f.id} className="fl-audio" controls preload="metadata" src={fileUrl(f)} aria-label={f.name} />
        ))}
      {files
        .filter((f) => kindOf(f) === "doc")
        .map((f) => (
          <Doc key={f.id} f={f} lang={lang} />
        ))}
    </>
  );
}

/* Fenêtre du navigateur : Échap la ferme, le clavier reste dedans, la page derrière ne bouge pas. */
function Box({ name, className, close, children }: { name: string; className: string; close: () => void; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = box.current!;
    if (!d.open) d.showModal();
    const root = document.documentElement;
    root.style.overflow = "hidden";
    return () => void (root.style.overflow = "");
  }, []);
  return (
    <dialog ref={box} className={className} aria-label={name} onClose={close} onClick={(e) => e.target === e.currentTarget && close()}>
      {children}
    </dialog>
  );
}

export function Viewer({ list, start, lang, close }: { list: FileItem[]; start: FileItem; lang: Lang; close: () => void }) {
  const w = FILES[lang];
  const [i, setI] = useState(Math.max(0, list.findIndex((f) => f.id === start.id)));
  const [bad, setBad] = useState<Record<string, number>>({});
  const from = useRef<number | null>(null);
  const f = list[i];
  const move = (n: number) => setI((x) => Math.min(list.length - 1, Math.max(0, x + n)));
  const fail = (e: SyntheticEvent) => {
    e.stopPropagation();
    setBad((b) => ({ ...b, [f.id]: (b[f.id] ?? 0) + 1 }));
  };
  const tries = bad[f.id] ?? 0;
  /* l'original d'abord ; s'il ne s'affiche pas, la petite image ; sinon le bouton pour le prendre */
  const src = tries === 0 ? fileUrl(f) : tries === 1 && typeof f.thumb !== "undefined" && f.thumb ? thumbUrl(f) : "";
  return (
    <Box name={f.name} className="fl-view" close={close}>
      <div
        className="fl-stage"
        onKeyDown={(e) => (e.key === "ArrowRight" ? move(1) : e.key === "ArrowLeft" && move(-1))}
        onTouchStart={(e) => (from.current = e.touches.length === 1 ? e.touches[0].clientX : null)}
        onTouchEnd={(e) => {
          const d = from.current === null ? 0 : e.changedTouches[0].clientX - from.current;
          if (Math.abs(d) > 50 && kindOf(f) === "image") move(d < 0 ? 1 : -1);
        }}
      >
        <header>
          <p>
            <b>{f.name}</b>
            <span className="tnum">
              {list.length > 1 && `${i + 1}/${list.length}, `}
              {weight(f.size, lang)}
            </span>
          </p>
          <a href={fileUrl(f, "dl")} download={f.name} aria-label={w.get}>
            <ArrowDown size={22} aria-hidden="true" />
          </a>
          <button type="button" onClick={close} aria-label={w.close} autoFocus>
            <Cross size={22} aria-hidden="true" />
          </button>
        </header>
        <div className="fl-big">
          {!src ? (
            <p>{w.noView}</p>
          ) : kindOf(f) === "video" && tries === 0 ? (
            <video key={f.id} src={src} poster={thumbUrl(f) || undefined} controls playsInline preload="metadata" onError={fail} />
          ) : (
            <img key={f.id + tries} src={src} alt={f.name} onError={fail} />
          )}
          {tries === 1 && src && <p className="fl-warn">{w.noView}</p>}
        </div>
        {list.length > 1 && (
          <footer>
            <button type="button" onClick={() => move(-1)} disabled={i === 0} aria-label={w.prev}>
              <ChevronLeft size={24} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => move(1)} disabled={i === list.length - 1} aria-label={w.next}>
              <ChevronRight size={24} aria-hidden="true" />
            </button>
          </footer>
        )}
      </div>
    </Box>
  );
}

/* Tout ce qui a été échangé, rangé. On choisit, puis on reprend d'un coup les originaux. */
export function Shelf({ files, name, lang, close }: { files: FileItem[]; name: string; lang: Lang; close: () => void }) {
  const w = FILES[lang];
  const [on, setOn] = useState<string[]>([]);
  const [step, setStep] = useState("");
  const [error, setError] = useState("");
  const [ready, setReady] = useState<File[] | null>(null);
  const got = files.filter((f) => on.includes(f.id));
  const total = got.reduce((n, f) => n + f.size, 0);
  const pick = (id: string) => {
    setReady(null);
    setOn((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]));
  };
  const take = async () => {
    setError("");
    setStep(fill(w.wait, `0/${got.length}`));
    try {
      const list = await bring(got, (n) => setStep(fill(w.wait, `${n}/${got.length}`)));
      /* sur téléphone, la feuille de partage range les photos dans la galerie : elle demande un second toucher */
      const share = window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: list });
      if (share) setReady(list);
      else if (list.length === 1) saveAs(list[0], list[0].name);
      else saveAs(await zip(list), `${name}.zip`);
    } catch {
      setError(w.lost);
    }
    setStep("");
  };
  return (
    <Box name={w.files} className="fl-shelf" close={close}>
      <div className="fl-in">
        <header>
          <h2>{w.files}</h2>
          <button type="button" onClick={close} aria-label={w.close}>
            <Cross size={22} aria-hidden="true" />
          </button>
        </header>
        {files.length === 0 ? (
          <p>{w.none}</p>
        ) : (
          <>
            <ul>
              {files.map((f) => {
                const kind = kindOf(f);
                return (
                  <li key={f.id}>
                    <button type="button" role="checkbox" aria-checked={on.includes(f.id)} aria-label={fill(w.choose, f.name)} onClick={() => pick(f.id)}>
                      <span className="fl-face" data-kind={kind}>
                        {kind === "image" || kind === "video" ? <Thumb f={f} /> : kind === "audio" ? <Volume size={28} aria-hidden="true" /> : <Paper size={28} aria-hidden="true" />}
                        <em aria-hidden="true">{on.includes(f.id) && <Check size={16} />}</em>
                      </span>
                      <b>{f.name}</b>
                      <small>{weight(f.size, lang)}</small>
                    </button>
                  </li>
                );
              })}
            </ul>
            <footer>
              <button type="button" className="tk-all" onClick={() => (setReady(null), setOn(on.length === files.length ? [] : files.map((f) => f.id)))}>
                {on.length === files.length ? w.noneOf : w.all}
              </button>
              {ready ? (
                <button type="button" className="btn btn-acid" onClick={() => navigator.share({ files: ready }).then(() => setReady(null), () => {})}>
                  {w.save}
                </button>
              ) : (
                <button type="button" className="btn btn-acid" disabled={!got.length || Boolean(step)} aria-busy={Boolean(step)} onClick={take}>
                  <ArrowDown size={18} aria-hidden="true" />
                  {step || (got.length ? `${w.get} (${got.length}), ${weight(total, lang)}` : w.get)}
                </button>
              )}
            </footer>
            <p role="status" className="pay-err" hidden={!error}>
              {error}
            </p>
          </>
        )}
      </div>
    </Box>
  );
}
