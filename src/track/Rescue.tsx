import { useState } from "react";
import type { ReactNode } from "react";
import { ArrowRight, Sparkles } from "@getpapillon/papicons";
import { troublePrompt } from "../../server/brief/prompts.js";
import { openClaude } from "../lib/claude";
import { CASES, GROUPS, ROAD, RULES } from "./plan";
import type { Case } from "./plan";
import { Copy } from "./Studio";
import type { Work } from "./quest";

/* Une situation : quoi faire, quoi dire, et la suite. Une seule ouverte à la fois. */
function One({ c, x, say }: { c: Case; x?: Work; say?: (text: string) => ReactNode }) {
  return (
    <div className="rq-one">
      <ol>
        {c.todo.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ol>
      {c.say &&
        (say?.(c.say) ?? (
          <>
            <p className="pr-text">{c.say}</p>
            <Copy main text={() => c.say!} done="Message copié">
              Copier le message
            </Copy>
          </>
        ))}
      <p>
        <b>Si ça ne suffit pas.</b> {c.then}
      </p>
      {c.link && (
        <a className="st-link" href={c.link.url} target="_blank" rel="noopener noreferrer">
          {c.link.name}
        </a>
      )}
      <Copy text={() => troublePrompt(c, x)} then={openClaude} done="Copié, collez dans Claude" icon={<Sparkles size={18} aria-hidden="true" />}>
        En parler avec Claude
      </Copy>
    </div>
  );
}

/* « Que faire si… » : trois moments, puis la situation. */
export function Trouble({ from = 0, x, say }: { from?: number; x?: Work; say?: (text: string) => ReactNode }) {
  const [group, setGroup] = useState(from);
  const [on, setOn] = useState<string | null>(null);
  return (
    <div className="rq">
      <div className="sort man-states" role="group" aria-label="À quel moment ?">
        {GROUPS.map((g, i) => (
          <button key={g} type="button" aria-pressed={group === i} onClick={() => (setGroup(i), setOn(null))}>
            {g}
          </button>
        ))}
      </div>
      <ul className="rq-list">
        {CASES[group].map((c) => (
          <li key={c.k}>
            <button type="button" aria-expanded={on === c.k} onClick={() => setOn(on === c.k ? null : c.k)}>
              {c.title}
              <ArrowRight size={20} aria-hidden="true" />
            </button>
            {on === c.k && <One c={c} x={x} say={say} />}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* « Je suis perdu » : une seule réponse d'abord, le reste ensuite. */
export default function Rescue({ next, go }: { next?: { name: string; title: string }; go: () => void }) {
  return (
    <details className="tone-inv sx-fold rq-home">
      <summary>
        <b>Je suis perdu</b>
        <span>Le plan, et les clients compliqués</span>
      </summary>
      <div className="rq-now">
        <p>{next ? `Faites une seule chose : ${next.title.toLowerCase()}, pour ${next.name}.` : "Aucun client ne vous attend. Faites une seule chose : écrivez à un commerce."}</p>
        <button type="button" className="btn btn-acid" onClick={go}>
          {next ? "M'y emmener" : "Écrire à un commerce"}
        </button>
      </div>
      <h3>Un client compliqué ?</h3>
      <Trouble />
      <details className="rq-plan">
        <summary>
          <b>Le plan complet</b>
        </summary>
        <p>Chaque client avance dans cet ordre. On passe à la suite quand la phrase est vraie.</p>
        <ol className="rq-road">
          {ROAD.map(([a, b]) => (
            <li key={a}>
              <b>{a}</b>
              <span>C'est bon quand {b}.</span>
            </li>
          ))}
        </ol>
        <h3>Quatre règles des grands</h3>
        <ul className="rq-rules">
          {RULES.map(([a, b]) => (
            <li key={b}>
              {a} <span>{b}</span>
            </li>
          ))}
        </ul>
      </details>
    </details>
  );
}
