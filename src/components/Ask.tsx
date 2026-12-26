import { useEffect, useState } from "react";
import type { Lang } from "../i18n";
import { label } from "../brief/model";
import type { Drive } from "../brief/BriefView";
import { loadWords, readWords } from "../brief/words";
import fr from "../../server/brief/words-fr.js";

/* Les fichiers du client : son dossier partagé, ou le message prêt à lui envoyer pour l'obtenir. */
export default function Ask({ name, contact, lang, link, drive, demo }: { name: string; contact: string; lang: Lang; link: string; drive?: Partial<Drive> | null; demo?: boolean }) {
  const [text, setText] = useState("");
  const [said, setSaid] = useState("");
  const first = name.split(" ")[0];
  useEffect(() => {
    loadWords(lang).then(() => setText(readWords(lang).share.ask.replace("{x}", first).replace("{y}", link)), () => setSaid("Le message n'a pas pu être préparé. Rechargez la page."));
  }, [lang, first, link]);
  const tell = (s: string) => {
    setSaid(s);
    window.setTimeout(() => setSaid(""), 2500);
  };
  const body = encodeURIComponent(text);
  const direct = contact.includes("@") ? `mailto:${contact}?subject=${encodeURIComponent(readWords(lang)?.share.h1 ?? "")}&body=${body}` : `sms:${contact.replace(/[^\d+]/g, "")}?&body=${body}`;
  const copy = () => navigator.clipboard.writeText(text).then(() => tell("Message copié."), () => tell("La copie est bloquée par le navigateur."));
  const share = () =>
    navigator.share({ text }).catch((e: Error) => {
      if (e.name !== "AbortError") copy();
    });
  return (
    <section className="proj-give proj-ask">
      <h3>Fichiers du client</h3>
      {drive?.url ? (
        <>
          <p>
            Son dossier partagé{drive.at ? `, donné le ${new Date(drive.at).toLocaleDateString("fr-FR")}` : ""}
            {drive.assets?.length ? `. Dedans : ${drive.assets.map((x) => label(fr, "assets", x).toLowerCase()).join(", ")}.` : "."}
          </p>
          {drive.note && <p className="proj-note">« {drive.note} »</p>}
          <a className="btn btn-acid" href={drive.url} target="_blank" rel="noopener noreferrer nofollow">
            Ouvrir le dossier
          </a>
          <p className="bf-hint">{new URL(drive.url).hostname.replace(/^www\./, "")}. Copiez ce qui sert tout de suite : un lien peut expirer.</p>
        </>
      ) : (
        <p>Pas encore reçus. Ce message lui explique tout, étape par étape. Son lien arrivera ici.</p>
      )}
      <details open={drive?.url ? undefined : true}>
        <summary>{drive?.url ? "Redemander des fichiers" : "Message prêt à envoyer"}</summary>
        <p className="proj-msg" lang={lang}>
          {text}
        </p>
        {typeof navigator !== "undefined" && Boolean(navigator.share) && (
          <button type="button" className={drive?.url ? "btn btn-line" : "btn btn-acid"} onClick={share} disabled={!text}>
            Envoyer le message
          </button>
        )}
        <button type="button" className="btn btn-line" onClick={copy} disabled={!text}>
          Copier le message
        </button>
        {!demo && text && (
          <a href={direct} className="proj-direct">
            {contact.includes("@") ? "Par e-mail" : "Par SMS"}
          </a>
        )}
        <p role="status">{said}</p>
      </details>
    </section>
  );
}
