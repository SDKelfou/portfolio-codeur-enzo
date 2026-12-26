import { act, awake } from "../lib/measure";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Cross } from "@getpapillon/papicons";
import { useLocation } from "wouter";
import { useI18n } from "../i18n";
import { DEMOS, bySlug } from "../lib/projects";
import { makeWish } from "../lib/wish";
import { onOpenDemo } from "../lib/viewer";

export default function DemoViewer() {
  const { t } = useI18n();
  const v = t.viewer;
  const [, navigate] = useLocation();
  const [slug, setSlug] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [phone, setPhone] = useState(false);
  const [scale, setScale] = useState(1);
  const ref = useRef<HTMLDialogElement>(null);
  const depth = useRef(0);

  const show = (s: string) => {
    setReady(false);
    setSlug(s);
  };

  useEffect(
    () =>
      onOpenDemo((s) => {
        history.pushState({ demo: true }, "");
        depth.current = history.length;
        show(s);
      }),
    []
  );

  useEffect(() => {
    const fit = () => setScale(Math.min(1, window.innerWidth / 1280));
    setPhone(window.innerWidth < 900);
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!slug || !d) return;
    if (!d.open) d.showModal();
    document.documentElement.classList.add("is-viewing");
    const pop = () => {
      if (!history.state?.demo) setSlug(null);
    };
    window.addEventListener("popstate", pop);
    return () => {
      window.removeEventListener("popstate", pop);
      document.documentElement.classList.remove("is-viewing");
    };
  }, [slug]);

  const close = useCallback(() => {
    if (history.state?.demo && history.length === depth.current) history.back();
    else setSlug(null);
  }, []);

  const leave = useCallback(
    (to: string) => {
      setSlug(null);
      navigate(to, { replace: true });
      window.scrollTo(0, 0);
    },
    [navigate]
  );

  if (!slug) return null;
  const p = bySlug([slug])[0];
  const next = DEMOS[(DEMOS.indexOf(slug) + 1) % DEMOS.length];

  return (
    <dialog
      ref={ref}
      className="viewer"
      data-phone={phone}
      data-over={`exemple-${slug}`}
      style={{ "--k": scale } as React.CSSProperties}
      aria-label={p.name}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="viewer-top">
        <p>
          <b>{p.name}</b> <span>{t.work.example}</span>
        </p>
        <div className="viewer-size" role="group" aria-label={p.name}>
          <button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}>
            {v.desk}
          </button>
          <button type="button" aria-pressed={phone} onClick={() => setPhone(true)}>
            {v.phone}
          </button>
        </div>
      </div>
      <div className="viewer-stage" aria-busy={!ready}>
        <iframe
          key={slug}
          src={p.href}
          title={`${p.name}, ${t.work.example}`}
          data-ready={ready}
          onLoad={(e) => {
            setReady(true);
            const doc = e.currentTarget.contentDocument;
            for (const w of ["scroll", "pointerdown", "pointermove"]) doc?.addEventListener(w, awake, { passive: true, capture: true });
            /* un lien de la démo vers le portfolio referme la démo au lieu d'ouvrir le portfolio dedans */
            doc?.addEventListener(
              "click",
              (ev) => {
                const a = (ev.target as Element | null)?.closest?.("a");
                if (!a || a.origin !== window.location.origin || a.pathname.startsWith("/exemples/")) return;
                ev.preventDefault();
                ev.stopPropagation();
                leave(a.pathname);
              },
              true
            );
          }}
        />
        {!ready && <img src={p.image.replace("-hd.webp", ".webp")} alt="" className="viewer-wait" />}
      </div>
      <div className="viewer-bar">
        <button type="button" onClick={close}>
          <Cross size={20} aria-hidden="true" />
          {v.close}
        </button>
        <button
          type="button"
          className="viewer-want"
          onClick={() => {
            act("configurateur");
            makeWish({ like: v.like.replace("{x}", p.name) });
            leave("/configurateur");
          }}
        >
          {t.nav.cta}
        </button>
        <button type="button" onClick={() => show(next)}>
          {t.simple.next}
          <ArrowRight size={20} aria-hidden="true" />
        </button>
      </div>
    </dialog>
  );
}
