import { useEffect, useState } from "react";
import { Bell } from "@getpapillon/papicons";
import { langBase } from "../i18n";
import type { Lang } from "../i18n";
import { post } from "../lib/pay";
import { FILES } from "./fileWords";

const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/* Le client peut être prévenu sur cet appareil. Rien ne s'affiche si le navigateur ne sait pas faire. */
export default function Ping({ lang }: { lang: Lang }) {
  const f = FILES[lang];
  const [mode, setMode] = useState<"none" | "off" | "on" | "bad">("none");
  const [busy, setBusy] = useState(false);
  const scope = `${langBase(lang)}/suivi`;
  const mine = async () => (await navigator.serviceWorker.getRegistrations()).find((r) => new URL(r.scope).pathname === scope);

  useEffect(() => {
    if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) return;
    (async () => {
      if (Notification.permission === "denied") return;
      const sub = await (await mine())?.pushManager.getSubscription();
      setMode(sub ? "on" : "off");
      /* une nouvelle conversation rejoint les autres */
      if (sub) await post("/api/order", { do: "bell.on", endpoint: sub.endpoint });
    })().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = async () => {
    const said = await Notification.requestPermission();
    if (said !== "granted") return setMode(said === "denied" ? "bad" : "off");
    const reg = await navigator.serviceWorker.register("/suivi-sw.js", { scope });
    const w = reg.active ?? reg.waiting ?? reg.installing;
    if (w && w.state !== "activated") await new Promise<void>((ok) => w.addEventListener("statechange", () => w.state === "activated" && ok()));
    const { key } = await post<{ key: string }>("/api/order", { do: "bell.key" });
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
    const r = await post("/api/order", { do: "bell.on", endpoint: sub.endpoint });
    if (r.error) {
      await sub.unsubscribe();
      throw new Error(r.error);
    }
    setMode("on");
  };
  const stop = async () => {
    const sub = await (await mine())?.pushManager.getSubscription();
    if (sub) {
      await post("/api/order", { do: "bell.off", endpoint: sub.endpoint });
      await sub.unsubscribe();
    }
    setMode("off");
  };
  const run = (work: () => Promise<void>) => async () => {
    setBusy(true);
    await work().catch(() => setMode("off"));
    setBusy(false);
  };
  if (mode === "none") return null;
  return (
    <div className="tk-ping" data-mode={mode}>
      <p role="status">{mode === "on" ? f.belled : mode === "bad" ? f.noBell : ""}</p>
      {mode !== "bad" && (
        <button type="button" disabled={busy} onClick={run(mode === "on" ? stop : start)}>
          {mode === "off" && <Bell size={18} aria-hidden="true" />}
          {mode === "on" ? f.unbell : f.bell}
        </button>
      )}
    </div>
  );
}
