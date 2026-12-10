import { useEffect } from "react";
import type { RefObject } from "react";
import { trackScroll } from "./motion";
import type { Pose, Scene } from "./scene";

let interacted = false;

export function useScene(secRef: RefObject<HTMLElement | null>, canvasRef: RefObject<HTMLCanvasElement | null>, pose: Pose) {
  useEffect(() => {
    const sec = secRef.current;
    const canvas = canvasRef.current;
    if (!sec || !canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pinned = pose === "site";
    let scene: Scene | null = null;
    let progress = 0;
    let drift = 0;
    let dead = false;

    const onProgress = (e: Event) => {
      if (pinned) {
        progress = (e as CustomEvent<number>).detail;
        scene?.setProgress(progress);
        return;
      }
      const r = sec.getBoundingClientRect();
      drift = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
      scene?.setDrift(drift);
    };
    sec.addEventListener("progress", onProgress);
    const untrack = trackScroll(sec, pinned ? "pin" : "pass");

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      scene?.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    };
    const onTheme = () => window.setTimeout(() => scene?.refreshColors(), 30);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("enzo:theme", onTheme);

    const boot = () =>
      import("./scene").then(async (m) => {
        if (dead) return;
        const made = await m.mountScene(canvas, { reduced, pose });
        if (dead) {
          made?.destroy();
          return;
        }
        scene = made;
        if (!scene) {
          sec.classList.add("no-gl");
          return;
        }
        if (pinned) scene.setProgress(progress);
        else {
          scene.setDrift(drift);
          window.setTimeout(() => scene?.setProgress(1), 120);
        }
      });
    let booted = false;
    const kick = () => {
      if (booted) return;
      booted = true;
      interacted = true;
      EVENTS.forEach((n) => window.removeEventListener(n, kick));
      boot();
    };
    const EVENTS = ["pointermove", "pointerdown", "touchstart", "wheel", "scroll", "keydown"];
    if (interacted) kick();
    else EVENTS.forEach((n) => window.addEventListener(n, kick, { passive: true, once: true }));

    return () => {
      dead = true;
      EVENTS.forEach((n) => window.removeEventListener(n, kick));
      sec.removeEventListener("progress", onProgress);
      untrack();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("enzo:theme", onTheme);
      scene?.destroy();
    };
  }, [secRef, canvasRef, pose]);
}
