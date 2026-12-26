import crypto from "node:crypto";
import { config } from "./config.js";
import { sql } from "./db.js";

/* Notifications sur le téléphone d'Enzo, sans service tiers : le navigateur les reçoit directement.
   Le message est vide exprès : aucune donnée de client ne passe par Apple ou Google. */
const b64 = (v) => Buffer.from(v).toString("base64url");
const KNOWN = [/^fcm\.googleapis\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/, /(^|\.)push\.services\.mozilla\.com$/];

export function goodEndpoint(v) {
  try {
    const u = new URL(v);
    if (!process.env.VERCEL && u.hostname === "localhost") return true;
    return v.length < 1000 && u.protocol === "https:" && !u.port && !u.username && KNOWN.some((k) => k.test(u.hostname));
  } catch {
    return false;
  }
}

/* La clé d'identification est créée au premier usage et reste dans la base. */
async function keys() {
  const read = () => sql("select value from settings where name = 'push'");
  let [k] = await read();
  if (!k) {
    const jwk = crypto.generateKeyPairSync("ec", { namedCurve: "prime256v1" }).privateKey.export({ format: "jwk" });
    await sql("insert into settings (name, value) values ('push', $1) on conflict (name) do nothing", [JSON.stringify(jwk)]);
    [k] = await read();
  }
  const jwk = k.value;
  return { secret: crypto.createPrivateKey({ key: jwk, format: "jwk" }), pub: b64(Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, "base64url"), Buffer.from(jwk.y, "base64url")])) };
}
export const publicKey = async () => (await keys()).pub;

/* Prévient chaque appareil inscrit. Ne fait jamais échouer la demande du client. */
export async function ring() {
  try {
    const devices = await sql("select id, endpoint from devices");
    if (!devices.length) return 0;
    const { secret, pub } = await keys();
    let n = 0;
    await Promise.all(
      devices.map(async (d) => {
        const claim = `${b64(JSON.stringify({ typ: "JWT", alg: "ES256" }))}.${b64(JSON.stringify({ aud: new URL(d.endpoint).origin, exp: Math.floor(Date.now() / 1000) + 3600, sub: `mailto:${config().owner}` }))}`;
        const sign = crypto.sign("sha256", Buffer.from(claim), { key: secret, dsaEncoding: "ieee-p1363" }).toString("base64url");
        const r = await fetch(d.endpoint, { method: "POST", redirect: "manual", headers: { Authorization: `vapid t=${claim}.${sign}, k=${pub}`, TTL: "86400", Urgency: "high" }, signal: AbortSignal.timeout(4000) }).catch(() => null);
        if (r?.ok) n++;
        else if (r?.status === 404 || r?.status === 410) await sql("delete from devices where id = $1", [d.id]);
      })
    );
    return n;
  } catch (e) {
    console.error("notifications", e?.code || e?.message);
    return 0;
  }
}
