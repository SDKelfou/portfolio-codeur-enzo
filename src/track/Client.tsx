import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { ArrowLeft, Calendar, Check, Folder, Link, Mail, Phone, TextBubble } from "@getpapillon/papicons";
import { WANTS, nameOf, wantOf } from "../../server/track.js";
import type { Lang } from "../i18n";
import type { Answers } from "../brief/model";
import type { Drive, ProjectFile } from "../brief/BriefView";
import { euro, post } from "../lib/pay";
import { loadWords, readWords } from "../brief/words";
import Face from "./Face";
import Move, { Money } from "./Move";
import Studio, { Copy } from "./Studio";
import { leadWork, orderWork, plugsOf } from "./quest";
import type { Bill, Path, Work } from "./quest";
import Talk from "./Talk";
import Veil from "./Veil";
import type { Tracked } from "./Move";
import type { FileItem, Step } from "./types";

export type Order = Tracked & { ref: string; label: string; amount: number; status: string; at: string; lead: string | null; face?: string | null; note: string; paused: boolean; archived: boolean; seen?: string | null; read?: string | null; tell?: boolean; hush?: boolean; path?: Path };
export interface Lead {
  id: string;
  code: string;
  name: string;
  contact: string;
  trade: string;
  goals: string;
  offer: string;
  care: boolean;
  deadline: string;
  site: string;
  message: string;
  note: string;
  lang: string;
  status: string;
  want?: string;
  face?: string | null;
  created_at: string;
  steps: Step[];
  seen?: string | null;
  read?: string | null;
  tell?: boolean;
  hush?: boolean;
  path?: Path;
  /* a déjà ouvert la conversation */
  joined: boolean;
  brief?: Answers | null;
  files?: ProjectFile[];
  drive?: Drive | null;
  ask?: string;
}
const active = (o: Order) => Boolean(o.stage && o.status === "paid");
const lastFrom = (o: Order, by: Step["by"]) => o.steps.findLast((s) => s.by === by);

/* Ce que cette commande attend d'Enzo, en une phrase. Vide : rien à faire. */
export function todoOf(o: Order): string {
  if (!active(o)) return "";
  const last = o.steps.at(-1);
  if (last?.by === "client") return last.mock ? `A choisi la maquette ${last.mock}` : last.stage === "launch" ? "A validé : préparer la mise en ligne" : last.stage === "fix" ? "Demande des changements" : last.stage === "balance" ? "A réglé le solde" : "Vous a écrit";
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

/* Une ligne par personne, comme dans une messagerie : qui, ce qui attend, le dernier mot. */
export interface Person {
  id: string;
  name: string;
  todo: string;
  last: string;
  face?: string | null;
  /* nouveau site, mise à jour… */
  want?: string;
  at: string;
  /* messages du client pas encore ouverts */
  fresh: number;
  /* mon dernier message, vu par le client */
  seen: boolean;
}
type Read = { steps: Step[]; read?: string | null };
/* Ma dernière lecture. Avant qu'elle soit notée, une réponse vaut lecture. */
const readOf = (x: Read) => x.read ?? x.steps.findLast((s) => s.by === "me")?.at ?? null;
export const unread = (x: Read) => x.steps.filter((s) => s.by === "client" && s.stage !== "balance" && s.at > (readOf(x) ?? "")).length;
const marks = (x: Read & { seen?: string | null }) => {
  const s = x.steps.findLast((y) => y.word || y.mock || y.files.length);
  return { fresh: unread(x), seen: Boolean(s?.by === "me" && x.seen && x.seen >= s.at) };
};
/* ouvert, mais pas encore répondu */
const told = (todo: string, x: Read) => (todo === "Vous a écrit" && !unread(x) ? "Lu, à répondre" : todo);
const wordOf = (steps: Step[]) => {
  const s = steps.findLast((x) => x.word || x.mock || x.files.length);
  return s ? `${s.by === "me" ? "Vous : " : ""}${s.word || (s.mock ? `Maquette ${s.mock}` : "") || `${s.files.length} fichier${s.files.length > 1 ? "s" : ""}`}` : "";
};
export const orderRow = (o: Order): Person => ({ ...marks(o), id: o.id, face: o.face, name: nameFor(o), todo: told(todoOf(o), o), last: wordOf(o.steps) || `${nameOf("fr", o.stage!, o.version)}, ${o.ref}`, at: o.steps.at(-1)?.at ?? o.at });
export const leadTodo = (l: Lead) => {
  const last = l.steps.at(-1);
  if (last?.by === "client") return last.mock ? `A choisi la maquette ${last.mock}` : "Vous a écrit";
  if (l.status !== "new" && l.status !== "study") return "";
  return Date.now() - new Date(l.created_at).getTime() > 1728e5 && !l.steps.length ? "Demande en retard : à répondre" : l.steps.length ? "" : "Demande à étudier";
};
export const wantName = (l: Lead) => (WANTS as Record<string, string>)[wantOf(l)] ?? "";
export const leadRow = (l: Lead): Person => ({ ...marks(l), id: l.id, face: l.face, want: wantName(l), name: l.name, todo: told(leadTodo(l), l), last: wordOf(l.steps) || l.message || l.trade || l.goals, at: l.steps.at(-1)?.at ?? l.created_at });
const ago = (s: string) => {
  const d = new Date(s);
  return d.toDateString() === new Date().toDateString() ? d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
};

export function Rows({ list, open, on }: { list: Person[]; open: (id: string) => void; on?: string }) {
  if (!list.length) return null;
  return (
    <ul className="man-rows">
      {list.map((p) => (
        <li key={p.id}>
          <button type="button" onClick={() => open(p.id)} aria-current={p.id === on || undefined}>
            <Face src={p.face} name={p.name} className="pn-face" fresh={p.fresh > 0} />
            <b>{p.name}</b>
            <time dateTime={p.at}>{ago(p.at)}</time>
            <span data-todo={p.todo ? "" : undefined}>
              {!p.todo && p.seen && (
                <em>
                  <Check size={14} aria-hidden="true" />
                  <Check size={14} aria-hidden="true" />
                  Vu
                </em>
              )}
              {p.want ? `${p.want}. ` : ""}
              {p.todo || p.last}
            </span>
            {p.fresh > 0 && (
              <mark>
                {p.fresh} non lu{p.fresh > 1 ? "s" : ""}
              </mark>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}

/* La conversation au centre, la fiche à côté. Sur téléphone et petit écran, deux onglets. */
function Room({ name, face, sub, close, focus, start = 0, fresh, chat, work, side, out }: { fresh: number; out?: ReactNode; name: string; face?: string | null; sub: string; close: () => void; focus: boolean; start?: number; chat: ReactNode; work: ReactNode; side: ReactNode }) {
  const head = useRef<HTMLHeadingElement>(null);
  const [tab, setTab] = useState(start);
  useEffect(() => {
    if (focus) head.current?.focus({ preventScroll: true });
  }, [focus]);
  return (
    <div className="cl" data-tab={tab}>
      <header className="cl-top">
        <button type="button" className="cl-back" onClick={close} aria-label="Tous les clients">
          <ArrowLeft size={22} aria-hidden="true" />
        </button>
        <Face src={face} name={name} className="pn-face" />
        <div>
          <h1 ref={head} tabIndex={-1}>
            {name}
          </h1>
          <p>{sub}</p>
        </div>
      </header>
      <div className="cl-tabs" role="group" aria-label="Affichage" style={{ "--t": tab } as CSSProperties}>
        {["Messages", "Fiche", "Étapes"].map((x, n) => (
          <button key={x} type="button" aria-pressed={tab === n} onClick={() => setTab(n)}>
            {x}
            {n === 0 && tab > 0 && fresh > 0 && <mark className="tnum">{fresh}</mark>}
          </button>
        ))}
      </div>
      <div className="cl-chat">{chat}</div>
      <div className="cl-side">
        <div className="cl-work">{work}</div>
        <div className="cl-info">{side}</div>
      </div>
      {out}
    </div>
  );
}

/* Espace client encore fermé : ce qui est écrit ici ne part pas tout seul. */
const outOf = (x: Work) => Number(x.path.out) || 0;
function Out({ x, phone, email, act, busy }: { x: Work; phone: string | null; email: string | null; act: Act; busy: boolean }) {
  const left = x.steps.filter((s) => s.by === "me" && (s.id ?? 0) > outOf(x) && (s.word || s.link || s.files.length));
  const id = left.at(-1)?.id;
  const [later, setLater] = useState<number>();
  if (!id || later === id) return null;
  const text = left.flatMap((s) => [s.word, s.link && `${s.mock ? `Maquette ${s.mock} : ` : ""}${s.link}`]).filter(Boolean).join("\n\n");
  const files = left.some((s) => s.files.length);
  const body = encodeURIComponent(text);
  return (
    <section className="cl-out" aria-label="Message à envoyer">
      <h2>Il reste à l'envoyer</h2>
      <p>C'est noté ici, mais l'espace de vos clients n'est pas encore ouvert.{files && " Joignez aussi vos images."}</p>
      <div>
        {phone ? (
          <a className="btn btn-acid" href={`sms:${phone.replace(/[^\d+]/g, "")}?&body=${body}`}>
            Ouvrir mes SMS
          </a>
        ) : email ? (
          <a className="btn btn-acid" href={`mailto:${email}?subject=${encodeURIComponent("Votre site internet")}&body=${body}`}>
            Ouvrir mes e-mails
          </a>
        ) : null}
        <Copy text={() => text}>Copier</Copy>
      </div>
      <div>
        <button type="button" className="st-link" disabled={busy} onClick={() => act({ do: "path", id: x.id, path: { out: id } })}>
          C'est envoyé
        </button>
        <button type="button" className="st-link" onClick={() => setLater(id)}>
          Plus tard
        </button>
      </div>
    </section>
  );
}

/* Les façons de joindre la personne. En démonstration, elles disent ce qu'elles feraient. */
function Reach({ phone, email, code, demo, children }: { phone: string | null; email: string | null; code: string; demo: boolean; children?: ReactNode }) {
  const [tried, setTry] = useState("");
  const tel = phone?.replace(/[^\d+]/g, "");
  return (
    <>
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
        {email && (
          <a className="btn btn-line" href={`mailto:${email}?subject=${encodeURIComponent(code)}`}>
            <Mail size={18} aria-hidden="true" />
            E-mail
          </a>
        )}
        {children}
      </div>
      <p role="status" hidden={!tried}>
        {tried}
      </p>
    </>
  );
}

type Act = (x: Record<string, unknown>, ask?: string) => Promise<boolean>;
const useWords = () => {
  const [ready, setReady] = useState(Boolean(readWords("fr")));
  useEffect(() => {
    loadWords("fr").then(() => setReady(true), () => {});
  }, []);
  return ready;
};
const sender = (act: Act, id: string, demo: boolean) => async (x: { word: string; files: FileItem[] }) =>
  (await act({ do: "step", id, stage: "", word: x.word, files: demo ? x.files : x.files.map((f) => f.id) })) ? "" : "Le message n'est pas parti. Réessayez.";
const NODROP = "Retirer ce message ? Le client ne le verra plus.";

/* phrases prêtes de la conversation : ce que ce projet demande */
const askFor = (x: Work) => plugsOf(x).filter((p) => !x.path[p.k]).map((p) => ({ tag: p.tag, text: p.ask }));

/* Un client : lui parler, faire avancer son site. Rien d'autre. */
export default function Client({ o, look, act, busy, demo, mail, close, focus, start, project, lead, bills, shut, closed, quote }: { o: Order; look: (at: string) => void; lead?: Lead; bills: Bill[]; shut: boolean; closed: boolean; start?: number; quote?: () => void; act: Act; busy: boolean; demo: boolean; mail: boolean; close: () => void; focus: boolean; project?: () => void }) {
  const ready = useWords();
  const todo = todoOf(o);
  const x = orderWork(o, lead, bills);
  return (
    <Room
      name={nameFor(o)}
      face={o.face}
      sub={`${o.ref}, ${nameOf("fr", o.stage!, o.version)}`}
      close={close}
      focus={focus}
      start={start}
      fresh={unread(o)}
      chat={
        ready && (
          <Talk
            id={o.id}
            name={o.ref}
            stage={o.stage!}
            version={o.version}
            due={o.due}
            at={o.at}
            steps={o.steps}
            seen={o.seen}
            since={readOf(o)}
            tell={o.tell}
            look={focus ? look : undefined}
            who={nameFor(o)}
            face={o.face}
            asks={askFor(x)}
            side="me"
            lang="fr"
            speak={o.lang as Lang}
            demo={demo}
            out={closed ? outOf(x) : undefined}
            drop={active(o) ? (step) => act({ do: "step.delete", id: o.id, step }, NODROP) : undefined}
            off={!active(o)}
            send={sender(act, o.id, demo)}
          />
        )
      }
      work={<Studio x={x} act={act} busy={busy} demo={demo} off={!active(o)} shut={shut} project={project} quote={quote} />}
      out={closed && active(o) ? <Out x={x} phone={o.phone} email={o.email} act={act} busy={busy} /> : undefined}
      side={
        <>
          {todo && <p className="cl-todo">{todo}</p>}
          {o.paused && <p className="cl-todo">En pause : le client le voit, et il n'y a plus de rappel.</p>}
          <p className="tk-soft">
            {o.label}, {euro(o.amount)}
          </p>
          {o.note && <p className="man-words cl-note">{o.note}</p>}
          <Reach phone={o.phone} email={o.email} code={o.ref} demo={demo}>
            {project && (
              <button type="button" className="btn btn-line" onClick={project}>
                Son projet
              </button>
            )}
          </Reach>
          <Quiet x={o} act={act} />
          <details className="cl-more">
            <summary>Gérer ce client</summary>
            <div>
          {active(o) && <Move o={o} act={act} busy={busy} demo={demo} mail={mail} />}
            {active(o) && o.stage !== "online" && (
              <a className="btn btn-line" href={calendar(o)} target="_blank" rel="noopener noreferrer">
                <Calendar size={18} aria-hidden="true" />
                Rappel tous les jours
              </a>
            )}
          <Copy text={() => [o.phone, o.email].filter(Boolean).join("\n")}>Copier ses coordonnées</Copy>
          {o.steps.length > 0 && <Copy text={() => talkText(nameFor(o), o.steps)}>Copier la conversation</Copy>}
          <Keep o={o} act={act} busy={busy} demo={demo} />
            </div>
          </details>
        </>
      }
    />
  );
}

/* La conversation en texte simple, à coller où l'on veut. */
const talkText = (name: string, steps: Step[]) => steps.filter((s) => s.word || s.files.length || s.link).map((s) => `${new Date(s.at).toLocaleString("fr", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}, ${s.by === "client" ? name : "Enzo"} : ${[s.word, s.link, ...s.files.map((f) => `[${f.name}]`)].filter(Boolean).join(" ")}`).join("\n");

/* Garder la main : ce que le client sait, et ce qui sonne. */
function Quiet({ x, act }: { x: { id: string; tell?: boolean; hush?: boolean }; act: Act }) {
  return (
    <fieldset className="cl-quiet">
      <legend>Garder la main</legend>
      <label>
        <input type="checkbox" checked={Boolean(x.tell)} onChange={(e) => act({ do: "quiet", id: x.id, tell: e.target.checked })} />
        <span>
          Lui montrer « vu »<small>{x.tell ? "Il voit quand vous ouvrez ses messages." : "Vous lisez sans qu'il le sache."}</small>
        </span>
      </label>
      <label>
        <input type="checkbox" checked={Boolean(x.hush)} onChange={(e) => act({ do: "quiet", id: x.id, hush: e.target.checked })} />
        <span>
          Silencieux<small>{x.hush ? "Ses messages arrivent sans sonner. Ses validations sonnent toujours." : "Ses messages vous préviennent."}</small>
        </span>
      </label>
    </fieldset>
  );
}

/* Une demande : on se parle déjà, avant tout paiement. */
export function LeadRoom({ l, look, act, demo, close, focus, start, project, tools, bills, shut, closed, quote }: { l: Lead; look: (at: string) => void; bills: Bill[]; shut: boolean; closed: boolean; start?: number; quote: () => void; act: Act; demo: boolean; close: () => void; focus: boolean; project?: () => void; tools: ReactNode }) {
  const ready = useWords();
  const [said, setSaid] = useState("");
  const mail = l.contact.includes("@");
  const x = leadWork(l, bills);
  const link = async () => {
    if (demo) return setSaid("Démonstration : ici, son lien personnel serait copié.");
    const r = await post<{ link?: string }>("/api/admin", { do: "access", id: l.id }).catch(() => ({ link: undefined }));
    if (!r.link) return setSaid("Le lien n'a pas pu être créé. Réessayez.");
    await navigator.clipboard.writeText(r.link).then(() => setSaid("Lien copié, valable 30 jours. Envoyez-le seulement à cette personne."), () => setSaid(r.link!));
  };
  const drive = l.drive?.url ?? (typeof l.brief?.drive === "string" ? l.brief.drive : undefined);
  return (
    <Room
      name={l.name}
      face={l.face}
      sub={`${wantName(l) ? `${wantName(l)}, ` : ""}${l.code}${l.trade ? `, ${l.trade}` : ""}`}
      close={close}
      focus={focus}
      start={start}
      fresh={unread(l)}
      chat={ready && <Talk id={l.id} name={l.code} stage="ask" version={0} due={null} at={l.created_at} steps={l.steps} seen={l.seen} since={readOf(l)} tell={l.tell} look={focus ? look : undefined} who={l.name} face={l.face} asks={askFor(x)} side="me" lang="fr" speak={l.lang as Lang} demo={demo} out={closed ? outOf(x) : undefined} drop={(step) => act({ do: "step.delete", id: l.id, step }, NODROP)} send={sender(act, l.id, demo)} />}
      work={<Studio x={x} act={act} busy={false} demo={demo} shut={shut} project={project} quote={quote} />}
      out={closed ? <Out x={x} phone={mail ? null : l.contact} email={mail ? l.contact : null} act={act} busy={false} /> : undefined}
      side={
        <>
          {leadTodo(l) && <p className="cl-todo">{leadTodo(l)}</p>}
          <Verdict l={l} act={act} quote={quote} />
          <Veil label="Lire sa fiche">
          <dl className="cl-facts">
            {[
              ["Besoins", l.goals],
              ["Pour quand", l.deadline],
              ["Formule", l.offer],
              ["Site actuel", l.site],
              ["Hébergement", l.care ? "oui" : ""],
              ["Contact", l.contact],
            ].map(([k, v]) =>
              v ? (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ) : null
            )}
          </dl>
          </Veil>
          {l.message && !l.brief && <p className="man-words">{l.message}</p>}
          {project && (
            <button type="button" className="btn btn-line" onClick={project}>
              Voir le projet
            </button>
          )}
          <Reach phone={mail ? null : l.contact} email={mail ? l.contact : null} code={l.code} demo={demo} />
          {!l.joined && <p className="tk-soft">Pas encore venue ici. Envoyez-lui son lien, dans « Gérer cette demande ».</p>}
          <Quiet x={l} act={act} />
          <details className="cl-more">
            <summary>Gérer cette demande</summary>
            <div>
          {drive?.startsWith("https://") && (
            <a href={drive} target="_blank" rel="noopener noreferrer" className="btn btn-line">
              <Folder size={18} aria-hidden="true" />
              Ouvrir son dossier reçu
            </a>
          )}
            <button type="button" className="btn btn-line" onClick={link}>
              <Link size={18} aria-hidden="true" />
              Copier son lien
            </button>
          <p role="status" className="man-link">
            {said}
          </p>
          <Copy text={() => l.contact}>Copier ses coordonnées</Copy>
          {l.steps.length > 0 && <Copy text={() => talkText(l.name, l.steps)}>Copier la conversation</Copy>}
          <div className="cl-keep">{tools}</div>
            </div>
          </details>
        </>
      }
    />
  );
}

/* Ce que la personne veut, et la réponse d'Enzo : trois gestes, toujours au même endroit. */
const NOTAKE = "Bonjour, merci pour votre demande. Je ne peux pas la prendre en ce moment, et je préfère vous le dire tout de suite. Bonne suite pour votre projet.";
function Verdict({ l, act, quote }: { l: Lead; act: Act; quote: () => void }) {
  const [no, setNo] = useState(false);
  const [word, setWord] = useState(NOTAKE);
  const [busy, setBusy] = useState(false);
  const open = l.status === "new" || l.status === "study";
  const refuse = async (say: boolean) => {
    setBusy(true);
    if (!say || !word.trim() || (await act({ do: "step", id: l.id, stage: "", word: word.trim(), files: [] }))) if (await act({ do: "lead", id: l.id, status: "lost" })) setNo(false);
    setBusy(false);
  };
  return (
    <section className="cl-say" aria-label="Votre réponse à cette demande">
      <label className="man-state">
        Cette personne veut
        <select value={wantOf(l)} onChange={(e) => act({ do: "lead.want", id: l.id, want: e.target.value })}>
          <option value="">À préciser</option>
          {Object.entries(WANTS).map(([k, x]) => (
            <option key={k} value={k}>
              {x}
            </option>
          ))}
        </select>
      </label>
      {!open && <p className="cl-said">{l.status === "lost" ? "Vous avez refusé cette demande." : l.status === "won" ? "Le client a accepté votre devis." : l.status === "sent" ? "Demande acceptée, devis envoyé." : "Vous avez accepté cette demande."}</p>}
      {no ? (
        <div className="cl-no">
          <label>
            Votre mot au client
            <textarea rows={4} value={word} maxLength={1000} onChange={(e) => setWord(e.target.value)} />
          </label>
          <button type="button" className="btn btn-ink" disabled={busy} onClick={() => refuse(true)}>
            Envoyer et refuser
          </button>
          <button type="button" className="st-link" disabled={busy} onClick={() => refuse(false)}>
            Refuser sans écrire
          </button>
          <button type="button" className="st-link" onClick={() => setNo(false)}>
            Annuler
          </button>
        </div>
      ) : (
        <div className="cl-yes">
          {open && (
            <button type="button" className="btn btn-acid" onClick={() => act({ do: "lead", id: l.id, status: "quoting" })}>
              <Check size={18} aria-hidden="true" />
              Accepter
            </button>
          )}
          {l.status === "quoting" && (
            <button type="button" className="btn btn-acid" onClick={quote}>
              Préparer le devis
            </button>
          )}
          {l.status === "lost" ? (
            <button type="button" className="btn btn-line" onClick={() => act({ do: "lead", id: l.id, status: "study" })}>
              Reprendre la demande
            </button>
          ) : (
            l.status !== "won" && (
              <button type="button" className="btn btn-line" onClick={() => setNo(true)}>
                Refuser
              </button>
            )
          )}
          <button type="button" className="st-link" onClick={() => act({ do: "lead.delete", id: l.id }, `Supprimer définitivement la demande de ${l.name} ? Ses messages et ses fichiers partent aussi, des deux côtés.`)}>
            Supprimer
          </button>
        </div>
      )}
    </section>
  );
}

/* Tout ce qu'Enzo peut changer sur ce client, rangé sous la conversation. */
function Keep({ o, act, busy, demo }: { o: Order; act: (x: Record<string, unknown>, ask?: string) => Promise<boolean>; busy: boolean; demo: boolean }) {
  const [said, setSaid] = useState("");
  const save = async (x: Record<string, unknown>, done: string, ask?: string) => setSaid((await act({ id: o.id, ...x }, ask)) ? done : "");
  return (
    <section className="cl-keep">
      <details>
        <summary>Note privée</summary>
        <form method="post"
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
        <form method="post"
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
