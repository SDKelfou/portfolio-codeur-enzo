import { useEffect, useState } from "react";
import { post } from "../lib/pay";

const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
type Mode = "wait" | "off" | "on" | "refused" | "home" | "none";

/* Être prévenu sur cet appareil à chaque demande, sans passer par une boîte mail. */
export default function Bell({ full = false }: { full?: boolean }) {
  const [mode, setMode] = useState<Mode>("wait");
  const [says, setSays] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) {
        /* iPhone : possible seulement depuis l'icône posée sur l'écran d'accueil */
        return setMode(/iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 ? "home" : "none");
      }
      if (Notification.permission === "denied") return setMode("refused");
      const r = await navigator.serviceWorker.getRegistration("/gestion");
      setMode((await r?.pushManager.getSubscription()) ? "on" : "off");
    })().catch(() => setMode("none"));
  }, []);

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setSays("");
    await work().catch(() => setSays("Cela n'a pas marché. Réessayez dans un instant."));
    setBusy(false);
  };
  const start = () =>
    run(async () => {
      const said = await Notification.requestPermission();
      if (said !== "granted") return setMode(said === "denied" ? "refused" : "off");
      await navigator.serviceWorker.register("/gestion-sw.js", { scope: "/gestion" });
      const { key } = await post<{ key: string }>("/api/admin", { do: "push.key" });
      const reg = await ready();
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
      const r = await post("/api/admin", { do: "push.on", endpoint: sub.endpoint });
      if (r.error) {
        await sub.unsubscribe();
        throw new Error(r.error);
      }
      setMode("on");
      setSays("C'est prêt : cet appareil vous prévient à chaque demande.");
    });
  const stop = () =>
    run(async () => {
      const sub = await (await navigator.serviceWorker.getRegistration("/gestion"))?.pushManager.getSubscription();
      if (sub) {
        await post("/api/admin", { do: "push.off", endpoint: sub.endpoint });
        await sub.unsubscribe();
      }
      setMode("off");
    });
  const test = () =>
    run(async () => {
      const r = await post<{ sent?: number }>("/api/admin", { do: "push.test" });
      setSays(r.sent ? "Notification envoyée. Elle arrive dans quelques secondes." : "Aucun appareil n'a pu être prévenu. Désactivez puis réactivez les notifications.");
    });

  if (mode === "wait" || (!full && (mode === "none" || (mode === "on" && !says)))) return null;
  return (
    <div className="man-bell">
      {mode === "home" && (
        <p>
          <b>Être prévenu sur ce téléphone :</b> touchez Partager, puis « Sur l'écran d'accueil ». Ouvrez Gestion depuis cette icône et activez les notifications.
        </p>
      )}
      {mode === "none" && <p>Ce navigateur ne sait pas recevoir de notifications.</p>}
      {mode === "refused" && <p>Les notifications sont bloquées pour ce site. Autorisez-les dans les réglages du navigateur, puis rechargez la page.</p>}
      {mode === "off" && (
        <>
          <p>Être prévenu sur cet appareil à chaque nouvelle demande.</p>
          <button type="button" className="btn btn-acid" onClick={start} disabled={busy}>
            Activer les notifications
          </button>
        </>
      )}
      {mode === "on" && full && (
        <>
          <p>Cet appareil est prévenu à chaque demande, paiement ou rétractation.</p>
          <button type="button" className="btn btn-line" onClick={test} disabled={busy}>
            Essayer
          </button>
          <button type="button" className="btn btn-line" onClick={stop} disabled={busy}>
            Désactiver
          </button>
        </>
      )}
      <p role="status">{says}</p>
    </div>
  );
}

/* attend que le service de ce site soit actif : `ready` ne vaut que pour la page déjà couverte */
async function ready() {
  const reg = (await navigator.serviceWorker.getRegistration("/gestion"))!;
  const w = reg.active ?? reg.waiting ?? reg.installing;
  if (w && w.state !== "activated")
    await new Promise<void>((ok) =>
      w.addEventListener("statechange", () => {
        if (w.state === "activated") ok();
      })
    );
  return reg;
}
