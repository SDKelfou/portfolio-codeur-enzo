import { useEffect, useRef, useState } from "react";
import Veil from "../track/Veil";
import type { ReactNode } from "react";
import { ArrowLeft } from "@getpapillon/papicons";
import { goodSiret, relevant } from "../../server/brief/catalog.js";
import { forClaude, fullBrief, shortBrief } from "../../server/brief/write.js";
import { jpegSize, makePdf } from "../../server/brief/pdf.js";
import fr from "../../server/brief/words-fr.js";
import { prepare } from "./files";
import { saveAs } from "./document";
import { useBackClose } from "./model";
import type { Answers } from "./model";
import { Arrows, Over, useSwipe } from "./parts";
import { Big, Pair } from "./Live";
import { sketch } from "./sketch";
import { RENDERS } from "./Steps";
import { label, picked, str } from "./model";
import "./brief.css";

export interface ProjectFile {
  id: string;
  key: string;
  name: string;
  type: string;
  size: number;
  /* démonstration : l'image vient de l'appareil, pas de la base */
  src?: string;
}
/* lien donné par le client après coup, depuis sa page « Envoyez vos fichiers » */
export interface Drive {
  url: string;
  assets: string[];
  note: string;
  at: string;
}
export interface Project {
  code: string;
  name: string;
  lang: string;
  created_at: string;
  brief: Answers;
  files: ProjectFile[];
  drive?: Drive | null;
}

const plain = (s: string) => s.replace(/\\([*_`#[\]<>|\\])/g, "$1");
const rich = (s: string) =>
  s.split(/(\*\*.+?\*\*)/).map((x, i) => (x.startsWith("**") ? <b key={i}>{plain(x.slice(2, -2))}</b> : plain(x)));

/* Le brief est du Markdown dont on connaît toutes les formes : titres, listes, paragraphes. */
function Doc({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) out.push(<ul key={out.length}>{list.map((x, i) => <li key={i}>{rich(x)}</li>)}</ul>);
    list = [];
  };
  for (const l of text.split("\n")) {
    if (l.startsWith("- ")) {
      list.push(l.slice(2));
      continue;
    }
    flush();
    if (l.startsWith("### ")) out.push(<h4 key={out.length}>{plain(l.slice(4))}</h4>);
    else if (l.startsWith("## ")) out.push(<h3 key={out.length}>{plain(l.slice(3))}</h3>);
    else if (l.startsWith("# ")) out.push(<h2 key={out.length}>{plain(l.slice(2))}</h2>);
    else if (l.trim()) out.push(<p key={out.length}>{rich(l)}</p>);
  }
  flush();
  return <>{out}</>;
}

const VIEWS = ["Résumé", "Détaillé", "Pour Claude"];
const weight = (n: number) => (n > 1e6 ? `${(n / 1e6).toFixed(1).replace(".", ",")} Mo` : `${Math.max(1, Math.round(n / 1e3))} ko`);

export default function BriefView({ p, onClose, tools, give, tag }: { p: Project; onClose: () => void; tools: ReactNode; give?: ReactNode; tag?: string }) {
  const [view, setView] = useState(0);
  const [zoom, setZoom] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const [see, setSee] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  const close = useBackClose(true, onClose);
  useEffect(() => {
    window.scrollTo(0, 0);
    head.current?.focus({ preventScroll: true });
  }, []);

  const a = relevant({ ...p.brief, ...(p.drive ? { drive: p.drive.url, ...(p.drive.assets.length ? { assets: p.drive.assets } : {}) } : {}) }) as Answers;
  const info = { ref: p.code, at: p.created_at, lang: p.lang, received: p.files.map((f) => f.key) };
  const text = [shortBrief, fullBrief, forClaude][view](a, info);
  const src = (f: ProjectFile) => f.src ?? `/api/file?id=${f.id}`;
  const dl = (f: ProjectFile) => f.src ?? `/api/file?id=${f.id}&dl`;
  const images = p.files.filter((f) => f.type.startsWith("image/"));
  const missing = (a.files ?? []).filter((f) => !p.files.some((x) => x.key === f.key));
  const like = (key: string) => a.files?.find((f) => f.key === key)?.like ?? "";
  const go = (d: number) => setZoom((z) => (z ? images[(images.findIndex((f) => f.id === z) + d + images.length) % images.length].id : z));
  const swipe = useSwipe(go);
  const big = images.find((f) => f.id === zoom);
  const tell = (s: string) => {
    setSaid(s);
    window.setTimeout(() => setSaid(""), 2500);
  };
  const copy = async (what: string, ok: string) => {
    try {
      await navigator.clipboard.writeText(what);
      tell(ok);
    } catch {
      tell("La copie est bloquée par le navigateur. Utilisez « Fichier texte ».");
    }
  };
  const name = `projet-${p.code}`.toLowerCase();
  /* Un seul PDF : consigne, cahier des charges et images. */
  const [work, setWork] = useState(false);
  const ready = useRef<File[] | null>(null);
  const build = async () => {
    if (ready.current) return ready.current;
    const get = async (f: ProjectFile) => {
      const r = await fetch(src(f));
      if (!r.ok) throw new Error("image");
      return r.blob();
    };
    const out: File[] = [];
    const pics = [];
    /* un aperçu qui échoue n'empêche jamais le dossier */
    const view = await sketch(a, fr).catch(() => null);
    if (view) {
      const bytes = new Uint8Array(await view.arrayBuffer());
      const size = jpegSize(bytes);
      if (size) pics.push({ ...size, bytes, text: "Aperçu vu par le client : une ébauche faite avec ses réponses, pour la direction, pas le résultat final." });
    }
    for (const f of p.files) {
      const b = await get(f);
      if (!f.type.startsWith("image/")) {
        out.push(new File([b], `${name}-reference-${out.length + 1}.pdf`, { type: "application/pdf" }));
        continue;
      }
      let bytes = new Uint8Array(await b.arrayBuffer());
      let size = jpegSize(bytes);
      if (!size) {
        bytes = new Uint8Array(await (await prepare(new File([b], f.name))).arrayBuffer());
        size = jpegSize(bytes);
      }
      if (size) pics.push({ ...size, bytes, text: `Référence du client : ${f.name}${like(f.key) ? `. Ce qui lui plaît : « ${like(f.key)} »` : ""}` });
    }
    const pdf = makePdf({ title: name, text: forClaude(a, info), images: pics as never[] });
    return (ready.current = [new File([pdf], `${name}.pdf`, { type: "application/pdf" }), ...out]);
  };
  const hand = async (share: boolean) => {
    setWork(true);
    try {
      const files = await build();
      if (!share) {
        files.forEach((f, i) => window.setTimeout(() => saveAs(f, f.name, f.type), i * 400));
        tell(files.length > 1 ? `${files.length} fichiers téléchargés : le dossier et les PDF du client.` : "Dossier téléchargé. Glissez-le dans Claude et écrivez : fais-moi ce site.");
      } else await navigator.share({ files });
    } catch (e) {
      const why = (e as Error).name;
      /* le partage exige un geste récent : le dossier est prêt, un second appui suffit */
      if (why === "NotAllowedError") tell("Dossier prêt : touchez encore « Envoyer à Claude ».");
      else if (why !== "AbortError") tell("Le dossier n'a pas pu être préparé. Vérifiez la connexion et réessayez.");
    }
    setWork(false);
  };
  const canShare = typeof navigator !== "undefined" && Boolean(navigator.canShare?.({ files: [new File([""], "a.pdf", { type: "application/pdf" })] }));
  const print = () => {
    const was = document.title;
    document.title = name;
    window.print();
    document.title = was;
  };

  return (
    <article className="proj" data-view={view}>
      <button type="button" className="ask-back proj-back" onClick={close}>
        <ArrowLeft size={20} aria-hidden="true" />
        Retour
      </button>
      {tag && <p className="proj-tag">{tag}</p>}
      <h2 ref={head} tabIndex={-1} className="display proj-title">
        {str(a, "name") || p.name}
      </h2>
      <div className="proj-tools">
        {tools}
        {goodSiret(a.siret) && (
          <a className="proj-direct" href={`https://annuaire-entreprises.data.gouv.fr/etablissement/${str(a, "siret").replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">
            Vérifier l'entreprise
          </a>
        )}
      </div>

      <section className="proj-give">
        <h3>Donner ce projet à Claude</h3>
        <p>Un seul fichier avec la consigne, tout le cahier des charges et les images.</p>
        {canShare && (
          <button type="button" className="btn btn-acid" onClick={() => hand(true)} disabled={work}>
            Envoyer à Claude
          </button>
        )}
        <button type="button" className={canShare ? "btn btn-line" : "btn btn-acid"} onClick={() => hand(false)} disabled={work}>
          Télécharger le dossier
        </button>
        <p role="status">{work ? "Préparation du dossier" : said}</p>
      </section>

      {give}

      <div className="proj-look">
        <div className="proj-pair">
          <Pair a={a} w={fr} open={() => setSee(true)} />
          <p>Aperçu vu par le client. Touchez pour l'ouvrir en grand.</p>
        </div>
        <ul className="rc-pics">
          {picked(a, "styles").map((x) => (
            <li key={x}>
              <img src={`/styles/${x}.webp`} alt="" width={640} height={400} />
              {label(fr, "styles", x)}
            </li>
          ))}
          {RENDERS[str(a, "render")] && (
            <li>
              <img src={`${RENDERS[str(a, "render")]}.webp`} alt="" width={640} height={400} />
              {label(fr, "render", str(a, "render"))}
            </li>
          )}
        </ul>
      </div>

      {(p.files.length > 0 || missing.length > 0 || (a.links ?? []).length > 0) && (
        <section className="proj-refs">
          <h3>Références du client</h3>
          <ul className="rc-pics">
            {p.files.map((f) => (
              <li key={f.id}>
                {f.type.startsWith("image/") ? (
                  <button type="button" onClick={() => setZoom(f.id)} aria-label={`Agrandir ${f.name}`}>
                    <img src={src(f)} alt="" loading="lazy" />
                  </button>
                ) : (
                  <span className="refs-pdf">PDF</span>
                )}
                {like(f.key) && <p>{like(f.key)}</p>}
                <a href={dl(f)} download={f.name}>
                  Télécharger
                </a>{" "}
                <small>{weight(f.size)}</small>
              </li>
            ))}
          </ul>
          {missing.length > 0 && <p className="pay-err">Annoncé par le client mais jamais arrivé : {missing.map((f) => f.name).join(", ")}.</p>}
          {(a.links ?? []).map((l) => (
            <p key={l.url}>
              <a href={l.url} target="_blank" rel="noopener noreferrer nofollow">
                {l.url.replace(/^https?:\/\//, "")}
              </a>
              {l.like && ` : ${l.like}`}
            </p>
          ))}
        </section>
      )}

      <div className="sort proj-views" role="group" aria-label="Version du brief">
        {VIEWS.map((x, n) => (
          <button key={x} type="button" aria-pressed={view === n} onClick={() => setView(n)}>
            {x}
          </button>
        ))}
      </div>
      <div className="proj-out">
        <button type="button" onClick={() => copy(forClaude(a, info), "Texte pour Claude copié.")}>
          Copier pour Claude
        </button>
        <button type="button" onClick={() => copy(text, "Fiche copiée.")}>
          Copier la fiche
        </button>
        <button type="button" onClick={print}>
          Imprimer
        </button>
        <button type="button" onClick={() => saveAs(text, `${name}.md`, "text/markdown")}>
          Fichier texte
        </button>
      </div>
      <div className="proj-doc">
        <Veil label="Lire la fiche">
          <Doc text={text} />
        </Veil>
      </div>
      {see && <Big a={a} w={fr} onClose={() => setSee(false)} />}
      {big && (
        <Over
          name={big.name}
          w={fr}
          onClose={() => setZoom(null)}
          bar={
            images.length > 1 ? (
              <Arrows w={fr} go={go}>
                <span>
                  {images.indexOf(big) + 1} / {images.length}
                </span>
              </Arrows>
            ) : undefined
          }
        >
          <img src={src(big)} alt={big.name} className="over-img" {...swipe} />
        </Over>
      )}
    </article>
  );
}
