import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { ArrowRight, Check, Clock, Paper, Sparkles } from "@getpapillon/papicons";
import { START, planFor } from "../../server/brief/catalog.js";
import { depositFor } from "../../server/live.js";
import { CANT, buildPrompt, fixPrompt, gatherPrompt, helpPrompt, mocksPrompt, plugPrompt, shown } from "../../server/brief/prompts.js";
import { openClaude } from "../lib/claude";
import { euro } from "../lib/pay";
import { DONE } from "./plan";
import { PLUGS } from "./plugs";
import type { Plug } from "./plugs";
import { pickOf, plugsOf, questOf, told } from "./quest";
import type { Path, Work } from "./quest";
import { Trouble } from "./Rescue";
import { Stop, upload } from "./send";
import type { FileItem, Step } from "./types";

type Act = (b: Record<string, unknown>) => Promise<boolean>;

/* Copie, puis dit que c'est fait. Si le navigateur refuse, le texte s'affiche pour être copié à la main. */
export function Copy({ text, children, main, icon, done = "Copié", then }: { text: () => string; children: ReactNode; main?: boolean; icon?: ReactNode; done?: string; then?: () => void }) {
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
        {ok ? <Check size={18} aria-hidden="true" /> : (icon ?? <Paper size={18} aria-hidden="true" />)}
        {ok ? done : children}
      </button>
      <span role="status" className="sr-only">
        {ok && done}
      </span>
      {raw && <textarea className="st-raw" readOnly rows={5} value={raw} aria-label="Texte à copier" onFocus={(e) => e.currentTarget.select()} />}
    </>
  );
}

/* Copier et ouvrir Claude d'un seul toucher. Lire le texte reste un choix. */
function Ask({ text, main = true }: { text: () => string; main?: boolean }) {
  return (
    <>
      <Copy main={main} text={text} then={openClaude} done="Copié, collez dans Claude">
        Copier et ouvrir Claude
      </Copy>
      <details className="st-alt">
        <summary>Voir le texte</summary>
        <Copy text={text}>Copier seulement</Copy>
        <pre className="st-text">{text()}</pre>
      </details>
    </>
  );
}

/* À chaque étape : une consigne prête, et ce que Claude ne fera pas. */
function Help({ text, cant }: { text: () => string; cant: string }) {
  return (
    <div className="st-help">
      <Copy text={text} then={openClaude} done="Copié, collez dans Claude" icon={<Sparkles size={18} aria-hidden="true" />}>
        Aide de Claude
      </Copy>
      <p className="tk-soft">Claude ne peut pas {cant}. Il vous dira comment faire.</p>
    </div>
  );
}

export const when = (t: number) => {
  const d = new Date(t);
  const days = Math.round((new Date(t).setHours(12, 0, 0, 0) - new Date().setHours(12, 0, 0, 0)) / 864e5);
  return `${days < 1 ? "aujourd'hui" : days === 1 ? "demain" : d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} vers ${d.getHours()} h`;
};
/* Google Agenda, déjà rempli. Le nom du client n'y est pas. */
const remind = (t: number, title: string) => {
  const z = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: "TEMPLATE", text: `Gestion : ${title.toLowerCase()}`, details: `${window.location.origin}/gestion`, dates: `${z(new Date(t))}/${z(new Date(t + 6e5))}` })}`;
};
/* Prêt trop tôt : on relit, on teste, et on envoie au bon moment. L'envoi reste toujours possible. */
function Hold({ at, title, children }: { at?: number; title: string; children: ReactNode }) {
  const [go, setGo] = useState(false);
  if (!at || go) return <>{children}</>;
  return (
    <div className="st-hold">
      <p>
        <Clock size={22} aria-hidden="true" />
        <b>À envoyer {when(at)}</b>
      </p>
      <p>D'ici là, relisez tout et testez sur votre téléphone. Un travail soigné ne se livre pas à la minute.</p>
      <a className="btn btn-acid" href={remind(at, title)} target="_blank" rel="noopener noreferrer">
        Me le rappeler
      </a>
      <button type="button" className="st-link" onClick={() => setGo(true)}>
        Envoyer maintenant
      </button>
    </div>
  );
}

/* Premier prix, d'après la fiche : un point de départ, pas un devis. */
const planOf = (x: Work) => {
  if (x.brief) return planFor(x.brief);
  const said = x.facts.find(([k, v]) => k === "Formule" && v)?.[1] ?? "";
  return /artistique/i.test(said) ? 1 : /boutique/i.test(said) ? 2 : /application/i.test(said) ? 3 : /totale|devis/i.test(said) ? 4 : 0;
};
const priceWord = (x: Work) => {
  const from = START[planOf(x)];
  return `${from ? `À première vue, un projet comme le vôtre démarre à ${euro(from)}.` : "Votre projet est particulier : je vous prépare un devis sur mesure."} Vous recevez d'abord des idées de maquettes, puis un devis gratuit avec le prix exact. Un acompte lance la création, et le solde se règle à la fin. Est-ce que cela vous convient ?`;
};
/* acompte conseillé, à changer dans le devis */
export const depositOf = (x: Work) => depositFor(START[planOf(x)]) || undefined;

const TONGUE: Record<string, string> = { en: "en anglais", es: "en espagnol", de: "en allemand", it: "en italien", pt: "en portugais", nl: "en néerlandais" };
/* Un message prêt : on change un mot si on veut, et il part dans la conversation. */
function Say({ x, text, act, busy, label, stage = "", go = "Envoyer ce message", then }: { x: Work; text: string; act: Act; busy: boolean; label: string; stage?: string; go?: string; then?: () => void }) {
  const [sent, setSent] = useState(false);
  if (sent)
    return (
      <p className="st-sent" role="status">
        <Check size={18} aria-hidden="true" />
        Message envoyé
      </p>
    );
  return (
    <form method="post"
      className="st-say"
      onSubmit={async (e) => {
        e.preventDefault();
        /* un modèle à trous ne part jamais tel quel */
        const box = e.currentTarget.elements.namedItem("word") as HTMLTextAreaElement;
        if (/\[[^\]]+\]/.test(box.value)) {
          box.setCustomValidity("Complétez d'abord ce qui est entre crochets.");
          box.reportValidity();
          return;
        }
        if (await act({ do: "step", id: x.id, stage, word: new FormData(e.currentTarget).get("word"), files: [] })) {
          setSent(true);
          then?.();
        }
      }}
    >
      <label>
        {label}
        <textarea name="word" required rows={5} maxLength={4000} defaultValue={text} onInput={(e) => e.currentTarget.setCustomValidity("")} />
      </label>
      {TONGUE[x.lang] && <p className="tk-soft">Cette personne lit {TONGUE[x.lang]} : traduisez avant d'envoyer.</p>}
      <button type="submit" className="btn btn-acid" disabled={busy}>
        {go}
      </button>
    </form>
  );
}

/* Un lien à montrer : une version du site, ou son adresse définitive. */
function Show({ x, stage, label, go, act, busy, demo }: { x: Work; stage: "review" | "online"; label: string; go: string; act: Act; busy: boolean; demo: boolean }) {
  return (
    <form method="post"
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
      <Help text={() => (p.when === "after" ? plugPrompt(x, p) : gatherPrompt(x, p))} cant={CANT.plug[0]} />
      <details className="st-else st-know">
        <summary>Comment faire</summary>
        <ul>
          {p.todo.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </details>
      <details className="st-else">
        <summary>Il ne peut pas ?</summary>
        <p>{p.else.say}</p>
        <Say x={x} act={act} busy={busy} text={p.else.ask} label="L'autre solution, en un message" />
      </details>
    </>
  );
}

/* Le parcours d'un client : une bulle par étape, une seule chose à faire à la fois. */
export default function Studio({ x, act, busy, demo, off, shut, project, quote }: { x: Work; act: Act; busy: boolean; demo: boolean; off?: boolean; /* paiement en ligne fermé */ shut?: boolean; project?: () => void; quote?: () => void }) {
  const { list, now } = questOf(x);
  const [open, setOpen] = useState<string | null>(x.stage === "ask" && x.bill && !told(x) ? "deal" : null);
  const was = useRef({ now, len: list.length });
  const map = useRef<HTMLOListElement>(null);
  const over = now >= list.length;
  const at = open ? Math.max(0, list.findIndex((s) => s.k === open)) : Math.min(now, list.length - 1);
  const s = list[at];

  /* étape franchie : la suivante s'ouvre */
  useEffect(() => {
    if (now > was.current.now && list.length === was.current.len) setOpen(null);
    was.current = { now, len: list.length };
  }, [now, list.length]);
  useEffect(() => {
    const el = map.current?.children[at] as HTMLElement | undefined;
    if (el) map.current!.scrollTo({ left: el.offsetLeft - map.current!.clientWidth / 2 + el.clientWidth / 2, behavior: "smooth" });
  }, [at]);

  /* nouvelle étape : on la lit depuis le haut */
  const old = useRef(s.k);
  useEffect(() => {
    if (old.current !== s.k) map.current?.closest(".cl-side")?.scrollTo({ top: 0, behavior: "smooth" });
    old.current = s.k;
  }, [s.k]);

  if (off) return null;
  const mark = (path: Path) => act({ do: "path", id: x.id, path });
  const sent = shown(x.steps) as Step[];
  const pick = pickOf(x);
  const lead = x.stage === "ask";
  const all = { ...x, pick, plugs: plugsOf(x), next: list[at + 1]?.title };
  const tick = (label: string, value: boolean | number = true) => (
    <button type="button" className="btn btn-ink" disabled={busy} onClick={() => mark({ [s.k]: value })}>
      <Check size={18} aria-hidden="true" />
      {label}
    </button>
  );
  const body: Record<string, () => ReactNode> = {
    hello: () => <Say x={x} act={act} busy={busy} label="Votre premier message" text={`Bonjour ! Merci pour votre demande. Je la lis avec attention et je vous prépare trois idées de maquettes. Vous n'avez rien à faire pour l'instant.`} />,
    price: () => <Say x={x} act={act} busy={busy} label="Un premier prix, sans engagement" text={priceWord(x)} then={() => mark({ price: true })} />,
    ask: () => (
      <>
        <p>Un bouton, puis collez dans Claude.</p>
        <Ask text={() => mocksPrompt(all)} />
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
        {["ask", "learn", "sketch", "build"].includes(x.stage) && (
          <Hold at={s.hold} title={s.title}>
            <Send key={sent.length} id={x.id} from={sent.reduce((n, y) => Math.max(n, y.mock ?? 0), 0)} act={act} busy={busy} demo={demo} />
          </Hold>
        )}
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
          <p>{told(x) ? "Devis envoyé. La suite s'ouvre au paiement." : x.bill ? "Le devis est prêt. Il reste à l'envoyer." : "Le devis d'abord, le site complet ensuite."}</p>
          {x.bill && !told(x) && <Say x={x} act={act} busy={busy} label="Le message avec son devis" text={billWord(x, shut)} />}
          {quote && (
            <button type="button" className={`btn ${x.quoted || x.bill ? "btn-line" : "btn-acid"}`} onClick={quote}>
              {x.quoted || x.bill ? "Faire un autre devis" : "Préparer le devis"}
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
    start: () =>
      lead ? (
        <NoOrder quote={quote} skip={() => mark({ start: true })} />
      ) : s.done ? (
        <p>Le client sait que le travail a commencé.</p>
      ) : (
        <Say x={x} act={act} busy={busy} stage="build" go="Annoncer le début" label="Son suivi passera à « Création »" text="Bonne nouvelle : je commence la création de votre site. Je vous donne des nouvelles régulièrement, et je vous montre une première version dès qu'elle est prête." />
      ),
    news: () =>
      lead ? (
        <NoOrder quote={quote} skip={() => mark({ news: true })} />
      ) : s.done ? (
        <p>Le client a eu des nouvelles.</p>
      ) : (
        <Hold at={s.hold} title={s.title}>
          <Say x={x} act={act} busy={busy} label="Changez ce qui n'est pas vrai, puis envoyez" text="Des nouvelles de votre site : la page d'accueil prend forme, et je travaille maintenant sur le reste. Rien à faire de votre côté pour l'instant." then={() => mark({ news: true })} />
        </Hold>
      ),
    balance: () =>
      lead ? <NoOrder quote={quote} /> : s.done ? <p>C'est réglé.</p> : <Balance x={x} act={act} busy={busy} shut={shut} done={() => mark({ balance: true })} />,
    build: () => (
      <>
        <p>{pick ? `D'après la maquette ${pick}.` : "Un bouton, puis collez dans Claude."}</p>
        <Ask text={() => buildPrompt(all)} />
        {!s.done && tick("Le site est construit")}
      </>
    ),
    show: () => (lead ? <NoOrder quote={quote} /> : s.done ? <p>Version 1 envoyée.</p> : (
        <Hold at={s.hold} title={s.title}>
          <Show x={x} stage="review" label="Lien de la première version" go="Montrer au client" act={act} busy={busy} demo={demo} />
        </Hold>
      )),
    fix: () =>
      x.stage === "fix" && x.path.fix === x.version ? (
        <>
          <Hold at={s.hold} title={s.title}>
            <Show x={x} stage="review" label={`Lien de la version ${x.version + 1}`} go="Montrer la nouvelle version" act={act} busy={busy} demo={demo} />
          </Hold>
          <button type="button" className="st-link" disabled={busy} onClick={() => mark({ fix: false })}>
            Encore un changement à faire
          </button>
        </>
      ) : x.stage === "fix" ? (
        <>
          <p>Le client demande des changements. Le texte à copier les reprend mot pour mot.</p>
          <Ask text={() => fixPrompt(all)} />
          {tick("Les changements sont faits", x.version)}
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
        <p>Le site est en ligne.</p>
      ) : (
        <>
          <ul className="st-check">
            <li>Regardez chaque page sur votre téléphone.</li>
            <li>Envoyez un vrai message avec le formulaire.</li>
            <li>Relisez les mentions légales.</li>
          </ul>
          <Hold at={s.hold} title={s.title}>
            <Show x={x} stage="online" label="Adresse du site" go="Annoncer l'ouverture" act={act} busy={busy} demo={demo} />
          </Hold>
        </>
      ),
  };
  const guide = s.plug;
  /* ces trois étapes ont déjà leur grande consigne */
  const big = ["ask", "build", "fix"].includes(s.k) && !(s.k === "fix" && (x.stage !== "fix" || x.path.fix === x.version));
  return (
    <section className="st">
      <p className="st-n">{over ? "Parcours terminé" : `Étape ${at + 1} sur ${list.length}`}</p>
      <ol ref={map} className="st-map" aria-label="Étapes du projet">
        {list.map((y, i) => (
          <li key={y.k}>
            <button type="button" data-done={y.done || undefined} data-now={i === now || undefined} aria-pressed={i === at} aria-current={i === now ? "step" : undefined} aria-label={`${i + 1}. ${y.title}${y.done ? ", fait" : ""}`} onClick={() => setOpen(y.k)}>
              {y.done ? <Check size={20} aria-hidden="true" /> : i + 1}
            </button>
          </li>
        ))}
      </ol>
      <div className="st-panel" key={s.k}>
        <h2>{s.title}</h2>
        {Boolean(s.late) && <p className="st-late">Le client attend depuis {s.late} jours. Envoyez au moins une nouvelle.</p>}
        {!s.done && DONE[s.k] && <p className="tk-soft">C'est bon quand {DONE[s.k]}</p>}
        {guide ? (
          <>
            <Plugged p={guide} x={all} act={act} busy={busy} />
            {!s.done && tick("C'est fait")}
          </>
        ) : (
          body[s.k]()
        )}
        {!guide && !s.done && s.k !== "fix" && !big && <Help text={() => helpPrompt(s.k, all)} cant={CANT[s.k as keyof typeof CANT][0]} />}
        {!s.done && big && <p className="tk-soft">Claude ne peut pas {CANT[s.k as keyof typeof CANT][0]}. Il vous dira comment faire.</p>}
        {s.done && s.k !== "fix" && Boolean(x.path[s.k]) && (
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
      <details className="st-adapt rq-in">
        <summary>Un souci avec ce client ?</summary>
        <Trouble key={x.stage} from={over || ["review", "fix", "launch", "online"].includes(x.stage) ? 2 : lead ? 0 : 1} x={x} say={(text) => <Say x={x} act={act} busy={busy} label={text.includes("[") ? "Complétez les crochets, puis envoyez" : "Changez un mot si besoin"} text={text} />} />
      </details>
      <details className="st-adapt">
        <summary>Adapter ce parcours</summary>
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

const billWord = (x: Work, shut?: boolean) =>
  `Votre devis ${x.bill!.code} est prêt : ${euro(x.bill!.amount)} pour lancer la création.${shut ? " Le règlement se fait par virement : je vous envoie mes coordonnées bancaires." : ` Vous pouvez le lire et le régler ici :\n${x.bill!.link}\n\n`}${shut ? " " : ""}Une question ? Répondez-moi simplement.`;

/* Le solde : on le demande, on l'envoie, puis on attend. */
function Balance({ x, act, busy, shut, done }: { x: Work; act: Act; busy: boolean; shut?: boolean; done: () => void }) {
  return (
    <>
      {x.bill && told(x) ? (
        <p>Solde demandé. Votre téléphone sonnera au paiement en ligne. Virement reçu ? Notez-le dans Argent.</p>
      ) : x.bill ? (
        <Say
          x={x}
          act={act}
          busy={busy}
          label="Le message pour le solde"
          text={`Votre site est prêt à ouvrir. Il reste le solde de ${euro(x.bill.amount)}, devis ${x.bill.code}.${shut ? " Le règlement se fait par virement." : ` Vous pouvez le régler ici :\n${x.bill.link}\n\n`}${shut ? " " : ""}Dès qu'il est reçu, je mets votre site en ligne.`}
        />
      ) : (
        <form method="post"
          className="st-say"
          onSubmit={(e) => {
            e.preventDefault();
            act({ do: "rest", id: x.id, amount: Number(String(new FormData(e.currentTarget).get("amount")).replace(",", ".")) });
          }}
        >
          <label>
            Montant du solde (€)
            <input name="amount" required inputMode="decimal" defaultValue={x.rest ?? ""} />
          </label>
          <button type="submit" className="btn btn-acid" disabled={busy}>
            Préparer le solde
          </button>
        </form>
      )}
      <button type="button" className="st-link" disabled={busy} onClick={done}>
        Déjà réglé, ou rien à payer
      </button>
    </>
  );
}

const NoOrder = ({ quote, skip }: { quote?: () => void; skip?: () => void }) => (
  <>
    <p>Cette étape s'ouvre quand son devis est payé. Payé hors du site ? Notez-le dans Argent.</p>
    {quote && (
      <button type="button" className="btn btn-line" onClick={quote}>
        Préparer le devis
      </button>
    )}
    {skip && (
      <button type="button" className="st-link" onClick={skip}>
        Passer cette étape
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
    <form method="post" onSubmit={send} className="st-say">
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
