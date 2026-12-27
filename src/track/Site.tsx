import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, Sparkles } from "@getpapillon/papicons";
import { BASE, NOTE_MAX, depositFor, phrases, rate, roomFor, unrate } from "../../server/live.js";
import { sitePrompt } from "../../server/brief/prompts.js";
import { loadDict } from "../i18n";
import type { Content } from "../i18n";
import { openClaude } from "../lib/claude";
import { euro } from "../lib/pay";
import { Copy } from "./Studio";

type Act = (x: Record<string, unknown>, ask?: string) => Promise<boolean>;
const NAMES = ["Essentiel", "Direction artistique", "Boutique en ligne", "Application", "Hébergement, par mois"];
const PLACES: Record<string, string> = { nav: "Menu", home: "Accueil", hero: "Accueil, tout en haut", simple: "Accueil, comment ça marche", tryit: "Accueil, l'essai", work: "Projets", method: "Méthode", offers: "Tarifs", care: "Hébergement", about: "Présentation", faq: "Questions", contact: "Contact", form: "Demande", endCta: "Fin des pages", footer: "Bas des pages", formula: "Pages des formules", notFound: "Page introuvable" };
const flat = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\u00a0/g, " ").toLowerCase();

/* Ce qui change le site sans toucher au code : prix, annonce, phrases. Le reste se demande à Claude. */
export default function Site({ content, act, busy, demo, prod }: { content: Content | null; act: Act; busy: boolean; demo: boolean; prod: boolean }) {
  const prices = content?.prices ?? BASE;
  const [draft, setDraft] = useState(prices.map(String));
  const [find, setFind] = useState("");
  const [at, setAt] = useState("");
  const [next, setNext] = useState("");
  const [all, setAll] = useState<[string, string][]>([]);
  const [bad, setBad] = useState("");
  const [want, setWant] = useState("");
  useEffect(() => {
    loadDict("fr").then((d) => setAll(phrases(d)));
  }, []);
  const key = prices.join();
  useEffect(() => setDraft(key.split(",")), [key]);

  const texts = content?.texts ?? {};
  const shown = (p: string, was: string) => rate(texts[p]?.[0] === was ? texts[p][1] : was, prices);
  const q = flat(find.trim());
  const hits = q.length > 2 ? all.filter(([p, s]) => flat(shown(p, s)).includes(q)) : [];
  const mine = all.filter(([p, s]) => texts[p]?.[0] === s);
  const was = all.find(([p]) => p === at)?.[1] ?? "";
  const place = (p: string) => PLACES[p.split(".")[0]] ?? "Site";

  const savePrices = (e: FormEvent) => {
    e.preventDefault();
    const to = draft.map(Number);
    if (to.some((n) => !Number.isInteger(n) || n < 1)) return setBad("Écrivez des prix entiers, sans virgule.");
    if (!(to[0] <= to[1])) return setBad("La Direction artistique doit coûter au moins autant que l'Essentiel.");
    setBad("");
    const diff = to.flatMap((n, i) => (n === prices[i] ? [] : [`${NAMES[i]} : ${euro(prices[i])} → ${euro(n)}`]));
    if (diff.length) act({ do: "content", prices: to }, `${diff.join("\n")}\n\nChanger ces prix partout sur le site ? Vos devis déjà créés ne bougent pas.`);
  };
  const saveText = async (e: FormEvent) => {
    e.preventDefault();
    const text = unrate(next.trim(), content?.prices ?? null);
    const hole = (s: string) => (s.match(/\{\w+\}|\n/g) ?? []).sort().join();
    if (hole(text) !== hole(was)) return setBad("Gardez les mots entre accolades, comme {x} : le site les remplace tout seul.");
    setBad("");
    if (await act({ do: "content", at, was, text })) setAt("");
  };

  return (
    <>
      {!demo && !prod && <p>Ces changements se voient sur ce brouillon, pas sur votre vrai site.</p>}
      <section className="man-block">
        <h2>Prix du site</h2>
        <form method="post" className="gs-prices" onSubmit={savePrices}>
          {NAMES.map((n, i) => (
            <label key={n}>
              <span>
                {n}
                {i < 2 && Number(draft[i]) > 0 && <small>acompte {euro(depositFor(Number(draft[i])))}</small>}
              </span>
              <span className="gs-euro">
                <input inputMode="numeric" pattern="[0-9]*" required maxLength={6} value={draft[i]} onChange={(e) => setDraft(draft.map((x, k) => (k === i ? e.target.value.replace(/\D/g, "") : x)))} />€
              </span>
            </label>
          ))}
          <div className="pn-go">
            <button type="submit" className="btn btn-acid" disabled={busy || draft.join() === key}>
              Changer les prix
            </button>
            {content?.prices && (
              <button type="button" className="btn btn-line" disabled={busy} onClick={() => act({ do: "content", prices: null }, "Remettre les prix d'origine ?")}>
                Prix d'origine
              </button>
            )}
          </div>
          <p>Changés partout, dans les 7 langues. Google mettra quelques jours à le voir.</p>
        </form>
      </section>

      <section className="man-block">
        <h2>Annonce</h2>
        <form method="post"
          key={content?.note?.text ?? ""}
          className="pay-fields pay-fields-one man-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            act({ do: "content", note: { text: f.get("text"), until: f.get("until") || null } });
          }}
        >
          <label>
            Une ligne en haut du site
            <input name="text" required maxLength={NOTE_MAX} placeholder="Deux places libres en février" defaultValue={content?.note?.text ?? ""} />
          </label>
          <label>
            Jusqu'au, si vous voulez
            <input name="until" type="date" min={new Date().toLocaleDateString("sv-SE")} defaultValue={content?.note?.until ?? ""} />
          </label>
          <div className="pn-go">
            <button type="submit" className="btn btn-line" disabled={busy}>
              Afficher
            </button>
            {content?.note && (
              <button type="button" className="btn btn-line" disabled={busy} onClick={() => act({ do: "content", note: null })}>
                Retirer
              </button>
            )}
          </div>
          <p>Sur les pages en français. N'écrivez que du vrai : une fausse promotion est interdite.</p>
        </form>
      </section>

      <section className="man-block">
        <h2>Changer une phrase</h2>
        {at ? (
          <form method="post" className="pay-fields pay-fields-one man-form" onSubmit={saveText}>
            <label>
              {place(at)}
              <textarea rows={4} autoFocus required maxLength={roomFor(was)} value={next} onChange={(e) => setNext(e.target.value)} />
            </label>
            <p className="tnum">{roomFor(was) - next.length} lettres possibles, pour ne pas casser la page.</p>
            <div className="pn-go">
              <button type="submit" className="btn btn-acid" disabled={busy || next.trim() === shown(at, was)}>
                Mettre sur le site
              </button>
              <button type="button" className="btn btn-line" onClick={() => (setAt(""), setBad(""))}>
                Annuler
              </button>
            </div>
          </form>
        ) : (
          <>
            <input type="search" className="man-find" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Quelques mots de la phrase" aria-label="Chercher une phrase du site" />
            {q.length > 2 && !hits.length && <p>Rien ne correspond. Les textes légaux et le paiement ne se changent pas ici.</p>}
            <ul className="gs-hits">
              {(q.length > 2 ? hits.slice(0, 8) : mine).map(([p, s]) => (
                <li key={p}>
                  <button type="button" onClick={() => (setAt(p), setNext(shown(p, s)))}>
                    <small>{place(p)}</small>
                    {shown(p, s)}
                  </button>
                  {texts[p]?.[0] === s && (
                    <button type="button" className="st-link" disabled={busy} onClick={() => act({ do: "content", at: p, text: null }, "Remettre la phrase d'origine ?")}>
                      Remettre l'originale
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {hits.length > 8 && <p>{hits.length - 8} autres. Ajoutez un mot pour trouver la bonne.</p>}
            <p>En français seulement.</p>
          </>
        )}
      </section>
      {bad && <p className="pay-err" role="alert">{bad}</p>}

      <section className="man-block">
        <h2>Changer autre chose</h2>
        <label className="gs-ask">
          Une photo, une page, une couleur
          <textarea rows={3} maxLength={1500} value={want} onChange={(e) => setWant(e.target.value)} placeholder="Je voudrais…" />
        </label>
        <div className="pn-go">
          <Copy main text={() => sitePrompt(want, content)} then={openClaude} done="Copié, collez dans Claude" icon={<Sparkles size={18} aria-hidden="true" />}>
            Demander à Claude
          </Copy>
          <a className="btn btn-line" href="/" target="_blank" rel="noopener">
            Voir le site
            <ArrowRight size={18} aria-hidden="true" />
          </a>
        </div>
      </section>
    </>
  );
}
