import { useState } from "react";
import { useI18n } from "../i18n";
import Carte from "./Carte";
import Enseigne from "./Enseigne";
import Reservation from "./Reservation";
import chemin from "./chemin.ts?raw";
import contraste from "./contraste.ts?raw";
import creneaux from "./creneaux.ts?raw";

const DEMOS = [
  { C: Carte, fichier: "chemin.ts", code: chemin },
  { C: Reservation, fichier: "creneaux.ts", code: creneaux },
  { C: Enseigne, fichier: "contraste.ts", code: contraste },
];
const MOTS = /("[^"]*"|`[^`]*`)|\b(export|function|const|let|for|of|if|while|return|continue|break|type|new|number|string|boolean)\b|\b(\d[\d.]*)\b|([A-Za-zÀ-ÿ]+)(?=\()/g;

function Code({ texte }: { texte: string }) {
  const morceaux = [];
  let fin = 0;
  for (const m of texte.matchAll(MOTS)) {
    morceaux.push(texte.slice(fin, m.index), <i key={m.index} data-c={m[1] ? "t" : m[2] ? "m" : m[3] ? "n" : "f"}>{m[0]}</i>);
    fin = m.index + m[0].length;
  }
  return <code>{[...morceaux, texte.slice(fin)]}</code>;
}

export default function Demos({ on }: { on: number }) {
  const { t } = useI18n();
  const [ouvert, setOuvert] = useState(false);
  const { C, fichier, code } = DEMOS[on];
  return (
    <div className="lab">
      <div className="lab-run" key={on}>
        <C />
      </div>
      <div className="lab-code" data-open={ouvert}>
        <button type="button" className="lab-more" aria-expanded={ouvert} onClick={() => setOuvert((x) => !x)}>
          {ouvert ? t.tryit.hide : t.tryit.see}
        </button>
        <p className="lab-file">{fichier}</p>
        <pre key={fichier} tabIndex={0} aria-label={fichier}>
          <Code texte={code} />
        </pre>
      </div>
    </div>
  );
}
