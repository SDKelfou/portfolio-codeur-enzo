import crypto from "node:crypto";
import { config } from "./config.js";
import { sql } from "./db.js";
import { Refus } from "./http.js";

/* Images et documents joints à un projet. Seul fichier à changer pour passer à un autre stockage. */
export const MAX_FILE = 4 * 1024 * 1024;
/* Garde de la place dans la base pour les demandes et les commandes. */
export const MAX_ALL = Number(process.env.FILES_MAX_MB || 300) * 1024 * 1024;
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

const room = async (more) => {
  const [all] = await sql("select (select coalesce(sum(size), 0) from lead_files) + (select coalesce(sum(size), 0) from step_files) as n");
  if (Number(all.n) + more > MAX_ALL) throw new Refus(507, "full");
};

/* Une image du suivi. Elle attend le message qui la porte ; sans message, l'entretien l'efface. */
export async function putPic(order, by, bytes) {
  const type = sniff(bytes);
  if (type === "application/pdf") throw new Refus(415, "type");
  await room(bytes.length);
  const [f] = await sql("insert into step_files (order_id, by, type, size, data) values ($1,$2,$3,$4,$5) returning id", [order, by, type, bytes.length, bytes]);
  return f.id;
}
export const getPic = async (id) => (await sql("select f.type, f.data, 'image' as name, o.client_id, o.buyer from step_files f join orders o on o.id = f.order_id where f.id = $1", [id]))[0];

export async function put(lead, key, name, bytes) {
  const type = sniff(bytes);
  await room(bytes.length);
  await sql("insert into lead_files (lead_id, key, name, type, size, data) values ($1,$2,$3,$4,$5,$6) on conflict (lead_id, key) do nothing", [lead, key, name, type, bytes.length, bytes]);
}

export const list = () => sql("select id, lead_id, key, name, type, size from lead_files order by created_at");
export const received = async (lead) => (await sql("select key from lead_files where lead_id = $1", [lead])).map((x) => x.key);
export const get = async (id) => (await sql("select name, type, data from lead_files where id = $1", [id]))[0];
