import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Sparkles } from "@getpapillon/papicons";
import { statsPrompt } from "../../server/brief/prompts.js";
import FR from "../../server/brief/words-fr.js";
import { openClaude } from "../lib/claude";
import { euro } from "../lib/pay";
import { Copy } from "./Studio";

export interface Tally {
  k: string;
  n: number;
}
export interface Numbers {
  days: number;
  since: number;
  visits: { day: string; n: number }[];
  total: number;
  before: number;
  asks: number;
  clients: number;
  money: number;
  /* mesuré seulement chez ceux qui ont accepté */
  trips: number;
  secs: number;
  pagesPer: number;
  read: number;
  quick: number;
  pages: { page: string; n: number; secs: number; read: number; depth: number; out: number; parts: { k: string; seen: number; secs: number }[] }[];
  sources: Tally[];
  devices: Tally[];
  langs: Tally[];
  acts: Tally[];
  hours: number[];
  week: number[];
  signs: Tally[];
  upset: number;
  spots: { page: string; k: string; n: number }[];
  taps: number;
  again: number;
  load: number;
  later: number;
  places: Tally[];
  eyed: Tally[];
  ask: Tally[];
  entries: Tally[];
  flows: { from: string; to: string; n: number }[];
}

const SPANS: [number, string, number][] = [
  [7, "7 jours", 1],
  [28, "4 semaines", 2],
  [84, "3 mois", 7],
  [0, "Tout", 0],
];
const PAGES: Record<string, string> = { "/": "Accueil", "/projets": "Projets", "/tarifs": "Tarifs", "/configurateur": "Configurateur", "/mentions-legales": "Mentions légales", "/confidentialite": "Confidentialité", "/cgv": "Conditions de vente" };
const PARTS: Record<string, string> = { hero: "Haut de page", page: "Haut de page", accueil: "Accueil du configurateur", realisations: "Réalisations", projets: "Liste des projets", etapes: "Les étapes", outro: "Invitation finale", tarifs: "Les prix", faq: "Questions fréquentes", inc: "Ce qui est compris", like: "Exemples proches", other: "Autres offres", recap: "Relecture", menu: "Le menu", ailleurs: "Hors des parties connues" };
const NAMES: Record<string, string> = { direct: "Lien direct ou inconnu", telephone: "Téléphone", tablette: "Tablette", ordinateur: "Ordinateur", demande: "Demande envoyée ou préparée", email: "Écrire un e-mail", configurateur: "Ouvrir le configurateur", tarifs: "Voir les tarifs", projets: "Voir les projets", "lien-externe": "Lien vers un autre site", fr: "Français", en: "Anglais", es: "Espagnol", de: "Allemand", it: "Italien", pt: "Portugais", nl: "Néerlandais" };
const SIGNS: Record<string, string> = { rage: "Clics répétés au même endroit", dead: "Clics sur ce qui ne s'ouvre pas", back: "Retour aussitôt en arrière", turns: "Montent et descendent sans cesse", zoom: "Doivent zoomer pour lire", err: "Erreur du site", load: "Page lente à s'afficher", lag: "Site lent à répondre", shift: "Page qui bouge toute seule" };
const ASK: Record<string, string> = { open: "Ouvrent le configurateur", start: "Répondent à une question", recap: "Arrivent à la relecture", sent: "Envoient ou préparent la demande" };
const DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const tidy = (k: string) => k.replace(/^\/|\/$/g, "").replace(/[/-]+/g, " ").replace(/^./, (c) => c.toUpperCase());
/* une page ou une partie nouvelle garde son propre nom : rien à ajouter ici pour qu'elle soit comptée */
const pageName = (p: string) => PAGES[p] ?? tidy(p.replace("/offres/", "Offre "));
const partName = (k: string) => PARTS[k] ?? (FR.steps as Record<string, string[]>)[k]?.[0] ?? tidy(k.replace(/^exemple-/, "Exemple "));
const nameOf = (k: string) => NAMES[k] ?? tidy(k);
export const time = (s: number) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60}` : ""}`);
const short = (d: string) => new Date(`${d}T12:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
const many = (n: number, one: string) => `${n} ${one}${n > 1 ? "s" : ""}`;

/* les chiffres en phrases, avec leurs noms clairs : c'est ce que Claude reçoit */
const named = (s: Numbers) => ({
  ...s,
  pages: s.pages.map((p) => ({ ...p, page: pageName(p.page), parts: p.parts.map((x) => ({ ...x, k: partName(x.k) })) })),
  sources: s.sources.map((x) => ({ ...x, k: nameOf(x.k) })),
  devices: s.devices.map((x) => ({ ...x, k: nameOf(x.k) })),
  acts: s.acts.map((x) => ({ ...x, k: nameOf(x.k) })),
  signs: s.signs.map((x) => ({ ...x, k: SIGNS[x.k] ?? x.k })),
  spots: s.spots.map((x) => ({ ...x, page: pageName(x.page), k: partName(x.k) })),
  ask: s.ask.map((x) => ({ ...x, k: ASK[x.k] ?? x.k })),
  eyed: s.eyed.map((x) => ({ ...x, k: nameOf(x.k) })),
  entries: s.entries.map((x) => ({ ...x, k: pageName(x.k) })),
  flows: s.flows.map((x) => ({ ...x, from: pageName(x.from), to: pageName(x.to) })),
});

function Fold({ title, say, children }: { title: string; say: string; children: ReactNode }) {
  return (
    <details className="sx-fold">
      <summary>
        <b>{title}</b>
        <span>{say}</span>
      </summary>
      {children}
    </details>
  );
}
/* petite courbe sans détail à toucher : la phrase au-dessus dit l'essentiel */
function Beat({ list, label, ends }: { list: number[]; label: string; ends: string[] }) {
  const max = Math.max(1, ...list);
  return (
    <>
      <div className="sx-beat" role="img" aria-label={label}>
        {list.map((n, i) => (
          <i key={i} data-top={n === max || undefined} style={{ height: `${(n / max) * 100}%` }} />
        ))}
      </div>
      <p className="sx-beats" aria-hidden="true">
        {ends.map((x, i) => (
          <span key={i}>{x}</span>
        ))}
      </p>
    </>
  );
}
function Lines({ list, all, name = nameOf }: { list: Tally[]; all: number; name?: (k: string) => string }) {
  return (
    <ul className="sx-lines">
      {list.map((x) => (
        <li key={x.k}>
          <span>{name(x.k)}</span>
          <b className="tnum">{Math.round((x.n / Math.max(1, all)) * 100)} %</b>
          <i aria-hidden="true" style={{ width: `${(x.n / Math.max(1, all)) * 100}%` }} />
        </li>
      ))}
    </ul>
  );
}

const ADS: [string, string][] = [["instagram", "Instagram"], ["facebook", "Facebook"], ["tiktok", "TikTok"], ["google", "Google"], ["carte", "Carte de visite"]];

export default function Stats({ demo, say }: { demo?: (days: number) => Promise<Numbers>; say: (text: string) => void }) {
  const [span, setSpan] = useState(0);
  const [s, setS] = useState<Numbers | null>(null);
  const [bad, setBad] = useState(false);
  const [on, setOn] = useState(-1);
  const [ad, setAd] = useState(ADS[0][0]);
  const [days, , fixed] = SPANS[span];
  useEffect(() => {
    let live = true;
    (demo ? demo(days) : fetch(`/api/admin?stats=${days}`).then((r) => (r.ok ? (r.json() as Promise<Numbers>) : Promise.reject(new Error("stats")))))
      .then((x) => live && (setS(x), setBad(false), setOn(-1)))
      .catch(() => live && setBad(true));
    return () => {
      live = false;
    };
  }, [days, demo]);

  const size = fixed || Math.max(1, Math.ceil((s?.visits.length ?? 1) / 12));
  const bars = s ? Array.from({ length: Math.ceil(s.visits.length / size) }, (_, i) => s.visits.slice(i * size, (i + 1) * size)).map((l) => ({ from: l[0].day, to: l[l.length - 1].day, n: l.reduce((n, v) => n + v.n, 0) })) : [];
  const top = Math.max(1, ...bars.map((b) => b.n));
  const bar = bars[on];
  const gap = s && s.before ? Math.round(((s.total - s.before) / s.before) * 100) : null;
  const url = `${window.location.origin}/?utm_source=${ad}`;
  return (
    <>
      <header className="hq sx">
        <h1>Chiffres</h1>
        <div className="sort sx-span" role="group" aria-label="Période">
          {SPANS.map(([d, x], i) => (
            <button key={d} type="button" aria-pressed={span === i} onClick={() => setSpan(i)}>
              {x}
            </button>
          ))}
        </div>
        {bad && <p role="alert">Les chiffres ne sont pas arrivés. Vérifiez la connexion, puis rouvrez cette page.</p>}
        {!bad && !s && <p aria-live="polite">Un instant…</p>}
        {s && (
          <div className="sx-top" key={s.days}>
            <p className="sx-big">
              <b className="hq-sum tnum">{bar ? bar.n : s.total}</b>
              <span aria-live="polite">
                {(bar ? bar.n : s.total) > 1 ? "visites" : "visite"}
                {bar && (bar.from === bar.to ? ` le ${short(bar.from)}` : ` du ${short(bar.from)} au ${short(bar.to)}`)}
                {!bar && gap !== null && s.before >= 10 && `, ${gap > 0 ? "+" : ""}${gap} % par rapport à la période d'avant`}
              </span>
            </p>
            <div className="sx-bars" role="group" aria-label="Visites dans le temps" onPointerLeave={(e) => e.pointerType === "mouse" && setOn(-1)}>
              {bars.map((b, i) => (
                <button key={b.from} type="button" aria-pressed={i === on} aria-label={`${b.from === b.to ? short(b.from) : `Du ${short(b.from)} au ${short(b.to)}`} : ${b.n}`} onClick={(e) => setOn(i === on && (e.nativeEvent as PointerEvent).pointerType !== "mouse" ? -1 : i)} onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)}>
                  <i style={{ height: `${(b.n / top) * 100}%`, animationDelay: `${i * 18}ms` }} />
                </button>
              ))}
            </div>
            <p className="sx-ends" aria-hidden="true">
              <span>{short(s.visits[0].day)}</span>
              <span>Aujourd'hui</span>
            </p>
          </div>
        )}
      </header>
      {s && !bad && (
        <div className="sx-in" key={s.days}>
          <ol className="sx-way" aria-label="Sur la même période">
            <li>
              <b className="tnum">{s.asks}</b> {s.asks > 1 ? "demandes" : "demande"}
            </li>
            <li>
              <b className="tnum">{s.clients}</b> {s.clients > 1 ? "clients" : "client"}
              {s.money > 0 && `, ${euro(s.money)}`}
            </li>
          </ol>
          <Copy main text={() => statsPrompt(named(s))} then={openClaude} done="Copié, collez dans Claude" icon={<Sparkles size={18} aria-hidden="true" />}>
            Analyser avec Claude
          </Copy>
          <p className="tk-soft">Claude reçoit seulement des totaux, jamais une personne.</p>
          {!days && <p>Compté depuis le {new Date(`${s.visits[0].day}T12:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}. Les visites d'avant n'ont pas été enregistrées.</p>}

          <h2>Ce que les gens lisent</h2>
          {s.trips === 0 ? (
            <p>Rien à montrer pour l'instant. Ces chiffres arrivent dès qu'un visiteur accepte la mesure sur le site.</p>
          ) : (
            <>
              <p className="sx-say">
                En moyenne, on reste <b>{time(s.secs)}</b> et on lit <b>{s.read}{"\u00a0"}%</b> des pages jusqu'au bout.
              </p>
              <p className="tk-soft">
                Mesuré sur {many(s.trips, "visite")} avec accord.{s.trips < 30 && " C'est encore peu : attendez une trentaine de visites avant de tout changer."}
              </p>
              <Fold title="Pages" say={`${pageName(s.pages[0].page)} en tête`}>
                <ul className="sx-pages">
                  {s.pages.slice(0, 12).map((p) => (
                    <li key={p.page}>
                      <details>
                        <summary>
                          <b>{pageName(p.page)}</b>
                          <span className="tnum">
                            {time(p.secs)}, {p.read} % jusqu'au bout
                          </span>
                        </summary>
                        <p>
                          Vue {p.n} fois. {p.out} % quittent le site ici.
                        </p>
                        {p.parts.length > 0 && (
                          <ul className="sx-lines">
                            {p.parts.map((x) => (
                              <li key={x.k}>
                                <span>{partName(x.k)}</span>
                                <b className="tnum">
                                  {x.seen} %, {time(x.secs)}
                                </b>
                                <i aria-hidden="true" style={{ width: `${x.seen}%` }} />
                              </li>
                            ))}
                          </ul>
                        )}
                      </details>
                    </li>
                  ))}
                </ul>
              </Fold>
              <Fold title="Ce qui agace" say={s.upset ? `${s.upset} % des visites` : "Aucun signe"}>
                {s.signs.length ? (
                  <>
                    <p>Des indices, pas des preuves. Regardez d'abord la première ligne.</p>
                    <Lines list={s.signs} all={s.trips} name={(k) => SIGNS[k] ?? k} />
                  </>
                ) : (
                  <p>Personne n'a montré d'agacement sur cette période.</p>
                )}
                {s.spots.length > 0 && (
                  <>
                    <h3>À quel endroit</h3>
                    <ul className="sx-plain">
                      {s.spots.map((x) => (
                        <li key={x.page + x.k}>
                          <span>
                            {pageName(x.page)}, {partName(x.k)}
                          </span>
                          <b className="tnum">{x.n}</b>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {s.load > 0 && <p>Le site s'affiche en {(s.load / 1000).toFixed(1).replace(".", ",")} s ou moins, trois fois sur quatre.</p>}
              </Fold>
              <Fold title="Leur chemin" say={`${String(s.pagesPer).replace(".", ",")} pages, ${String(s.taps).replace(".", ",")} clics`}>
                <h3>Ils arrivent sur</h3>
                <Lines list={s.entries} all={s.trips} name={pageName} />
                {s.flows.length > 0 && (
                  <>
                    <h3>Puis ils vont</h3>
                    <ul className="sx-plain">
                      {s.flows.map((x) => (
                        <li key={x.from + x.to}>
                          <span>
                            {pageName(x.from)}, puis {pageName(x.to)}
                          </span>
                          <b className="tnum">{x.n}</b>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {s.acts.length > 0 && (
                  <>
                    <h3>Ils touchent</h3>
                    <Lines list={s.acts} all={s.trips} />
                  </>
                )}
                {s.ask[0].n > 0 && (
                  <>
                    <h3>La demande de site</h3>
                    <Lines list={s.ask} all={s.ask[0].n} name={(k) => ASK[k] ?? k} />
                  </>
                )}
                {s.eyed.length > 0 && (
                  <>
                    <h3>Ils hésitent, à la souris</h3>
                    <Lines list={s.eyed} all={s.trips} />
                  </>
                )}
              </Fold>
              <Fold title="Quand" say={`Surtout vers ${s.hours.indexOf(Math.max(...s.hours))} h`}>
                <Beat list={s.hours} label={`Visites par heure : ${s.hours.map((n, i) => `${i} h, ${n}`).join(" ; ")}`} ends={["0 h", "6 h", "12 h", "18 h", "23 h"]} />
                <p>Jour le plus visité : {DAYS[s.week.indexOf(Math.max(...s.week))]}.</p>
                <Beat list={s.week} label={`Visites par jour : ${s.week.map((n, i) => `${DAYS[i]}, ${n}`).join(" ; ")}`} ends={DAYS.map((d) => d.slice(0, 3))} />
              </Fold>
              <Fold title="D'où ils viennent" say={nameOf(s.sources[0].k)}>
                <Lines list={s.sources} all={s.trips} />
              </Fold>
              <Fold title="Qui ils sont" say={`${s.again} % déjà venus`}>
                <p>
                  {s.again} % étaient déjà venus. {s.later} % reviennent après une semaine ou plus.
                </p>
                {s.places.length > 0 && (
                  <>
                    <h3>Leur ville, estimée</h3>
                    <Lines list={s.places} all={s.trips} name={(k) => k} />
                    <p className="tk-soft">Souvent la grande ville voisine, surtout sur un téléphone.</p>
                  </>
                )}
                <h3>Leur appareil</h3>
                <Lines list={s.devices} all={s.trips} />
                {s.langs.length > 1 && <Lines list={s.langs} all={s.trips} />}
              </Fold>
            </>
          )}
          <Fold title="Lien pour une publicité" say="Savoir d'où viennent les visites">
            <label className="man-state">
              Où allez-vous le mettre ?
              <select value={ad} onChange={(e) => setAd(e.target.value)}>
                {ADS.map(([k, x]) => (
                  <option key={k} value={k}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
            <p className="man-link">{url}</p>
            <Copy text={() => url} then={() => say("Lien copié")}>
              Copier le lien
            </Copy>
          </Fold>
        </div>
      )}
    </>
  );
}
