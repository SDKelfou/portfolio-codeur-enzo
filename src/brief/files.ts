/* Images de référence : préparées et gardées sur l'appareil jusqu'à l'envoi. */
const DB = "enzo-projet";
const TOP = 4 * 1024 * 1024;
const SIDE = 3200;

function open(): Promise<IDBDatabase> {
  return new Promise((ok, no) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
    r.onblocked = () => no(new Error("blocked"));
  });
}
async function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((ok, no) => {
      const t = db.transaction("files", mode);
      const r = work(t.objectStore("files"));
      t.oncomplete = () => ok(r.result);
      t.onerror = t.onabort = () => no(t.error);
    });
  } finally {
    db.close();
  }
}

/* Safari garde mal un Blob d'une visite à l'autre : on range les octets et le type. */
interface Kept {
  type: string;
  data: ArrayBuffer;
}
export const keepFile = async (key: string, b: Blob) => {
  const data = await b.arrayBuffer();
  await run("readwrite", (s) => s.put({ type: b.type, data } satisfies Kept, key));
};
export const dropFile = (key: string) => run("readwrite", (s) => s.delete(key)).catch(() => {});
export const dropAll = () => run("readwrite", (s) => s.clear()).catch(() => {});
export async function readFiles(keys: string[]) {
  const out = new Map<string, Blob>();
  for (const k of keys) {
    const v = await run<Kept | undefined>("readonly", (s) => s.get(k)).catch(() => undefined);
    if (v?.data) out.set(k, new Blob([v.data], { type: v.type }));
  }
  return out;
}

export class Bad extends Error {
  why: "unread" | "big";
  constructor(why: "unread" | "big") {
    super(why);
    this.why = why;
  }
}

const toBlob = (c: HTMLCanvasElement, type: string, q: number) => new Promise<Blob | null>((ok) => c.toBlob(ok, type, q));

/* L'image est redessinée : plus légère, dans le bon sens, sans date ni position GPS. */
export async function prepare(file: File): Promise<Blob> {
  const head = new TextDecoder("latin1").decode(await file.slice(0, 5).arrayBuffer());
  if (head === "%PDF-") {
    if (file.size > TOP) throw new Bad("big");
    return new Blob([await file.arrayBuffer()], { type: "application/pdf" });
  }
  if (file.size > 120 * 1024 * 1024) throw new Bad("big");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {
      throw new Bad("unread");
    });
    const k = Math.min(1, SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round((img.naturalWidth || SIDE) * k));
    c.height = Math.max(1, Math.round((img.naturalHeight || SIDE) * k));
    const g = c.getContext("2d");
    if (!g) throw new Bad("unread");
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    /* JPEG : le seul format qui entre tel quel dans le dossier PDF */
    let b: Blob | null = null;
    for (const q of [0.92, 0.84, 0.74, 0.6]) {
      b = await toBlob(c, "image/jpeg", q);
      if (!b || b.size <= TOP) break;
    }
    if (!b) throw new Bad("unread");
    if (b.size > TOP) throw new Bad("big");
    return b;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const toDataUrl = (b: Blob) =>
  new Promise<string>((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => no(r.error);
    r.readAsDataURL(b);
  });
