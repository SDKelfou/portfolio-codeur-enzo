export const DEPOSITS = [240, 300] as const;
export const TOTALS = [799, 990] as const;

export interface PayState {
  ready: boolean;
  test: boolean;
}

let state: Promise<PayState> | null = null;

export function payState() {
  state ??= fetch("/api/checkout")
    .then((r) => (r.ok && r.headers.get("content-type")?.includes("json") ? r.json() : { ready: false, test: false }))
    .catch(() => ({ ready: false, test: false }));
  return state;
}

export const euro = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(2).replace(".", ",")} €`;
export const fill = (s: string, x: string, y = "") => s.replace("{x}", x).replace("{y}", y);
