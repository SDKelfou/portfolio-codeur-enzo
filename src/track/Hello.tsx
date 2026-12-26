import type { Lang } from "../i18n";
import { BOT } from "./bot";

/* L'accueil, juste après un envoi ou un paiement : trois bulles qui arrivent l'une après l'autre. */
export default function Hello({ lang, kind }: { lang: Lang; kind: "lead" | "paid" }) {
  const b = BOT[lang];
  return (
    <div className="tk-hello">
      <p className="tk-who">{b.who}</p>
      {b[kind].map((x, i) => (
        <p key={x} className="tk-bubble" data-by="bot" style={{ animationDelay: `${250 + i * 650}ms` }}>
          {x}
        </p>
      ))}
    </div>
  );
}
