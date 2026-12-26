import { useEffect, useId, useState } from "react";
import { Check, ExternalLink } from "@getpapillon/papicons";
import { DRIVE, cleanUrl } from "../../server/brief/catalog.js";
import { picked } from "./model";
import type { Answers } from "./model";
import { Chips } from "./parts";
import type { StepProps } from "./parts";
import type { Words } from "./words";

/* Dessins des étapes : un téléphone, le geste en jaune. */
const Shot = ({ id }: { id: "folder" | "add" | "open" | "paste" | "site" }) => (
  <svg viewBox="0 0 120 132" className="shot" aria-hidden="true">
    <rect x="17" y="6" width="86" height="140" rx="11" className="s0" />
    <rect x="22" y="12" width="76" height="128" rx="6" className="s1" />
    {id === "folder" && (
      <>
        <rect x="28" y="19" width="64" height="8" rx="4" className="s2" />
        <path d="M30 38h11l4 4h16v15H30z" className="s3" />
        <path d="M66 38h9l4 4h11v15H66z" className="s2" />
        <rect x="26" y="70" width="68" height="62" rx="6" className="s4" />
        <rect x="31" y="76" width="58" height="19" rx="5" className="hot" />
        <path d="M37 81h6l2 2h8v8H37z" className="ink" />
        <rect x="58" y="84" width="24" height="4" rx="2" className="ink" />
        <rect x="37" y="102" width="12" height="9" rx="2" className="s3" />
        <rect x="58" y="104" width="20" height="4" rx="2" className="s3" />
        <rect x="37" y="117" width="12" height="9" rx="2" className="s3" />
        <rect x="58" y="119" width="26" height="4" rx="2" className="s3" />
      </>
    )}
    {id === "add" && (
      <>
        <rect x="28" y="20" width="36" height="5" rx="2.5" className="s3" />
        <rect x="28" y="33" width="30" height="24" rx="4" className="p1" />
        <circle cx="50" cy="40" r="4" className="s4" />
        <path d="M28 57l10-12 8 8 5-5 7 9z" className="s4" />
        <rect x="62" y="33" width="30" height="24" rx="4" className="s3" />
        <path d="M73 39l10 6-10 6z" className="s4" />
        <rect x="28" y="62" width="30" height="24" rx="4" className="s2" />
        <path d="M34 69h18M34 74h18M34 79h11" className="ln" />
        <rect x="62" y="62" width="30" height="24" rx="4" className="p2" />
        <path d="M77 66l3 6 6 1-5 4 2 6-6-3-6 3 2-6-5-4 6-1z" className="s4" />
        <rect x="70" y="100" width="22" height="22" rx="7" className="hot" />
        <path d="M81 105v12M75 111h12" className="ln2" />
      </>
    )}
    {id === "open" && (
      <>
        <path d="M30 20h12l4 4h16v13H30z" className="s3" />
        <rect x="26" y="50" width="68" height="82" rx="6" className="s4" />
        <circle cx="38" cy="63" r="5.5" className="s2" />
        <rect x="49" y="60" width="34" height="5" rx="2.5" className="s2" />
        <rect x="31" y="76" width="58" height="22" rx="5" className="hot" />
        <circle cx="41" cy="87" r="5.5" className="ring" />
        <path d="M35.5 87h11M41 81.500c4 4 4 7 0 11M41 81.500c-4 4-4 7 0 11" className="ln3" />
        <rect x="52" y="82" width="30" height="4" rx="2" className="ink" />
        <rect x="52" y="89" width="18" height="3" rx="1.500" className="ink" />
        <circle cx="38" cy="112" r="5.5" className="s2" />
        <rect x="49" y="109" width="26" height="5" rx="2.5" className="s2" />
      </>
    )}
    {id === "paste" && (
      <>
        <rect x="28" y="22" width="46" height="8" rx="2" className="ink" />
        <rect x="28" y="36" width="58" height="4" rx="2" className="s2" />
        <rect x="28" y="44" width="40" height="4" rx="2" className="s2" />
        <rect x="26" y="62" width="68" height="20" rx="5" className="s4 bd" />
        <path d="M33 72h42" className="ln2" />
        <rect x="26" y="94" width="44" height="18" rx="5" className="hot" />
        <path d="M42 103l4 4 8-8" className="ln2" />
      </>
    )}
    {id === "site" && (
      <>
        <rect x="28" y="22" width="40" height="6" rx="3" className="s3" />
        <rect x="26" y="42" width="68" height="52" rx="6" className="s4 bd" />
        <rect x="49" y="55" width="22" height="22" rx="7" className="hot" />
        <path d="M60 60v12M54 66h12" className="ln2" />
        <rect x="42" y="83" width="36" height="4" rx="2" className="s3" />
        <rect x="26" y="106" width="68" height="16" rx="5" className="s2" />
      </>
    )}
  </svg>
);
const SITES = [
  { url: "https://drive.google.com/", shots: ["folder", "add", "open", "paste"] },
  { url: "https://www.swisstransfer.com/", shots: ["site", "add", "paste"] },
] as const;

export function DriveLink({ w, value, set }: { w: Words; value: string; set: (v: string | undefined) => void }) {
  const [v, setV] = useState(value);
  const [bad, setBad] = useState(false);
  const [paste, setPaste] = useState(false);
  const id = useId();
  useEffect(() => setPaste(Boolean(navigator.clipboard?.readText)), []);
  const change = (x: string) => {
    setV(x);
    setBad(false);
    set(cleanUrl(x, DRIVE) || undefined);
  };
  const check = (x: string) => setBad(Boolean(x.trim()) && !cleanUrl(x, DRIVE));
  return (
    <div className="bf-link bf-drive">
      <label className="bf-field">
        <span>{w.f.drive}</span>
        <input value={v} onChange={(e) => change(e.target.value)} onBlur={() => check(v)} type="url" inputMode="url" autoCapitalize="none" autoComplete="off" spellCheck={false} placeholder={w.ph.link} aria-invalid={bad || undefined} aria-describedby={`${id}-m`} />
      </label>
      {paste && (
        <button
          type="button"
          className="btn btn-line"
          onClick={async () => {
            const x = await navigator.clipboard.readText().catch(() => "");
            /* un message copié en entier contient souvent le lien au milieu */
            const got = x.match(/https?:\/\/\S+/)?.[0] ?? x.trim();
            if (!got) return;
            change(got.slice(0, 2000));
            check(got);
          }}
        >
          {w.share.paste}
        </button>
      )}
      <p id={`${id}-m`} role="status" className={bad ? "ask-err" : "bf-ok"}>
        {bad ? (
          w.refs.badLink
        ) : value ? (
          <>
            <Check size={18} aria-hidden="true" />
            {w.share.ok}
          </>
        ) : null}
      </p>
    </div>
  );
}

/* Ce que le client peut envoyer, comment le réunir, et où coller le lien. */
export default function Media({ a, w, set, toggle }: Pick<StepProps, "a" | "w" | "set" | "toggle">) {
  const [tab, setTab] = useState(0);
  const s = w.share;
  const mine = picked(a, "assets");
  const names = w.o.assets as Record<string, string>;
  const tips = w.d.assets as Record<string, string>;
  const steps = tab ? s.swiss : s.drive;
  return (
    <>
      <Chips k="assets" a={a as Answers} w={w} toggle={toggle} title={w.f.assets} />
      {mine.length > 0 && (
        <ul className="media-tips" data-in>
          {mine.map((x) => (
            <li key={x}>
              <b>{names[x]}</b> {tips[x]}
            </li>
          ))}
        </ul>
      )}
      <div className="sort bf-sort media-tabs" role="group" aria-label={w.f.drive}>
        {s.tabs.map((x, n) => (
          <button key={x} type="button" aria-pressed={tab === n} onClick={() => setTab(n)}>
            {x}
          </button>
        ))}
      </div>
      <ol className="media-steps" key={tab} tabIndex={0} aria-label={s.tabs[tab]}>
        {steps.map(([t, d], n) => (
          <li key={t}>
            <Shot id={SITES[tab].shots[n]} />
            <b>
              {n + 1}. {t}
            </b>
            <p>{d}</p>
          </li>
        ))}
      </ol>
      <a className="btn btn-line media-open" href={SITES[tab].url} target="_blank" rel="noopener noreferrer">
        {s.open} {tab ? "SwissTransfer" : "Google Drive"}
        <ExternalLink size={18} aria-hidden="true" />
      </a>
      <DriveLink w={w} value={typeof a.drive === "string" ? a.drive : ""} set={(v) => set("drive", v)} />
      <p className="bf-hint">
        {s.other} {s.safe}
      </p>
    </>
  );
}
