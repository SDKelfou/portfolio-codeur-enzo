import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Card, Cross, List, Search, Star, User } from "@getpapillon/papicons";
import { previewHome, previewPages } from "../../server/brief/catalog.js";
import { label, picked, str } from "./model";
import type { Answers } from "./model";
import { FONTS, Over, bright, colorsOf, iconOf } from "./parts";
import type { Words } from "./words";

/* Le site du client, dessiné avec ses réponses. Les textes à venir restent des lignes : rien n'est inventé à sa place. */

/* Allure de chaque style : couleurs par défaut, écriture, arrondi, accueil. Les choix du client passent toujours devant. */
type Look = { c: string[]; f: string; r: number; hero: "split" | "cover" | "type" };
const LOOKS: Record<string, Look> = {
  minimaliste: { c: ["#ffffff", "#141414", "#141414", "#a3a3a3", "#efefec"], f: "clean", r: 0, hero: "type" },
  moderne: { c: ["#ffffff", "#101828", "#1c64f2", "#a9ccff", "#e8f1ff"], f: "clean", r: 1.2, hero: "split" },
  premium: { c: ["#100e0c", "#f3ead9", "#c9a45c", "#5a4a30", "#2a241c"], f: "fashion", r: 0, hero: "cover" },
  gaming: { c: ["#0a0714", "#f2eeff", "#7cff3a", "#ff2e88", "#2b1c52"], f: "poster", r: 0, hero: "cover" },
  futuriste: { c: ["#070b1f", "#e9efff", "#5ce1ff", "#7b5cff", "#1a2350"], f: "clean", r: 1.8, hero: "cover" },
  corporate: { c: ["#ffffff", "#0b2447", "#0b4bd0", "#a9c4ef", "#eef3fb"], f: "clean", r: 0.4, hero: "split" },
  brutaliste: { c: ["#ffffff", "#000000", "#ff3b1f", "#000000", "#ffe600"], f: "poster", r: 0, hero: "type" },
  artistique: { c: ["#fbf3e6", "#2a1a3a", "#d94820", "#2b6cb0", "#f3c948"], f: "hand", r: 2.4, hero: "split" },
  editorial: { c: ["#faf8f3", "#171512", "#8c2f1b", "#cbb89c", "#e9e4d8"], f: "fashion", r: 0, hero: "type" },
  ecommerce: { c: ["#ffffff", "#151515", "#d9430d", "#ffd9c7", "#f5f2ee"], f: "clean", r: 0.8, hero: "split" },
  cartoon: { c: ["#fff4c9", "#1d1440", "#ff5d8f", "#3ec6ff", "#ffd23e"], f: "round", r: 2, hero: "split" },
  tech: { c: ["#f8f9fc", "#0f172a", "#5b4bd6", "#c7c2f5", "#e6e8f5"], f: "clean", r: 1, hero: "split" },
  dark: { c: ["#141518", "#eceef2", "#7cc4ff", "#3a4350", "#24272d"], f: "clean", r: 0.8, hero: "split" },
  colore: { c: ["#fff8d6", "#1a1036", "#ff3d6e", "#ffc800", "#2b5cff"], f: "wide", r: 1.4, hero: "cover" },
  naturel: { c: ["#f1f3e9", "#22301c", "#4f7a3a", "#a9bf8d", "#d8b46a"], f: "warm", r: 2.2, hero: "split" },
};
const BASE: Look = { c: ["#ffffff", "#141414", "#141414", "#c9c9c9", "#ececec"], f: "wide", r: 0.8, hero: "split" };

export function lookOf(a: Answers) {
  const style = picked(a, "styles")[0];
  const base = LOOKS[style] ?? BASE;
  const p = str(a, "palette");
  const own = p && p !== "unsure" && (p !== "custom" || a.colors);
  const f = str(a, "font");
  return { ...base, style, c: own ? colorsOf(a) : base.c, f: f && f !== "unsure" ? f : base.f };
}

const pagesOf = previewPages as (a: Answers) => string[];
const sectionsOf = previewHome as (a: Answers) => string[];

const Lines = ({ n = 3 }: { n?: number }) => (
  <span className="lv-lines">
    {Array.from({ length: n }, (_, i) => (
      <i key={i} />
    ))}
  </span>
);

function Section({ id, title, cta }: { id: string; title: string; cta: string }) {
  const pic = (n: number) => <span key={n} className="lv-ph" data-n={n} />;
  const body: Record<string, () => ReactNode> = {
    about: () => (
      <div className="lv-two">
        {pic(2)}
        <Lines n={5} />
      </div>
    ),
    services: () => (
      <div className="lv-rows">
        {[0, 1, 2].map((i) => (
          <div key={i}>
            <em />
            <Lines n={2} />
            <u />
          </div>
        ))}
      </div>
    ),
    shop: () => (
      <div className="lv-goods">
        {[2, 3, 4, 1].map((n) => (
          <div key={n}>
            {pic(n)}
            <i />
            <em />
          </div>
        ))}
      </div>
    ),
    product: () => (
      <div className="lv-two">
        {pic(2)}
        <div>
          <Lines n={4} />
          <b className="lv-btn">{cta}</b>
        </div>
      </div>
    ),
    cart: () => (
      <div className="lv-cart">
        {[2, 3].map((n) => (
          <div key={n}>
            {pic(n)}
            <Lines n={2} />
            <em />
          </div>
        ))}
        <b className="lv-btn">{title}</b>
      </div>
    ),
    checkout: () => (
      <div className="lv-form">
        <i />
        <i />
        <i className="half" />
        <i className="half" />
        <b className="lv-btn">{title}</b>
      </div>
    ),
    portfolio: () => (
      <div className="lv-wall">
        {[1, 2, 3, 4].map((n) => pic(n))}
      </div>
    ),
    blog: () => (
      <div className="lv-cards">
        {[3, 4, 2].map((n) => (
          <div key={n}>
            {pic(n)}
            <Lines n={2} />
          </div>
        ))}
      </div>
    ),
    faq: () => (
      <div className="lv-faq">
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <i style={{ width: `${[62, 48, 70, 40][i]}%` }} />
            <em>+</em>
          </div>
        ))}
      </div>
    ),
    booking: () => (
      <div className="lv-book">
        <div className="lv-cal">
          {Array.from({ length: 28 }, (_, i) => (
            <i key={i} data-on={i === 16 || undefined} data-off={i % 7 > 4 || undefined}>
              {i + 1}
            </i>
          ))}
        </div>
        <div className="lv-hours">
          {["9:00", "10:30", "14:00", "16:30"].map((h) => (
            <i key={h} data-on={h === "14:00" || undefined}>
              {h}
            </i>
          ))}
        </div>
      </div>
    ),
    account: () => (
      <div className="lv-rows lv-user">
        <div>
          <User size={24} />
          <Lines n={2} />
        </div>
        {[0, 1].map((i) => (
          <div key={i}>
            <em />
            <Lines n={1} />
            <u />
          </div>
        ))}
      </div>
    ),
    dashboard: () => (
      <div className="lv-board">
        <div className="lv-bars">
          {[38, 55, 47, 70, 62, 88, 100].map((h) => (
            <i key={h} style={{ height: `${h}%` }} />
          ))}
        </div>
        <Lines n={3} />
        <Lines n={3} />
      </div>
    ),
    reviews: () => (
      <div className="lv-cards lv-says">
        {[0, 1, 2].map((i) => (
          <div key={i}>
            <span>
              {[0, 1, 2, 3, 4].map((k) => (
                <Star key={k} size={14} />
              ))}
            </span>
            <Lines n={3} />
          </div>
        ))}
      </div>
    ),
    contact: () => (
      <div className="lv-two">
        <div className="lv-form">
          <i />
          <i />
          <i className="tall" />
          <b className="lv-btn">{title}</b>
        </div>
        <svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid slice" className="lv-map">
          <path d="M-5 60L70 40 205 75M60-5L85 155M150-5L120 155M-5 120L205 105" />
          <circle cx="100" cy="66" r="13" />
          <circle cx="100" cy="66" r="4.500" />
        </svg>
      </div>
    ),
  };
  return (
    <section className="lv-s" data-s={id}>
      <h3>{title}</h3>
      {(body[id] ?? body.about)()}
    </section>
  );
}

export function Site({ a, w, on = "tel", page = "home", name: cls }: { a: Answers; w: Words; on?: "tel" | "desk"; page?: string; name?: string }) {
  const l = lookOf(a);
  const [bg, ink, main, second, third] = l.c;
  const sector = str(a, "sector");
  const Icon = iconOf("sector", sector);
  const name = str(a, "name") || w.ui.sample;
  const pages = pagesOf(a);
  const f = picked(a, "features");
  const cta = (w.live.cta as Record<string, string>)[str(a, "goal") || "unsure"];
  const title = (id: string) => (id === "reviews" ? label(w, "features", id) : label(w, "pages", id));
  const list = page === "home" ? sectionsOf(a) : [page];
  const style = { "--l-bg": bg, "--l-ink": ink, "--l-main": main, "--l-on": bright(main) ? "#111" : "#fff", "--l-2": second, "--l-3": third, "--l-r": l.r, "--l-in": bright(bg) ? "7%" : "11%" } as CSSProperties;
  const h = FONTS[l.f] ?? FONTS.wide;

  /* la rubrique qui vient d'arriver se montre */
  const box = useRef<HTMLDivElement>(null);
  const before = useRef<string[] | null>(null);
  const now = list.join();
  useLayoutEffect(() => {
    const was = before.current;
    const cur = now.split(",");
    before.current = cur;
    const el = box.current;
    if (!was || !el) return;
    const fresh = cur.filter((x) => !was.includes(x)).at(-1);
    const to = fresh ? el.querySelector<HTMLElement>(`[data-s="${fresh}"]`) : null;
    el.scrollTo({ top: to ? to.offsetTop - el.clientHeight * 0.12 : 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [now]);
  const seen = `${l.style}${bg}${main}${l.f}${name}${sector}`;
  const first = useRef(seen);
  useEffect(() => {
    if (first.current === seen) return;
    first.current = seen;
    box.current?.scrollTo({ top: 0, behavior: "instant" });
  }, [seen]);

  return (
    <div className={`live ${cls ?? ""}`} data-on={on} ref={box} aria-hidden="true" style={style}>
      <div className="lv" data-look={l.style} data-3d={["illus3d", "object3d", "world3d"].includes(str(a, "render")) || undefined} data-depth={str(a, "render") === "depth" || undefined}>
        <header>
          <b style={h}>{name}</b>
          <nav>
            {pages.filter((p) => !["home", "product", "cart", "checkout"].includes(p)).slice(0, 5).map((p) => (
              <span key={p} data-now={p === page || undefined}>
                {title(p)}
              </span>
            ))}
          </nav>
          {picked(a, "langs").length > 1 && <small>{picked(a, "langs").filter((x) => x !== "other").slice(0, 3).join(" ").toUpperCase()}</small>}
          {f.includes("search") && <Search size={18} />}
          {(f.includes("login") || f.includes("members") || pages.includes("account")) && <User size={18} />}
          {sectionsOf(a).includes("shop") && <Card size={18} />}
          <List size={20} className="lv-menu" />
        </header>
        {page === "home" && (
          <section className="lv-hero" data-hero={l.hero} data-empty={!sector || undefined}>
            <div>
              <h2 style={h} key={`${sector}${l.f}`}>
                {sector ? (w.live.say as Record<string, string>)[sector] : w.ui.hello}
              </h2>
              {str(a, "sectorText") ? <p>{str(a, "sectorText")}</p> : <Lines n={2} />}
              {(a.site || a.goal) && (
                <b className="lv-btn" key={cta}>
                  {cta}
                </b>
              )}
            </div>
            <span className="lv-pic">
              <i />
              <i />
              {Icon && <Icon key={sector} size={40} />}
            </span>
          </section>
        )}
        <div className="lv-body" style={{ "--h-font": h.fontFamily } as CSSProperties}>
          {list.map((id) => (
            <Section key={id} id={id} title={title(id)} cta={cta} />
          ))}
        </div>
        <footer>
          <b style={h}>{name}</b>
          <Lines n={2} />
        </footer>
      </div>
    </div>
  );
}

/* Ordinateur et téléphone côte à côte. Un appui l'ouvre en grand. */
export const Pair = ({ a, w, open }: { a: Answers; w: Words; open: () => void }) => (
  <div className="pair">
    <Site a={a} w={w} on="desk" />
    <Site a={a} w={w} on="tel" />
    <See w={w} open={open} />
  </div>
);

/* le bouton recouvre le dessin : les faux textes du site n'entrent pas dans son nom */
export const See = ({ w, open }: { w: Words; open: () => void }) => <button type="button" className="see" onClick={open} aria-label={w.live.see} />;

/* En grand : on parcourt chaque page, sur téléphone ou sur ordinateur. */
export function Big({ a, w, onClose, more }: { a: Answers; w: Words; onClose: () => void; more?: ReactNode }) {
  const [on, setOn] = useState<"tel" | "desk">("tel");
  const [page, setPage] = useState("home");
  const pages = pagesOf(a);
  const cur = pages.includes(page) ? page : "home";
  return (
    <Over
      name={str(a, "name") || w.ui.sample}
      w={w}
      onClose={onClose}
      bar={
        <>
          <div className="big-on" role="group" aria-label={w.live.see}>
            {(["tel", "desk"] as const).map((x) => (
              <button key={x} type="button" aria-pressed={on === x} onClick={() => setOn(x)}>
                {x === "tel" ? w.ui.tel : w.ui.desk}
              </button>
            ))}
          </div>
          {more}
        </>
      }
    >
      <div className="big">
        <div className="big-pages" role="group" aria-label={w.f.pages}>
          {(pages.includes("home") ? pages : ["home", ...pages]).map((p) => (
            <button key={p} type="button" aria-pressed={p === cur} onClick={() => setPage(p)}>
              {label(w, "pages", p)}
            </button>
          ))}
        </div>
        <Site key={`${on}${cur}`} a={a} w={w} on={on} page={cur} name="big-site" />
        <p>{w.ui.mood}</p>
      </div>
    </Over>
  );
}

export const Hide = ({ w, onHide }: { w: Words; onHide: () => void }) => (
  <button type="button" className="pair-x" onClick={onHide} aria-label={w.live.hide}>
    <Cross size={18} aria-hidden="true" />
  </button>
);
