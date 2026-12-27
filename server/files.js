import crypto from "node:crypto";
import { config } from "./config.js";
import { sql } from "./db.js";
import { Refus } from "./http.js";

/* Images et documents joints à un projet. Seul fichier à changer pour passer à un autre stockage. */
export const MAX_FILE = 4 * 1024 * 1024;
/* Garde de la place dans la base pour les demandes et les commandes. */
export const MAX_ALL = Number(process.env.FILES_MAX_MB || 400) * 1024 * 1024;
export const usedSpace = async () => Number((await sql("select (select coalesce(sum(size), 0) from lead_files) + (select coalesce(sum(size), 0) from step_files) as n"))[0].n);
const MAX_SIDE = 9000;

/* Largeur et hauteur lues dans l'en-tête : une petite image peut cacher une surface énorme. */
function sizeOf(b, type) {
  if (type === "image/png") return b.length > 24 ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null;
  if (type === "image/webp") {
    if (b.length < 30) return null;
    const kind = b.toString("latin1", 12, 16);
    if (kind === "VP8X") return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
    if (kind === "VP8L") {
      const n = b.readUInt32LE(21);
      return [(n & 0x3fff) + 1, ((n >>> 14) & 0x3fff) + 1];
    }
    return kind === "VP8 " ? [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff] : null;
  }
  for (let i = 2; i + 9 < b.length; ) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1];
    if (m === 0xff) {
      i++;
      continue;
    }
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

/* Le type annoncé et le nom du fichier ne comptent pas : seul le contenu décide. */
export function sniff(b) {
  const type =
    b.length < 12 ? "" : b.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")) ? "image/png" : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? "image/jpeg" : b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP" ? "image/webp" : b.toString("latin1", 0, 5) === "%PDF-" && b.subarray(-2048).includes("%%EOF") ? "application/pdf" : "";
  if (!type) throw new Refus(415, "type");
  if (type !== "application/pdf") {
    const s = sizeOf(b, type);
    if (!s || !s[0] || !s[1]) throw new Refus(415, "type");
    if (Math.max(...s) > MAX_SIDE) throw new Refus(413, "too_big");
  }
  return type;
}

/* Droit d'envoi : réservé au projet qui vient d'être reçu, pendant 24 h. */
const seal = (v) => crypto.createHmac("sha256", `fichiers:${config().db}`).update(v).digest("base64url");
/* Droit de donner le lien de ses fichiers : à part, 60 jours, il n'ouvre rien d'autre. */
export const dropPass = (lead, until = Date.now() + 60 * 864e5) => `${lead}.${until}.${seal(`dossier:${lead}.${until}`)}`;
export const pass = (lead, until = Date.now() + 864e5) => `${lead}.${until}.${seal(`${lead}.${until}`)}`;
export function openPass(p, kind = "") {
  const [lead, until, sig] = String(p || "").split(".");
  const good = seal(`${kind}${lead}.${until}`);
  if (!/^[0-9a-f-]{36}$/.test(lead || "") || !sig || sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good)) || Number(until) < Date.now()) throw new Refus(403, "pass");
  return lead;
}

const space = async (more) => {
  if ((await usedSpace()) + more > MAX_ALL) throw new Refus(507, "full");
};

/* Les demandes sont ouvertes à tous : images du projet et pièces jointes réunies, elles laissent toujours 40 % de la place aux vrais clients. */
const askSpace = async (more) => {
  const [r] = await sql("select (select coalesce(sum(size), 0) from lead_files) + (select coalesce(sum(f.size), 0) from step_files f where exists (select 1 from leads l where l.id = f.room)) as n");
  if (Number(r.n) + more > MAX_ALL * 0.6) throw new Refus(507, "full");
};

/* ── Conversation : images, vidéos, sons, documents ── */
export const PART = 3 * 1024 * 1024;
export const MAX_EACH = Number(process.env.FILE_MAX_MB || 100) * 1024 * 1024;
const MAX_ROOM = { order: 250 * 1024 * 1024, lead: 150 * 1024 * 1024 };
/* Programmes et pages actives : jamais, même en téléchargement. */
const NEVER = /\.(exe|msi|bat|cmd|com|scr|pif|js|mjs|vbs|vbe|wsf|hta|ps1|jar|apk|dmg|pkg|app|deb|rpm|sh|html?|xhtml|svgz?|lnk|url|reg|dll|iso|img)$/i;

/* Reconnu par son contenu. Ce qui n'est pas reconnu se télécharge, mais ne s'ouvre jamais dans le site. */
export function kindOf(b, name = "") {
  const at = (s, i = 0) => b.toString("latin1", i, i + s.length) === s;
  if (b[0] === 0x89 && at("PNG", 1)) return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (at("GIF8")) return "image/gif";
  if (at("RIFF") && at("WEBP", 8)) return "image/webp";
  if (at("RIFF") && at("WAVE", 8)) return "audio/wav";
  if (at("ftyp", 4)) {
    const brand = b.toString("latin1", 8, 12);
    if (/^(heic|heix|heif|hevc|mif1|msf1)$/.test(brand)) return "image/heic";
    if (/^avi[fs]$/.test(brand)) return "image/avif";
    if (/^M4[AB] $/.test(brand) || /\.(m4a|aac)$/i.test(name)) return "audio/mp4";
    return brand === "qt  " ? "video/quicktime" : "video/mp4";
  }
  if (b.readUInt32BE(0) === 0x1a45dfa3) return /\.(weba|mka)$/i.test(name) ? "audio/webm" : "video/webm";
  if (at("OggS")) return "audio/ogg";
  if (at("fLaC")) return "audio/flac";
  if (at("ID3") || (b[0] === 0xff && (b[1] & 0xe6) === 0xe2)) return "audio/mpeg";
  if (b[0] === 0xff && (b[1] & 0xf6) === 0xf0) return "audio/aac";
  if (at("%PDF-")) return "application/pdf";
  /* une page web déguisée reste une page web */
  if (/<(!doctype|html|script|svg)/i.test(b.toString("latin1", 0, 512))) throw new Refus(415, "type");
  if (b[0] === 0x4d && b[1] === 0x5a) throw new Refus(415, "type");
  return "application/octet-stream";
}

/* Annonce d'un fichier : la place est vérifiée avant le premier octet. */
export async function startFile(room, by, i) {
  const name = String(i.name || "fichier").replace(/[\p{Cc}\p{Cf}/\\]+/gu, " ").trim().slice(-120) || "fichier";
  const size = i.size;
  if (!Number.isSafeInteger(size) || size < 1) throw new Refus(400, "invalid");
  if (size > MAX_EACH) throw new Refus(413, "too_big");
  if (NEVER.test(name)) throw new Refus(415, "type");
  await sql("delete from step_files where step_id is null and created_at < now() - interval '1 day'");
  await space(size);
  const [r] = await sql("select coalesce(sum(size), 0)::bigint as here from step_files where room = $1", [room.id]);
  if (Number(r.here) + size > MAX_ROOM[room.kind]) throw new Refus(507, "full");
  if (room.kind === "lead" && by === "client") await askSpace(size);
  const [f] = await sql("insert into step_files (room, by, name, size) values ($1,$2,$3,$4) returning id", [room.id, by, name, size]);
  return { id: f.id, part: PART };
}

const pending = async (id, room, by) => {
  const [f] = await sql("select id, name, size, done from step_files where id = $1 and room = $2 and by = $3 and step_id is null", [id, room.id, by]);
  if (!f) throw new Refus(404, "unknown");
  return f;
};

/* Un morceau. Renvoyé après une coupure, il remplace le précédent. Le dernier arrivé ferme le fichier. */
export async function putPart(id, room, by, n, bytes) {
  const f = await pending(id, room, by);
  const count = Math.ceil(f.size / PART);
  if (f.done) return { done: true };
  if (!Number.isInteger(n) || n < 0 || n >= count || bytes.length !== (n === count - 1 ? f.size - PART * (count - 1) : PART)) throw new Refus(400, "invalid");
  if (n === 0) {
    const type = kindOf(bytes.length < 16 ? Buffer.concat([bytes, Buffer.alloc(16)]) : bytes, f.name);
    await sql("update step_files set type = $2 where id = $1", [id, type]);
  }
  await sql("insert into step_parts (file_id, n, data) values ($1,$2,$3) on conflict (file_id, n) do update set data = excluded.data", [id, n, bytes]);
  const [d] = await sql("update step_files set done = true where id = $1 and (select count(*) from step_parts where file_id = $1) = $2 returning id", [id, count]);
  return { done: Boolean(d) };
}

export async function putThumb(id, room, by, bytes) {
  await pending(id, room, by);
  if (bytes.length > 400 * 1024) throw new Refus(413, "too_big");
  if (sniff(bytes) !== "image/jpeg") throw new Refus(415, "type");
  await sql("update step_files set thumb = $2 where id = $1", [id, bytes]);
}

/* Le message emporte ses fichiers. Seuls ceux de son auteur, arrivés en entier, jamais déjà envoyés. */
export async function attach(q, ids, room, by, step) {
  if (!ids.length) return;
  const got = await q("update step_files set step_id = $4 where id = any($1) and room = $2 and by = $3 and done and step_id is null returning id", [ids, room, by, step]);
  if (got.length !== ids.length) throw new Refus(400, "files");
}

export const filesOf = async (steps) =>
  steps.length ? await sql("select id, step_id, name, type, size, thumb is not null as thumb from step_files where step_id = any($1) order by created_at, id", [steps.map((s) => s.id)]) : [];
export const withFiles = (steps, files) => {
  const by = Map.groupBy(files, (f) => String(f.step_id));
  return steps.map((s) => ({ ...s, files: (by.get(String(s.id)) ?? []).map(({ step_id: _s, ...f }) => f) }));
};
export const fileFor = async (id) =>
  (await sql("select f.id, f.name, f.type, f.size, f.step_id, o.client_id, o.buyer, l.marks from step_files f left join orders o on o.id = f.room left join leads l on l.id = f.room where f.id = $1 and f.done", [id]))[0];
export const thumbOf = async (id) => (await sql("select thumb from step_files where id = $1", [id]))[0]?.thumb;
export const partOf = async (id, n) => (await sql("select data from step_parts where file_id = $1 and n = $2", [id, n]))[0]?.data;

export async function put(lead, key, name, bytes) {
  const type = sniff(bytes);
  await space(bytes.length);
  await askSpace(bytes.length);
  await sql("insert into lead_files (lead_id, key, name, type, size, data) values ($1,$2,$3,$4,$5,$6) on conflict (lead_id, key) do nothing", [lead, key, name, type, bytes.length, bytes]);
}

export const list = () => sql("select id, lead_id, key, name, type, size from lead_files order by created_at");
export const received = async (lead) => (await sql("select key from lead_files where lead_id = $1", [lead])).map((x) => x.key);
export const get = async (id) => (await sql("select name, type, data from lead_files where id = $1", [id]))[0];
