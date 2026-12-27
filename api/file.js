import { canSee, faceOf, roomFor, setFace, setOwnFace, visitor } from "../server/client.js";
import { sql } from "../server/db.js";
import { MAX_FILE, PART, fileFor, get, openPass, partOf, put, putPart, putThumb, startFile, thumbOf } from "../server/files.js";
import { Refus, body, ip, isKey, json, limit, route, sameOrigin } from "../server/http.js";
import { guard } from "../server/session.js";
import { needDoor } from "../server/site.js";

/* Un fichier à la fois, seulement s'il était annoncé dans le projet. */
export const POST = route("fichier", async (request) => {
  await needDoor();
  sameOrigin(request);
  /* conversation : annonce, puis morceaux, puis petite image. L'écran d'Enzo envoie pour Enzo, celui du client pour le client. */
  const u = new URL(request.url).searchParams;
  if (u.has("visage")) {
    const enzo = u.has("gestion");
    if (enzo) await guard(request);
    if (Number(request.headers.get("content-length") || 0) > 400 * 1024) throw new Refus(413, "too_big");
    const bytes = Buffer.from(await request.arrayBuffer());
    return json(await (enzo ? setOwnFace(bytes) : setFace(request, bytes)));
  }
  if (u.has("salon")) {
    const enzo = u.has("gestion");
    if (enzo) await guard(request);
    const by = enzo ? "me" : "client";
    if (!isKey(u.get("salon"))) throw new Refus(400, "invalid");
    const room = await roomFor(request, u.get("salon"), enzo);
    const id = u.get("id");
    if (id === null) {
      await limit(ip(request), "envoi", 120, 30);
      return json(await startFile(room, by, await body(request)));
    }
    if (!isKey(id)) throw new Refus(400, "invalid");
    if (Number(request.headers.get("content-length") || 0) > PART) throw new Refus(413, "too_big");
    const bytes = Buffer.from(await request.arrayBuffer());
    if (bytes.length > PART) throw new Refus(413, "too_big");
    if (u.has("vignette")) {
      await putThumb(id, room, by, bytes);
      return json({ ok: true });
    }
    return json(await putPart(id, room, by, Number(u.get("n")), bytes));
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

/* Ce qui peut s'ouvrir dans la page. Tout le reste se télécharge. */
const SHOWN = /^(image\/(png|jpeg|gif|webp|avif|heic)|video\/|audio\/)/;
const EXT = { "image/heic": "heic", "video/quicktime": "mov" };
const plain = { "Cache-Control": "private, max-age=86400, immutable", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox", "Cross-Origin-Resource-Policy": "same-origin" };

/* Fichier d'une conversation : visible par Enzo et par son client. Lu par tranches, pour que les vidéos démarrent vite. */
async function talkFile(request, id, u) {
  const f = isKey(id) && (await fileFor(id));
  if (f && !(await canSee(request, f))) await guard(request);
  if (!f) {
    await guard(request);
    throw new Refus(404, "missing");
  }
  if (u.has("vignette")) {
    const small = await thumbOf(id);
    if (!small) throw new Refus(404, "missing");
    return new Response(small, { headers: { ...plain, "Content-Type": "image/jpeg" } });
  }
  const safe = f.name.replace(/["\\]/g, "") + (/\.[a-z0-9]{2,5}$/i.test(f.name) ? "" : EXT[f.type] ? `.${EXT[f.type]}` : "");
  const headers = {
    ...plain,
    /* même contenu : annoncé ainsi, le .mov se lit aussi sur ordinateur */
    "Content-Type": f.type === "video/quicktime" ? "video/mp4" : SHOWN.test(f.type) ? f.type : "application/octet-stream",
    "Content-Disposition": `${u.has("dl") || !SHOWN.test(f.type) ? "attachment" : "inline"}; filename="fichier"; filename*=UTF-8''${encodeURIComponent(safe).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`,
    "Accept-Ranges": "bytes",
  };
  const r = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") || "");
  let from = 0;
  let to = f.size - 1;
  if (r && (r[1] || r[2])) {
    if (r[1]) {
      from = Number(r[1]);
      if (r[2]) to = Math.min(to, Number(r[2]));
    } else from = Math.max(0, f.size - Number(r[2]));
    if (from > to) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${f.size}` } });
    /* une tranche à la fois : le navigateur demande la suite tout seul */
    to = Math.min(to, (Math.floor(from / PART) + 1) * PART - 1);
    const data = await partOf(id, Math.floor(from / PART));
    const start = from % PART;
    return new Response(data.subarray(start, start + to - from + 1), { status: 206, headers: { ...headers, "Content-Range": `bytes ${from}-${to}/${f.size}`, "Content-Length": String(to - from + 1) } });
  }
  let n = 0;
  const flow = new ReadableStream({
    async pull(c) {
      const data = n * PART < f.size ? await partOf(id, n++) : null;
      if (data) c.enqueue(new Uint8Array(data));
      else c.close();
    },
  });
  return new Response(flow, { headers: { ...headers, "Content-Length": String(f.size) } });
}

/* Lecture réservée à la gestion ; un fichier de conversation se montre aussi à son client. Un PDF se télécharge, il ne s'ouvre jamais dans le site. */
export const GET = route("fichier", async (request) => {
  const u = new URL(request.url).searchParams;
  /* photo de profil : celle d'Enzo se montre à ses clients, celle d'un client à lui et à Enzo seulement */
  const face = u.get("visage");
  if (face !== null) {
    if (face !== "enzo" && (!isKey(face) || (await visitor(request))?.client !== face)) await guard(request);
    const data = face === "enzo" || isKey(face) ? await faceOf(face) : null;
    if (!data) throw new Refus(404, "missing");
    return new Response(data, { headers: { ...plain, "Content-Type": "image/jpeg" } });
  }
  const id = u.get("id");
  if (u.has("suivi")) return talkFile(request, id, u);
  await guard(request);
  const f = isKey(id) && (await get(id));
  if (!f) throw new Refus(404, "missing");
  const ext = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "application/pdf": "pdf" }[f.type];
  const name = `${f.name.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[^\p{L}\p{N} _-]/gu, "").trim().slice(0, 60) || "fichier"}.${ext}`;
  return new Response(f.data, {
    headers: {
      "Content-Type": f.type,
      "Content-Disposition": `${ext === "pdf" || u.has("dl") ? "attachment" : "inline"}; filename="fichier.${ext}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
});
