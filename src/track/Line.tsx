import { Check, Code, Globe, PenAlt, Search, User } from "@getpapillon/papicons";
import { LINE, placeOf } from "../../server/track.js";
import type { Lang } from "../i18n";
import type { Stage } from "./types";
import { TRACK } from "./words";
import "./track.css";

const ICONS = [Search, PenAlt, Code, User, Globe];

/* Les cinq repères, comme pour un colis. Celui du moment bat doucement. */
export function Line({ stage, lang }: { stage: Stage; lang: Lang }) {
  const now = placeOf(stage);
  const over = stage === "online";
  return (
    <ol className="tk-line">
      {LINE.map((k, i) => {
        const done = i < now || over;
        const Icon = done ? Check : ICONS[i];
        return (
          <li key={k} data-state={done ? "done" : i === now ? "now" : "todo"} aria-current={i === now ? "step" : undefined}>
            <i aria-hidden="true">
              <Icon size={20} />
            </i>
            <span>{TRACK[lang].short[i]}</span>
          </li>
        );
      })}
    </ol>
  );
}

/* La réussite, montrée seulement quand Stripe a confirmé. */
export const Tick = () => (
  <span className="tk-tick" aria-hidden="true">
    <i />
    <Check size={52} />
  </span>
);
