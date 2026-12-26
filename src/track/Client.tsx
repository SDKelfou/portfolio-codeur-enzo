import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Calendar, Mail, Phone, TextBubble } from "@getpapillon/papicons";
import { nameOf } from "../../server/track.js";
import type { Lang } from "../i18n";
import { euro } from "../lib/pay";
import { loadWords, readWords } from "../brief/words";
import { Line } from "./Line";
import Move from "./Move";
import Talk from "./Talk";
import type { Tracked } from "./Move";
import type { Step } from "./types";

export type Order = Tracked & { ref: string; label: string; amount: number; status: string; at: string; lead: string | null };
const active = (o: Order) => Boolean(o.stage && o.status === "paid");
const lastFrom = (o: Order, by: Step["by"]) => o.steps.findLast((s) => s.by === by);

/* Ce que cette commande attend d'Enzo, en une phrase. Vide : rien à faire. */
export function todoOf(o: Order): string {
  if (!active(o)) return "";
  const last = o.steps.at(-1);
  if (last?.by === "client") return last.stage === "launch" ? "A validé : préparer la mise en ligne" : last.stage === "fix" ? "Demande des changements" : last.stage === "balance" ? "A réglé le solde" : "Vous a écrit";
  if (o.stage === "review" || o.stage === "online") return "";
  if (!o.steps.length && Date.now() - new Date(o.at).getTime() < 72e6) return "Nouveau client : dites-lui bonjour";
  return Date.now() - new Date(lastFrom(o, "me")?.at ?? o.at).getTime() > 72e6 ? "Sans nouvelle depuis hier" : "";
}
export const nameFor = (o: Order) => o.name || o.email || o.ref;

/* Google Agenda s'ouvre avec un rappel déjà rempli. Le nom du client n'y est pas : seulement son numéro. */
function calendar(o: Order) {
  const t = new Date(Date.now() + 864e5);
  const day = `${t.getFullYear()}${String(t.getMonth() + 1).padStart(2, "0")}${String(t.getDate()).padStart(2, "0")}`;
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: `Donner des nouvelles, commande ${o.ref}`,
    details: `Une photo ou une phrase suffit.\n${window.location.origin}/gestion`,
    dates: `${day}T180000/${day}T181000`,
    ctz: "Europe/Paris",
    recur: "RRULE:FREQ=DAILY;COUNT=30",
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

/* Une ligne par client : qui, où on en est, ce qu'il attend. */
export function Rows({ list, open }: { list: Order[]; open: (id: string) => void }) {
  return (
    <ul className="man-rows">
      {list.map((o) => {
        const todo = todoOf(o);
        return (
          <li key={o.id}>
            <button type="button" onClick={() => open(o.id)}>
              <b>{nameFor(o)}</b>
              {todo && <mark>{todo}</mark>}
              <span>
                {nameOf("fr", o.stage!, o.version)}, {o.ref}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/* La fiche d'un client : le joindre, lui parler, faire avancer son site. Rien d'autre. */
export default function Client({ o, act, busy, demo, mail, close, project }: { o: Order; act: (x: Record<string, unknown>) => Promise<boolean>; busy: boolean; demo: boolean; mail: boolean; close: () => void; project?: () => void }) {
  const head = useRef<HTMLHeadingElement>(null);
  const [ready, setReady] = useState(Boolean(readWords("fr")));
  useEffect(() => {
    window.scrollTo({ top: 0 });
    head.current?.focus({ preventScroll: true });
    loadWords("fr").then(() => setReady(true), () => {});
  }, []);
  const tel = o.phone?.replace(/[^\d+]/g, "");
  const todo = todoOf(o);
  return (
    <div className="cl">
      <button type="button" className="ask-back" onClick={close}>
        <ArrowLeft size={18} aria-hidden="true" />
        Tous les clients
      </button>
      <h1 ref={head} tabIndex={-1} className="display sec-title">
        {nameFor(o)}
      </h1>
      <p className="tk-soft">
        {o.ref}, {o.label}, {euro(o.amount)}
      </p>
      {todo && <p className="cl-todo">{todo}</p>}
      <div className="cl-reach">
        {tel && !demo && (
          <>
            <a className="btn btn-line" href={`tel:${tel}`}>
              <Phone size={18} aria-hidden="true" />
              Appeler
            </a>
            <a className="btn btn-line" href={`sms:${tel}`}>
              <TextBubble size={18} aria-hidden="true" />
              SMS
            </a>
          </>
        )}
        {o.email && !demo && (
          <a className="btn btn-line" href={`mailto:${o.email}?subject=${encodeURIComponent(o.ref)}`}>
            <Mail size={18} aria-hidden="true" />
            E-mail
          </a>
        )}
        {active(o) && o.stage !== "online" && (
          <a className="btn btn-line" href={calendar(o)} target="_blank" rel="noopener noreferrer">
            <Calendar size={18} aria-hidden="true" />
            Rappel tous les jours
          </a>
        )}
        {project && (
          <button type="button" className="btn btn-line" onClick={project}>
            Son projet
          </button>
        )}
      </div>
      <Line stage={o.stage!} lang="fr" />
      {active(o) && <Move o={o} act={act} busy={busy} demo={demo} mail={mail} />}
      {ready && (
        <Talk
          id={o.id}
          stage={o.stage!}
          version={o.version}
          due={o.due}
          at={o.at}
          steps={o.steps}
          side="me"
          lang={"fr" as Lang}
          demo={demo}
          off={!active(o)}
          send={async (x) => ((await act({ do: "step", id: o.id, stage: "", ...x })) ? "" : "Le message n'est pas parti. Réessayez.")}
        />
      )}
    </div>
  );
}
