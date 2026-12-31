import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { ArrowRight } from "@getpapillon/papicons";
import { OWNER_NAME } from "../lib/site";
import { euro } from "../lib/pay";
import { Area, Columns, Heat, Seen } from "./Charts";
import type { Person } from "./Client";
import Face from "./Face";
import { Lines, nameOf, pageName, short, time } from "./Stats";
import type { Numbers, Tally } from "./Stats";

export interface Line extends Person {
  state: string;
}

function Part({ title, more, go, wide, children }: { title: string; more?: string; go?: () => void; wide?: boolean; children: ReactNode }) {
  return (
    <section className="dk-part" data-wide={wide || undefined}>
      <header>
        <h2>{title}</h2>
        {more && (
          <button type="button" onClick={go}>
            {more}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        )}
      </header>
      {children}
    </section>
  );
}
const sum = (l: Tally[]) => l.reduce((n, x) => n + x.n, 0);
const when = (s: string) => {
  const d = new Date(s);
  return d.toDateString() === new Date().toDateString() ? `Aujourd'hui, ${d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}` : d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
};

/* L'accueil sur ordinateur : tout le travail sur un écran. Le téléphone garde le sien. */
export default function Desk({ cheer, next, start, widgets, aside, foot, numbers, people, open, cash, quotes, tab, add, quote }: { cheer: ReactNode; next?: { name: string; title: string }; start: () => void; widgets: ReactNode; aside: ReactNode; foot: ReactNode; numbers: () => Promise<Numbers>; people: Line[]; open: (id: string) => void; cash: { month: string; total: number }[]; quotes: { id: string; client: string; title: string; amount: number; until: string }[]; tab: (n: number) => void; add: () => void; quote: () => void }) {
  const [s, setS] = useState<Numbers | null>(null);
  const [bad, setBad] = useState(false);
  const [on, setOn] = useState(-1);
  useEffect(() => {
    let live = true;
    const load = () => document.visibilityState === "visible" && void numbers().then((x) => live && (setS(x), setBad(false)), () => live && setBad(true));
    load();
    const id = window.setInterval(load, 60000);
    document.addEventListener("visibilitychange", load);
    return () => {
      live = false;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", load);
    };
  }, [numbers]);
  const hour = new Date().getHours();
  const seen = s?.visits[on];
  const gap = s && s.before >= 10 ? Math.round(((s.total - s.before) / s.before) * 100) : null;
  /* personne n'a encore accepté la mesure : une seule phrase, pas cinq zones vides */
  const still = Boolean(s && !s.trips);
  const none = <p className="dk-none">{s ? "Rien encore. Ces chiffres arrivent quand un visiteur accepte la mesure." : bad ? "Pas de connexion." : "Un instant…"}</p>;
  const list = (l: Tally[] | undefined, name: (k: string) => string) => (l?.length ? <Seen><Lines list={l.slice(0, 5)} all={sum(l)} name={name} /></Seen> : none);
  return (
    <div className="dk">
      <header className="dk-top">
        <div>
          <h1>
            {hour >= 18 || hour < 5 ? "Bonsoir" : "Bonjour"} {OWNER_NAME}
          </h1>
          <p>
            {new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }).replace(/^./, (c) => c.toUpperCase())}
            {s && s.now > 0 && (
              <span className="sx-now">
                <i aria-hidden="true" />
                {s.now} personne{s.now > 1 ? "s" : ""} sur le site
              </span>
            )}
          </p>
        </div>
        <div className="dk-acts">
          <a className="btn btn-line" href="/" target="_blank" rel="noopener">
            Voir mon site
          </a>
          <button type="button" className="btn btn-line" onClick={add}>
            Ajouter un client
          </button>
          <button type="button" className="btn btn-line" onClick={quote}>
            Nouveau devis
          </button>
        </div>
      </header>
      {widgets}
      <div className="dk-main">
        <Part wide title="Visites, 4 semaines" more="Tous les chiffres" go={() => tab(3)}>
          {s && !s.total ? (
            <p className="dk-none">Aucune visite depuis 4 semaines. Partagez votre lien, ou contactez un commerce depuis la colonne de droite.</p>
          ) : s ? (
            <>
              <p className="dk-big" aria-live="polite">
                <b className="tnum">{seen ? seen.n : s.total}</b> visite{(seen ? seen.n : s.total) > 1 ? "s" : ""}
                {seen ? ` le ${short(seen.day)}` : gap !== null ? `, ${gap > 0 ? "+" : ""}${gap}\u00a0% par rapport aux 4 semaines d'avant` : ""}
              </p>
              <Area list={s.visits.map((v, i) => ({ name: short(v.day), n: v.n, was: s.before >= 10 ? s.past[i] : undefined }))} on={on} pick={setOn} label="Visites par jour" />
              <p className="sx-ends dk-ends" aria-hidden="true">
                {s.visits.filter((_, i) => i % 7 === 0).map((v) => (
                  <span key={v.day}>{short(v.day)}</span>
                ))}
                <span>Aujourd'hui</span>
              </p>
              {cheer}
            </>
          ) : (
            none
          )}
        </Part>
        {!still && <><Part title="D'où ils viennent">{list(s?.sources, nameOf)}</Part>
        <Part title="Pages où ils restent">{list(s?.stay, pageName)}</Part>
        <Part title="Leur appareil">{list(s?.devices, nameOf)}</Part></>}
        <Part wide title="Clients et demandes" more="Tout voir" go={() => tab(1)}>
          {people.length ? (
            <table className="dk-table">
              <thead>
                <tr>
                  <th scope="col">Nom</th>
                  <th scope="col">Veut</th>
                  <th scope="col">Où on en est</th>
                  <th scope="col">À faire</th>
                  <th scope="col">Dernier échange</th>
                </tr>
              </thead>
              <tbody>
                {people.slice(0, 8).map((p) => (
                  <tr key={p.id} onClick={() => open(p.id)}>
                    <th scope="row">
                      <button type="button" onClick={(e) => (e.stopPropagation(), open(p.id))}>
                        <Face src={p.face} name={p.name} className="pn-face" fresh={p.fresh > 0} />
                        {p.name}
                      </button>
                    </th>
                    <td>{p.want || "Projet en cours"}</td>
                    <td>{p.state}</td>
                    <td>{p.todo ? <mark>{p.todo}</mark> : "Rien d'urgent"}</td>
                    <td className="tnum">{when(p.at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="dk-none">Aucune demande ouverte. La prochaine arrive ici toute seule.</p>
          )}
        </Part>
        <div className={still ? "dk-part" : "dk-pair"} data-wide>
          <Part title="Argent, 12 mois" more="Argent" go={() => tab(2)}>
            <Columns list={cash.map((x) => ({ name: new Date(`${x.month}-15T12:00`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" }), n: x.total }))} show={euro} label="Argent encaissé par mois" />
            {quotes.length > 0 && (
              <ul className="dk-quotes">
                {quotes.slice(0, 3).map((q) => (
                  <li key={q.id}>
                    <span>{q.client || q.title}</span>
                    <b className="tnum">{euro(q.amount)}</b>
                    <small>Devis valable jusqu'au {short(q.until)}</small>
                  </li>
                ))}
              </ul>
            )}
          </Part>
          {!still && <Part title="Quand ils viennent">{s ? <Heat grid={s.grid} /> : none}</Part>}
        </div>
        <Part wide title={still ? "Ce que font vos visiteurs" : "Dernières visites"} more="Visite par visite" go={() => tab(3)}>
          {s?.trail.length ? (
            <table className="dk-table">
              <thead>
                <tr>
                  <th scope="col">Quand</th>
                  <th scope="col">Venue de</th>
                  <th scope="col">Ville, estimée</th>
                  <th scope="col">Appareil</th>
                  <th scope="col">Pages vues</th>
                  <th scope="col">Durée</th>
                </tr>
              </thead>
              <tbody>
                {s.trail.slice(0, 6).map((v, i) => (
                  <tr key={v.at + i}>
                    <th scope="row">{when(v.at)}</th>
                    <td>{nameOf(v.source)}</td>
                    <td>{v.place || "Inconnue"}</td>
                    <td>{nameOf(v.device)}</td>
                    <td>{[...new Set(v.steps.map((x) => pageName(x.page)))].slice(0, 3).join(", ")}</td>
                    <td className="tnum">{time(Math.round(v.ms / 1000))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            none
          )}
        </Part>
      </div>
      <aside className="dk-side" aria-label="À faire">
        <div className="hq">
        {next ? (
          <button type="button" className="hq-next" onClick={start}>
            <small>{next.name}</small>
            <b>{next.title}</b>
            <ArrowRight size={22} aria-hidden="true" />
          </button>
        ) : (
          <p>Aucun client ne vous attend.</p>
        )}
        {aside}
        </div>
        {foot}
      </aside>
    </div>
  );
}
