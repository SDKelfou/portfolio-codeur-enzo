import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { first } from "./name";

/* La photo de la personne, ou sa première lettre. */
export default function Face({ src, name, className, fresh }: { src?: string | null; name: string; className: string; fresh?: boolean }) {
  return (
    <i className={className} data-fresh={fresh || undefined} aria-hidden="true">
      {src ? <img src={src} alt="" decoding="async" /> : first(name)}
    </i>
  );
}

/* Coupée au carré et allégée ici : l'originale ne quitte jamais l'appareil. */
async function square(file: File): Promise<Blob | null> {
  try {
    const from = await createImageBitmap(file);
    const side = Math.min(from.width, from.height);
    const c = document.createElement("canvas");
    c.width = c.height = 320;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 320, 320);
    g.drawImage(from, (from.width - side) / 2, (from.height - side) / 2, side, side, 0, 0, 320, 320);
    from.close();
    return await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.86));
  } catch {
    return null;
  }
}

export interface FaceWords {
  add: string;
  change: string;
  off: string;
  bad: string;
  why: string;
}
export function FacePick({ src, name, own, words: w, done, demo }: { src?: string | null; name: string; own?: boolean; words: FaceWords; done: (url: string | null) => void; demo?: boolean }) {
  const pick = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState(false);
  const send = async (body: Blob | null) => {
    if (demo) return done(body && URL.createObjectURL(body));
    setBusy(true);
    const r = await fetch(`/api/file?visage=1${own ? "&gestion=1" : ""}`, { method: "POST", body: body ?? new Blob([]) }).catch(() => null);
    const d = r?.ok ? await r.json().catch(() => null) : null;
    setBusy(false);
    setBad(!d);
    if (d) done(d.face);
  };
  const choose = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const small = await square(file);
    if (small) send(small);
    else setBad(true);
  };
  return (
    <div className="fc">
      <Face src={src} name={name} className="pn-face fc-now" />
      <div>
        <button type="button" className="btn btn-line btn-sm" disabled={busy} aria-busy={busy} onClick={() => pick.current!.click()}>
          {src ? w.change : w.add}
        </button>
        {src && (
          <button type="button" className="ask-back" disabled={busy} onClick={() => send(null)}>
            {w.off}
          </button>
        )}
        <small>{w.why}</small>
      </div>
      <input ref={pick} type="file" accept="image/*" hidden onChange={choose} aria-label={w.add} />
      {bad && (
        <p role="alert" className="pay-err">
          {w.bad}
        </p>
      )}
    </div>
  );
}
