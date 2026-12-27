import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { ArrowRight } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import TLink from "../components/TLink";
import { makeWish } from "../lib/wish";
import { NAME_MAX } from "../lib/trades";
import { enseigne } from "./enseigne";
import type { Enseigne } from "./enseigne";
import { METIERS } from "./metiers";
import Reserver from "./Reserver";
import Venir from "./Venir";
import codeEnseigne from "./enseigne.ts?raw";
import codeCreneaux from "./creneaux.ts?raw";
import codeChemin from "./chemin.ts?raw";
import "./vitrine.css";

const CODES = [
  ["enseigne.ts", codeEnseigne],
  ["creneaux.ts", codeCreneaux],
  ["chemin.ts", codeChemin],
];
const TRADE = ["food", "beauty", "shop", "shop"];
const MOTS = /("[^"]*"|`[^`]*`)|\b(export|function|const|let|for|of|if|else|while|return|continue|break|type|new|number|string|boolean)\b|\b(\d[\d.]*)\b|([A-Za-zÀ-ÿ]+)(?=\()/g;

function Code({ texte }: { texte: string }) {
  const morceaux = [];
  let fin = 0;
  for (const m of texte.matchAll(MOTS)) {
    morceaux.push(texte.slice(fin, m.index), <i key={m.index} data-c={m[1] ? "t" : m[2] ? "m" : m[3] ? "n" : "f"}>{m[0]}</i>);
    fin = m.index + m[0].length;
  }
  return <code>{[...morceaux, texte.slice(fin)]}</code>;
}

function Nom({ texte, police }: { texte: string; police: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [e, setE] = useState<Enseigne>({ lignes: texte.split(" "), taille: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let vivant = true;
    const mesurer = () => {
      const r = el.getBoundingClientRect();
      if (vivant && r.width) setE(enseigne(texte, police, r.width * 0.97, Math.min(r.height, r.width * 0.75)));
    };
    const ro = new ResizeObserver(mesurer);
    ro.observe(el);
    document.fonts.load(police.replace("TAILLE", "20px"), texte).then(mesurer);
    return () => {
      vivant = false;
      ro.disconnect();
    };
  }, [texte, police]);
  return (
    <p className="v-nom" ref={ref}>
      <span className="sr-only">{texte}</span>
      <span aria-hidden="true" style={e.taille ? { fontSize: e.taille } : undefined}>
        {e.lignes.map((l, i) => (
          <span key={i}>{l}</span>
        ))}
      </span>
    </p>
  );
}

/* depart : la page d'un métier montre le sien, sans tour ni choix */
export default function Vitrine({ titre, prix, depart }: { titre: ReactNode; prix: ReactNode; depart?: number }) {
  const { t } = useI18n();
  const x = t.tryit;
  const [saisi, setSaisi] = useState("");
  const [metier, setMetier] = useState(depart ?? 0);
  const [vue, setVue] = useState(0);
  const [tel, setTel] = useState(false);
  const [ouvert, setOuvert] = useState(false);
  const [touche, setTouche] = useState(false);
  const [anime, setAnime] = useState(false);
  const m = METIERS[metier];
  const mots = x.jobs[metier];
  const nom = saisi.trim() || m.nom;
  const [fichier, code] = CODES[vue];
  const scene = useRef<HTMLDivElement>(null);

  /* tous les boutons « Demander mon site » emportent ce qui est écrit ici */
  const souhait = (n: string, i: number, choisi = touche || depart !== undefined) => makeWish({ sector: choisi ? TRADE[i] : undefined, name: n.trim() || undefined });

  /* un lien envoyé à un commerce porte son nom : son aperçu l'attend déjà */
  useEffect(() => {
    const n = (new URLSearchParams(window.location.search).get("nom") ?? "").replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
    if (n) setSaisi(n);
    if (n || depart !== undefined) makeWish({ sector: depart === undefined ? undefined : TRADE[depart], name: n || undefined });
  }, [depart]);

  /* Un seul tour des quatre métiers, tant que personne n'a rien touché. */
  useEffect(() => {
    if (depart !== undefined || touche || saisi || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let id = 0;
    let fini = false;
    const stop = () => {
      fini = true;
      window.clearTimeout(id);
      vu.disconnect();
      signes.forEach((s) => window.removeEventListener(s, stop, true));
    };
    const signes = ["pointerdown", "keydown", "focusin"];
    const tour = (n: number) => {
      const suivant = n % METIERS.length;
      const im = new Image();
      im.src = `/vitrine/${METIERS[suivant].photo}${window.innerWidth <= 700 ? "-m" : ""}.webp`;
      id = window.setTimeout(async () => {
        await im.decode().catch(() => {});
        if (fini) return;
        if (document.visibilityState === "visible") {
          setAnime(true);
          setMetier(suivant);
        }
        if (n < METIERS.length) tour(n + 1);
        else stop();
      }, 3600);
    };
    const vu = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      vu.disconnect();
      tour(1);
    }, { threshold: 0.35 });
    if (scene.current) vu.observe(scene.current);
    signes.forEach((s) => window.addEventListener(s, stop, true));
    return stop;
  }, [touche, saisi, depart]);

  return (
    <div className="v">
      <div className="v-form">
        {titre}
        <label>
          {x.lead}
          <input value={saisi} maxLength={NAME_MAX} placeholder={m.nom} autoComplete="off" enterKeyHint="done" onChange={(e) => (setSaisi(e.target.value), souhait(e.target.value, metier))} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
        </label>
        {depart === undefined && <div className="v-jobs" role="group" aria-label={x.job}>
          {METIERS.map((n, i) => (
            <button
              key={n.id}
              type="button"
              aria-pressed={i === metier}
              onClick={() => {
                setTouche(true);
                souhait(saisi, i, true);
                setMetier(i);
                setVue(0);
              }}
            >
              <img src={`/vitrine/${n.plats[0][0]}-p.webp`} alt="" width={360} height={270} fetchPriority="low" />
              {x.jobs[i].name}
            </button>
          ))}
        </div>}
      </div>

      <div className="v-scene" ref={scene}>
        <div className="v-cadre" data-tel={tel} data-anime={touche || anime}>
          <div className={`v-site v-${m.id}`} key={m.id}>
            <div className="v-haut">
              <b>{nom}</b>
              <div role="group" aria-label={nom}>
                {x.nav.map((n, i) => (
                  <button key={n} type="button" aria-pressed={i === vue} onClick={() => {
                      setTouche(true);
                      setVue(i);
                    }}>
                    {i === 1 ? mots.verb : n}
                  </button>
                ))}
              </div>
            </div>
            <div className="v-vue" key={vue}>
              {vue === 0 && (
                <>
                  <div className="v-une">
                    <picture>
                      <source media="(max-width: 700px)" srcSet={`/vitrine/${m.photo}-m.webp`} />
                      <img className="v-photo" src={`/vitrine/${m.photo}.webp`} alt="" decoding="sync" fetchPriority="high" />
                    </picture>
                    <div className="v-texte">
                      <Nom texte={nom} police={m.police} />
                      <p className="v-ligne">{mots.line}</p>
                      <button type="button" className="v-btn"
                        onClick={() => {
                          setTouche(true);
                          setVue(1);
                        }}
                      >
                        {mots.act}
                      </button>
                    </div>
                  </div>
                  <ul className="v-plats">
                    {m.plats.map(([p, prix], i) => (
                      <li key={p} style={{ "--i": i } as CSSProperties}>
                        <img src={`/vitrine/${p}-p.webp`} alt="" width={360} height={270} loading="lazy" />
                        <span>{mots.items[i]}</span>
                        <b>{prix}</b>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {vue === 1 && <Reserver titre={mots.act} />}
              {vue === 2 && <Venir nom={nom} teinte={m.carte} />}
            </div>
          </div>
        </div>
        <div className="v-taille" role="group" aria-label={`${t.viewer.desk} / ${t.viewer.phone}`}>
          <button type="button" aria-pressed={!tel} onClick={() => setTel(false)}>
            {t.viewer.desk}
          </button>
          <button type="button" aria-pressed={tel} onClick={() => setTel(true)}>
            {t.viewer.phone}
          </button>
          <button type="button" className="v-voir" aria-expanded={ouvert} onClick={() => setOuvert((o) => !o)}>
            {ouvert ? x.hide : x.see}
          </button>
        </div>
        <p className="v-note">{x.note}</p>
      </div>

      <div className="v-fin">
        <TLink href="/configurateur" className="btn btn-acid" onClick={() => souhait(saisi, metier)}>
          {t.nav.cta}
          <ArrowRight size={18} aria-hidden="true" />
        </TLink>
        {prix}
      </div>

      {ouvert && (
        <div className="v-code">
          <p>{fichier}</p>
          <pre key={fichier} tabIndex={0} aria-label={fichier}>
            <Code texte={code} />
          </pre>
        </div>
      )}
    </div>
  );
}
