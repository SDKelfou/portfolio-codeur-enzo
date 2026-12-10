import { useRef } from "react";
import type { ReactNode } from "react";
import type { Pose } from "../lib/scene";
import { useScene } from "../lib/useScene";

export default function PageHero({
  index,
  label,
  title,
  lead,
  pose,
  stage,
  children,
}: {
  index: string;
  label: string;
  title: string;
  lead: string;
  pose?: Pose;
  stage?: ReactNode;
  children?: ReactNode;
}) {
  const secRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useScene(secRef, canvasRef, pose ?? "gallery");
  return (
    <section ref={secRef} className="tone-base phero" aria-labelledby="page-heading" data-pose={stage ? "ring" : pose ?? "flat"}>
      <div className="wrap phero-grid">
        <div className="phero-text">
          <p className="hud sec-index phero-index">
            <span>{index}</span>
            {label}
          </p>
          <h1 id="page-heading" className="display phero-title">
            {title}
          </h1>
          <p className="phero-lead">{lead}</p>
          {children}
        </div>
        {stage ??
          (pose && (
            <div className="phero-stage" aria-hidden="true">
              <canvas ref={canvasRef} className="phero-canvas" />
            </div>
          ))}
      </div>
    </section>
  );
}
