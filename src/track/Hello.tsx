import { useEffect, useState } from "react";
import type { Lang } from "../i18n";
import { fill, siteState } from "../lib/pay";
import { BOT } from "./bot";

export const backOn = (away: string, lang: Lang) => new Date(`${away}T12:00`).toLocaleDateString(lang, { day: "numeric", month: "long" });

/* L'accueil, juste après un envoi ou un paiement : trois bulles qui arrivent l'une après l'autre. */
export default function Hello({ lang, kind }: { lang: Lang; kind: "lead" | "paid" }) {
  const b = BOT[lang];
  const [away, setAway] = useState<string | null>(null);
  useEffect(() => {
    siteState().then((s) => setAway(s.away ?? null));
  }, []);
  const says = away ? [...b[kind].slice(0, kind === "lead" ? 2 : 3), fill(b.away, backOn(away, lang))] : b[kind];
  return (
    <div className="tk-hello">
      <p className="tk-who">{b.who}</p>
      {says.map((x, i) => (
        <p key={x} className="tk-bubble" data-by="bot" style={{ animationDelay: `${250 + i * 650}ms` }}>
          {x}
        </p>
      ))}
    </div>
  );
}
