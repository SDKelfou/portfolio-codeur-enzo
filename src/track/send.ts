import type { FileItem } from "./types";

/* Envoi des fichiers d'une conversation : l'original part tel quel, en morceaux, avec une petite image pour l'affichage. */
export const MAX = 100 * 1024 * 1024;
const NEVER = /\.(exe|msi|bat|cmd|com|scr|pif|js|mjs|vbs|vbe|wsf|hta|ps1|jar|apk|dmg|pkg|app|deb|rpm|sh|html?|xhtml|svgz?|lnk|url|reg|dll|iso|img)$/i;

export type Kind = "image" | "video" | "audio" | "doc";
export const kindOf = (f: { type: string }): Kind => {
  const k = f.type.split("/")[0];
  return k === "image" || k === "video" || k === "audio" ? k : "doc";
};
export const weight = (n: number, lang: string) => {
  const mega = n >= 1e6;
  return new Intl.NumberFormat(lang, { style: "unit", unit: mega ? "megabyte" : "kilobyte", maximumFractionDigits: mega ? 1 : 0 }).format(Math.max(mega ? 0.1 : 1, n / (mega ? 1e6 : 1e3)));
};

/* Démonstration : les fichiers restent dans cette page, le temps de la visite. */
const LOCAL = new Map<string, string>();
export const fileUrl = (f: FileItem, how: "" | "dl" = "") => (f.id.startsWith("/") ? f.id : f.id.startsWith("demo-") ? LOCAL.get(f.id) ?? "" : `/api/file?suivi=1&id=${f.id}${how && "&dl=1"}`);
/* Un vieux navigateur ne lit pas une photo d'iPhone : la petite image prend le relais. */
export const thumbUrl = (f: FileItem) => (typeof f.thumb === "string" ? f.thumb : f.thumb ? `/api/file?suivi=1&vignette=1&id=${f.id}` : kindOf(f) === "image" && f.type !== "image/heic" ? fileUrl(f) : "");

export class Stop extends Error {
  why: string;
  constructor(why: string) {
    super(why);
    this.why = why;
  }
}
export function check(f: File) {
  if (NEVER.test(f.name)) throw new Stop("type");
  if (f.size > MAX) throw new Stop("too_big");
  if (!f.size) throw new Stop("fail");
}

const wait = (el: HTMLElement, event: string, ms: number) =>
  new Promise<void>((ok, no) => {
    const t = window.setTimeout(() => no(new Error("lent")), ms);
    el.addEventListener(event, () => (window.clearTimeout(t), ok()), { once: true });
    el.addEventListener("error", () => (window.clearTimeout(t), no(new Error("illisible"))), { once: true });
  });

/* La petite image. Impossible à faire ? Le fichier part quand même. */
async function shrink(f: File, side: number): Promise<Blob | null> {
  const kind = kindOf(f);
  if (kind !== "image" && kind !== "video") return null;
  const url = URL.createObjectURL(f);
  try {
    let from: HTMLImageElement | HTMLVideoElement;
    let w: number, h: number;
    if (kind === "image") {
      from = new Image();
      from.src = url;
      await from.decode();
      w = from.naturalWidth;
      h = from.naturalHeight;
    } else {
      from = document.createElement("video");
      from.muted = true;
      from.playsInline = true;
      from.preload = "auto";
      const ready = wait(from, "loadeddata", 6000);
      from.src = url;
      await ready;
      const there = wait(from, "seeked", 3000);
      from.currentTime = Math.min(0.5, (from.duration || 1) / 2);
      await there;
      w = from.videoWidth;
      h = from.videoHeight;
    }
    if (!w || !h) return null;
    const k = Math.min(1, side / Math.max(w, h));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * k));
    c.height = Math.max(1, Math.round(h * k));
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(from, 0, 0, c.width, c.height);
    return await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.78));
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* Un appel, avec sa progression. XMLHttpRequest : le seul qui dise où en est l'envoi. */
const call = (path: string, body: Blob | string, signal: AbortSignal, on?: (sent: number) => void) =>
  new Promise<{ id?: string; part?: number; done?: boolean; error?: string }>((ok, no) => {
    const x = new XMLHttpRequest();
    const stop = () => x.abort();
    x.open("POST", path);
    x.responseType = "json";
    x.upload.onprogress = (e) => on?.(e.loaded);
    x.onload = () => {
      signal.removeEventListener("abort", stop);
      const why = x.response?.error;
      if (x.status < 300 && x.response) ok(x.response);
      /* refus net : inutile de recommencer. Panne ou réseau : on réessaie */
      else no(x.status >= 400 && x.status < 500 && x.status !== 429 ? new Stop(why || "fail") : why === "full" ? new Stop("full") : new Error("panne"));
    };
    x.onerror = x.ontimeout = () => no(new Error("réseau"));
    x.onabort = () => no(new Stop("abort"));
    x.timeout = 55000;
    if (signal.aborted) return no(new Stop("abort"));
    signal.addEventListener("abort", stop, { once: true });
    x.send(body);
  });
const again = async <T,>(work: () => Promise<T>): Promise<T> => {
  for (let n = 0; ; n++) {
    try {
      return await work();
    } catch (e) {
      if (e instanceof Stop || n === 3) throw e;
      await new Promise((ok) => window.setTimeout(ok, 800 * 2 ** n));
    }
  }
};

export async function upload(f: File, room: string, enzo: boolean, demo: boolean, signal: AbortSignal, on: (part: number) => void): Promise<FileItem> {
  check(f);
  if (demo) {
    const id = `demo-${crypto.randomUUID()}`;
    LOCAL.set(id, URL.createObjectURL(f));
    const small = await shrink(f, 480);
    const thumb = small ? await new Promise<string>((ok) => {
      const r = new FileReader();
      r.onload = () => ok(String(r.result));
      r.readAsDataURL(small);
    }) : false;
    on(1);
    return { id, name: f.name, type: f.type, size: f.size, thumb };
  }
  const base = `/api/file?salon=${room}${enzo ? "&gestion=1" : ""}`;
  const start = await again(() => call(base, JSON.stringify({ name: f.name, size: f.size }), signal));
  const to = `${base}&id=${start.id}`;
  const size = start.part!;
  for (let n = 0; n * size < f.size; n++) await again(() => call(`${to}&n=${n}`, f.slice(n * size, (n + 1) * size), signal, (sent) => on(Math.min(0.99, (n * size + sent) / f.size))));
  const small = await shrink(f, 1000);
  if (small) await call(`${to}&vignette=1`, small, signal).catch(() => {});
  on(1);
  return { id: start.id!, name: f.name, type: f.type, size: f.size, thumb: Boolean(small) };
}

/* ── Tout reprendre d'un coup : partage sur téléphone, dossier ZIP sur ordinateur ── */
let table: Uint32Array | null = null;
function crc(b: Uint8Array) {
  table ??= Uint32Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n;
  });
  let c = ~0;
  for (let i = 0; i < b.length; i++) c = table[(c ^ b[i]) & 255] ^ (c >>> 8);
  return ~c >>> 0;
}
/* Les fichiers sont rangés sans être comprimés : photos et vidéos le sont déjà. */
export async function zip(list: File[]): Promise<Blob> {
  const out: BlobPart[] = [];
  const index: BlobPart[] = [];
  let at = 0;
  let dir = 0;
  const seen = new Map<string, number>();
  for (const f of list) {
    const n = seen.get(f.name.toLowerCase()) ?? 0;
    seen.set(f.name.toLowerCase(), n + 1);
    const name = new TextEncoder().encode(n ? f.name.replace(/(\.[^.]*)?$/, (x) => ` (${n + 1})${x}`) : f.name);
    const sum = crc(new Uint8Array(await f.arrayBuffer()));
    const d = new Date();
    const head = (central: boolean) => {
      const v = new DataView(new ArrayBuffer(central ? 46 : 30));
      const o = central ? 2 : 0;
      v.setUint32(0, central ? 0x02014b50 : 0x04034b50, true);
      if (central) v.setUint16(4, 20, true);
      v.setUint16(4 + o, 20, true);
      v.setUint16(6 + o, 0x0800, true);
      v.setUint16(10 + o, (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), true);
      v.setUint16(12 + o, ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), true);
      v.setUint32(14 + o, sum, true);
      v.setUint32(18 + o, f.size, true);
      v.setUint32(22 + o, f.size, true);
      v.setUint16(26 + o, name.length, true);
      if (central) v.setUint32(42, at, true);
      return v;
    };
    index.push(head(true), name);
    dir += 46 + name.length;
    out.push(head(false), name, f);
    at += 30 + name.length + f.size;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, list.length, true);
  end.setUint16(10, list.length, true);
  end.setUint32(12, dir, true);
  end.setUint32(16, at, true);
  return new Blob([...out, ...index, end], { type: "application/zip" });
}

export async function bring(list: FileItem[], on: (n: number) => void): Promise<File[]> {
  const out: File[] = [];
  for (const f of list) {
    const r = await fetch(fileUrl(f, "dl"));
    if (!r.ok) throw new Error(String(r.status));
    out.push(new File([await r.blob()], f.name.split("/").pop()!, { type: f.type }));
    on(out.length);
  }
  return out;
}
export function saveAs(b: Blob, name: string) {
  const url = URL.createObjectURL(b);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}
