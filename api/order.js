import { answer, bell, callMe, changeSecret, dropAsk, forgot, openAsk, isMine, join, leave, login, logout, peek, seen, signup, space, visitor } from "../server/client.js";
import { sql } from "../server/db.js";
import { Refus, body, ip, isKey, json, limit, route, sameOrigin } from "../server/http.js";
import { flush, orderRef } from "../server/mails.js";
import { refresh } from "../server/orders.js";
import { needDoor } from "../server/site.js";
import { clientLabel } from "../server/words.js";

/* Avec un numéro : l'état d'un paiement, sans donnée personnelle. Sans numéro : l'espace du client. */
export const GET = route("suivi", async (request) => {
  await needDoor();
  const id = new URL(request.url).searchParams.get("id");
  const who = await visitor(request);
  if (id === null) return json(await space(who));
  if (!isKey(id)) throw new Refus(404, "unknown");
  await limit(ip(request), "suivi", 60, 10);
  const [found] = await sql("select * from orders where id = $1", [id]);
  if (!found) throw new Refus(404, "unknown");
  const o = await refresh(found).catch(() => found);
  if (o.status !== found.status) await flush();
  return json({ status: o.status, ref: orderRef(o.number), amount: o.amount / 100, label: clientLabel(o), test: !o.live, mine: isMine(who, o), rest: o.status === "paid" && !o.stage });
});

export const POST = route("espace", async (request) => {
  await needDoor();
  sameOrigin(request);
  const i = await body(request);
  switch (i.do) {
    case "login":
      return json({ ok: true }, 200, await login(request, i));
    case "logout":
      return json({ ok: true }, 200, await logout(request));
    case "signup":
      return json({ ok: true }, 200, await signup(request, i));
    case "name":
      await callMe(request, i);
      return json({ ok: true });
    case "secret":
      return json({ ok: true }, 200, await changeSecret(request, i));
    case "leave":
      return json({ ok: true }, 200, await leave(request, i));
    case "drop":
      if (!isKey(i.id)) throw new Refus(400, "invalid");
      await dropAsk(request, i);
      return json({ ok: true });
    case "join":
      return json({ ok: true }, 200, await join(request, i));
    case "peek":
      return json(await peek(request, i));
    case "open":
      return json({ ok: true }, 200, await openAsk(request, i));
    case "forgot":
      return json(await forgot(request, i));
    case "bell.key":
    case "bell.on":
    case "bell.off":
      return json(await bell(request, i));
    case "seen":
      if (!isKey(i.id)) throw new Refus(400, "invalid");
      await seen(request, i);
      return json({ ok: true });
    case "ok":
    case "fix":
    case "say":
    case "pick":
      if (!isKey(i.id)) throw new Refus(400, "invalid");
      await answer(request, i);
      return json({ ok: true });
  }
  throw new Refus(400, "invalid");
});
