import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode, Ref } from "react";
import BriefView from "../brief/BriefView";
import type { Drive, ProjectFile } from "../brief/BriefView";
import type { Answers } from "../brief/model";
import { euro, fill, post } from "../lib/pay";
import type { Lang } from "../i18n";
import Ask from "../components/Ask";
import Bell from "../components/Bell";
import Client, { Rows, todoOf } from "../track/Client";
import type { Order } from "../track/Client";

/* vrai seulement hors du site en ligne */
declare const __PREVIEW__: boolean;

interface Lead {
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
  created_at: string;
  brief?: Answers | null;
  files?: ProjectFile[];
  drive?: Drive | null;
  ask?: string;
}

interface Data {
  orders: (Order & { refunded: number; care: boolean; flag: string | null; test: boolean })[];
  quotes: { id: string; lead: string | null; link: string; code: string; title: string; client: string; amount: number; until: string; state: string; test: boolean }[];
  leads: Lead[];
  withdrawals: { id: string; order_ref: string; name: string; email: string; done_at: string | null; created_at: string }[];
  site: { hold: boolean; away: string | null };
  mails: { n: number; dead: number; error: string | null };
  journal: { what: string; at: string }[];
  sessions: number;
  month: { total: number; n: number };
  setup: { stripe: string; webhook: boolean; pay: boolean; prod: boolean; opened: boolean; legal: boolean; mail: boolean; cron: boolean };
}

const LEADS: Record<string, string> = { new: "Nouvelle", study: "À étudier", quoting: "Devis en préparation", sent: "Devis envoyé", won: "Accepté", lost: "Refusé" };
const TABS = ["Aujourd'hui", "Clients", "Argent", "Réglages"];
const SORTS = ["En cours", "Demandes", "Terminés"];
const longDay = (s: string) => new Date(`${s}T12:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
const flat = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const LANG: Record<string, string> = { fr: "français", en: "anglais", es: "espagnol", de: "allemand", it: "italien", pt: "portugais", nl: "néerlandais" };
const STATUS: Record<string, string> = { pending: "En attente", processing: "À vérifier", paid: "Payée", failed: "Refusée", refunded: "Remboursée", open: "En cours", late: "Expiré", cancelled: "Annulé" };
const hours = (s: string) => (Date.now() - new Date(s).getTime()) / 36e5;
const day = (s: string) => new Date(s).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const reach = (c: string, code = "") => (c.includes("@") ? `mailto:${c}${code ? `?subject=${encodeURIComponent(code)}` : ""}` : `tel:${c.replace(/[^\d+]/g, "")}`);

function Block({ title, n, head, children }: { title: string; n?: number; head?: Ref<HTMLHeadingElement>; children: ReactNode }) {
  return (
    <section className="man-block">
      <h2 ref={head} tabIndex={head ? -1 : undefined}>
        {title}
        {n ? <mark>{n}</mark> : null}
      </h2>
      {children}
    </section>
  );
}

export default function Manage() {
  const [data, setData] = useState<Data | null>(null);
  const [state, setState] = useState<"load" | "login" | "closed" | "error" | "in" | "demo">("load");
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState("");
  const [tab, setTab] = useState(0);
  const [show, setShow] = useState("open");
  const [sort, setSort] = useState(0);
  const [adding, setAdding] = useState(false);
  const [find, setFind] = useState("");
  const [from, setFrom] = useState<Lead | null>(null);
  const [checks, setChecks] = useState<{ name: string; ok: boolean; says: string }[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [mark, setMark] = useState("");
  const [who, setWho] = useState<string | null>(null);
  const place = useRef(0);
  const visit = (id: string) => {
    place.current = window.scrollY;
    setWho(id);
  };
  const leave = () => {
    setWho(null);
    requestAnimationFrame(() => window.scrollTo({ top: place.current, behavior: "instant" }));
  };
  const top = useRef<HTMLHeadingElement>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin");
      if (r.status === 401) return setState("login");
      if (r.status === 503 || r.status === 404) return setState("closed");
      if (!r.ok) return setState("error");
      setData(await r.json());
      setState("in");
    } catch {
      setState("error");
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  /* la page reste à jour toute seule tant qu'elle est sous les yeux */
  useEffect(() => {
    if (state !== "in") return;
    const look = () => document.visibilityState === "visible" && load();
    const id = window.setInterval(look, who ? 20000 : 60000);
    document.addEventListener("visibilitychange", look);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", look);
    };
  }, [state, load, who]);

  const demo = state === "demo";
  const startDemo = async () => {
    if (!__PREVIEW__) return;
    const { demoLeads, ownTry } = await import("../brief/demo");
    const mine = await ownTry();
    const { demoOrders, demoQuotes } = await import("../track/panelDemo");
    setData({ orders: demoOrders(), quotes: demoQuotes(), site: { hold: false, away: null }, withdrawals: [], leads: [...(mine ? [mine] : []), ...demoLeads()], mails: { n: 0, dead: 0, error: null }, journal: [], sessions: 0, month: { total: 780, n: 3 }, setup: { stripe: "none", webhook: false, pay: false, prod: false, opened: false, legal: false, mail: false, cron: false } });
    setShow("all");
    setState("demo");
  };

  const act = async (body: Record<string, unknown>, ask?: string): Promise<boolean> => {
    if (ask && !window.confirm(ask)) return false;
    /* démonstration : tout reste en mémoire, rien ne part */
    if (demo) {
      if (!__PREVIEW__) return false;
      const { demoAct } = await import("../track/panelDemo");
      setMark(body.do === "lead.note" ? "Note gardée, le temps de la démonstration." : "");
      if (body.do === "lead.delete") setOpen(null);
      setData((d) => d && demoAct(d, body));
      return true;
    }
    setBusy(true);
    const r = await post("/api/admin", body).catch(() => ({ error: "réseau" }));
    setBusy(false);
    setError(!r.error ? "" : r.error === "need_link" ? "Ajoutez le lien de la version à montrer." : r.error === "link" ? "Ce lien ne semble pas valable." : r.error === "empty" ? "Écrivez un mot ou ajoutez un lien." : r.error === "amount" || r.error === "invalid" ? "Vérifiez les champs. Un montant va de 50 à 10 000 €." : r.error === "contact" ? "Vérifiez l'e-mail ou le téléphone." : r.error === "phone" ? "Ce numéro ne semble pas valable." : r.error === "email" ? "Ce devis n'a pas l'e-mail du client. Refaites-le avec son adresse : elle ouvre son suivi." : r.error === "busy" ? "Un paiement est en cours ou déjà fait. Réessayez dans 2 heures s'il a été abandonné." : "L'action n'a pas marché. Réessayez.");
    setMark(!r.error && body.do === "lead.note" ? "Note gardée." : "");
    if (!r.error && body.do === "lead.delete") setOpen(null);
    await load();
    return !r.error;
  };

  const login = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await post("/api/admin", { do: "login", password }).catch(() => ({ error: "réseau" }));
    setBusy(false);
    setPassword("");
    if (r.error) return setError(r.error === "slow_down" ? "Trop d'essais. Patientez 15 minutes." : r.error === "login" ? "Mot de passe incorrect." : "Connexion impossible pour l'instant.");
    setError("");
    load();
  };

  const quote = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    if (demo) {
      await act({ do: "quote", title: f.get("title"), clientName: f.get("clientName"), amount: String(f.get("amount")).replace(",", ".") });
      setLink(`${window.location.origin}/paiement?devis=EXEMPLE`);
      form.reset();
      return;
    }
    setBusy(true);
    const r = await post<{ link?: string }>("/api/admin", {
      do: "quote",
      title: f.get("title"),
      detail: f.get("detail"),
      clientName: f.get("clientName"),
      clientEmail: f.get("clientEmail"),
      amount: String(f.get("amount")).replace(",", "."),
      days: Number(f.get("days")),
      send: f.get("send") === "on",
      leadId: from?.id,
      lang: f.get("lang"),
    }).catch(() => ({ error: "réseau", link: undefined }));
    setBusy(false);
    if (!r.link) return setError("Devis non créé. Montant entre 50 et 10 000 €, e-mail valable, 90 jours au plus.");
    setError("");
    setLink(r.link);
    setFrom(null);
    form.reset();
    load();
  };

  const copy = async (what: string) => {
    try {
      await navigator.clipboard.writeText(what);
      setCopied(what);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setCopied("");
    }
  };

  const go = (n: number) => {
    setTab(n);
    setError("");
    window.scrollTo({ top: 0 });
  };

  const prepare = (l: Lead) => {
    setFrom(l);
    setLink("");
    go(2);
    requestAnimationFrame(() => top.current?.focus());
  };

  const check = async () => {
    setBusy(true);
    const r = await post<{ checks?: typeof checks }>("/api/admin", { do: "check" }).catch(() => ({ error: "réseau", checks: undefined }));
    setBusy(false);
    setError(r.checks ? "" : "Le test n'a pas pu partir. Réessayez dans quelques minutes.");
    setChecks(r.checks ?? null);
  };

  const save = async (what: "leads" | "orders") => {
    setBusy(true);
    const r = await post<{ file?: string }>("/api/admin", { do: "export", what }).catch(() => ({ error: "réseau", file: undefined }));
    setBusy(false);
    if (!r.file) return setError("Le fichier n'a pas pu être préparé.");
    const url = URL.createObjectURL(new Blob([r.file], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${what === "leads" ? "demandes" : "commandes"}-${new Date().toLocaleDateString("sv-SE")}.csv`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  const alert = error && (
    <p role="alert" className="pay-err">
      {error}
    </p>
  );

  if ((state !== "in" && !demo) || !data)
    return (
      <main className="tone-base man">
      <div className="wrap">
        <h1 className="display sec-title">Gestion</h1>
        {state === "closed" && <p className="sub-lead">Pas encore activée. Il faut une base de données et un mot de passe d'au moins 14 caractères dans Vercel.</p>}
        {state === "closed" && __PREVIEW__ && (
          <button type="button" className="btn btn-acid" onClick={startDemo}>
            Essayer avec des exemples
          </button>
        )}
        {state === "error" && <p className="sub-lead">La gestion ne répond pas. Rechargez la page dans un instant.</p>}
        {state === "login" && (
          <form onSubmit={login} className="pay-narrow">
            <div className="pay-fields pay-fields-one">
              <label>
                Mot de passe
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
              </label>
            </div>
            {alert}
            <button type="submit" className="btn btn-acid pay-btn" disabled={busy}>
              Entrer
            </button>
          </form>
        )}
      </div>
    </main>
    );

  const tools = (l: Lead) => (
    <>
      <label className="man-state">
        État
        <select value={l.status} onChange={(e) => act({ do: "lead", id: l.id, status: e.target.value })}>
          {Object.entries(LEADS).map(([k, x]) => (
            <option key={k} value={k}>
              {x}
            </option>
          ))}
        </select>
      </label>
      <button type="button" onClick={() => (setOpen(null), prepare(l))}>
        Préparer un devis
      </button>
      <button type="button" onClick={() => act({ do: "lead.delete", id: l.id }, `Supprimer définitivement la demande de ${l.name} ?`)}>
        Supprimer
      </button>
      <details open={l.note ? true : undefined}>
        <summary>Note privée</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            act({ do: "lead.note", id: l.id, note: new FormData(e.currentTarget).get("note") });
          }}
        >
          <textarea name="note" rows={2} maxLength={2000} defaultValue={l.note} aria-label={`Note sur ${l.name}`} />
          <button type="submit" disabled={busy}>
            Garder la note
          </button>
          <span role="status">{mark}</span>
        </form>
      </details>
    </>
  );
  const files = (l: Lead) => {
    const said = typeof l.brief?.drive === "string" ? { url: l.brief.drive, assets: (l.brief.assets as string[] | undefined) ?? [] } : null;
    return <Ask name={l.name} contact={l.contact} lang={l.lang as Lang} link={l.ask ?? `${window.location.origin}/fichiers`} drive={l.drive ?? said} demo={demo} />;
  };
  const demoTag = demo && <p className="proj-tag">Démonstration : des exemples inventés, aucun vrai client. Rien n'est enregistré.</p>;
  const project = data.leads.find((l) => l.id === open);
  if (project?.brief)
    return (
      <main className="tone-base man" aria-busy={busy}>
        <div className="wrap">
          {alert}
          <BriefView
            key={project.id}
            p={{ ...project, brief: project.brief, files: project.files ?? [] }}
            onClose={() => setOpen(null)}
            tag={demo ? (project.id === "demo-moi" ? "Démonstration : votre essai sur cet appareil. Il n'a pas été envoyé." : "Démonstration : projet inventé.") : undefined}
            give={files(project)}
            tools={
              <>
                <p>
                  {project.contact && (demo ? project.contact : <a href={reach(project.contact, project.code)}>{project.contact}</a>)}, {project.code}, {day(project.created_at)}
                </p>
                {tools(project)}
              </>
            }
          />
        </div>
      </main>
    );

  const s = data.setup;
  const one = data.orders.find((o) => o.id === who && o.stage);
  if (one)
    return (
      <main className="tone-base man" aria-busy={busy}>
        <div className="wrap">
          {alert}
          <Client key={one.id} o={one} act={act} busy={busy} demo={demo} mail={s.mail} close={leave} project={data.leads.some((l) => l.id === one.lead && l.brief) ? () => setOpen(one.lead) : undefined} />
        </div>
      </main>
    );
  const setup: [boolean, string][] = [
    [s.stripe !== "none", s.stripe === "live" ? "Stripe, clé réelle" : s.stripe === "test" ? "Stripe, clé de test" : "Clé Stripe"],
    [s.webhook, "Suivi automatique des paiements"],
    [s.mail, "E-mails aux clients (facultatif)"],
    [s.cron, "Vérification quotidienne"],
    [s.legal, "Textes juridiques validés"],
    [s.pay, s.pay ? (s.prod ? "Paiement ouvert, argent réel" : "Paiement ouvert en test") : "Paiement ouvert"],
  ];

  const toRefund = data.withdrawals.filter((w) => !w.done_at);
  const clients = data.orders.filter((o) => o.stage && (o.status === "paid" || o.status === "refunded"));
  const ended = (o: Order) => o.archived || o.stage === "online" || o.status === "refunded";
  const todos = clients.filter(todoOf);
  const flagged = data.orders.filter((o) => o.flag || o.status === "processing").length + toRefund.length;
  const waiting = data.leads.filter((l) => l.status === "new" || l.status === "study");
  const owed = data.quotes.filter((d) => d.state === "open");
  const jobs = todos.length + waiting.length + flagged;
  const q = flat(find.trim());
  const seen = clients.filter((o) => (q ? flat([o.name, o.email, o.phone, o.ref, o.note, o.label].join(" ")).includes(q) : sort === 0 ? !ended(o) : sort === 2 && ended(o)));
  const leads = data.leads.filter((l) => (q ? flat([l.name, l.contact, l.code, l.trade, l.message, l.note, l.brief?.name ?? ""].join(" ")).includes(q) : show === "all" || (show === "open" ? !["won", "lost"].includes(l.status) : l.status === show)));

  return (
    <main className="tone-base man" aria-busy={busy}>
      <div className="wrap">
        <header className="man-top">
          <h1 className="display sec-title">Gestion</h1>
          <button type="button" className="ask-back" onClick={() => (demo ? (setData(null), setState("closed")) : act({ do: "logout" }))}>
            {demo ? "Quitter la démonstration" : "Se déconnecter"}
          </button>
        </header>
        {demoTag}
        {!s.prod && !demo && <p className="pay-test">Version d'essai : rien n'est réellement débité.</p>}
        <nav className="sort man-tabs" aria-label="Rubriques">
          {TABS.map((x, n) => (
            <button key={x} type="button" aria-pressed={tab === n} onClick={() => go(n)}>
              {x}
              {n === 0 && jobs > 0 && <mark>{jobs}</mark>}
              {n === 2 && flagged > 0 && <mark>{flagged}</mark>}
            </button>
          ))}
        </nav>
        {alert}

        {tab === 0 && (
          <>
            <Block title={jobs ? "À faire" : "Tout est à jour"} n={jobs}>
              {!demo && <Bell />}
              {demo && (
                <p>
                  Ouvrez un client, écrivez-lui, faites avancer son site. Puis ouvrez <a href="/suivi">ce que voit « Client exemple »</a>.
                </p>
              )}
              {jobs === 0 && <p>Personne n'attend de réponse.</p>}
              <Rows list={todos} open={visit} />
              <ul className="man-rows">
                {waiting.map((l) => (
                  <li key={l.id}>
                    <button type="button" onClick={() => (l.brief ? setOpen(l.id) : (setFind(l.code), setSort(1), go(1)))}>
                      <b>{l.name}</b>
                      <mark>{hours(l.created_at) > 48 ? "Demande en retard : à répondre" : "Demande à étudier"}</mark>
                      <span>
                        {l.trade && `${l.trade}, `}
                        {day(l.created_at)}
                      </span>
                    </button>
                  </li>
                ))}
                {flagged > 0 && (
                  <li>
                    <button type="button" onClick={() => go(2)}>
                      <b>Argent</b>
                      <mark>{toRefund.length ? "Rétractation à traiter" : "Paiement à vérifier"}</mark>
                    </button>
                  </li>
                )}
              </ul>
            </Block>
            <Block title="En bref">
              <dl className="pn-sum">
                {[
                  ["Clients en cours", clients.filter((o) => !ended(o)).length],
                  ["Demandes ouvertes", data.leads.filter((l) => !["won", "lost"].includes(l.status)).length],
                  [s.prod ? "Encaissé ce mois" : "Encaissé ce mois, en essai", euro(data.month.total)],
                  ["Devis en attente", euro(owed.reduce((n, d) => n + d.amount, 0))],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd className="tnum">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="pn-go">
                <button type="button" className="btn btn-acid" onClick={() => (setSort(1), setAdding(true), setFind(""), go(1))}>
                  Ajouter un client
                </button>
                <button type="button" className="btn btn-line" onClick={() => (setFrom(null), go(2), requestAnimationFrame(() => top.current?.focus()))}>
                  Faire un devis
                </button>
              </div>
            </Block>
          </>
        )}
        {tab === 1 && (
          <Block title="Clients">
            <input type="search" className="man-find" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Chercher un nom, un numéro, un métier" aria-label="Chercher un client ou une demande" />
            {!q && (
              <div className="sort man-states">
                {SORTS.map((x, n) => (
                  <button key={x} type="button" aria-pressed={sort === n} onClick={() => setSort(n)}>
                    {x} <span className="tnum">{n === 1 ? data.leads.length : clients.filter((o) => ended(o) === (n === 2)).length}</span>
                  </button>
                ))}
              </div>
            )}
            {(q || sort !== 1) && (
              <>
                <Rows list={seen} open={visit} />
                {seen.length + (q ? leads.length : 0) === 0 && <p>{q ? "Rien ne correspond." : sort === 0 ? "Aucun client en cours. Une commande payée arrive ici toute seule." : "Aucun projet terminé."}</p>}
              </>
            )}
            {(q || sort === 1) && (
              <>
            {!q && (
              <>
                <details className="pn-add" open={adding} onToggle={(e) => setAdding(e.currentTarget.open)}>
                  <summary className="btn btn-line">Ajouter un client</summary>
                  <form
                    className="pay-fields man-form"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      if (await act({ do: "lead.new", ...Object.fromEntries(new FormData(form)) })) {
                        form.reset();
                        setAdding(false);
                        setShow("open");
                      }
                    }}
                  >
                    <label>
                      Nom
                      <input name="name" required minLength={2} maxLength={80} autoComplete="off" />
                    </label>
                    <label>
                      Téléphone ou e-mail
                      <input name="contact" required maxLength={160} autoComplete="off" />
                    </label>
                    <label>
                      Métier
                      <input name="trade" maxLength={120} autoComplete="off" />
                    </label>
                    <label className="man-wide">
                      Ce que cette personne veut
                      <textarea name="message" rows={3} maxLength={2000} />
                    </label>
                    <button type="submit" className="btn btn-acid man-wide" disabled={busy}>
                      Ajouter
                    </button>
                  </form>
                </details>
                <label className="man-state">
                  Afficher
                  <select value={show} onChange={(e) => setShow(e.target.value)}>
                    {["open", ...Object.keys(LEADS), "all"].map((k) => (
                      <option key={k} value={k}>
                        {k === "open" ? "Demandes ouvertes" : (LEADS[k] ?? "Toutes")} ({k === "all" ? data.leads.length : data.leads.filter((l) => (k === "open" ? !["won", "lost"].includes(l.status) : l.status === k)).length})
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
            {leads.length === 0 && !q && <p>Aucune demande ici.</p>}
            <ul>
              {leads.map((l) => (
                <li key={l.id}>
                  <b>
                    {l.name}
                    {l.trade && `, ${l.trade}`}
                    {l.brief && <mark>Projet en images</mark>}
                    {(l.drive || l.brief?.drive) && <mark>Fichiers reçus</mark>}
                  </b>
                  <p>
                    {demo ? l.contact : <a href={reach(l.contact, l.code)}>{l.contact}</a>}
                  </p>
                  <p>
                    {l.code}, {day(l.created_at)}
                    {l.lang !== "fr" && `, en ${LANG[l.lang] ?? l.lang}`}
                  </p>
                  {l.status === "new" && hours(l.created_at) > 24 && <p className="pay-err">{hours(l.created_at) > 48 ? "Plus de 48 h : la réponse promise est en retard." : "Plus de 24 h : à répondre aujourd'hui."}</p>}
                  <dl>
                    {[
                      ["Besoins", l.goals],
                      ["Pour quand", l.deadline],
                      ["Formule", l.offer],
                      ["Site actuel", l.site],
                      ["Hébergement", l.care ? "oui" : ""],
                    ].map(([k, v]) =>
                      v ? (
                        <div key={k}>
                          <dt>{k}</dt>
                          <dd>{v}</dd>
                        </div>
                      ) : null
                    )}
                  </dl>
                  {l.message && !l.brief && <p className="man-words">{l.message}</p>}
                  {l.brief && (
                    <button type="button" className="btn btn-acid man-open" onClick={() => setOpen(l.id)}>
                      Voir le projet
                    </button>
                  )}
                  {!l.brief && (
                    <details className="man-files">
                      <summary>Fichiers du client{l.drive ? ", dossier reçu" : ""}</summary>
                      {files(l)}
                    </details>
                  )}
                  {tools(l)}
                </li>
              ))}
            </ul>
            {data.leads.length > 0 && !demo && (
              <button type="button" className="btn btn-line btn-sm" disabled={busy} onClick={() => save("leads")}>
                Télécharger pour Excel
              </button>
            )}
              </>
            )}
          </Block>
        )}

        {tab === 2 && (
          <>
            <Block title="Nouveau devis à payer" head={top}>
              {from && (
                <p>
                  Pour la demande {from.code} de {from.name}.{" "}
                  <button type="button" className="man-inline" onClick={() => setFrom(null)}>
                    Détacher
                  </button>
                </p>
              )}
              <form key={from?.id ?? "vide"} onSubmit={quote} className="pay-fields man-form">
                <label>
                  Objet
                  <input name="title" required minLength={3} maxLength={120} placeholder="Site du restaurant, acompte" defaultValue={from ? `Site internet${from.trade ? `, ${from.trade}` : ""}, acompte` : ""} />
                </label>
                <label>
                  Montant à payer (€)
                  <input name="amount" required inputMode="decimal" placeholder="240" />
                </label>
                <label>
                  Valable (jours)
                  <input name="days" required type="number" min={1} max={90} defaultValue={30} />
                </label>
                <label>
                  Nom du client
                  <input name="clientName" maxLength={80} autoComplete="off" defaultValue={from?.name} />
                </label>
                <label>
                  E-mail du client
                  <input name="clientEmail" type="email" maxLength={160} autoComplete="off" defaultValue={from?.contact.includes("@") ? from.contact : ""} />
                </label>
                <label>
                  Langue du client
                  <select name="lang" defaultValue={from?.lang ?? "fr"}>
                    {Object.entries(LANG).map(([k, x]) => (
                      <option key={k} value={k}>
                        {x}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="man-wide">
                  Ce qui est compris
                  <textarea name="detail" rows={3} maxLength={1500} />
                </label>
                <label className="pay-terms man-wide">
                  <input type="checkbox" name="send" disabled={!s.mail} />
                  <span>{s.mail ? "Envoyer le devis au client par e-mail" : "Envoi au client possible dès que les e-mails sont branchés"}</span>
                </label>
                <button type="submit" className="btn btn-acid man-wide" disabled={busy}>
                  Créer le devis
                </button>
              </form>
              {link && (
                <p className="pay-quote" role="status">
                  <b>Lien à envoyer au client</b>
                  <span className="man-link">{link}</span>
                  <button type="button" className="btn btn-line btn-sm" onClick={() => copy(link)}>
                    {copied === link ? "Copié" : "Copier le lien"}
                  </button>
                </p>
              )}
            </Block>
            <Block title="Devis envoyés">
              {data.quotes.length === 0 && <p>Aucun devis.</p>}
              <ul>
                {data.quotes.map((d) => (
                  <li key={d.id} data-done={d.state !== "open" || undefined}>
                    <b>
                      {euro(d.amount)}, {d.title}
                    </b>
                    <p>
                      {d.code}, {d.client || "client non précisé"}, {STATUS[d.state]}
                      {d.state === "open" && ` jusqu'au ${new Date(`${d.until}T12:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}`}
                      {d.test && ", test"}
                    </p>
                    {d.state === "open" && (
                      <>
                        <button type="button" onClick={() => copy(d.link)}>
                          {copied === d.link ? "Copié" : "Copier le lien"}
                        </button>
                        <button type="button" onClick={async () => (await act({ do: "quote.paid", id: d.id }, `Vous avez bien reçu ${euro(d.amount)} pour ${d.code}, hors du site ? La commande et le suivi du client s'ouvrent.`)) && (setSort(0), setFind(""), go(1))}>
                          Déjà payé autrement
                        </button>
                        <button type="button" onClick={() => act({ do: "quote.cancel", id: d.id }, `Annuler le devis ${d.code} ? Il ne pourra plus être payé.`)}>
                          Annuler
                        </button>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </Block>
            {toRefund.length > 0 && (
              <Block title="Rétractations à traiter" n={toRefund.length}>
                <ul>
                  {toRefund.map((w) => (
                    <li key={w.id}>
                      <b>{w.order_ref}</b>
                      <p>
                        {w.name}, <a href={`mailto:${w.email}`}>{w.email}</a>, reçue le {day(w.created_at)}
                      </p>
                      <button type="button" onClick={() => act({ do: "withdraw.done", id: w.id })}>
                        Marquer comme traitée
                      </button>
                    </li>
                  ))}
                </ul>
              </Block>
            )}
            <Block title="Paiements">
              <p>
                Ce mois-ci : <strong className="tnum">{euro(data.month.total)}</strong> encaissés{s.prod ? "" : " en essai"}, {data.month.n} commande{data.month.n > 1 ? "s" : ""}.
              </p>
              {data.orders.length === 0 && <p>Aucune commande.</p>}
              <ul>
                {data.orders.map((o) => (
                  <li key={o.id} data-done={["failed", "refunded"].includes(o.status) || undefined}>
                    <b>
                      {euro(o.amount)}, {STATUS[o.status]}
                    </b>
                    <p>
                      {o.ref}, {o.label}, {day(o.at)}
                      {o.test && ", test"}
                    </p>
                    {o.flag && <p className="pay-err">À vérifier : {o.flag}</p>}
                    {o.refunded > 0 && <p>{fill("Remboursé : {x}", euro(o.refunded))}</p>}
                    {o.email && (
                      <p>
                        {o.name}, <a href={`mailto:${o.email}`}>{o.email}</a> {o.phone && <a href={`tel:${o.phone}`}>{o.phone}</a>}
                        {o.care && ", veut l'hébergement et le domaine"}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
              <p className="pay-small">Pour rembourser, ouvrez Stripe. La commande se met à jour ici toute seule.</p>
              {data.orders.length > 0 && !demo && (
                <button type="button" className="btn btn-line btn-sm" disabled={busy} onClick={() => save("orders")}>
                  Télécharger pour Excel
                </button>
              )}
            </Block>
          </>
        )}

        {tab === 3 && (
          <>
            <Block title="Mon site">
              <button type="button" role="switch" aria-checked={!data.site.hold} className="pn-switch" disabled={busy} onClick={() => act({ do: "site", hold: !data.site.hold })}>
                <span>
                  Commandes en ligne
                  <small>{data.site.hold ? "Suspendues. Les devis déjà envoyés restent payables." : s.pay || demo ? "Ouvertes : un client peut commander tout seul." : "Elles s'ouvriront dès que le paiement sera branché."}</small>
                </span>
                <i aria-hidden="true" />
              </button>
              <form
                key={data.site.away ?? "la"}
                className="pay-fields pay-fields-one man-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  act({ do: "site", away: new FormData(e.currentTarget).get("away") });
                }}
              >
                <label>
                  {data.site.away ? `Absent jusqu'au ${longDay(data.site.away)} : l'assistant prévient vos clients` : "Vous partez ? Date de retour"}
                  <input name="away" type="date" required min={new Date(Date.now() + 864e5).toLocaleDateString("sv-SE")} defaultValue={data.site.away ?? ""} />
                </label>
                <div className="pn-go">
                  <button type="submit" className="btn btn-line" disabled={busy}>
                    Prévenir mes clients
                  </button>
                  {data.site.away && (
                    <button type="button" className="btn btn-line" disabled={busy} onClick={() => act({ do: "site", away: null })}>
                      Je suis de retour
                    </button>
                  )}
                </div>
              </form>
            </Block>
            {!demo && (
              <>
            <Block title="Services">
              <p>Le test contacte vraiment Stripe et Resend, et vous envoie un e-mail. Rien n'est débité.</p>
              <button type="button" className="btn btn-acid" disabled={busy} onClick={check}>
                Tester les services
              </button>
              <ul role={checks ? "status" : undefined}>
                {(checks ?? setup.map(([ok, name]) => ({ ok, name, says: "" }))).map((x) => (
                  <li key={x.name}>
                    <b>
                      {x.name} : {x.ok ? "prêt" : "à faire"}
                    </b>
                    {x.says && <p>{x.says}</p>}
                  </li>
                ))}
              </ul>
              {s.mail && data.mails.n > 0 && (
                <p className="pay-err">
                  {data.mails.n} e-mail(s) en attente{data.mails.dead > 0 && `, dont ${data.mails.dead} abandonné(s) après 12 essais`}
                  {data.mails.error && ` (${data.mails.error})`}.
                </p>
              )}
            </Block>
            <Block title="Notifications">
              <Bell full />
            </Block>
            <Block title="Sécurité">
              <p>
                {data.sessions} appareil{data.sessions > 1 ? "s" : ""} connecté{data.sessions > 1 ? "s" : ""}. Chaque connexion se ferme seule après 12 h.
              </p>
              <button type="button" className="btn btn-line btn-sm" onClick={() => act({ do: "logout.all" }, "Déconnecter tous les appareils, celui-ci compris ?")}>
                Tout déconnecter
              </button>
            </Block>
            <Block title="Dernières actions">
              <ul className="man-log">
                {data.journal.map((x) => (
                  <li key={x.at + x.what}>
                    {x.what} <span>{day(x.at)}</span>
                  </li>
                ))}
              </ul>
            </Block>
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}
