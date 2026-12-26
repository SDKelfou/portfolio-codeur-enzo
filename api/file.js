import { isMine, mine, visitor } from "../server/client.js";
import { config } from "../server/config.js";
import { sql } from "../server/db.js";
import { MAX_FILE, get, getPic, openPass, put, putPic } from "../server/files.js";
import { Refus, ip, isKey, json, limit, route, sameOrigin } from "../server/http.js";
import { guard } from "../server/session.js";

/* Un fichier à la fois, seulement s'il était annoncé dans le projet. */
export const POST = route("fichier", async (request) => {
  if (!config().leads) throw new Refus(503, "not_ready");
  sameOrigin(request);
  /* image du suivi : l'écran d'Enzo envoie pour Enzo, celui du client pour le client */
  const order = new URL(request.url).searchParams.get("suivi");
  if (order !== null) {
    if (!isKey(order)) throw new Refus(400, "invalid");
    if (Number(request.headers.get("content-length") || 0) > MAX_FILE) throw new Refus(413, "too_big");
    await limit(ip(request), "image", 40, 30);
    const enzo = new URL(request.url).searchParams.has("gestion");
    if (enzo) await guard(request);
    const id = enzo ? (await sql("select id from orders where id = $1 and stage is not null", [order]))[0]?.id : await mine(request, order);
    if (!id) throw new Refus(404, "unknown");
    const bytes = Buffer.from(await request.arrayBuffer());
    if (bytes.length > MAX_FILE) throw new Refus(413, "too_big");
    return json({ id: await putPic(id, enzo ? "me" : "client", bytes) });
  }
  const lead = openPass(request.headers.get("x-pass"));
  const key = new URL(request.url).searchParams.get("key");
  if (!isKey(key)) throw new Refus(400, "invalid");
  if (Number(request.headers.get("content-length") || 0) > MAX_FILE) throw new Refus(413, "too_big");
  await limit(ip(request), "fichier", 60, 30);
  const [l] = await sql("select brief from leads where id = $1", [lead]);
  const said = l?.brief?.files?.find((f) => f.key === key);
  if (!said) throw new Refus(403, "pass");
  const bytes = Buffer.from(await request.arrayBuffer());
  if (bytes.length > MAX_FILE) throw new Refus(413, "too_big");
  await put(lead, key, said.name, bytes);
  return json({ ok: true });
});

/* Lecture réservée à la gestion ; une image du suivi se montre aussi à son client. Un PDF se télécharge, il ne s'ouvre jamais dans le site. */
export const GET = route("fichier", async (request) => {
  const id = new URL(request.url).searchParams.get("id");
  let f;
  if (new URL(request.url).searchParams.has("suivi")) {
    f = isKey(id) && (await getPic(id));
    if (f && !isMine(await visitor(request), f)) await guard(request);
  } else {
    await guard(request);
    f = isKey(id) && (await get(id));
  }
  if (!f) throw new Refus(404, "missing");
  const ext = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "application/pdf": "pdf" }[f.type];
  const name = `${f.name.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[^\p{L}\p{N} _-]/gu, "").trim().slice(0, 60) || "fichier"}.${ext}`;
  return new Response(f.data, {
    headers: {
      "Content-Type": f.type,
      "Content-Disposition": `${ext === "pdf" || new URL(request.url).searchParams.has("dl") ? "attachment" : "inline"}; filename="fichier.${ext}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
});
