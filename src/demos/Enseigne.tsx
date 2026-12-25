import { useState } from "react";
import type { CSSProperties } from "react";
import { useI18n } from "../i18n";
import { contraste, encre } from "./contraste";

const TEINTES = ["#1f4d3a", "#c8321f", "#f2b8c6", "#17324d", "#f4c430", "#efe6d6"];

export default function Enseigne() {
  const { t } = useI18n();
  const s = t.tryit.sign;
  const [nom, setNom] = useState("");
  const [fond, setFond] = useState(TEINTES[0]);
  const texte = encre(fond);
  const titre = nom.trim() || s.ph;
  return (
    <div className="sign">
      <div className="sign-site" style={{ "--f": fond, "--e": texte, "--n": Math.max(7, titre.length) } as CSSProperties}>
        <p className="sign-top">
          <b>{titre}</b>
          <span>{s.menu}</span>
        </p>
        <p className="sign-name">{titre}</p>
        <p className="sign-line">{s.line}</p>
        <span className="sign-btn">{s.btn}</span>
      </div>
      <div className="sign-form">
        <label>
          {s.name}
          <input value={nom} maxLength={22} placeholder={s.ph} autoComplete="off" onChange={(e) => setNom(e.target.value)} />
        </label>
        <div className="sign-cols" role="group" aria-label={s.color}>
          {TEINTES.map((c) => (
            <button key={c} type="button" style={{ background: c }} aria-label={c} aria-pressed={c === fond} onClick={() => setFond(c)} />
          ))}
          <label className="sign-free">
            <span className="sr-only">{s.free}</span>
            <input type="color" value={fond} onChange={(e) => setFond(e.target.value)} />
          </label>
        </div>
        <p>
          {s.read} <b className="tnum">{contraste(fond, texte).toFixed(1)}</b>
        </p>
      </div>
    </div>
  );
}
