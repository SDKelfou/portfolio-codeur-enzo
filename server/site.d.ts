export function atBuild(): Promise<{ prices: number[] | null; note: string | null; texts: Record<string, [string, string]> } | null>;
