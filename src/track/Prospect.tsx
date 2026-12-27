import { useState } from "react";
import { NAME_MAX, linkFor } from "../lib/trades";
import { Copy } from "./Studio";

const JOBS = ["Restaurant, café", "Coiffeur", "Boucherie", "Primeur, épicerie", "Artisan", "Autre commerce"];

/* Un message prêt pour un commerce, avec un aperçu à son nom. Rien n'est envoyé ni gardé : tout se passe ici. */
export default function Prospect({ say }: { say: (x: string) => void }) {
  const [name, setName] = useState("");
  const [job, setJob] = useState(0);
  const n = name.trim();
  const own = job < 4;
  const url = linkFor(window.location.origin, job === JOBS.length - 1 ? -1 : job, n);
  const text = `Bonjour,

Je m'appelle Enzo et je crée des sites internet pour les commerces.
${own ? `J'ai préparé un aperçu au nom de ${n} :` : `Je me suis dit que ${n} pourrait en avoir l'usage. Voici ce que je fais :`}
${url}

${own ? "C'est une simple démonstration, gratuite et sans engagement. " : ""}Si l'idée vous plaît, je vous fais une proposition adaptée, avec un prix clair. Sinon, dites-le-moi et je ne vous réécrirai pas.

Bonne journée,
Enzo`;
  return (
    <details className="tone-inv sx-fold pr">
      <summary>
        <b>Contacter un commerce</b>
        <span>Un message prêt, avec un aperçu à son nom</span>
      </summary>
      <label className="man-state">
        Son métier
        <select value={job} onChange={(e) => setJob(Number(e.target.value))}>
          {JOBS.map((x, i) => (
            <option key={x} value={i}>
              {x}
            </option>
          ))}
        </select>
      </label>
      <label className="man-state">
        Le nom du commerce
        <input value={name} maxLength={NAME_MAX} autoComplete="off" enterKeyHint="done" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
      </label>
      {n.length > 1 && (
        <>
          <p className="pr-text">{text}</p>
          <div className="pr-go">
            <Copy main text={() => text} then={() => say("Message copié : collez-le dans la conversation")}>
              Copier le message
            </Copy>
            <a className="btn btn-line" href={url.replace(/[?&]utm_source=message/, "")} target="_blank" rel="noopener">
              Voir l'aperçu
            </a>
          </div>
          <p className="tk-soft">Un commerce à la fois, choisi pour de vrai. Les envois en masse font bloquer les comptes.</p>
        </>
      )}
    </details>
  );
}
