import { config } from "./config.js";
import { close, sql, tx } from "./db.js";
import { change, setPrices } from "./live.js";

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

const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
/* La version d'essai et le site ouvert partagent la base : chacun garde ses propres changements. */
const shelf = () => (config().prod ? "contenu" : "contenu-essai");
export async function contentSet() {
  if (!config().db) return null;
  const [r] = await sql("select value from settings where name = $1", [shelf()]);
  const c = r?.value ?? { prices: null, note: null, texts: {} };
  setPrices(c.prices);
  return c;
}
/* Ce que tout le monde reçoit. Une annonce passée ne sort plus. */
export async function publicContent() {
  const c = await contentSet();
  const note = c?.note && (!c.note.until || c.note.until >= today()) ? c.note.text : null;
  return c && (c.prices || note || Object.keys(c.texts).length) ? { prices: c.prices, note, texts: c.texts } : null;
}
export const saveContent = (x) =>
  tx(async (q) => {
    await q("insert into settings (name, value) values ($1, $2) on conflict (name) do nothing", [shelf(), JSON.stringify({ prices: null, note: null, texts: {} })]);
    const [r] = await q("select value from settings where name = $1 for update", [shelf()]);
    const next = change(r.value, x, today());
    if (next) await q("update settings set value = $2 where name = $1", [shelf(), JSON.stringify(next)]);
    return next;
  });
/* À la publication : on lit, puis on ferme la base pour que la commande se termine. */
export async function atBuild() {
  try {
    return await publicContent();
  } catch (e) {
    console.log(`Prix et phrases de la gestion non lus (${e.name}) : ceux du code sont gardés`);
    return null;
  } finally {
    await close().catch(() => {});
  }
}
