import { useId, useState } from "react";
import { Cross } from "@getpapillon/papicons";
import { transferUrl } from "../../server/brief/catalog.js";
import type { Lang } from "../i18n";
import { FILES } from "./fileWords";

export default function Transfer({ lang, why, close, send }: { lang: Lang; why: string; close: () => void; send: (link: string) => Promise<string> }) {
  const w = FILES[lang].big;
  const [link, setLink] = useState("");
  const [bad, setBad] = useState("");
  const [busy, setBusy] = useState(false);
  const id = useId();
  const go = async () => {
    const url = transferUrl(link.match(/https?:\/\/\S+/)?.[0] ?? link);
    if (!url) return setBad(w.bad);
    setBusy(true);
    const no = await send(url);
    setBusy(false);
    setBad(no);
    if (!no) close();
  };
  return (
    <div className="tk-swiss" role="group" aria-labelledby={id}>
      <button type="button" className="tk-swiss-x" onClick={close} aria-label={FILES[lang].close}>
        <Cross size={18} aria-hidden="true" />
      </button>
      <b id={id}>{why || w.title}</b>
      <p>{w.how}</p>
      <a className="btn btn-acid" href="https://www.swisstransfer.com/" target="_blank" rel="noopener noreferrer">
        {w.open}
      </a>
      <label>
        {w.label}
        <input
          type="url"
          inputMode="url"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          maxLength={800}
          placeholder="https://www.swisstransfer.com/d/"
          value={link}
          aria-invalid={Boolean(bad) || undefined}
          onChange={(e) => (setLink(e.target.value), setBad(""))}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            go();
          }}
        />
      </label>
      {bad && (
        <p role="alert" className="pay-err">
          {bad}
        </p>
      )}
      <button type="button" className="btn btn-line" disabled={busy || !link.trim()} aria-busy={busy} onClick={go}>
        {w.send}
      </button>
    </div>
  );
}
