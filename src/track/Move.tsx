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

/* Avancée d'une commande, côté gestion. */
export default function Move({ o, act, busy, demo, mail }: { o: Tracked; act: (x: Record<string, unknown>) => Promise<boolean>; busy: boolean; demo: boolean; mail: boolean }) {
  const now = o.stage!;
  const next = NEXT[now] as Stage;
  const begin = next;
  const [to, setTo] = useState<string>(begin);
  /* l'étape a changé : la suivante est proposée */
  const [seen, setSeen] = useState(now);
  if (seen !== now) {
    setSeen(now);
    setTo(begin);
  }
  const [told, setTold] = useState(false);
  const v = to === "review" ? o.version + 1 : Math.max(1, o.version);

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (await act({ do: "step", id: o.id, stage: to, word: f.get("word"), link: f.get("link"), due: f.get("due") })) setTold(true);
  };
  const page = `${window.location.origin}${o.lang === "fr" ? "" : `/${o.lang}`}/suivi`;
  const text = `${nameOf(o.lang as Lang, now, o.version)}\n${page}`;
  const reach = o.phone ? `sms:${o.phone.replace(/[^\d+]/g, "")}?&body=${encodeURIComponent(text)}` : `mailto:${o.email}?subject=${encodeURIComponent("enzo.dev")}&body=${encodeURIComponent(text)}`;
  return (
    <div className="man-move">
      {told && (
        <p role="status">
          Son suivi est à jour. {mail ? "Un e-mail est parti." : "Les e-mails ne sont pas branchés : prévenez-le vous-même."}{" "}
          {!demo && (o.phone || o.email) && <a href={reach}>Prévenir le client</a>}
        </p>
      )}
      <details key={`${now}${o.steps.length}`}>
        <summary className="btn btn-acid">{now === "online" ? "Changer l'étape" : now === "review" ? "Envoyer une autre version" : `Suite : ${nameOf("fr", next, o.version + 1)}`}</summary>
        <form method="post" onSubmit={send} className="pay-fields pay-fields-one man-form">
          <label>
            Ce que le client verra
            <select value={to} onChange={(e) => setTo(e.target.value)}>
              {(STAGES as Stage[]).map((s) => (
                <option key={s} value={s}>
                  {nameOf("fr", s, s === "review" ? o.version + 1 : o.version)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {to === "review" ? `Lien de la V${v}` : to === "online" ? "Adresse du site" : "Lien (facultatif)"}
            <input name="link" inputMode="url" autoCapitalize="none" autoComplete="off" maxLength={800} required={to === "review" && !demo} placeholder="https://" />
          </label>
          <label>
            Un mot (facultatif)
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
    </div>
  );
}

/* L'argent qui reste et la porte d'entrée du client. */
export function Money({ o, act, busy, demo }: { o: Tracked; act: (x: Record<string, unknown>) => Promise<boolean>; busy: boolean; demo: boolean }) {
  const [link, setLink] = useState("");
  const [said, setSaid] = useState("");
  const access = async () => {
    const r = await post<{ link?: string }>("/api/admin", { do: "access", id: o.id }).catch(() => ({ link: undefined }));
    if (!r.link) return setSaid("Le lien n'a pas pu être créé. Réessayez.");
    setLink(r.link);
    await navigator.clipboard.writeText(r.link).then(() => setSaid("Lien copié. Envoyez-le seulement à ce client."), () => setSaid("Envoyez ce lien seulement à ce client."));
  };

  return (
    <>
      <details>
        <summary>Solde et accès</summary>
        <form method="post"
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
      </details>
      <p role="status">{said}</p>
    </>
  );
}
