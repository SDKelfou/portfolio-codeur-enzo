import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Sparkles } from "@getpapillon/papicons";
import { statsPrompt, visitPrompt } from "../../server/brief/prompts.js";
import FR from "../../server/brief/words-fr.js";
import { openClaude } from "../lib/claude";
import { TRADES } from "../lib/trades";
import { euro } from "../lib/pay";
import { Area, Count, Donut, Funnel, Heat, Seen, Spark } from "./Charts";
import { Copy } from "./Studio";

export interface Tally {
  k: string;
  n: number;
}
export interface Visit {
  at: string;
  place: string;
  source: string;
  device: string;
  lang: string;
  again: boolean;
  ms: number;
  sent: boolean;
  up: string[];
  end: string;
  steps: { page: string; ms: number; depth: number; trace: [number, string, string][] }[];
}
interface Held extends Tally {
  secs: number;
}
interface Spot {
  k: string;
  seen: number;
  secs: number;
  stop: number;
  hot: number;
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
  /* durée des visites, en secondes */
  half: number;
  longest: number;
  spread: Tally[];
  held: { source: Held[]; device: Held[]; again: Held[] };
  shows: Held[];
  ready: number;
  wasTrips: number;
  wasSecs: number;
  /* l'heure du calcul */
  made: string;
  pagesPer: number;
  read: number;
  quick: number;
  pages: { page: string; n: number; secs: number; read: number; depth: number; out: number; up: number; lead: number; from: Tally[]; next: Tally[]; acts: Tally[]; parts: Spot[] }[];
  leaves: Tally[];
  robots: Tally[];
  trail: Visit[];
  stay: Tally[];
  sources: Tally[];
  devices: Tally[];
  langs: Tally[];
  grid: number[][];
  now: number;
  past: number[];
  daily: { trips: number; secs: number; views: number; read: number; taps: number; upset: number }[];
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
const PAGES: Record<string, string> = { "/": "Accueil", "/projets": "Projets", "/tarifs": "Tarifs", "/configurateur": "Configurateur", ...Object.fromEntries(TRADES.map((x) => [x.path, x.link])), "/mentions-legales": "Mentions légales", "/confidentialite": "Confidentialité", "/cgv": "Conditions de vente" };
const PARTS: Record<string, string> = { besoins: "Ce que les clients cherchent", espace: "L'espace client", vitesse: "La vitesse du site", comparer: "Le comparatif des formules", prix: "Le prix", hero: "Haut de page", page: "Haut de page", accueil: "Accueil du configurateur", realisations: "Réalisations", projets: "Liste des projets", etapes: "Les étapes", outro: "Invitation finale", tarifs: "Les prix", faq: "Questions fréquentes", inc: "Ce qui est compris", like: "Exemples proches", other: "Autres offres", recap: "Relecture", pied: "Bas de page", menu: "Le menu", ailleurs: "Hors des parties connues" };
const LONG: Record<string, string> = { "10": "Moins de 10 secondes", "30": "10 à 30 secondes", "60": "30 secondes à 1 minute", "180": "1 à 3 minutes", plus: "Plus de 3 minutes" };
const NAMES: Record<string, string> = { revenus: "Déjà venus", nouveaux: "Première visite", instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok", youtube: "YouTube", google: "Google",  message: "Message à un commerce", direct: "Lien direct ou inconnu", telephone: "Téléphone", tablette: "Tablette", ordinateur: "Ordinateur", demande: "Demande envoyée ou préparée", email: "Écrire un e-mail", configurateur: "Ouvrir le configurateur", tarifs: "Voir les tarifs", projets: "Voir les projets", "lien-externe": "Lien vers un autre site", fr: "Français", en: "Anglais", es: "Espagnol", de: "Allemand", it: "Italien", pt: "Portugais", nl: "Néerlandais" };
const SIGNS: Record<string, string> = { rage: "Clics répétés au même endroit", dead: "Clics sur ce qui ne s'ouvre pas", back: "Retour aussitôt en arrière", turns: "Montent et descendent sans cesse", zoom: "Doivent zoomer pour lire", err: "Erreur du site", load: "Page lente à s'afficher", lag: "Site lent à répondre", shift: "Page qui bouge toute seule" };
const ASK: Record<string, string> = { open: "Ouvrent le configurateur", start: "Répondent à une question", recap: "Arrivent à la relecture", sent: "Envoient ou préparent la demande" };
const tidy = (k: string) => k.replace(/^\/|\/$/g, "").replace(/[/-]+/g, " ").replace(/^./, (c) => c.toUpperCase());
/* une page ou une partie nouvelle garde son propre nom : rien à ajouter ici pour qu'elle soit comptée */
export const pageName = (p: string) => PAGES[p] ?? tidy(p.replace("/offres/", "Offre "));
const partName = (k: string) => PARTS[k] ?? (FR.steps as Record<string, string[]>)[k]?.[0] ?? tidy(k.replace(/^exemple-/, "Exemple "));
export const nameOf = (k: string) => NAMES[k] ?? PAGES[`/${k}`] ?? tidy(k);
export const time = (s: number) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60}` : ""}`);
export const short = (d: string) => new Date(`${d}T12:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
const many = (n: number, one: string) => `${n} ${one}${n > 1 ? "s" : ""}`;

/* les chiffres en phrases, avec leurs noms clairs : c'est ce que Claude reçoit */
export const named = (s: Numbers) => ({
  ...s,
  spread: s.spread.map((x) => ({ ...x, k: LONG[x.k] ?? x.k })),
  held: { ...s.held, source: s.held.source.map((x) => ({ ...x, k: nameOf(x.k) })), device: s.held.device.map((x) => ({ ...x, k: nameOf(x.k) })) },
  shows: s.shows.map((x) => ({ ...x, k: partName(x.k) })),
  stories: s.trail.slice(0, 12).map(story),
  leaves: s.leaves.map((x) => ({ ...x, k: pageName(x.k) })),
  stay: s.stay.map((x) => ({ ...x, k: pageName(x.k) })),
  pages: s.pages.map((p) => ({ ...p, page: pageName(p.page), from: p.from.map((x) => ({ ...x, k: whence(x.k) })), next: p.next.map((x) => ({ ...x, k: x.k && pageName(x.k) })), acts: p.acts.map((x) => ({ ...x, k: nameOf(x.k) })), parts: p.parts.map((x) => ({ ...x, k: partName(x.k) })) })),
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
export function Lines({ list, all, name = nameOf }: { list: Tally[]; all: number; name?: (k: string) => string }) {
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

/* Une durée par ligne : la barre compare, le chiffre dit tout. */
function Held({ list, name = nameOf }: { list: Held[]; name?: (k: string) => string }) {
  const top = Math.max(1, ...list.map((x) => x.secs));
  return (
    <ul className="sx-lines">
      {list.map((x) => (
        <li key={x.k}>
          <span>{name(x.k)}</span>
          <b className="tnum">{time(x.secs)}</b>
          <i aria-hidden="true" style={{ width: `${(x.secs / top) * 100}%` }} />
          <small>{many(x.n, "visite")}</small>
        </li>
      ))}
    </ul>
  );
}

const ADS: [string, string][] = [["instagram", "Instagram"], ["facebook", "Facebook"], ["tiktok", "TikTok"], ["youtube", "YouTube"], ["google", "Google"], ["carte", "Carte de visite"]];

/* Ce que disent les gestes, en un mot. Le plus gênant d'abord ; sous cinq lectures, on ne juge pas. */
function judge(x: Spot, n: number): [string, number] {
  if (n < 5) return ["Trop tôt pour juger", 0];
  if (x.hot >= 5) return [`Agace ${x.hot}\u00a0%`, 4];
  if (x.stop >= 25) return [`${x.stop}\u00a0% partent ici`, 3];
  if (x.seen < 40) return [`Vue par ${x.seen}\u00a0% seulement`, 2];
  if (x.secs < 4) return ["Survolée", 1];
  return [x.secs >= 15 ? "Lue avec attention" : "Lue", 0];
}
/* Une page entière, en un mot : sert-elle à recevoir des demandes ? */
function worth(p: Numbers["pages"][number]) {
  if (LAW.includes(p.page)) return "Page légale, obligatoire";
  if (p.n < 5) return "Trop tôt pour juger";
  if (p.up >= 15) return "À revoir : elle agace";
  if (p.lead >= 20) return `Utile : ${p.lead}\u00a0% avancent vers une demande`;
  if (p.secs < 8) return "Peu utile : à peine regardée";
  if (p.out >= 50 && p.read < 30) return "À revoir : on part sans la lire";
  return p.lead ? `Correcte : ${p.lead}\u00a0% avancent vers une demande` : "Peu utile : personne n'avance vers une demande";
}
const LAW = ["/mentions-legales", "/confidentialite", "/cgv"];
const ENDS: Record<string, string> = { x: "Page fermée", h: "Écran éteint ou autre application ouverte", i: "Plus aucun geste, page laissée ouverte", email: "Parti écrire un e-mail", telephone: "Parti téléphoner", "lien-externe": "Parti sur un autre site" };
const endOf = (v: Visit) => ENDS[v.end] ?? "Départ non signalé par le navigateur";
/* à la milliseconde : 4,210 s puis 1 min 04,210 s */
const exact = (ms: number) => {
  const m = Math.floor(ms / 60000);
  const s = ((ms % 60000) / 1000).toFixed(3).replace(".", ",");
  return (m ? `${m} min ${s.padStart(6, "0")} s` : `${s} s`).replaceAll(" ", "\u00a0");
};
const BEATS: Record<string, (k: string) => string> = { p: (k) => `Regarde : ${partName(k)}`, a: (k) => `Touche : ${nameOf(k)}`, c: (k) => `Clic sans effet : ${partName(k)}`, i: () => "Plus aucun geste", h: () => "Quitte l'écran", v: () => "Revient", x: () => "Ferme la page" };
/* le même récit pour Claude : ni ville, ni date */
const story = (v: Visit, i: number) =>
  `### Visite ${i + 1} : ${exact(v.ms)}, ${nameOf(v.device).toLowerCase()}, arrivée par ${nameOf(v.source)}${v.again ? ", déjà venue" : ""}\n${v.steps.map((s) => `- ${pageName(s.page)}, ${exact(s.ms)}, défilée à ${s.depth} %\n${s.trace.map(([t, b, k]) => `  - ${exact(t)} : ${BEATS[b]?.(k) ?? b}`).join("\n")}`).join("\n")}\n- Fin : ${endOf(v)}${v.up.length ? `\n- Agacement : ${v.up.map((k) => SIGNS[k] ?? k).join(", ")}` : ""}`;

/* une page du site, ou le site d'où vient la personne */
const whence = (k: string) => (k.startsWith("/") ? pageName(k) : nameOf(k));

export default function Stats({ demo, say }: { demo?: (days: number) => Promise<Numbers>; say: (text: string) => void }) {
  const [span, setSpan] = useState(0);
  const [s, setS] = useState<Numbers | null>(null);
  const [bad, setBad] = useState(false);
  const [on, setOn] = useState(-1);
  const [ad, setAd] = useState(ADS[0][0]);
  const [more, setMore] = useState(6);
  const [whole, setWhole] = useState(false);
  /* une mise à jour manquée se dit : on ne montre pas un vieux chiffre pour un neuf */
  const [late, setLate] = useState(false);
  const [days, , fixed] = SPANS[span];
  useEffect(() => {
    let live = true;
    const load = (first: boolean) =>
      (demo ? demo(days) : fetch(`/api/admin?stats=${days}`).then((r) => (r.ok ? (r.json() as Promise<Numbers>) : Promise.reject(new Error("stats")))))
        .then((x) => live && (setS(x), setBad(false), setLate(false), first && setOn(-1)))
        .catch(() => live && (first ? setBad(true) : setLate(true)));
    void load(true);
    /* écran ouvert : les chiffres se mettent à jour chaque minute */
    const look = () => document.visibilityState === "visible" && void load(false);
    const id = window.setInterval(look, 60000);
    document.addEventListener("visibilitychange", look);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", look);
      window.clearInterval(id);
    };
  }, [days, demo]);

  const size = fixed || Math.max(1, Math.ceil((s?.visits.length ?? 1) / 12));
  const bars = s ? Array.from({ length: Math.ceil(s.visits.length / size) }, (_, i) => s.visits.slice(i * size, (i + 1) * size)).map((l) => ({ from: l[0].day, to: l[l.length - 1].day, n: l.reduce((n, v) => n + v.n, 0) })) : [];
  const points = bars.map((b, i) => ({ name: b.from === b.to ? short(b.from) : `du ${short(b.from)} au ${short(b.to)}`, n: b.n, was: s!.before >= 10 ? s!.past.slice(i * size, (i + 1) * size).reduce((a, x) => a + x, 0) : undefined }));
  const bar = bars[on];
  const gap = s && s.before ? Math.round(((s.total - s.before) / s.before) * 100) : null;
  /* chaque valeur, puis son évolution sur la période */
  const group = (f: (d: Numbers["daily"][number]) => number, by: (d: Numbers["daily"][number]) => number) =>
    bars.map((_, i) => {
      const l = s!.daily.slice(i * size, (i + 1) * size);
      const n = l.reduce((a, d) => a + by(d), 0);
      return n ? l.reduce((a, d) => a + f(d), 0) / n : 0;
    });
  const pc = (n: number) => `${n}\u00a0%`;
  const dec = (n: number) => String(n / 10).replace(".", ",");
  const has = Boolean(s?.trips);
  const weak = s ? s.pages.flatMap((p) => p.parts.map((x) => ({ page: p.page, x, v: judge(x, p.n) }))).filter((y) => y.v[1]).sort((a, b) => b.v[1] - a.v[1] || b.x.hot + b.x.stop - a.x.hot - a.x.stop).slice(0, 6) : [];
  const unseen = s ? Object.keys(PAGES).filter((p) => !LAW.includes(p) && !s.pages.some((x) => x.page === p)) : [];
  const share = (l: Tally[]) => Math.round((l[0].n / Math.max(1, l.reduce((n, x) => n + x.n, 0))) * 100);
  const keys: { name: string; n: number | null; show?: (n: number) => string; list?: number[] }[] = s
    ? [
        { name: s.asks > 1 ? "demandes" : "demande", n: s.asks },
        ...(s.clients ? [{ name: s.clients > 1 ? "clients" : "client", n: s.clients }] : []),
        ...(s.money ? [{ name: "gagnés", n: s.money, show: euro }] : []),
        { name: "visites pour une demande", n: s.asks ? Math.round(s.total / s.asks) : null },
        { name: "passés sur le site", n: has ? s.secs : null, show: time, list: group((d) => d.secs, (d) => d.trips) },
        { name: "des pages lues en entier", n: has ? s.read : null, show: pc, list: group((d) => d.read, (d) => d.views) },
        { name: "pages par visite", n: has ? Math.round(s.pagesPer * 10) : null, show: dec, list: group((d) => d.views, (d) => d.trips) },
        { name: "clics par visite", n: has ? Math.round(s.taps * 10) : null, show: dec, list: group((d) => d.taps, (d) => d.trips) },
        { name: "partent en 10 secondes", n: has ? s.quick : null, show: pc },
        { name: "étaient déjà venus", n: has ? s.again : null, show: pc },
        { name: "montrent un agacement", n: has ? s.upset : null, show: pc, list: group((d) => d.upset, (d) => d.trips) },
        { name: "pour afficher le site", n: s.load ? Math.round(s.load / 100) : null, show: (n) => `${dec(n)} s` },
      ]
    : [];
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
              <b className="hq-sum tnum"><Count n={bar ? bar.n : s.total} /></b>
              <span aria-live="polite">
                {(bar ? bar.n : s.total) > 1 ? "visites" : "visite"}
                {bar && (bar.from === bar.to ? ` le ${short(bar.from)}` : ` du ${short(bar.from)} au ${short(bar.to)}`)}
                {!bar && gap !== null && s.before >= 10 && `, ${gap > 0 ? "+" : ""}${gap} % par rapport à la période d'avant`}
              </span>
            </p>
            <Area list={points} on={on} pick={setOn} label="Visites dans le temps" />
            <p className="sx-ends" aria-hidden="true">
              <span>{short(s.visits[0].day)}</span>
              {s.before >= 10 && <span className="sx-key">période d'avant</span>}
              <span>Aujourd'hui</span>
            </p>
            <p className="sx-made">
              {late ? "Pas de connexion. Chiffres de" : "À jour à"} {new Date(s.made).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
            </p>
            {s.now > 0 && (
              <p className="sx-now">
                <i aria-hidden="true" />
                {many(s.now, "personne")} sur le site en ce moment
              </p>
            )}
          </div>
        )}
      </header>
      {s && !bad && (
        <div className="sx-in" key={s.days}>
          <ul className="kp" aria-label="Chiffres clés">
            {keys.map((k, i) => (
              <li key={k.name} style={{ "--d": `${i * 35}ms` } as CSSProperties}>
                <b className="tnum">{k.n === null ? "–" : <Count n={k.n} show={k.show} />}</b>
                <span>{k.name}</span>
                {k.list && <Spark list={k.list} />}
              </li>
            ))}
          </ul>
          <Copy main text={() => statsPrompt(named(s))} then={openClaude} done="Copié, collez dans Claude" icon={<Sparkles size={18} aria-hidden="true" />}>
            Analyser avec Claude
          </Copy>
          <p className="tk-soft">Claude reçoit les totaux et douze visites, sans nom, ville ni date.</p>
          {!days && <p>Compté depuis le {new Date(`${s.visits[0].day}T12:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}. Les visites d'avant n'ont pas été enregistrées.</p>}

          {s.trips === 0 ? (
            <>
              <h2>Ce que font les gens</h2>
              <p>Rien à montrer pour l'instant. Les graphiques arrivent dès qu'un visiteur accepte la mesure sur le site.</p>
            </>
          ) : (
            <>
              <p className="tk-soft">
                Comportement mesuré sur {many(s.trips, "visite")} avec accord.{s.trips < 30 && " C'est encore peu : attendez une trentaine de visites avant de tout changer."}
              </p>
              <section className="sx-sec">
              <h2>Combien de temps ils restent</h2>
              <p className="sx-half">
                La moitié reste plus de <b className="tnum">{time(s.half)}</b>. La plus longue visite : {time(s.longest)}.
                {s.wasTrips >= 5 && ` En moyenne ${time(s.secs)}, contre ${time(s.wasSecs)} avant.`}
              </p>
              <Seen>
                <Lines list={s.spread} all={s.trips} name={(k) => LONG[k] ?? k} />
              </Seen>
              <Fold title="Qui reste le plus longtemps" say="Origine, appareil, retour">
                <h3>Selon l'origine</h3>
                <Held list={s.held.source} />
                <h3>Selon l'appareil</h3>
                <Held list={s.held.device} />
                <h3>Première visite ou retour</h3>
                <Held list={s.held.again} />
                {s.ready > 0 && <p>Une visite qui finit par une demande dure {time(s.ready)}.</p>}
                <p className="tk-soft">Durée du milieu : la moitié reste plus, la moitié reste moins. Seul le temps réellement passé devant la page compte.</p>
              </Fold>
              {s.shows.length > 0 && (
                <Fold title="Temps dans vos exemples" say={partName(s.shows[0].k)}>
                  <Held list={s.shows} name={partName} />
                </Fold>
              )}
              </section>
              <section className="sx-sec" data-wide>
              <h2>Leur trajet</h2>
              <ol className="sx-trip">
                {([["Ils arrivent sur", s.entries, "des visites"], ["Ils restent le plus sur", s.stay, "du temps passé"], ["Ils partent de", s.leaves, "des départs"]] as const).map(([t, l, of]) =>
                  l.length ? (
                    <li key={t}>
                      <span>{t}</span>
                      <b>{pageName(l[0].k)}</b>
                      <span className="tnum">
                        <Count n={share(l)} show={pc} /> {of}
                      </span>
                    </li>
                  ) : null
                )}
              </ol>
              <div className="sx-pies">
                <Donut title="Page d'arrivée" list={s.entries.map((x) => ({ ...x, name: pageName(x.k) }))} unit="visites" />
                <Donut title="Temps passé par page" list={s.stay.map((x) => ({ ...x, name: pageName(x.k) }))} unit="secondes" />
                <Donut title="Page de départ" list={s.leaves.map((x) => ({ ...x, name: pageName(x.k) }))} unit="visites" />
                <Donut title="D'où ils viennent" list={s.sources.map((x) => ({ ...x, name: nameOf(x.k) }))} unit="visites" />
                <Donut title="Leur appareil" list={s.devices.map((x) => ({ ...x, name: nameOf(x.k) }))} unit="visites" />
                <Donut title="Leur ville, estimée" list={s.places.map((x) => ({ ...x, name: x.k }))} unit="visites" />
              </div>
              </section>
              {weak.length > 0 && (
                <section className="sx-sec">
                  <h2>Les endroits à améliorer</h2>
                  <Seen>
                    <ul className="sx-weak">
                      {weak.map((y) => (
                        <li key={y.page + y.x.k}>
                          <b>{y.v[0]}</b>
                          <span>
                            {partName(y.x.k)}, page {pageName(y.page)}
                          </span>
                          <span className="tnum">
                            {y.x.seen}{"\u00a0"}% la voient, {time(y.x.secs)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Seen>
                </section>
              )}
              <section className="sx-sec">
              <h2>Quand ils viennent</h2>
              <Heat grid={s.grid} />
              </section>
              <section className="sx-sec">
              <h2>De la visite à la demande</h2>
              <Funnel list={[{ k: "all", name: "Visitent le site", n: s.trips }, ...s.ask.map((x) => ({ ...x, name: ASK[x.k] ?? x.k }))]} />
              </section>
              <section className="sx-sec">
              <h2>Ce qu'ils lisent</h2>
              <p className="tk-soft">Touchez une page : pourquoi on y vient, ce qu'on y lit, où l'on part.</p>
              <Seen>
                <ul className="sx-pages">
                  {s.pages.slice(0, whole ? undefined : 8).map((p) => (
                    <li key={p.page}>
                      <details>
                        <summary>
                          <b>{pageName(p.page)}</b>
                          <span className="tnum">
                            {time(p.secs)}, lue en entier à {p.read}{"\u00a0"}%
                          </span>
                          <i aria-hidden="true" style={{ width: `${(p.n / Math.max(1, ...s.pages.map((x) => x.n))) * 100}%` }} />
                          <small>{worth(p)}</small>
                        </summary>
                        <p>
                          Vue {p.n} fois. {p.out}{"\u00a0"}% quittent le site ici. {p.up > 0 && `${p.up}\u00a0% montrent un agacement.`}
                        </p>
                        <dl className="sx-why">
                          <dt>Ils viennent de</dt>
                          <dd>{p.from.map((x) => `${whence(x.k)} (${x.n})`).join(", ")}</dd>
                          {p.acts.length > 0 && (
                            <>
                              <dt>Ils y touchent</dt>
                              <dd>{p.acts.map((x) => `${nameOf(x.k)} (${x.n})`).join(", ")}</dd>
                            </>
                          )}
                          <dt>Ensuite</dt>
                          <dd>{p.next.map((x) => `${x.k ? pageName(x.k) : "Ils quittent le site"} (${x.n})`).join(", ")}</dd>
                        </dl>
                        {p.parts.length > 0 && (
                          <ul className="sx-lines">
                            {p.parts.map((x) => (
                              <li key={x.k}>
                                <span>{partName(x.k)}</span>
                                <b className="tnum">
                                  {x.seen}{"\u00a0"}%, {time(x.secs)}
                                </b>
                                <i aria-hidden="true" style={{ width: `${x.seen}%` }} />
                                <small>{judge(x, p.n)[0]}</small>
                              </li>
                            ))}
                          </ul>
                        )}
                      </details>
                    </li>
                  ))}
                </ul>
              </Seen>
              {s.pages.length > 8 && !whole && (
                <button type="button" className="btn btn-line" onClick={() => setWhole(true)}>
                  Voir les {s.pages.length} pages
                </button>
              )}
              {unseen.length > 0 && <p className="tk-soft">Pas encore vues : {unseen.map(pageName).join(", ")}.</p>}
              </section>
              <section className="sx-sec">
              <h2>Ce qui agace</h2>
              <Seen>
                {s.signs.length ? <Lines list={s.signs} all={s.trips} name={(k) => SIGNS[k] ?? k} /> : <p>Personne n'a montré d'agacement sur cette période.</p>}
                {s.signs.length > 0 && <p className="tk-soft">Des indices, pas des preuves.</p>}
              </Seen>
              </section>
              {s.acts.length > 0 && (
                <section className="sx-sec">
                  <h2>Ce qu'ils touchent</h2>
                  <Seen>
                    <Lines list={s.acts.slice(0, 6)} all={s.trips} />
                  </Seen>
                </section>
              )}
              <section className="sx-sec">
              <h2>Visite par visite</h2>
              <p className="tk-soft">Une ligne par visite acceptée. Touchez-la pour tout voir, geste par geste.</p>
              <ul className="sx-pages sx-visits">
                {s.trail.slice(0, more).map((v, i) => (
                  <li key={v.at + i}>
                    <details>
                      <summary>
                        <b>{new Date(v.at).toLocaleString("fr-FR", { timeZone: "Europe/Paris", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</b>
                        <span className="tnum">{exact(v.ms)}</span>
                        <small>
                          {[v.place || "Ville inconnue", nameOf(v.source), nameOf(v.device), v.again && "déjà venue", v.sent && "demande envoyée ou préparée"].filter(Boolean).join(", ")}
                        </small>
                      </summary>
                      {v.steps.map((x, j) => (
                        <div key={j} className="sx-step">
                          <h3>
                            {pageName(x.page)} <span className="tnum">{exact(x.ms)}</span>
                          </h3>
                          <ol>
                            {x.trace.map(([t, b, k], n) => (
                              <li key={n}>
                                <span className="tnum">{exact(t)}</span> {BEATS[b]?.(k) ?? b}
                              </li>
                            ))}
                          </ol>
                        </div>
                      ))}
                      <p>
                        <b>{endOf(v)}</b>
                        {v.up.length > 0 && `. ${v.up.map((k) => SIGNS[k] ?? k).join(", ")}.`}
                      </p>
                      <Copy text={() => visitPrompt(story(v, 0))} then={openClaude} done="Copié, collez dans Claude">
                        Analyser cette visite
                      </Copy>
                    </details>
                  </li>
                ))}
              </ul>
              {s.trail.length > more && (
                <button type="button" className="btn btn-line" onClick={() => setMore(more + 12)}>
                  Voir plus de visites
                </button>
              )}
              </section>
              <section className="sx-sec">
              <h2>Pour aller plus loin</h2>
              {s.spots.length > 0 && (
                <Fold title="Où ça agace" say={pageName(s.spots[0].page)}>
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
                </Fold>
              )}
              {s.flows.length > 0 && (
                <Fold title="D'une page à l'autre" say={`${pageName(s.flows[0].from)}, puis ${pageName(s.flows[0].to)}`}>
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
                </Fold>
              )}
              {s.eyed.length > 0 && (
                <Fold title="Ils hésitent, à la souris" say={nameOf(s.eyed[0].k)}>
                  <Lines list={s.eyed} all={s.trips} />
                </Fold>
              )}
              <Fold title="Retours et langues" say={`${s.later}\u00a0% après une semaine`}>
                <p>
                  {s.again}{"\u00a0"}% étaient déjà venus. {s.later}{"\u00a0"}% reviennent après une semaine ou plus.
                </p>
                <Lines list={s.langs} all={s.trips} />
                {s.places.length > 0 && <p className="tk-soft">La ville affichée plus haut est souvent la grande ville voisine, surtout sur un téléphone.</p>}
              </Fold>
              </section>
            </>
          )}
          {s.robots.length > 0 && (
            <Fold title="Robots et vos passages" say={many(s.robots.reduce((n, x) => n + x.n, 0), "passage")}>
              <ul className="sx-plain">
                {s.robots.map((x) => (
                  <li key={x.k}>
                    <span>{x.k === "vous" ? "Vous, connecté à la gestion" : x.k === "autre" ? "Autre robot" : x.k}</span>
                    <b className="tnum">{x.n}</b>
                  </li>
                ))}
              </ul>
              <p className="tk-soft">Comptés à part. Beaucoup de robots lisent le site sans exécuter la page : ceux-là restent invisibles ici.</p>
            </Fold>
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
