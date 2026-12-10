import { useEffect } from "react";
import type { RefObject } from "react";
import { trackScroll } from "./motion";
import type { Pose, Scene } from "./scene";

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
      import("./scene").then((m) => {
        if (dead) return;
        scene = m.mountScene(canvas, { reduced, pose });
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
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const idle = w.requestIdleCallback ? w.requestIdleCallback(boot, { timeout: pinned ? 1500 : 600 }) : window.setTimeout(boot, 120);

    return () => {
      dead = true;
      if (!w.requestIdleCallback) window.clearTimeout(idle);
      sec.removeEventListener("progress", onProgress);
      untrack();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("enzo:theme", onTheme);
      scene?.destroy();
    };
  }, [secRef, canvasRef, pose]);
}
