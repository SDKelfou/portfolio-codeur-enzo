import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { ArrowLeft, ArrowRight, Bell, Calendar, Card, Chair, Check, Code, Cross, Crown, Cutlery, Dots, Emoji, Filter, Gallery, Gears, Globe, Grid, Heart, Home, Info, List, Lock, Mail, MapPin, Newspaper, Palette, Paper, Pen, Pillar, Plus, Search, Sparkles, Star, Tasks, TextBubble, User, Walk } from "@getpapillon/papicons";
import { PALETTES } from "../../server/brief/catalog.js";
import { idsOf, label, maxOf, picked, useBackClose } from "./model";
import type { Answers, ChoiceKey } from "./model";
import type { Words } from "./words";
import Mic from "./Mic";

export interface StepProps {
  a: Answers;
  w: Words;
  set: (k: string, v: Answers[string]) => void;
  toggle: (k: ChoiceKey, id: string) => void;
  next: () => void;
  /* réponses obligatoires de l'écran, et celles qui manquent après un essai */
  must?: string[];
  miss?: string[];
}

const ICONS: Record<string, Record<string, typeof Plus>> = {
  sector: { food: Cutlery, beauty: Sparkles, shop: Card, craft: Gears, health: Heart, advice: TextBubble, culture: Palette, sport: Walk, tech: Code, home: Home, club: User, other: Dots },
  goal: { present: Info, sell: Card, book: Calendar, leads: Mail, showcase: Gallery, gather: User, publish: Newspaper, unsure: Dots },
  audience: { locals: MapPin, families: Heart, young: Emoji, seniors: Chair, pros: Pillar, tourists: Globe, all: Star },
  features: { shop: Card, pay: Lock, booking: Calendar, forms: Paper, login: User, members: Crown, accounts: List, blog: Newspaper, comments: TextBubble, reviews: Star, gallery: Gallery, langs: Globe, search: Search, filters: Filter, notifs: Bell, dashboard: Grid, cms: Pen, custom: Tasks },
};
export const iconOf = (k: string, id: string) => ICONS[k]?.[id];

/* Liste de choix à toucher. */
export function Chips({ k, a, w, toggle, title, then, wide, only, miss }: { miss?: string[]; k: ChoiceKey; a: Answers; w: Words; toggle: StepProps["toggle"]; title?: string; then?: () => void; wide?: boolean; only?: string[] }) {
  const mine = picked(a, k);
  const many = maxOf(k) > 1;
  return (
    <fieldset className="bf-set" data-miss={miss?.includes(k) || undefined}>
      {title ? <legend>{title}</legend> : <legend className="sr-only">{(w.f as Record<string, string>)[k]}</legend>}
      {miss?.includes(k) && <p className="ask-err">{w.ui.must}</p>}
      <ul className="bf-chips" data-wide={wide || undefined}>
        {idsOf(k).filter((id) => !only || only.includes(id) || mine.includes(id)).map((id) => {
          const on = mine.includes(id);
          const Icon = iconOf(k, id) ?? (many ? (on ? Check : Plus) : null);
          return (
            <li key={id}>
              <button
                type="button"
                className="bf-chip"
                aria-pressed={on}
                onClick={() => {
                  toggle(k, id);
                  if (!on) then?.();
                }}
              >
                {Icon && <Icon size={20} aria-hidden="true" />}
                <span>{label(w, k, id)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

export function Field({ k, a, w, set, long, open, must, miss, ...rest }: { must?: string[]; miss?: string[]; k: string; a: Answers; w: Words; set: StepProps["set"]; long?: boolean; open?: boolean; placeholder?: string; maxLength: number; inputMode?: "url" | "numeric" | "text"; autoCapitalize?: string }) {
  const v = typeof a[k] === "string" ? (a[k] as string) : "";
  const [shown, setShown] = useState(Boolean(open || v));
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const name = (w.f as Record<string, string>)[k];
  const asked = useRef(false);
  useEffect(() => {
    if (shown && asked.current) ref.current?.focus();
  }, [shown]);
  if (!shown)
    return (
      <button
        type="button"
        className="bf-add"
        onClick={() => {
          asked.current = true;
          setShown(true);
        }}
      >
        <Plus size={18} aria-hidden="true" />
        {name}
      </button>
    );
  const p = { ref, "aria-required": must?.includes(k) || undefined, "aria-invalid": miss?.includes(k) || undefined, value: v, onChange: (e: { target: { value: string } }) => set(k, e.target.value || undefined), ...rest };
  const field = (
    <label className="bf-field" data-miss={miss?.includes(k) || undefined}>
      <span>
        {name} {!must?.includes(k) && <small>({w.ui.optional})</small>}
      </span>
      {long ? <textarea rows={2} {...p} /> : <input {...p} />}
      {miss?.includes(k) && <small className="ask-err">{w.ui.must}</small>}
    </label>
  );
  if (!long) return field;
  return (
    <div className="bf-say-in">
      {field}
      <Mic w={w} name={name} value={v} set={(x) => set(k, x || undefined)} max={rest.maxLength} />
    </div>
  );
}

/* Polices de démonstration : chargées seulement à cet écran. */
export const FONTS: Record<string, CSSProperties> = {
  wide: { fontFamily: "var(--font-display)", fontStretch: "125%", fontWeight: 800, textTransform: "uppercase", letterSpacing: "-0.01em" },
  clean: { fontFamily: "bf-clean", fontWeight: 650, letterSpacing: "-0.03em" },
  fashion: { fontFamily: "bf-fashion", fontWeight: 400, letterSpacing: "-0.02em" },
  fine: { fontFamily: "bf-fine", fontWeight: 500 },
  warm: { fontFamily: "bf-warm", fontWeight: 400, letterSpacing: "-0.01em" },
  round: { fontFamily: "bf-round", fontWeight: 700, letterSpacing: "-0.02em" },
  poster: { fontFamily: "bf-poster", fontWeight: 400, textTransform: "uppercase" },
  machine: { fontFamily: "bf-machine", fontWeight: 400, letterSpacing: "-0.04em" },
  hand: { fontFamily: "bf-hand", fontWeight: 400 },
};

export const bright = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((x) => (x / 255 <= 0.03928 ? x / 255 / 12.92 : ((x / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] > 0.19;
};
export function colorsOf(a: Answers): string[] {
  const p = typeof a.palette === "string" ? a.palette : "";
  if (p === "custom") {
    const c = a.colors;
    return ["#ffffff", "#141414", c?.main || "#0e0e10", c?.second || "#c9c9c9", c?.third || "#eeeeee"];
  }
  return (PALETTES as Record<string, string[]>)[p] ?? PALETTES.bw;
}

/* Petit site imaginaire aux couleurs et à l'écriture choisies. */
export function Mini({ colors, font = "wide", name, w, pages }: { colors: string[]; font?: string; name?: string; w: Words; pages?: string[] }) {
  const [bg, ink, main, second, third] = colors;
  const style = { "--m-bg": bg, "--m-ink": ink, "--m-main": main, "--m-on": bright(main) ? "#111" : "#fff", "--m-2": second, "--m-3": third } as CSSProperties;
  const f = FONTS[font] ?? FONTS.wide;
  return (
    <div className="mini" style={style} aria-hidden="true">
      <div className="mini-top">
        <b style={f}>{name || w.ui.sample}</b>
        {pages ? pages.slice(0, 4).map((p) => <span key={p}>{p}</span>) : [0, 1, 2].map((i) => <i key={i} />)}
      </div>
      <div className="mini-in">
        <p style={f}>{w.ui.hello}</p>
        <span>{w.ui.go}</span>
      </div>
      <div className="mini-art">
        <i />
        <i />
      </div>
    </div>
  );
}

/* Schéma d'une page : x, y, largeur, hauteur, force */
const WIRES: Record<string, number[][]> = {
  home: [[4, 14, 30, 6, 1], [4, 23, 20, 3, 0], [4, 30, 14, 6, 2], [40, 13, 36, 26, 0], [4, 44, 22, 10, 0], [29, 44, 22, 10, 0], [54, 44, 22, 10, 0]],
  about: [[4, 13, 28, 41, 0], [37, 14, 30, 6, 1], [37, 24, 39, 3, 0], [37, 30, 39, 3, 0], [37, 36, 30, 3, 0], [37, 46, 16, 7, 2]],
  services: [[4, 13, 34, 6, 1], [4, 24, 72, 7, 0], [4, 34, 72, 7, 0], [4, 44, 72, 7, 0], [68, 26, 5, 3, 2], [68, 36, 5, 3, 2], [68, 46, 5, 3, 2]],
  contact: [[4, 13, 26, 6, 1], [4, 24, 36, 6, 0], [4, 33, 36, 6, 0], [4, 43, 18, 8, 2], [46, 13, 30, 40, 0]],
  shop: [[4, 13, 22, 5, 1], [4, 22, 22, 15, 0], [29, 22, 22, 15, 0], [54, 22, 22, 15, 0], [4, 41, 22, 13, 0], [29, 41, 22, 13, 0], [54, 41, 22, 13, 2]],
  product: [[4, 13, 38, 41, 0], [47, 14, 28, 6, 1], [47, 24, 14, 4, 0], [47, 32, 29, 3, 0], [47, 45, 29, 8, 2]],
  cart: [[4, 13, 20, 6, 1], [4, 24, 46, 8, 0], [4, 35, 46, 8, 0], [55, 24, 21, 19, 0], [55, 46, 21, 8, 2]],
  checkout: [[4, 13, 26, 6, 1], [18, 24, 44, 7, 0], [18, 34, 21, 7, 0], [41, 34, 21, 7, 0], [18, 45, 44, 8, 2]],
  portfolio: [[4, 13, 40, 24, 0], [47, 13, 29, 15, 1], [47, 31, 29, 23, 0], [4, 40, 19, 14, 2], [25, 40, 19, 14, 0]],
  blog: [[4, 13, 24, 18, 0], [32, 14, 36, 5, 1], [32, 22, 44, 3, 0], [4, 36, 24, 18, 0], [32, 37, 30, 5, 1], [32, 45, 44, 3, 0]],
  faq: [[4, 13, 22, 6, 1], [4, 24, 72, 2, 0], [4, 29, 40, 3, 1], [4, 36, 72, 2, 0], [4, 41, 34, 3, 1], [4, 48, 72, 2, 0], [71, 28, 5, 5, 2], [71, 40, 5, 5, 2]],
  booking: [[4, 13, 26, 6, 1], ...[0, 1, 2, 3, 4].flatMap((x) => [0, 1, 2].map((y) => [4 + x * 9, 24 + y * 10, 7, 8, x === 2 && y === 1 ? 2 : 0])), [54, 24, 22, 7, 0], [54, 34, 22, 7, 0], [54, 45, 22, 8, 2]],
  account: [[4, 13, 16, 41, 0], [25, 14, 24, 6, 1], [25, 25, 51, 8, 0], [25, 36, 51, 8, 0], [25, 47, 18, 7, 2]],
  dashboard: [[4, 13, 22, 12, 0], [29, 13, 22, 12, 0], [54, 13, 22, 12, 2], [6, 44, 6, 10, 1], [16, 36, 6, 18, 1], [26, 40, 6, 14, 1], [36, 31, 6, 23, 1], [48, 31, 28, 23, 0]],
  other: [[4, 13, 72, 41, 0], [36, 24, 8, 20, 1], [30, 30, 20, 8, 1]],
};
export function Wire({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 80 58" className="wire" aria-hidden="true">
      <rect x="0" y="0" width="80" height="8" className="w1" />
      {WIRES[id].map(([x, y, l, h, k], i) => (
        <rect key={i} x={x} y={y} width={l} height={h} rx="1" className={`w${k}`} />
      ))}
    </svg>
  );
}

/* Chaque effet se joue deux fois puis s'arrête. */
export function Fx({ id, n }: { id: string; n: number }) {
  return (
    <div className={`fx fx-${id}`} key={n} aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <i key={i} style={{ "--i": i } as CSSProperties} />
      ))}
    </div>
  );
}

/* Fenêtre plein écran, refermable au clavier et avec le geste retour. */
export function Over({ name, w, onClose, children, bar }: { name: string; w: Words; onClose: () => void; children: ReactNode; bar?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useBackClose(true, onClose);
  useEffect(() => {
    ref.current?.showModal();
    document.documentElement.classList.add("is-viewing");
    return () => document.documentElement.classList.remove("is-viewing");
  }, []);
  return (
    <dialog
      ref={ref}
      className="over"
      aria-label={name}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="over-top">
        <h2>{name}</h2>
        <button type="button" onClick={close} aria-label={w.ui.close}>
          <Cross size={22} aria-hidden="true" />
        </button>
      </div>
      <div className="over-in">{children}</div>
      {bar && <div className="over-bar">{bar}</div>}
    </dialog>
  );
}

/* On passe d'une image à l'autre avec les flèches ou en glissant. */
export function useSwipe(go: (d: number) => void) {
  const x = useRef<[number, number] | null>(null);
  return {
    onTouchStart: (e: React.TouchEvent) => {
      x.current = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null;
    },
    onTouchEnd: (e: React.TouchEvent) => {
      if (!x.current) return;
      const dx = e.changedTouches[0].clientX - x.current[0];
      const dy = e.changedTouches[0].clientY - x.current[1];
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) go(dx < 0 ? 1 : -1);
    },
  };
}
export function Arrows({ w, go, children }: { w: Words; go: (d: number) => void; children: ReactNode }) {
  return (
    <>
      <button type="button" onClick={() => go(-1)} aria-label={w.ui.prev}>
        <ArrowLeft size={22} aria-hidden="true" />
      </button>
      {children}
      <button type="button" onClick={() => go(1)} aria-label={w.ui.following}>
        <ArrowRight size={22} aria-hidden="true" />
      </button>
    </>
  );
}
