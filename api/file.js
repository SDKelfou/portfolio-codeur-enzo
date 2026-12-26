import { config } from "../server/config.js";
import { sql } from "../server/db.js";
import { MAX_FILE, get, openPass, put } from "../server/files.js";
import { Refus, ip, isKey, json, limit, route, sameOrigin } from "../server/http.js";
import { guard } from "../server/session.js";

/* Un fichier à la fois, seulement s'il était annoncé dans le projet. */
export const POST = route("fichier", async (request) => {
  if (!config().leads) throw new Refus(503, "not_ready");
  sameOrigin(request);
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

/* Lecture réservée à la gestion. Un PDF se télécharge, il ne s'ouvre jamais dans le site. */
export const GET = route("fichier", async (request) => {
  await guard(request);
  const id = new URL(request.url).searchParams.get("id");
  const f = isKey(id) && (await get(id));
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
