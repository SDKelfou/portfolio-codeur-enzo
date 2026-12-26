import { CHOICES, asks, filled } from "../../server/brief/catalog.js";
import { label, picked, str } from "./model";
import type { Answers } from "./model";
import type { Words } from "./words";

/* Une réponse écrite dans la langue du client. */
export function shownValue(a: Answers, w: Words, k: string, lang: string) {
  if (!asks(a, k) || !filled(a[k])) return "";
  if (k === "colors") return [a.colors?.main, a.colors?.second, a.colors?.third].filter(Boolean).join(", ");
  if (k === "launch") return new Date(`${str(a, k)}T12:00`).toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" });
  if (k in CHOICES) return picked(a, k).map((id) => label(w, k, id)).join(", ");
  return str(a, k);
}
