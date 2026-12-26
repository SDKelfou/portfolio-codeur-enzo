import { useCallback, useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { euro, fill, post } from "../lib/pay";

interface Data {
  orders: { id: string; ref: string; label: string; amount: number; refunded: number; status: string; care: boolean; name: string | null; email: string | null; phone: string | null; flag: string | null; test: boolean; at: string }[];
  quotes: { id: string; code: string; title: string; client: string; amount: number; until: string; state: string; test: boolean }[];
  leads: { id: string; name: string; contact: string; trade: string; goals: string; offer: string; care: boolean; message: string; lang: string; status: string; created_at: string }[];
  withdrawals: { id: string; order_ref: string; name: string; email: string; done_at: string | null; created_at: string }[];
  mailsWaiting: number;
  setup: { stripe: string; webhook: boolean; pay: boolean; prod: boolean; opened: boolean; legal: boolean; mail: boolean; cron: boolean };
}

const STATUS: Record<string, string> = { pending: "En attente", processing: "À vérifier", paid: "Payée", failed: "Refusée", refunded: "Remboursée", open: "En cours", late: "Expiré", cancelled: "Annulé" };
const day = (s: string) => new Date(s).toLocaleDateString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const reach = (c: string) => (c.includes("@") ? `mailto:${c}` : `tel:${c.replace(/[^\d+]/g, "")}`);

function Block({ title, n, children }: { title: string; n?: number; children: ReactNode }) {
  return (
    <section className="man-block">
      <h2>
        {title}
        {n ? <mark>{n}</mark> : null}
      </h2>
      {children}
    </section>
  );
}

export default function Manage() {
  const [data, setData] = useState<Data | null>(null);
  const [state, setState] = useState<"load" | "login" | "closed" | "error" | "in">("load");
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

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

  const act = async (body: Record<string, unknown>, ask?: string) => {
    if (ask && !window.confirm(ask)) return;
    setBusy(true);
    const r = await post("/api/admin", body).catch(() => ({ error: "réseau" }));
    setBusy(false);
    setError(r.error ? "L'action n'a pas marché. Réessayez." : "");
    await load();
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
    }).catch(() => ({ error: "réseau", link: undefined }));
    setBusy(false);
    if (!r.link) return setError("Devis non créé. Montant entre 50 et 10 000 €, e-mail valable, 90 jours au plus.");
    setError("");
    setLink(r.link);
    form.reset();
    load();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const alert = error && (
    <p role="alert" className="pay-err">
      {error}
    </p>
  );

  if (state !== "in" || !data)
    return (
      <main className="tone-base man">
      <div className="wrap">
        <h1 className="display sec-title">Gestion</h1>
        {state === "closed" && <p className="sub-lead">Pas encore activée. Il faut une base de données et un mot de passe d'au moins 14 caractères dans Vercel.</p>}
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

  const s = data.setup;
  const checks: [boolean, string][] = [
    [s.stripe !== "none", s.stripe === "live" ? "Stripe, clé réelle" : s.stripe === "test" ? "Stripe, clé de test" : "Clé Stripe"],
    [s.webhook, "Suivi automatique des paiements"],
    [s.mail, "Envoi des e-mails"],
    [s.cron, "Vérification quotidienne"],
    [s.legal, "Textes juridiques validés"],
    [s.pay, s.pay ? (s.prod ? "Paiement ouvert, argent réel" : "Paiement ouvert en test") : "Paiement ouvert"],
  ];

  return (
    <main className="tone-base man" aria-busy={busy}>
      <div className="wrap">
      <header className="man-top">
        <h1 className="display sec-title">Gestion</h1>
        <button type="button" className="ask-back" onClick={() => act({ do: "logout" })}>
          Se déconnecter
        </button>
      </header>
      {!s.prod && <p className="pay-test">Version d'essai : rien n'est réellement débité.</p>}
      {alert}
      {data.mailsWaiting > 0 && <p className="pay-small">{data.mailsWaiting} e-mail(s) en attente d'envoi.</p>}

      {data.withdrawals.some((w) => !w.done_at) && (
        <Block title="Rétractations à traiter" n={data.withdrawals.filter((w) => !w.done_at).length}>
          <ul>
            {data.withdrawals
              .filter((w) => !w.done_at)
              .map((w) => (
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

      <Block title="Demandes de devis" n={data.leads.filter((l) => l.status === "new").length}>
        {data.leads.length === 0 && <p>Aucune demande pour l'instant.</p>}
        <ul>
          {data.leads.map((l) => (
            <li key={l.id} data-done={l.status !== "new" || undefined}>
              <b>
                {l.name}
                {l.trade && `, ${l.trade}`}
              </b>
              <p>
                <a href={reach(l.contact)}>{l.contact}</a>, {day(l.created_at)}
              </p>
              <p>{[l.goals, l.offer, l.care && "hébergement et domaine"].filter(Boolean).join(" / ")}</p>
              {l.message && <p className="man-words">{l.message}</p>}
              <button type="button" onClick={() => act({ do: "lead", id: l.id, status: l.status === "new" ? "answered" : "new" })}>
                {l.status === "new" ? "J'ai répondu" : "Remettre à traiter"}
              </button>
              <button type="button" onClick={() => act({ do: "lead.delete", id: l.id }, `Supprimer définitivement la demande de ${l.name} ?`)}>
                Supprimer
              </button>
            </li>
          ))}
        </ul>
      </Block>

      <Block title="Nouveau devis à payer">
        <form onSubmit={quote} className="pay-fields man-form">
          <label>
            Objet
            <input name="title" required minLength={3} maxLength={120} placeholder="Site du restaurant, acompte" />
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
            <input name="clientName" maxLength={80} autoComplete="off" />
          </label>
          <label>
            E-mail du client
            <input name="clientEmail" type="email" maxLength={160} autoComplete="off" />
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
            <button type="button" className="btn btn-line btn-sm" onClick={copy}>
              {copied ? "Copié" : "Copier le lien"}
            </button>
          </p>
        )}
      </Block>

      <Block title="Devis">
        {data.quotes.length === 0 && <p>Aucun devis.</p>}
        <ul>
          {data.quotes.map((d) => (
            <li key={d.id} data-done={d.state !== "open" || undefined}>
              <b>
                {euro(d.amount)}, {d.title}
              </b>
              <p>
                {d.code}, {d.client || "client non précisé"}, {STATUS[d.state]}
                {d.test && ", test"}
              </p>
              {d.state === "open" && (
                <button type="button" onClick={() => act({ do: "quote.cancel", id: d.id }, `Annuler le devis ${d.code} ? Il ne pourra plus être payé.`)}>
                  Annuler
                </button>
              )}
            </li>
          ))}
        </ul>
      </Block>

      <Block title="Commandes">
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
      </Block>

      <Block title="Réglages">
        <ul>
          {checks.map(([ok, x]) => (
            <li key={x}>
              <b>{ok ? "Prêt" : "À faire"}</b>
              <p>{x}</p>
            </li>
          ))}
        </ul>
      </Block>
    </div>
    </main>
  );
}
