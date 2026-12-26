import { useMemo, useState } from "react";
import { Check } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { agenda } from "./creneaux";

const prises = (d: Date, minute: number) => (d.getDate() * 7 + minute / 60) % 3 === 0;

export default function Reserver({ titre }: { titre: string }) {
  const { t, lang } = useI18n();
  const b = t.tryit.book;
  const jours = useMemo(() => agenda(new Date(), prises), []);
  const [jour, setJour] = useState(0);
  const [heure, setHeure] = useState("");
  const nom = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang, o).format(d);
  const j = jours[jour];
  return (
    <div className="book">
      <p className="book-t">{titre}</p>
      <div className="book-days" role="group" aria-label={b.day}>
        {jours.map((x, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={i === jour}
            aria-label={nom(x.date, { weekday: "long", day: "numeric", month: "long" })}
            onClick={() => {
              setJour(i);
              setHeure("");
            }}
          >
            {nom(x.date, { weekday: "short" })}
            <b>{x.date.getDate()}</b>
          </button>
        ))}
      </div>
      <div className="book-hours" role="group" aria-label={b.hour} key={jour}>
        {j.heures.map((h) => (
          <button key={h.heure} type="button" disabled={!h.libre} aria-pressed={h.heure === heure} onClick={() => setHeure(h.heure)}>
            {h.heure}
          </button>
        ))}
      </div>
      <div className="book-end" role="status">
        {heure ? (
          <p key={jour + heure} className="book-ok">
            <Check size={26} aria-hidden="true" />
            <span>
              <b>{b.done}</b>
              {nom(j.date, { weekday: "long", day: "numeric", month: "long" })}, {heure}
            </span>
          </p>
        ) : (
          <p>{b.hint}</p>
        )}
      </div>
    </div>
  );
}
