export const DEPOSITS = [240, 300] as const;
export const TOTALS = [799, 990] as const;

export interface SiteState {
  ready: boolean;
  test: boolean;
  leads: boolean;
  /* un devis reçu reste payable même quand les nouvelles commandes sont suspendues */
  quotes?: boolean;
  /* Enzo absent : date de retour */
  away?: string | null;
}
const CLOSED: SiteState = { ready: false, test: false, leads: false };

let state: Promise<SiteState> | null = null;

export function siteState() {
  state ??= fetch("/api/checkout")
    .then((r) => (r.ok && r.headers.get("content-type")?.includes("json") ? r.json() : CLOSED))
    .catch(() => CLOSED);
  return state;
}

export async function post<T>(path: string, data: unknown): Promise<T & { error?: string }> {
  const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
  return r.json();
}

export function newKey() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const h = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/* Le même achat garde le même numéro pendant 24 h, même dans un autre onglet : il ne peut pas être payé deux fois. */
export function attemptKey(what: string) {
  const name = `enzo-achat-${what}`;
  try {
    const [key, at] = (localStorage.getItem(name) ?? "").split("|");
    if (key && Date.now() - Number(at) < 864e5) return key;
    const fresh = newKey();
    localStorage.setItem(name, `${fresh}|${Date.now()}`);
    return fresh;
  } catch {
    return newKey();
  }
}

export const euro = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(2).replace(".", ",")}\u00a0€`;
export const fill = (s: string, x: string, y = "") => s.replace("{x}", x).replace("{y}", y);

/* Un e-mail ou un téléphone auquel on peut répondre */
export const reachable = (v: string) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim()) || (/^\+?[\d .()-]{8,20}$/.test(v.trim()) && v.replace(/\D/g, "").length >= 8);
