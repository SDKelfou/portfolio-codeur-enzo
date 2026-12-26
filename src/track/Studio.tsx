import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { ArrowRight, Check, Paper } from "@getpapillon/papicons";
import { buildPrompt, fixPrompt, mocksPrompt, plugPrompt, shown } from "../../server/brief/prompts.js";
import { openClaude } from "../lib/claude";
import { euro } from "../lib/pay";
import { PLUGS } from "./plugs";
import type { Plug } from "./plugs";
import { pickOf, plugsOf, questOf } from "./quest";
import type { Path, Work } from "./quest";
import { Stop, upload } from "./send";
import Veil from "./Veil";
import type { FileItem, Step } from "./types";

type Act = (b: Record<string, unknown>) => Promise<boolean>;

/* Copie, puis dit que c'est fait. Si le navigateur refuse, le texte s'affiche pour être copié à la main. */
export function Copy({ text, children, main, done = "Copié", then }: { text: () => string; children: ReactNode; main?: boolean; done?: string; then?: () => void }) {
  const [ok, setOk] = useState(false);
  const [raw, setRaw] = useState("");
  const back = useRef(0);
  useEffect(() => () => window.clearTimeout(back.current), []);
  const go = async () => {
    const t = text();
    try {
      await navigator.clipboard.writeText(t);
      setRaw("");
      setOk(true);
      window.clearTimeout(back.current);
      back.current = window.setTimeout(() => setOk(false), 2500);
      then?.();
    } catch {
      setRaw(t);
    }
  };
  return (
    <>
      <button type="button" className={`btn ${main ? "btn-acid" : "btn-line"}`} onClick={go}>
        {ok ? <Check size={18} aria-hidden="true" /> : <Paper size={18} aria-hidden="true" />}
        {ok ? done : children}
      </button>
      <span role="status" className="sr-only">
        {ok && done}
      </span>
      {raw && <textarea className="st-raw" readOnly rows={5} value={raw} aria-label="Texte à copier" onFocus={(e) => e.currentTarget.select()} />}
    </>
  );
}

/* Copier et ouvrir Claude d'un seul toucher. Le texte reste flou : le lire est un choix. */
function Ask({ text, main = true }: { text: () => string; main?: boolean }) {
  return (
    <>
      <Copy main={main} text={text} then={openClaude} done="Copié, collez dans Claude">
        Copier et ouvrir Claude
      </Copy>
      <Veil label="Lire ce qui est copié">
        <pre className="st-text">{text()}</pre>
      </Veil>
      <Copy text={text}>Copier seulement</Copy>
    </>
  );
}

const TONGUE: Record<string, string> = { en: "en anglais", es: "en espagnol", de: "en allemand", it: "en italien", pt: "en portugais", nl: "en néerlandais" };
/* Un message prêt : on change un mot si on veut, et il part dans la conversation. */
function Say({ x, text, act, busy, label }: { x: Work; text: string; act: Act; busy: boolean; label: string }) {
  const [sent, setSent] = useState(false);
  if (sent)
    return (
      <p className="st-sent" role="status">
        <Check size={18} aria-hidden="true" />
        Message envoyé
      </p>
    );
  return (
    <form
      className="st-say"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await act({ do: "step", id: x.id, stage: "", word: new FormData(e.currentTarget).get("word"), files: [] })) setSent(true);
      }}
    >
      <label>
        {label}
        <textarea name="word" required rows={5} maxLength={4000} defaultValue={text} />
      </label>
      {TONGUE[x.lang] && <p className="tk-soft">Cette personne lit {TONGUE[x.lang]} : traduisez avant d'envoyer.</p>}
      <button type="submit" className="btn btn-acid" disabled={busy}>
        Envoyer ce message
      </button>
    </form>
  );
}

/* Un lien à montrer : une version du site, ou son adresse définitive. */
function Show({ x, stage, label, go, act, busy, demo }: { x: Work; stage: "review" | "online"; label: string; go: string; act: Act; busy: boolean; demo: boolean }) {
  return (
    <form
      className="st-say"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        act({ do: "step", id: x.id, stage, link: f.get("link"), word: f.get("word"), due: "" });
      }}
    >
      <label>
        {label}
        <input name="link" inputMode="url" autoCapitalize="none" autoComplete="off" maxLength={800} required={!demo} placeholder="https://" />
      </label>
      <label>
        Un mot (facultatif)
        <textarea name="word" rows={2} maxLength={4000} />
      </label>
      <button type="submit" className="btn btn-acid" disabled={busy}>
        {go}
      </button>
    </form>
  );
}

/* Un branchement : demander, faire, vérifier. Et une autre voie si le client ne peut pas. */
function Plugged({ p, x, act, busy }: { p: Plug; x: Work; act: Act; busy: boolean }) {
  return (
    <>
      <Say x={x} act={act} busy={busy} text={p.ask} label="Ce qu'il faut lui demander" />
      <div className="st-know">
        <h3>Ce que vous faites</h3>
        <ul>
          {p.todo.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
      <details className="st-else">
        <summary>Et si le client ne peut pas ?</summary>
        <p>{p.else.say}</p>
        <Say x={x} act={act} busy={busy} text={p.else.ask} label="L'autre solution, en un message" />
      </details>
      {p.when === "after" && <Ask main={false} text={() => plugPrompt(x, p)} />}
    </>
  );
}

/* Le parcours d'un client : une bulle par étape, une seule chose à faire à la fois. */
export default function Studio({ x, act, busy, demo, off, project, quote }: { x: Work; act: Act; busy: boolean; demo: boolean; off?: boolean; project?: () => void; quote?: () => void }) {
  const { list, now } = questOf(x);
  const [open, setOpen] = useState<string | null>(null);
  const [won, setWon] = useState("");
  const was = useRef({ now, len: list.length });
  const map = useRef<HTMLOListElement>(null);
  const over = now >= list.length;
  const at = open ? Math.max(0, list.findIndex((s) => s.k === open)) : Math.min(now, list.length - 1);
  const s = list[at];

  /* étape franchie : on le dit, et la suivante s'ouvre */
  useEffect(() => {
    if (now > was.current.now && list.length === was.current.len) {
      setWon(list[now - 1].title);
      setOpen(null);
    }
    was.current = { now, len: list.length };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, list.length]);
  useEffect(() => {
    const el = map.current?.children[at] as HTMLElement | undefined;
    if (el) map.current!.scrollTo({ left: el.offsetLeft - map.current!.clientWidth / 2 + el.clientWidth / 2, behavior: "smooth" });
  }, [at]);

  if (off) return null;
  const mark = (path: Path) => act({ do: "path", id: x.id, path });
  const sent = shown(x.steps) as Step[];
  const pick = pickOf(x);
  const lead = x.stage === "ask";
  const all = { ...x, pick, plugs: plugsOf(x) };
  const tick = (label: string, value: boolean | number = true) => (
    <button type="button" className="btn btn-ink" disabled={busy} onClick={() => mark({ [s.k]: value })}>
      <Check size={18} aria-hidden="true" />
      {label}
    </button>
  );
  const body: Record<string, () => ReactNode> = {
    hello: () => <Say x={x} act={act} busy={busy} label="Votre premier message" text={`Bonjour ! Merci pour votre demande. Je la lis avec attention et je vous prépare trois idées de maquettes. Vous n'avez rien à faire pour l'instant.`} />,
    ask: () => (
      <>
        <p>Tout est dans le texte : qui vous êtes, votre portfolio, sa fiche et la consigne. Collez-le dans Claude.</p>
        <Ask text={() => mocksPrompt(x)} />
        {project && (
          <button type="button" className="st-link" onClick={project}>
            Joindre aussi ses images
          </button>
        )}
        {!s.done && tick("J'ai mes maquettes")}
      </>
    ),
    send: () => (
      <>
        {sent.length > 0 && <p>{sent.length > 1 ? `${sent.length} maquettes envoyées.` : "Une maquette envoyée."}</p>}
        {["ask", "learn", "sketch", "build"].includes(x.stage) && <Send key={sent.length} id={x.id} from={sent.reduce((n, y) => Math.max(n, y.mock ?? 0), 0)} act={act} busy={busy} demo={demo} />}
        {!s.done && (
          <button type="button" className="st-link" disabled={busy} onClick={() => mark({ send: true })}>
            Déjà montrées autrement
          </button>
        )}
      </>
    ),
    pick: () =>
      pick ? (
        <p>Maquette {pick} choisie. Vous pouvez continuer.</p>
      ) : (
        <>
          <p>Rien à faire : son choix arrivera ici, et votre téléphone sonnera.</p>
          {!s.done && (
            <div className="st-choice">
              <p>Réponse donnée de vive voix ?</p>
              {(sent.length ? sent.slice(-3).map((y) => y.mock!) : []).map((n) => (
                <button key={n} type="button" className="btn btn-line" disabled={busy} onClick={() => mark({ pick: n })}>
                  Maquette {n}
                </button>
              ))}
              {!sent.length && tick("C'est choisi")}
            </div>
          )}
        </>
      ),
    deal: () =>
      lead ? (
        <>
          <p>{x.quoted ? "Devis envoyé. Quand l'acompte est payé, son suivi s'ouvre tout seul." : "Envoyez le devis avant de construire le site complet. Le travail commence quand l'acompte est payé."}</p>
          {quote && (
            <button type="button" className={`btn ${x.quoted ? "btn-line" : "btn-acid"}`} onClick={quote}>
              {x.quoted ? "Faire un autre devis" : "Préparer le devis"}
            </button>
          )}
          {!s.done && (
            <button type="button" className="st-link" disabled={busy} onClick={() => mark({ deal: true })}>
              Continuer sans attendre
            </button>
          )}
        </>
      ) : (
        <p>C'est payé. Vous pouvez travailler tranquille.</p>
      ),
    build: () => (
      <>
        <p>{pick ? `Le texte reprend la maquette ${pick}, ses messages et tout ce qu'il faut préparer.` : "Le texte reprend sa fiche, ses messages et tout ce qu'il faut préparer."}</p>
        <Ask text={() => buildPrompt(all)} />
        {!s.done && tick("Le site est construit")}
      </>
    ),
    show: () => (lead ? <NoOrder quote={quote} /> : s.done ? <p>Version 1 envoyée.</p> : <Show x={x} stage="review" label="Lien de la première version" go="Montrer au client" act={act} busy={busy} demo={demo} />),
    fix: () =>
      x.stage === "fix" ? (
        <>
          <p>Le client demande des changements. Le texte à copier les reprend mot pour mot.</p>
          <Ask text={() => fixPrompt(x)} />
          <Show x={x} stage="review" label={`Lien de la version ${x.version + 1}`} go="Montrer la nouvelle version" act={act} busy={busy} demo={demo} />
        </>
      ) : x.stage === "review" ? (
        <p>Rien à faire : le client regarde la version {x.version}. Votre téléphone sonnera à sa réponse.</p>
      ) : (
        <p>{s.done ? "Version validée par le client." : "Cette étape s'ouvrira quand le client aura vu la première version."}</p>
      ),
    online: () =>
      lead ? (
        <NoOrder quote={quote} />
      ) : s.done ? (
        <p>Le site est en ligne. Bravo !</p>
      ) : (
        <>
          <ul className="st-check">
            <li>Regardez chaque page sur votre téléphone.</li>
            <li>Envoyez un vrai message avec le formulaire.</li>
            <li>Relisez les mentions légales.</li>
            {x.rest !== null && <li>Demandez le solde de {euro(x.rest)}, dans Fiche, « Solde et accès ».</li>}
          </ul>
          <Show x={x} stage="online" label="Adresse du site" go="Annoncer l'ouverture" act={act} busy={busy} demo={demo} />
        </>
      ),
  };
  const guide = s.plug;
  return (
    <section className="st">
      <p className="st-n">{over ? "Parcours terminé" : `Étape ${at + 1} sur ${list.length}`}</p>
      <ol ref={map} className="st-map" aria-label="Étapes du projet">
        {list.map((y, i) => (
          <li key={y.k}>
            <button type="button" data-done={y.done || undefined} data-now={i === now || undefined} aria-pressed={i === at} aria-current={i === now ? "step" : undefined} aria-label={`${i + 1}. ${y.title}${y.done ? ", fait" : ""}`} onClick={() => (setOpen(y.k), setWon(""))}>
              {y.done ? <Check size={20} aria-hidden="true" /> : i + 1}
            </button>
          </li>
        ))}
      </ol>
      <p role="status" className="st-won" hidden={!won}>
        {won && `${won} : c'est fait. Voici la suite.`}
      </p>
      <div className="st-panel" key={s.k}>
        <h2>{s.title}</h2>
        {guide ? (
          <>
            <Plugged p={guide} x={x} act={act} busy={busy} />
            {!s.done && tick("C'est fait")}
          </>
        ) : (
          body[s.k]()
        )}
        {s.done && Boolean(x.path[s.k]) && (
          <button type="button" className="st-link" disabled={busy} onClick={() => mark({ [s.k]: false })}>
            Remettre à faire
          </button>
        )}
        {open && at !== now && !over && (
          <button type="button" className="st-link" onClick={() => setOpen(null)}>
            Revenir à l'étape en cours
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      <details className="st-adapt">
        <summary>Adapter ce parcours</summary>
        <p>Les étapes viennent de sa demande. Ajoutez ou retirez ce qu'il faut.</p>
        <ul>
          {PLUGS.map((p) => (
            <li key={p.k}>
              <label>
                <input type="checkbox" checked={all.plugs.includes(p)} disabled={busy} onChange={(e) => mark({ [`+${p.k}`]: e.target.checked })} />
                {p.title}
              </label>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}

const NoOrder = ({ quote }: { quote?: () => void }) => (
  <>
    <p>Cette étape s'ouvre quand son devis est payé. Payé hors du site ? Notez-le dans Argent.</p>
    {quote && (
      <button type="button" className="btn btn-line" onClick={quote}>
        Préparer le devis
      </button>
    )}
  </>
);

const ROWS = [0, 1, 2];
function Send({ id, from, act, busy, demo }: { id: string; from: number; act: Act; busy: boolean; demo: boolean }) {
  const [pics, setPics] = useState<(File | null)[]>([null, null, null]);
  const [work, setWork] = useState(false);
  const [says, setSays] = useState("");
  const stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []);

  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const rows = ROWS.map((n) => ({ link: String(f.get(`link${n}`) ?? "").trim(), pic: pics[n] })).filter((r) => r.link || r.pic);
    if (!rows.length) return setSays("Ajoutez au moins un lien ou une image.");
    setWork(true);
    setSays("Envoi en cours");
    stop.current = new AbortController();
    try {
      const list: { link: string; file?: string | FileItem }[] = [];
      for (const r of rows) {
        const got = r.pic ? await upload(r.pic, id, true, demo, stop.current.signal, () => {}) : undefined;
        list.push({ link: r.link, file: demo ? got : got?.id });
      }
      setSays((await act({ do: "mocks", id, word: f.get("word"), list })) ? "" : "Rien n'est parti. Vérifiez les liens, puis réessayez.");
    } catch (e) {
      const why = e instanceof Stop ? e.why : "";
      if (why === "abort") return;
      setSays(why === "too_big" ? "Cette image est trop lourde." : why === "full" ? "Il n'y a plus de place pour les fichiers." : "L'image n'est pas partie. Réessayez.");
    }
    setWork(false);
  };
  return (
    <form onSubmit={send} className="st-say">
      {ROWS.map((n) => (
        <div key={n} className="st-row">
          <label>
            Lien de la maquette {from + n + 1}
            <input name={`link${n}`} inputMode="url" autoCapitalize="none" autoComplete="off" maxLength={800} placeholder="https://" />
          </label>
          <label className="st-pic">
            <span>{pics[n] ? pics[n]!.name : "ou une image"}</span>
            <input type="file" accept="image/*" aria-label={`Image de la maquette ${from + n + 1}`} onChange={(e) => (setSays(""), setPics((l) => l.map((y, i) => (i === n ? (e.target.files?.[0] ?? null) : y))))} />
          </label>
        </div>
      ))}
      <label>
        Un mot (facultatif)
        <textarea name="word" rows={2} maxLength={4000} />
      </label>
      <p className="tk-soft">Ouvrez chaque lien en navigation privée avant d'envoyer : le client doit pouvoir le voir sans compte.</p>
      <button type="submit" className="btn btn-acid" disabled={busy || work}>
        Envoyer les maquettes
      </button>
      <p role="status">{says}</p>
    </form>
  );
}
