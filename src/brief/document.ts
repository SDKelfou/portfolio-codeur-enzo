import { fullBrief } from "../../server/brief/write.js";
import { stepsFor } from "../../server/brief/catalog.js";
import { toDataUrl } from "./files";
import { shownValue } from "./values";
import type { Answers } from "./model";
import type { Words } from "./words";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* Un seul fichier, images comprises : le client le garde et peut le joindre à un e-mail. */
export async function makeDocument(a: Answers, w: Words, lang: string, blobs: Map<string, Blob>) {
  const rows = stepsFor(a).flatMap((s) => s.keys.filter((k) => k !== "files" && k !== "links").map((k) => [(w.f as Record<string, string>)[k], shownValue(a, w, k, lang)])).filter(([, v]) => v);
  const pics: string[] = [];
  for (const f of a.files ?? []) {
    const b = blobs.get(f.key);
    if (!b) continue;
    const url = await toDataUrl(b);
    pics.push(`<figure>${b.type === "application/pdf" ? `<a download="${esc(f.name)}" href="${url}">${esc(f.name)}</a>` : `<img alt="" src="${url}">`}<figcaption>${esc(f.like || f.name)}</figcaption></figure>`);
  }
  const links = (a.links ?? []).map((l) => `<li><a href="${esc(l.url)}">${esc(l.url)}</a> ${esc(l.like)}</li>`).join("");
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(w.recap.docT)}</title><style>body{font:17px/1.5 system-ui,sans-serif;max-width:46rem;margin:0 auto;padding:2rem 1.25rem;color:#0e0e10}h1{font-size:2rem;line-height:1.1;border-left:.5rem solid #fff010;padding-left:.8rem}dt{color:#555;margin-top:.9rem}dd{margin:0;font-weight:650}img{max-width:100%;border-radius:10px}figure{margin:1.25rem 0}pre{white-space:pre-wrap;font:inherit;overflow-wrap:anywhere;border-top:2px solid;padding-top:1rem}</style><h1>${esc(w.recap.docT)}</h1><dl>${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>${links ? `<h2>${esc(w.f.links)}</h2><ul>${links}</ul>` : ""}${pics.join("")}<h2 lang="fr">${esc(w.recap.brief)}</h2><pre lang="fr">${esc(fullBrief(a, { lang }))}</pre></html>`;
}

export function saveAs(content: BlobPart, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type: type.startsWith("text/") ? `${type};charset=utf-8` : type }));
  const l = document.createElement("a");
  l.href = url;
  l.download = name;
  l.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}
