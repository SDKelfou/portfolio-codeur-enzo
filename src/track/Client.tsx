import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Calendar, Mail, Phone, TextBubble } from "@getpapillon/papicons";
import { nameOf } from "../../server/track.js";
import type { Lang } from "../i18n";
import { euro } from "../lib/pay";
import { loadWords, readWords } from "../brief/words";
import { Line } from "./Line";
import Move, { Money } from "./Move";
import Talk from "./Talk";
import type { Tracked } from "./Move";
import type { Step } from "./types";

export type Order = Tracked & { ref: string; label: string; amount: number; status: string; at: string; lead: string | null; note: string; paused: boolean; archived: boolean };
const active = (o: Order) => Boolean(o.stage && o.status === "paid");
const lastFrom = (o: Order, by: Step["by"]) => o.steps.findLast((s) => s.by === by);

/* Ce que cette commande attend d'Enzo, en une phrase. Vide : rien à faire. */
export function todoOf(o: Order): string {
  if (!active(o)) return "";
  const last = o.steps.at(-1);
  if (last?.by === "client") return last.stage === "launch" ? "A validé : préparer la mise en ligne" : last.stage === "fix" ? "Demande des changements" : last.stage === "balance" ? "A réglé le solde" : "Vous a écrit";
  if (o.paused || o.archived || o.stage === "review" || o.stage === "online") return "";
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
                {o.paused ? "En pause, " : ""}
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
export default function Client({ o, act, busy, demo, mail, close, project }: { o: Order; act: (x: Record<string, unknown>, ask?: string) => Promise<boolean>; busy: boolean; demo: boolean; mail: boolean; close: () => void; project?: () => void }) {
  const head = useRef<HTMLHeadingElement>(null);
  const [ready, setReady] = useState(Boolean(readWords("fr")));
  useEffect(() => {
    window.scrollTo({ top: 0 });
    head.current?.focus({ preventScroll: true });
    loadWords("fr").then(() => setReady(true), () => {});
  }, []);
  const [tried, setTry] = useState("");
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
      {o.paused && <p className="cl-todo">En pause : le client le voit, et il n'y a plus de rappel.</p>}
      {o.note && <p className="man-words cl-note">{o.note}</p>}
      <div
        className="cl-reach"
        onClickCapture={(e) => {
          const a = (e.target as HTMLElement).closest("a");
          if (!demo || !a || a.target) return;
          e.preventDefault();
          setTry(`Démonstration : ici, votre téléphone ouvrirait « ${a.textContent} » pour ce client.`);
        }}
      >
        {tel && (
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
        {o.email && (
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
      <p role="status" hidden={!demo}>
        {tried}
      </p>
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
          lang="fr"
          speak={o.lang as Lang}
          demo={demo}
          drop={active(o) ? (step) => act({ do: "step.delete", id: o.id, step }, "Retirer ce message ? Le client ne le verra plus.") : undefined}
          off={!active(o)}
          send={async (x) => ((await act({ do: "step", id: o.id, stage: "", ...x })) ? "" : "Le message n'est pas parti. Réessayez.")}
        />
      )}
      <Keep o={o} act={act} busy={busy} demo={demo} />
    </div>
  );
}

/* Tout ce qu'Enzo peut changer sur ce client, rangé sous la conversation. */
function Keep({ o, act, busy, demo }: { o: Order; act: (x: Record<string, unknown>, ask?: string) => Promise<boolean>; busy: boolean; demo: boolean }) {
  const [said, setSaid] = useState("");
  const save = async (x: Record<string, unknown>, done: string, ask?: string) => setSaid((await act({ id: o.id, ...x }, ask)) ? done : "");
  return (
    <section className="cl-keep">
      <h2>Gérer ce client</h2>
      <details>
        <summary>Note privée</summary>
        <form
          className="pay-fields pay-fields-one man-form"
          onSubmit={(e) => {
            e.preventDefault();
            save({ do: "client", note: new FormData(e.currentTarget).get("note") }, "Note gardée. Le client ne la voit jamais.");
          }}
        >
          <label>
            Pour vous seul
            <textarea name="note" rows={3} maxLength={4000} defaultValue={o.note} />
          </label>
          <button type="submit" className="btn btn-line" disabled={busy}>
            Garder la note
          </button>
        </form>
      </details>
      <details>
        <summary>Coordonnées</summary>
        <form
          className="pay-fields pay-fields-one man-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            save({ do: "client", name: f.get("name"), phone: f.get("phone"), email: f.get("email") }, "Coordonnées à jour.");
          }}
        >
          <label>
            Nom
            <input name="name" maxLength={80} autoComplete="off" defaultValue={o.name ?? ""} />
          </label>
          <label>
            Téléphone
            <input name="phone" type="tel" maxLength={24} autoComplete="off" defaultValue={o.phone ?? ""} />
          </label>
          <label>
            E-mail
            <input name="email" type="email" maxLength={160} autoComplete="off" defaultValue={o.email ?? ""} />
          </label>
          <button type="submit" className="btn btn-line" disabled={busy}>
            Garder
          </button>
        </form>
      </details>
      {active(o) && <Money o={o} act={act} busy={busy} demo={demo} />}
      <details>
        <summary>Pause, rangement, effacement</summary>
        <div className="cl-acts">
          <button type="button" className="btn btn-line" disabled={busy} onClick={() => save({ do: "client", paused: !o.paused }, o.paused ? "Le projet reprend." : "Projet en pause.")}>
            {o.paused ? "Reprendre le projet" : "Mettre en pause"}
          </button>
          <button type="button" className="btn btn-line" disabled={busy} onClick={() => save({ do: "client", archived: !o.archived }, o.archived ? "Remis dans les clients en cours." : "Rangé dans Terminés.")}>
            {o.archived ? "Remettre en cours" : "Ranger dans Terminés"}
          </button>
          <button type="button" className="btn btn-line" disabled={busy} onClick={() => save({ do: "client.forget" }, "Messages et accès effacés.", `Effacer définitivement les messages, les images et l'accès de ${nameFor(o)} ? Son paiement reste gardé, la loi le demande.`)}>
            Effacer ses messages et son accès
          </button>
        </div>
      </details>
      <p role="status">{said}</p>
    </section>
  );
}
