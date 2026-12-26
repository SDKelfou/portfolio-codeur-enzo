import { useState } from "react";
import type { FormEvent } from "react";
import { NEXT, STAGES, nameOf } from "../../server/track.js";
import type { Lang } from "../i18n";
import { post } from "../lib/pay";
import type { Stage, Step } from "./types";

export interface Tracked {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  lang: string;
  stage: Stage | null;
  version: number;
  due: string | null;
  account: boolean;
  rest: number | null;
  steps: Step[];
}

/* À faire par Enzo : lancer, corriger, mettre en ligne, ou lire un message. */
export const waits = (o: Tracked & { status: string }) => Boolean(o.stage && o.status === "paid" && (o.steps.at(-1)?.by === "client" || (o.stage === "learn" && !o.steps.length)));

const day = (s: string) => new Date(s).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/* Avancée d'une commande, côté gestion. */
export default function Move({ o, act, busy, demo, mail }: { o: Tracked; act: (x: Record<string, unknown>) => Promise<boolean>; busy: boolean; demo: boolean; mail: boolean }) {
  const now = o.stage!;
  const next = NEXT[now] as Stage;
  const begin = now === "online" ? "" : next;
  const [to, setTo] = useState<string>(begin);
  /* l'étape a changé : la suivante est proposée */
  const [seen, setSeen] = useState(now);
  if (seen !== now) {
    setSeen(now);
    setTo(begin);
  }
  const [link, setLink] = useState("");
  const [told, setTold] = useState(false);
  const [said, setSaid] = useState("");
  const v = to === "review" ? o.version + 1 : Math.max(1, o.version);
  const last = o.steps.at(-1);

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (await act({ do: "step", id: o.id, stage: to, word: f.get("word"), link: f.get("link"), due: f.get("due") })) setTold(true);
  };
  const page = `${window.location.origin}${o.lang === "fr" ? "" : `/${o.lang}`}/suivi`;
  const text = `${nameOf(o.lang as Lang, now, o.version)}\n${page}`;
  const reach = o.phone ? `sms:${o.phone.replace(/[^\d+]/g, "")}?&body=${encodeURIComponent(text)}` : `mailto:${o.email}?subject=${encodeURIComponent("enzo.dev")}&body=${encodeURIComponent(text)}`;
  const access = async () => {
    const r = await post<{ link?: string }>("/api/admin", { do: "access", id: o.id }).catch(() => ({ link: undefined }));
    if (!r.link) return setSaid("Le lien n'a pas pu être créé. Réessayez.");
    setLink(r.link);
    await navigator.clipboard.writeText(r.link).then(() => setSaid("Lien copié. Envoyez-le seulement à ce client."), () => setSaid("Envoyez ce lien seulement à ce client."));
  };

  return (
    <div className="man-move">
      <p>
        <strong>{nameOf("fr", now, o.version)}</strong>
        {o.due && `, prévu le ${new Date(`${o.due}T12:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}`}
      </p>
      {last?.by === "client" && (
        <div className="man-said">
          <b>{last.stage === "launch" ? `V${last.version} validée par le client` : last.stage === "fix" ? "Changements demandés" : last.stage === "balance" ? "Solde réglé" : "Message du client"}</b>
          <span>{day(last.at)}</span>
          {last.word && <p>{last.word}</p>}
        </div>
      )}
      {told && (
        <p role="status">
          Son suivi est à jour. {mail ? "Un e-mail est parti." : "Les e-mails ne sont pas branchés : prévenez-le vous-même."}{" "}
          {!demo && (o.phone || o.email) && <a href={reach}>Prévenir le client</a>}
        </p>
      )}
      <details key={`${now}${o.steps.length}`}>
        <summary className="btn btn-acid">{now === "online" ? "Écrire au client" : now === "review" ? "En attente de son avis" : `Suite : ${nameOf("fr", next, o.version + 1)}`}</summary>
        <form onSubmit={send} className="pay-fields pay-fields-one man-form">
          <label>
            Ce que le client verra
            <select value={to} onChange={(e) => setTo(e.target.value)}>
              {(STAGES as Stage[]).map((s) => (
                <option key={s} value={s}>
                  {nameOf("fr", s, s === "review" ? o.version + 1 : o.version)}
                </option>
              ))}
              <option value="">Même étape, juste un message</option>
            </select>
          </label>
          <label>
            {to === "review" ? `Lien de la V${v}` : to === "online" ? "Adresse du site" : "Lien (facultatif)"}
            <input name="link" inputMode="url" autoCapitalize="none" autoComplete="off" maxLength={800} required={to === "review" && !demo} placeholder="https://" />
          </label>
          <label>
            Un mot (facultatif{to ? "" : " avec un lien"})
            <textarea name="word" rows={3} maxLength={4000} />
          </label>
          {to !== "online" && (
            <label>
              {to === "review" ? "Réponse attendue avant le (facultatif)" : "Fin prévue le (facultatif)"}
              <input name="due" type="date" />
            </label>
          )}
          <button type="submit" className="btn btn-ink" disabled={busy}>
            Mettre à jour son suivi
          </button>
        </form>
      </details>
      <details>
        <summary>Solde, accès, historique</summary>
        <form
          className="pay-fields man-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const amount = Number(String(new FormData(e.currentTarget).get("amount")).replace(",", "."));
            if (await act({ do: "rest", id: o.id, amount })) setSaid("Le solde est demandé. Le client peut le régler depuis son suivi.");
          }}
        >
          <label>
            Solde à demander (€)
            <input name="amount" required inputMode="decimal" defaultValue={o.rest ?? ""} />
          </label>
          <button type="submit" className="btn btn-line" disabled={busy}>
            Demander le solde
          </button>
        </form>
        {!demo && (
          <>
            <p>{o.account ? "Ce client a choisi son mot de passe." : "Ce client n'a pas encore de mot de passe."}</p>
            <button type="button" onClick={access}>
              Lien pour choisir un mot de passe
            </button>
          </>
        )}
        {link && <p className="man-link">{link}</p>}
        <ul className="man-log">
          {o.steps.map((s, i) => (
            <li key={i}>
              {s.by === "client" ? "Client" : "Vous"} : {s.stage ? nameOf("fr", s.stage, s.version) : "message"} <span>{day(s.at)}</span>
              {s.word && <p className="man-words">{s.word}</p>}
              {s.link && (
                <a href={s.link} target="_blank" rel="noopener noreferrer">
                  Ouvrir le lien
                </a>
              )}
            </li>
          ))}
        </ul>
      </details>
      <p role="status">{said}</p>
    </div>
  );
}
