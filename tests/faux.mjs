/* Faux Stripe et faux service d'e-mails : aucun appel vers l'extérieur, aucun argent. */
import http from "node:http";
import crypto from "node:crypto";

export const HOOK = "whsec_essai";
export const state = { sessions: new Map(), idem: new Map(), creates: 0, mails: [], stripeDown: false, mailDown: false, hooks: [], events: new Map() };

const read = async (req) => {
  let s = "";
  for await (const c of req) s += c;
  return s;
};

export async function start() {
  const server = http.createServer(async (req, res) => {
    const raw = await read(req);
    const out = (code, v) => {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(JSON.stringify(v));
    };
    if (req.url === "/emails") {
      if (state.mailDown) return out(500, {});
      const key = req.headers["idempotency-key"];
      if (!state.mails.some((m) => m.key === key)) state.mails.push({ key, ...JSON.parse(raw) });
      return out(200, { id: "m" });
    }
    if (state.stripeDown) return out(500, { error: { type: "api_error" } });
    const p = Object.fromEntries(new URLSearchParams(raw));
    if (req.url.startsWith("/v1/webhook_endpoints")) {
      if (req.method === "GET") return out(200, { data: state.hooks });
      const events = Object.keys(p).filter((k) => k.startsWith("enabled_events")).map((k) => p[k]);
      const id = req.url.split("/")[3];
      if (!id) state.hooks.push({ id: `we_${state.hooks.length}`, url: p.url, status: "enabled", enabled_events: events });
      else Object.assign(state.hooks.find((h) => h.id === id), { status: "enabled" }, events.length && { enabled_events: events });
      return out(200, { id: "we" });
    }
    if (req.url.startsWith("/v1/events/")) {
      const e = state.events.get(req.url.split("/")[3]);
      return e ? out(200, e) : out(404, { error: { code: "resource_missing" } });
    }
    if (req.method === "POST" && req.url === "/v1/checkout/sessions") {
      const k = req.headers["idempotency-key"];
      const seen = state.idem.get(k);
      if (seen) return seen.raw === raw ? out(200, state.sessions.get(seen.id)) : out(400, { error: { type: "idempotency_error" } });
      const id = `cs_test_${crypto.randomBytes(8).toString("hex")}`;
      state.idem.set(k, { raw, id });
      state.creates++;
      state.last = p;
      const port = server.address().port;
      state.sessions.set(id, { id, object: "checkout.session", status: "open", payment_status: "unpaid", livemode: false, currency: "eur", amount_total: Number(p["line_items[0][price_data][unit_amount]"]), url: `http://localhost:${port}/pay/${id}`, success_url: p.success_url, cancel_url: p.cancel_url, metadata: { commande: p["metadata[commande]"] }, payment_intent: null });
      return out(200, state.sessions.get(id));
    }
    const [, id, act] = req.url.match(/^\/v1\/checkout\/sessions\/([\w]+)(\/expire)?$/) || [];
    const s = state.sessions.get(id);
    if (!s) return out(404, { error: { code: "resource_missing" } });
    if (act) {
      if (s.status !== "open") return out(400, { error: { code: "bad" } });
      s.status = "expired";
    }
    out(200, s);
  });
  await new Promise((r) => server.listen(0, r));
  const url = `http://localhost:${server.address().port}`;
  Object.assign(process.env, { STRIPE_API_BASE: url, RESEND_API_BASE: url, STRIPE_SECRET_KEY: "sk_test_faux", STRIPE_WEBHOOK_SECRET: HOOK, RESEND_API_KEY: "re_faux", EMAIL_FROM: "enzo.dev <essai@example.com>", ADMIN_PASSWORD: "un-mot-de-passe-long", CRON_SECRET: "cron-essai" });
  return { url, stop: () => new Promise((r) => (server.closeAllConnections(), server.close(r))) };
}

export function pay(id, email = "client@example.com") {
  const s = state.sessions.get(id);
  Object.assign(s, { status: "complete", payment_status: "paid", payment_intent: `pi_${id}`, customer_details: { name: "Client Essai", email, phone: "+33600000000" } });
  return s;
}

export function sign(event, { secret = HOOK, at = Math.floor(Date.now() / 1000) } = {}) {
  const raw = JSON.stringify(event);
  return { raw, header: `t=${at},v1=${crypto.createHmac("sha256", secret).update(`${at}.${raw}`).digest("hex")}` };
}
export const event = (type, object, id = `evt_${crypto.randomBytes(8).toString("hex")}`) => ({ id, type, livemode: false, data: { object } });
