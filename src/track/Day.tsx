import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, Check, ChevronDown, Sparkles } from "@getpapillon/papicons";
import { phrases, rate } from "../../server/live.js";
import { loadDict } from "../i18n";
import { euro } from "../lib/pay";
import { when } from "./Studio";
import type { Turn } from "./quest";

/* Une chose notée, par Enzo ou par Claude. Avec `act`, c'est une proposition : elle attend un oui. */
export interface Todo {
  id: string;
  word: string;
  day: string | null;
  room: string | null;
  by: string;
  why: string;
  act: Record<string, unknown> | null;
  done: string | null;
}
type Act = (x: Record<string, unknown>, ask?: string) => Promise<boolean>;
const NAMES = ["Essentiel", "Direction artistique", "Boutique", "Application", "Hébergement par mois"];
const iso = (k: number) => {
  const d = new Date();
  d.setDate(d.getDate() + k);
  return d.toLocaleDateString("sv-SE");
};
const dayName = (d: string) => (d < iso(0) ? "En retard" : d === iso(0) ? "Aujourd'hui" : d === iso(1) ? "Demain" : new Date(`${d}T12:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short" }));

/* Ce que Claude a préparé : on lit, on corrige, on dit oui. */
function Idea({ t, act, busy }: { t: Todo; act: Act; busy: boolean }) {
  const a = t.act!;
  const [word, setWord] = useState(String(a.word ?? ""));
  const [bad, setBad] = useState("");
  const yes = async () => {
    setBad("");
    if (a.do === "step") return act({ do: "todo.yes", id: t.id, word });
    if (a.do === "content" && a.was !== undefined) {
      /* la phrase est retrouvée sur le site tel qu'il est aujourd'hui */
      const plain = (s: string) => s.replace(/[\u00a0\u202f]/g, " ").trim();
      const hit = phrases(await loadDict("fr")).find(([, s]) => plain(s) === plain(String(a.was)) || plain(rate(s)) === plain(String(a.was)));
      if (!hit) return setBad("Cette phrase n'est plus sur le site. Écartez la proposition.");
      return act({ do: "todo.yes", id: t.id, at: hit[0] });
    }
    return act({ do: "todo.yes", id: t.id });
  };
  const note = a.note as { text: string; until: string | null } | undefined;
  return (
    <li className="dy-idea">
      <b>{t.word}</b>
      {t.why && <p>{t.why}</p>}
      {a.do === "step" && <textarea rows={4} maxLength={4000} value={word} onChange={(e) => setWord(e.target.value)} aria-label="Message à relire" />}
      {a.do === "step" && Boolean(a.link) && <p>Avec ce lien : {String(a.link)}</p>}
      {a.do === "quote" && <p>{[a.title, euro(Number(a.amount)), a.detail].filter(Boolean).join(", ")}</p>}
      {Array.isArray(a.prices) && <p>{(a.prices as number[]).map((n, i) => `${NAMES[i]} ${euro(n)}`).join(", ")}</p>}
      {note?.until && <p>Jusqu'au {dayName(note.until).toLowerCase()}</p>}
      {a.was !== undefined && (
        <p>
          <s>{String(a.was)}</s> <span>{String(a.text)}</span>
        </p>
      )}
      {bad && <p role="alert">{bad}</p>}
      <div>
        <button type="button" className="btn btn-acid" disabled={busy || (a.do === "step" && !word.trim())} onClick={yes}>
          {a.do === "step" ? "Envoyer" : a.do === "quote" ? "Créer le devis" : "Mettre sur le site"}
        </button>
        <button type="button" className="hq-edit" disabled={busy} onClick={() => act({ do: "todo.no", id: t.id })}>
          Écarter
        </button>
      </div>
    </li>
  );
}

/* La journée : ce qui attend un oui, ce qui se fait maintenant, puis le reste, replié. */
export default function Day({ todo, later, waiting, list, act, busy, visit, name }: { todo: Turn[]; later: Turn[]; waiting: Turn[]; list: Todo[]; act: Act; busy: boolean; visit: (id: string, on?: number) => void; name: (id: string) => string }) {
  const [add, setAdd] = useState(false);
  const [on, setOn] = useState("");
  const ideas = list.filter((t) => t.act && !t.done);
  const mine = list.filter((t) => !t.act);
  const now = mine.filter((t) => !t.day || t.day <= iso(0));
  const soon = mine.filter((t) => t.day && t.day > iso(0) && !t.done);
  const line = (t: Todo) => (
    <li key={t.id}>
      <label className="dy-tick" data-done={t.done ? "" : undefined}>
        <input type="checkbox" checked={Boolean(t.done)} disabled={busy} onChange={(e) => act({ do: "todo.done", id: t.id, done: e.target.checked })} />
        <i aria-hidden="true">
          <Check size={18} />
        </i>
        <span>
          <b>{t.word}</b>
          {(t.day || t.room) && <small>{[t.day && dayName(t.day), t.room && name(t.room)].filter(Boolean).join(", ")}</small>}
        </span>
      </label>
    </li>
  );
  const row = (w: Turn, sub: string) => (
    <li key={w.id}>
      <button type="button" className="dy-go" onClick={() => visit(w.id, w.talk ? 0 : 2)}>
        <span>
          <b>{w.title}</b>
          <small>{sub}</small>
        </span>
        <ArrowRight size={20} aria-hidden="true" />
      </button>
    </li>
  );
  const rest = later.length + waiting.length + soon.length + Math.max(0, todo.length - 3);
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const word = String(new FormData(e.currentTarget).get("word"));
    if (await act({ do: "todo.new", word, day: on || null })) (setAdd(false), setOn(""));
  };
  return (
    <div className="dy">
      {ideas.length > 0 && (
        <section aria-labelledby="dy-claude">
          <h2 id="dy-claude">
            <Sparkles size={20} aria-hidden="true" />
            Claude a préparé
          </h2>
          <ul>
            {ideas.map((t) => (
              <Idea key={t.id} t={t} act={act} busy={busy} />
            ))}
          </ul>
        </section>
      )}
      {todo.length + now.length > 0 && (
        <section aria-labelledby="dy-now">
          <h2 id="dy-now">À faire aussi</h2>
          <ul>
            {todo.slice(0, 3).map((w) => row(w, `${w.name}${w.late ? `, en retard de ${w.late} jour${w.late > 1 ? "s" : ""}` : ""}`))}
            {now.map(line)}
          </ul>
        </section>
      )}
      {rest > 0 && (
        <details className="dy-later">
          <summary>
            Plus tard <span className="tnum">{rest}</span>
            <ChevronDown size={20} aria-hidden="true" />
          </summary>
          <ul>
            {todo.slice(3).map((w) => row(w, w.name))}
            {later.map((w) => row(w, `${w.name}, ${when(w.hold)}`))}
            {soon.map(line)}
            {waiting.map((w) => row(w, `${w.name}, c'est à lui de répondre`))}
          </ul>
        </details>
      )}
      {add ? (
        <form method="post" onSubmit={save}>
          <label>
            À ne pas oublier
            <input name="word" required minLength={2} maxLength={160} autoFocus autoComplete="off" placeholder="Rappeler la boulangerie" />
          </label>
          <div role="group" aria-label="Quand ?">
            {[["", "Sans date"], [iso(0), "Aujourd'hui"], [iso(1), "Demain"], [iso(7), "Dans 7 jours"]].map(([d, x]) => (
              <button key={x} type="button" aria-pressed={on === d} onClick={() => setOn(d)}>
                {x}
              </button>
            ))}
          </div>
          <button type="submit" className="btn btn-acid" disabled={busy}>
            Ajouter
          </button>
          <button type="button" className="hq-edit" onClick={() => setAdd(false)}>
            Annuler
          </button>
        </form>
      ) : (
        <button type="button" className="hq-edit" onClick={() => setAdd(true)}>
          Ajouter une tâche
        </button>
      )}
    </div>
  );
}
