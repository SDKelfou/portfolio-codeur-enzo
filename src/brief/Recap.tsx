import { useEffect, useState } from "react";
import { ArrowRight, Check, Mail, Paper, Plus, TextBubble } from "@getpapillon/papicons";
import { START, filled, planFor, relevant, stepsFor } from "../../server/brief/catalog.js";
import { shortBrief } from "../../server/brief/write.js";
import { useI18n } from "../i18n";
import { fill, reachable, siteState } from "../lib/pay";
import { act } from "../lib/measure";
import { CONTACT_EMAIL } from "../lib/site";
import TLink from "../components/TLink";
import Hello from "../track/Hello";
import { ACCOUNT } from "../track/accountWords";
import { FILES } from "../track/fileWords";
import { makeDocument, saveAs } from "./document";
import { readFiles } from "./files";
import { label, picked, str } from "./model";
import type { Answers, Draft } from "./model";
import { Pair } from "./Live";
import { price } from "../lib/offers";
import { RENDERS } from "./Steps";
import type { Shelf } from "./Steps";
import { shownValue } from "./values";
import type { Words } from "./words";

const clean = (a: Answers) => relevant(a) as Answers;

export async function upload(pass: string, keys: string[], tell: (n: number) => void) {
  const blobs = await readFiles(keys);
  const left: string[] = [];
  let n = 0;
  for (const k of keys) {
    tell(++n);
    const b = blobs.get(k);
    if (!b) continue;
    const ok = await fetch(`/api/file?key=${k}`, { method: "POST", headers: { "x-pass": pass, "Content-Type": b.type }, body: b }).then((r) => r.ok, () => false);
    if (!ok) left.push(k);
  }
  return left;
}

export default function Recap({ a, w, draft, shelf, edit, onSent, see, hole }: { hole?: string; see: () => void; a: Answers; w: Words; draft: Draft; shelf: Shelf; edit: (step: string) => void; onSent: (s: NonNullable<Draft["sent"]>) => void }) {
  const { t, lang } = useI18n();
  const r = w.recap;
  const [open, setOpen] = useState<boolean | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [trap, setTrap] = useState("");
  const [copied, setCopied] = useState(false);
  const [raw, setRaw] = useState(false);
  useEffect(() => {
    siteState().then((s) => setOpen(s.leads));
  }, []);

  const files = a.files ?? [];
  const steps = stepsFor(a);
  /* ce qui n'a pas de réponse se range ensemble, en bas, au lieu d'une suite de cases vides */
  const said = (id: string, keys: string[]) => keys.some((k) => filled(clean(a)[k])) || id === "contact";
  const empty = steps.filter((s) => !said(s.id, s.keys));
  const plan = planFor(a);
  /* boutique et application ont leur propre prix de départ */
  const offer = {
    name: plan === 2 ? label(w, "site", "shop") : plan === 3 ? label(w, "site", "app") : t.offers.items[plan === 4 ? 2 : plan].name,
    price: START[plan] ? fill(w.ui.from, price(START[plan], lang)) : t.offers.onQuote,
  };

  const send = async () => {
    if (hole) return edit(hole);
    if (!str(a, "contactName").trim() || !reachable(str(a, "contact"))) return edit("contact!");
    setError("");
    setBusy(r.sending);
    try {
      const res = await fetch("/api/brief", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: draft.key, lang, answers: a, site: trap }) });
      const d = await res.json();
      if (res.status === 503) {
        setOpen(false);
        return setBusy("");
      }
      if (!d.ok || !d.pass) {
        setBusy("");
        return setError(res.status === 429 ? r.slow : res.status === 409 ? r.dup : r.fail);
      }
      const todo = files.map((f) => f.key).filter((k) => !d.has.includes(k));
      const left = await upload(d.pass, todo, (n) => setBusy(fill(r.up, String(n), String(todo.length))));
      onSent({ ref: d.ref, pass: d.pass, mailed: Boolean(d.mailed), drop: d.drop, left, account: Boolean(d.account) });
    } catch {
      setBusy("");
      setError(r.fail);
    }
  };
  const save = async () => {
    const blobs = await readFiles(files.map((f) => f.key));
    saveAs(await makeDocument(clean(a), w, lang, blobs), "mon-projet-de-site.html", "text/html");
  };
  /* sans envoi direct, l'e-mail doit tout dire : qui, quoi, et le texte du client en entier autant que possible */
  const summary = [
    [str(a, "contactName").trim(), str(a, "contact").trim()].filter(Boolean).join(", "),
    str(a, "story").trim().slice(0, 1200),
    shortBrief(a)
      .split("\n")
      .filter((x) => x.startsWith("- ") && !/^- (Description libre|Questions ouvertes|Références : 0 lien\(s\), 0)/.test(x))
      .join("\n")
      .slice(0, 2000),
    str(a, "siret") && `- SIRET : ${str(a, "siret")}`,
    a.drive && `- Dossier : ${a.drive}`,
  ]
    .filter(Boolean)
    .join("\n\n");
  const letter = fill(r.mailBody, summary);
  /* sans application e-mail, le bouton « écrire » ne fait rien : la demande se copie, et s'affiche si la copie est refusée */
  const copy = async () => {
    if (hole) return edit(hole);
    act("demande");
    try {
      await navigator.clipboard.writeText(letter);
      setCopied(true);
    } catch {
      setRaw(true);
    }
  };
  const mail = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`${r.docT}${str(a, "name") ? ` : ${str(a, "name")}` : ""}`)}&body=${encodeURIComponent(letter)}`;

  return (
    <>
      <figure className="rc-view">
        <Pair a={a} w={w} open={see} />
        <figcaption>{w.ui.mood}</figcaption>
      </figure>
      {steps.filter((s) => !empty.includes(s)).map((s) => {
        const rows = s.keys.filter((k) => k !== "links" && k !== "files").map((k) => [(w.f as Record<string, string>)[k], shownValue(a, w, k, lang), k]).filter(([, v]) => v);
        const title = (w.steps as Record<string, string[]>)[s.id][0];
        const refs = s.id === "refs" && (filled(a.links) || files.length > 0);
        return (
          <section key={s.id} className="rc" aria-label={title}>
            <div className="rc-head">
              <h2>{title}</h2>
              <button type="button" onClick={() => edit(s.id)} aria-label={`${r.edit}, ${title}`}>
                {r.edit}
              </button>
            </div>
            {s.id === "styles" && picked(a, "styles").length > 0 && (
              <ul className="rc-pics">
                {picked(a, "styles").map((x) => (
                  <li key={x}>
                    <img src={`/styles/${x}.webp`} alt="" width={640} height={400} loading="lazy" />
                    {label(w, "styles", x)}
                  </li>
                ))}
              </ul>
            )}
            {s.id === "render" && RENDERS[str(a, "render")] && (
              <ul className="rc-pics">
                <li>
                  <img src={`${RENDERS[str(a, "render")]}.webp`} alt="" width={640} height={400} loading="lazy" />
                  {label(w, "render", str(a, "render"))}
                </li>
              </ul>
            )}
            {refs && (
              <ul className="rc-pics">
                {files.map((f) => (
                  <li key={f.key}>
                    {shelf.types[f.key]?.startsWith("image/") ? <img src={shelf.urls[f.key]} alt="" /> : <span className="refs-pdf">PDF</span>}
                    {f.like || f.name}
                  </li>
                ))}
              </ul>
            )}
            {(a.links ?? []).length > 0 && s.id === "refs" && (
              <ul className="rc-links">
                {a.links!.map((l) => (
                  <li key={l.url}>
                    {l.url.replace(/^https?:\/\//, "")}
                    {l.like && ` : ${l.like}`}
                  </li>
                ))}
              </ul>
            )}
            {rows.length > 0 ? (
              <dl>
                {rows
                  .filter(([, , k]) => !(k === "render" || k === "styles"))
                  .map(([k, v, id]) => (
                    <div key={id}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
              </dl>
            ) : (
              !refs && <p className="rc-none">{r.empty}</p>
            )}
          </section>
        );
      })}
      <section className="rc-plan">
        <p>{r.plan}</p>
        <p className="display">
          {offer.name}
          <span>{` ${offer.price}`}</span>
        </p>
        <small>{r.planNote}</small>
      </section>
      <div className="rc-send">
        <label className="ask-trap" aria-hidden="true">
          Site
          <input value={trap} onChange={(e) => setTrap(e.target.value)} tabIndex={-1} autoComplete="off" />
        </label>
        {open === false && (
          <p className="bf-note" role="status">
            {r.offline}
            {files.length > 0 && ` ${r.attach}`}
          </p>
        )}
        {error && (
          <p role="alert" className="pay-err">
            {error}
          </p>
        )}
        {open !== false && (
          <button type="button" className="btn btn-acid" onClick={send} disabled={Boolean(busy) || open === null} aria-busy={Boolean(busy)}>
            <span role="status">{busy || r.send}</span>
            {!busy && <ArrowRight size={18} aria-hidden="true" />}
          </button>
        )}
        {(open === false || error) && (
          <a className={open === false ? "btn btn-acid" : "btn btn-line"} href={mail} onClick={(e) => hole && (e.preventDefault(), edit(hole))}>
            <Mail size={18} aria-hidden="true" />
            {r.mail}
          </a>
        )}
        {(open === false || error) && (
          <button type="button" className="btn btn-line" onClick={copy}>
            {copied ? <Check size={18} aria-hidden="true" /> : <Paper size={18} aria-hidden="true" />}
            <span role="status">{copied ? r.copied : r.copy}</span>
          </button>
        )}
        <button type="button" className="ask-back" onClick={save}>
          <Paper size={18} aria-hidden="true" />
          {r.save}
        </button>
        {(open === false || error) && (
          <p className="rc-stuck">
            {fill(r.stuck, "")}
            <b>{CONTACT_EMAIL}</b>
          </p>
        )}
        {raw && <textarea className="rc-raw" readOnly rows={8} value={letter} aria-label={r.copy} onFocus={(e) => e.currentTarget.select()} />}
        <p className="bf-hint">
          {r.rgpd}{" "}
          <TLink href="/confidentialite" className="link">
            {t.footer.privacy}
          </TLink>
        </p>
      </div>
      {empty.length > 0 && (
        <details className="rc-more">
          <summary>
            {r.more} ({w.ui.optional})
            <Plus size={20} aria-hidden="true" />
          </summary>
          <p>{r.moreS}</p>
          <ul>
            {empty.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => edit(s.id)}>
                  <Plus size={18} aria-hidden="true" />
                  {(w.steps as Record<string, string[]>)[s.id][0]}
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

export function Done({ a, w, sent, retry, busy }: { a: Answers; w: Words; sent: NonNullable<Draft["sent"]>; retry: () => void; busy: string }) {
  const { t, lang } = useI18n();
  const r = w.recap;
  const more = Boolean(sent.drop) && !a.drive && !sent.left.length;
  return (
    <div className="ask-ok rc-done">
      <Check size={44} aria-hidden="true" />
      <h1 tabIndex={-1} className="display ask-q">
        {r.okT}
      </h1>
      <Hello lang={lang} kind="lead" />
      <p className="pay-ref tnum">{fill(r.ref, sent.ref)}</p>
      {sent.mailed && str(a, "contact") && <p>{fill(t.form.mailed, str(a, "contact").trim())}</p>}
      {sent.left.length > 0 ? (
        <div role="alert">
          <p className="pay-err">{fill(r.partial, String(sent.left.length))}</p>
          <button type="button" className="btn btn-acid" onClick={retry} disabled={Boolean(busy)}>
            {busy || r.retry}
          </button>
        </div>
      ) : (
        (a.files ?? []).length > 0 && <p role="status">{r.done}</p>
      )}
      {more && (
        <>
          <p>{w.share.lead}</p>
          <TLink href={`/fichiers#${sent.drop}`} className="btn btn-acid">
            {w.share.h1}
            <ArrowRight size={18} aria-hidden="true" />
          </TLink>
        </>
      )}
      <p>{FILES[lang].talkS}</p>
      <TLink href="/suivi" className={sent.left.length || more ? "btn btn-line" : "btn btn-acid"}>
        <TextBubble size={18} aria-hidden="true" />
        {FILES[lang].talk}
      </TLink>
      {!sent.account && (
        <>
          <p>{ACCOUNT[lang].keepS}</p>
          <TLink href="/suivi" className="btn btn-line">
            {ACCOUNT[lang].make}
          </TLink>
        </>
      )}
    </div>
  );
}
