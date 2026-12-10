import { useEffect, useRef } from "react";
import { useI18n } from "../i18n";
import { useLocation, useRouter } from "wouter";
import { withPageTransition } from "../lib/pageTransition";
import { scrollToEl } from "../lib/motion";
import { PROJECTS } from "../lib/projects";

const COLS = 16;
const ROWS = 3;

type Card = { src: string; name: string; href: string; ext: boolean };

export default function ProjectRing() {
  const { t } = useI18n();
  const [, nav] = useLocation();
  const { base } = useRouter();
  const go = useRef(() => {});
  go.current = () =>
    withPageTransition(
      () => nav("/methode#maquettes"),
      () => {
        const el = document.getElementById("maquettes");
        if (el) scrollToEl(el, false);
      }
    );
  const stageRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  const cards: Card[] = [
    ...PROJECTS.map((p) => ({ src: p.image.replace("-hd.webp", ".webp"), name: p.name, href: p.href, ext: p.external })),
    ...[1, 2, 3, 4].map((i) => ({ src: `/projets/maquettes/leos-${i}-s.webp`, name: t.work.ringMockup, href: `${base}/methode#maquettes`, ext: false })),
  ];
  const cells = Array.from({ length: COLS * ROWS }, (_, k) => {
    const c = k % COLS;
    const r = Math.floor(k / COLS);
    return { c, r, card: cards[(c * ROWS + r * 4) % cards.length] };
  });

  useEffect(() => {
    const stage = stageRef.current;
    const ring = ringRef.current;
    if (!stage || !ring) return;
    const els = Array.from(ring.querySelectorAll<HTMLElement>("[data-cell]"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = 360 / COLS;
    let R = 800;
    let cw = 260;
    let ch = 162;
    let rot = -step * 0.5;
    let vel = 0;
    let tilt = 0;
    let tiltT = 0;
    let drag = false;
    let moved = 0;
    let lastX = 0;
    let raf = 0;
    let last = performance.now();
    let visible = false;

    const size = () => {
      const w = stage.clientWidth;
      R = Math.max(520, w * 0.62);
      cw = (R * 2 * Math.PI) / COLS - 14;
      ch = cw * 0.625;
      stage.style.setProperty("--cw", `${cw}px`);
      stage.style.setProperty("--ch", `${ch}px`);
      stage.style.perspective = `${R * 0.95}px`;
    };

    const place = () => {
      const zc = R * 0.62;
      ring.style.transform = `translateZ(${zc}px) rotateX(${tilt}deg)`;
      for (const el of els) {
        const c = Number(el.dataset.c);
        const r = Number(el.dataset.r);
        let a = c * step + rot;
        a = ((((a + 180) % 360) + 360) % 360) - 180;
        if (Math.abs(a) > 78) {
          el.style.visibility = "hidden";
          continue;
        }
        el.style.visibility = "visible";
        const y = (r - (ROWS - 1) / 2) * (ch + 14);
        el.style.transform = `translateY(${y}px) rotateY(${a}deg) translateZ(${-R}px)`;
        el.style.opacity = String(Math.max(0, Math.min(1, (78 - Math.abs(a)) / 22)));
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!drag) {
        vel *= Math.pow(0.04, dt);
        rot += vel * dt + (reduced ? 0 : 3.2 * dt);
      }
      tilt += (tiltT - tilt) * Math.min(1, dt * 4);
      place();
      raf = visible ? requestAnimationFrame(loop) : 0;
    };
    const run = () => {
      if (!raf && visible) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    const down = (e: PointerEvent) => {
      drag = true;
      moved = 0;
      lastX = e.clientX;
      vel = 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse") {
        const b = stage.getBoundingClientRect();
        tiltT = ((e.clientY - b.top) / b.height - 0.5) * -6;
      }
      if (!drag) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      moved += Math.abs(dx);
      if (moved > 6) stage.setPointerCapture?.(e.pointerId);
      const d = dx * (360 / (2 * Math.PI * R)) * 1.4;
      rot += d;
      vel = d * 60;
      if (reduced) place();
    };
    const up = () => {
      drag = false;
    };
    const click = (e: MouseEvent) => {
      if (moved > 6) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[data-cell]");
      if (a && a.dataset.int === "1") {
        e.preventDefault();
        go.current();
      }
    };

    size();
    place();
    const ro = new ResizeObserver(() => {
      size();
      place();
    });
    ro.observe(stage);
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      run();
    });
    io.observe(stage);
    stage.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    stage.addEventListener("click", click, true);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      stage.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      stage.removeEventListener("click", click, true);
    };
  }, []);

  return (
    <div className="ring-wrap">
      <div ref={stageRef} className="ring-stage" aria-hidden="true">
        <div ref={ringRef} className="ring">
          {cells.map(({ c, r, card }) => {
            const internal = !card.ext && !card.href.startsWith("/exemples/");
            return (
              <a
                key={`${c}-${r}`}
                data-cell
                data-c={c}
                data-r={r}
                data-int={internal ? "1" : undefined}
                className="ring-card"
                href={card.href}
                tabIndex={-1}
                draggable={false}
                {...(card.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                <img src={card.src} alt="" width={800} height={500} decoding="async" draggable={false} />
                <span className="hud ring-name">{card.name}</span>
              </a>
            );
          })}
        </div>
      </div>
      <p className="hud ring-hint">{t.work.ringHint}</p>
    </div>
  );
}
