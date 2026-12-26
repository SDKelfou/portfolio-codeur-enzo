import { config } from "./config.js";
import { sql } from "./db.js";

/* Ce qu'Enzo règle depuis la gestion, sans toucher au code : paiements suspendus, date de retour. */
export async function siteSet() {
  if (!config().db) return { hold: false, away: null, goal: 0 };
  const [r] = await sql("select value from settings where name = 'site'");
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
  const away = r?.value?.away;
  /* la date passée, l'absence s'efface toute seule */
  return { hold: r?.value?.hold === true, away: typeof away === "string" && away > today ? away : null, goal: Number(r?.value?.goal) || 0 };
}

export async function saveSite(change) {
  await sql("insert into settings (name, value) values ('site', $1) on conflict (name) do update set value = settings.value || excluded.value", [JSON.stringify(change)]);
}
