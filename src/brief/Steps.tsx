import { useEffect, useRef, useState } from "react";
import { Check, Cross, Plus, Search, Trash } from "@getpapillon/papicons";
import { CHOICES, FILES, PALETTES, START, asks, cleanUrl, goodSiret, legalAsk, is3d, suggestPages } from "../../server/brief/catalog.js";
import { fill, newKey } from "../lib/pay";
import { openDemo } from "../lib/viewer";
import { bySlug } from "../lib/projects";
import { price } from "../lib/offers";
import { useI18n } from "../i18n";
import { FILES as TALK } from "../track/fileWords";
import { Bad, prepare } from "./files";
import { idsOf, label, picked, str } from "./model";
import type { Answers, Colors, FileRef, LinkRef } from "./model";
import { Arrows, Chips, FONTS, Field, Fx, Mini, Over, Wire, colorsOf, iconOf, useSwipe } from "./parts";
import type { StepProps } from "./parts";
import Media from "./Media";
import Mic from "./Mic";

export interface Shelf {
  urls: Record<string, string>;
  types: Record<string, string>;
  add: (key: string, b: Blob) => Promise<void>;
  drop: (key: string) => void;
  lost: number;
}
type Props = StepProps & { shelf: Shelf; pre: boolean; quick: boolean; say: (s: string) => void };

const len = { sectorText: 120, goalText: 400, audienceText: 300, name: 80, styleText: 600 };

const Sector = (p: Props) => (
  <>
    <Chips {...p} k="sector" />
    {asks(p.a, "sectorText") && (
      <div className="bf-fields" data-in>
        <Field {...p} k="sectorText" open maxLength={len.sectorText} placeholder={p.w.ph.sectorText} />
        <Field {...p} k="name" open maxLength={len.name} placeholder={p.w.ph.name} />
      </div>
    )}
  </>
);
/* --- Vitrine, boutique ou application --- */
/* la place du prix dans START, lue au moment d'afficher : la gestion peut le changer */
const SITES: Record<string, [string, number]> = { showcase: ["atelier-lune", 0], shop: ["tapage", 2], app: ["nexus", 3] };
function Site(p: Props) {
  const { a, w, toggle, next } = p;
  const { lang } = useI18n();
  return (
    <>
      <ul className="gal gal-wide gal-site">
        {Object.entries(SITES).map(([s, [demo, n]]) => (
          <li key={s} data-on={a.site === s || undefined}>
            <button
              type="button"
              className="gal-pick"
              aria-pressed={a.site === s}
              onClick={() => {
                toggle("site", s);
                if (a.site !== s) next();
              }}
            >
              <span className="gal-img">
                <img src={`/projets/${demo}.webp`} alt="" width={640} height={400} decoding="async" />
                <Check size={20} aria-hidden="true" />
              </span>
              <b>
                {label(w, "site", s)} <em className="tnum">{fill(w.ui.from, price(START[n], lang))}</em>
              </b>
              <small>{(w.d.site as Record<string, string>)[s]}</small>
            </button>
            {p.quick ? null : s === "app" ? (
              <a className="gal-try" href={bySlug([demo])[0].href} target="_blank" rel="noopener">
                {w.ui.tryIt}
              </a>
            ) : (
              <button type="button" className="gal-try" onClick={(e) => openDemo(e, demo)}>
                {w.ui.tryIt}
              </button>
            )}
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="bf-chip bf-solo"
        aria-pressed={a.site === "unsure"}
        onClick={() => {
          toggle("site", "unsure");
          if (a.site !== "unsure") next();
        }}
      >
        <span>{label(w, "site", "unsure")}</span>
      </button>
    </>
  );
}

/* Tout raconter librement : à la fin du parcours, ou à tout moment avec « Écrire ». */
export const Story = ({ a, w, set, sheet, quick }: { a: Answers; w: Props["w"]; set: Props["set"]; sheet?: boolean; quick?: boolean }) => {
  const area = useRef<HTMLTextAreaElement>(null);
  const story = str(a, "story");
  /* pendant la dictée, les derniers mots restent visibles */
  useEffect(() => {
    const el = area.current;
    if (el && document.activeElement !== el) el.scrollTop = el.scrollHeight;
  }, [story]);
  const box = (
    <label className="bf-field bf-story">
      <span className={sheet ? undefined : "sr-only"}>{sheet ? w.ui.writeHint : w.f.story}</span>
      <textarea ref={area} rows={sheet ? 8 : 5} value={story} onChange={(e) => set("story", e.target.value || undefined)} maxLength={8000} placeholder={w.ph.story} />
    </label>
  );
  const mic = <Mic w={w} name={w.f.story} value={str(a, "story")} set={(v) => set("story", v || undefined)} max={8000} big />;
  if (sheet)
    return (
      <div className="bf-sheet">
        {box}
        {mic}
      </div>
    );
  return (
    <div className="bf-tell">
      {mic}
      {box}
      <ul className="bf-cues">
        {w.cues.slice(0, quick ? 3 : undefined).map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </div>
  );
};
/* Le SIRET suffit à retrouver le nom, l'adresse et la forme juridique : on ne demande pas tout ça au client. */
const Legal = (p: Props) => {
  const { lang } = useI18n();
  const [left, setLeft] = useState(true);
  const digits = str(p.a, "siret").replace(/\D/g, "");
  /* ailleurs qu'en France, un autre numéro est normal */
  const wrong = left && !goodSiret(digits) && (digits.length === 14 || (lang === "fr" && str(p.a, "siret") !== ""));
  return (
    <>
      <Chips {...p} k="company" />
      {asks(p.a, "legalHave") && (
        <div data-in>
          {asks(p.a, "siret") && (
            <div onFocus={() => setLeft(false)} onBlur={() => setLeft(true)}>
              <Field {...p} k="siret" open maxLength={40} inputMode={lang === "fr" ? "numeric" : "text"} placeholder={lang === "fr" ? "123 456 789 00012" : undefined} />
              <p role="status" className="bf-hint">
                {wrong && p.w.siretBad}
              </p>
            </div>
          )}
          <Chips {...p} k="legalHave" title={p.w.f.legalHave} only={legalAsk(p.a)} />
          <Field {...p} k="legalText" long maxLength={500} />
        </div>
      )}
    </>
  );
};
const Files = (p: Props) => <Media a={p.a} w={p.w} set={p.set} toggle={p.toggle} />;
const Goal = (p: Props) => (
  <>
    <Chips {...p} k="goal" then={p.next} />
    <Field {...p} k="goalText" long maxLength={len.goalText} />
  </>
);
const Audience = (p: Props) => (
  <>
    <Chips {...p} k="audience" />
    <Field {...p} k="audienceText" long maxLength={len.audienceText} />
  </>
);

/* --- Galerie des styles --- */
const CATS: Record<string, string[]> = {
  calm: ["minimaliste", "moderne", "premium", "corporate", "editorial", "naturel"],
  bold: ["brutaliste", "artistique", "cartoon", "colore", "gaming"],
  digital: ["futuriste", "tech", "dark", "gaming"],
  sell: ["ecommerce", "premium", "moderne", "colore", "naturel"],
};
const styleOf = (w: Props["w"], id: string) => {
  const [text, marks] = (w.d.styles as Record<string, string[]>)[id];
  return { text, marks: marks.split("|") };
};

const FIRST = ["moderne", "naturel", "premium", "colore", "minimaliste", "cartoon"];
function Styles(p: Props) {
  const { a, w, toggle } = p;
  const [cat, setCat] = useState("all");
  const [zoom, setZoom] = useState<string | null>(null);
  const mine = picked(a, "styles");
  /* six styles très différents d'abord ; les autres d'un geste */
  const [all, setAll] = useState(!p.quick || mine.some((s) => !FIRST.includes(s)));
  const seen = all ? idsOf("styles").filter((s) => cat === "all" || CATS[cat].includes(s)) : FIRST;
  const go = (d: number) => setZoom((z) => (z ? seen[(seen.indexOf(z) + d + seen.length) % seen.length] : z));
  const swipe = useSwipe(go);
  const more = picked(a, "styleMore");
  return (
    <>
      {all && <div className="sort bf-sort" role="group" aria-label={w.f.styles}>
        {Object.entries(w.cats).map(([k, x]) => (
          <button key={k} type="button" aria-pressed={cat === k} onClick={() => setCat(k)}>
            {x}
          </button>
        ))}
      </div>}
      <ul className="gal gal-styles" key={cat}>
        {seen.map((s, i) => {
          const on = mine.includes(s);
          const { text } = styleOf(w, s);
          return (
            <li key={s} data-on={on || undefined}>
              <button type="button" className="gal-pick" aria-pressed={on} onClick={() => toggle("styles", s)}>
                <span className="gal-img">
                  <picture>
                    <source media="(min-width: 700px)" srcSet={`/styles/${s}.webp`} width={640} height={400} />
                    <img src={`/styles/${s}-m.webp`} alt="" width={468} height={960} loading={i < 4 ? "eager" : "lazy"} decoding="async" />
                  </picture>
                  <Check size={20} aria-hidden="true" />
                </span>
                <b>{label(w, "styles", s)}</b>
                <small>{text}</small>
              </button>
              <button type="button" className="gal-zoom" aria-label={`${w.ui.zoom}, ${label(w, "styles", s)}`} onClick={() => setZoom(s)}>
                <Search size={20} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
      {all ? (
        <Chips {...p} k="styleMore" />
      ) : (
        <>
          <button type="button" className="btn btn-line gal-all" onClick={() => setAll(true)}>
            <Plus size={18} aria-hidden="true" />
            {w.ui.styles}
          </button>
          <Chips {...p} k="styleMore" only={["unsure"]} />
        </>
      )}
      {(more.includes("mix") || more.includes("other")) && <Field {...p} k="styleText" long open maxLength={len.styleText} />}
      {zoom && (
        <Over
          name={label(w, "styles", zoom)}
          w={w}
          onClose={() => setZoom(null)}
          bar={
            <Arrows w={w} go={go}>
              <button type="button" className="btn btn-acid" aria-pressed={mine.includes(zoom)} onClick={() => toggle("styles", zoom)}>
                {mine.includes(zoom) && <Check size={18} aria-hidden="true" />}
                {mine.includes(zoom) ? w.ui.chosen : w.ui.choose}
              </button>
            </Arrows>
          }
        >
          <div className="show" key={zoom} {...swipe}>
            <img src={`/styles/${zoom}-hd.webp`} alt={`${label(w, "styles", zoom)}, ${w.ui.desk}`} width={1280} height={800} className="show-desk" />
            <img src={`/styles/${zoom}-m.webp`} alt={`${label(w, "styles", zoom)}, ${w.ui.tel}`} width={468} height={960} className="show-tel" />
            <div className="show-text">
              <p>{styleOf(w, zoom).text}</p>
              <ul>
                {styleOf(w, zoom).marks.map((x) => (
                  <li key={x}>
                    <Check size={18} aria-hidden="true" />
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Over>
      )}
    </>
  );
}

/* --- Rendu 2D ou 3D --- */
export const RENDERS: Record<string, string> = { flat: "/styles/moderne.webp", depth: "/styles/r-depth.webp", illus3d: "/styles/r-illus3d.webp", object3d: "/projets/bullo.webp", world3d: "/styles/r-world3d.webp" };
const TRY: Record<string, string> = { object3d: "ecume", world3d: "longjour" };
function Render(p: Props) {
  const { a, w, toggle } = p;
  return (
    <>
      <ul className="gal gal-wide">
        {idsOf("render")
          .filter((x) => x !== "unsure")
          .map((r, i) => (
            <li key={r} data-on={a.render === r || undefined}>
              <button type="button" className="gal-pick" aria-pressed={a.render === r} onClick={() => toggle("render", r)}>
                <span className="gal-img">
                  <img src={RENDERS[r]} alt="" width={640} height={400} loading={i < 3 ? "eager" : "lazy"} decoding="async" />
                  <Check size={20} aria-hidden="true" />
                </span>
                <b>{label(w, "render", r)}</b>
                <small>{(w.d.render as Record<string, string>)[r]}</small>
              </button>
              {TRY[r] && (
                <button type="button" className="gal-try" onClick={(e) => openDemo(e, TRY[r])}>
                  {w.ui.tryIt}
                </button>
              )}
            </li>
          ))}
      </ul>
      <button type="button" className="bf-chip bf-solo" aria-pressed={a.render === "unsure"} onClick={() => toggle("render", "unsure")}>
        <span>{label(w, "render", "unsure")}</span>
      </button>
      {is3d(a) && (
        <p className="bf-note" role="status">
          {w.ui.heavy}
        </p>
      )}
    </>
  );
}
const Space = (p: Props) => (
  <>
    <Chips {...p} k="what3d" title={p.w.f.what3d} />
    <Chips {...p} k="how3d" title={p.w.f.how3d} />
    <Field {...p} k="text3d" long maxLength={400} />
  </>
);

function Effects(p: Props) {
  const { a, w, toggle } = p;
  const [n, setN] = useState<Record<string, number>>({});
  const mine = picked(a, "effects");
  return (
    <>
      <ul className="gal gal-wide gal-fx" data-motion={str(a, "motion") || "moderate"}>
        {idsOf("effects").map((x) => (
          <li key={x} data-on={mine.includes(x) || undefined}>
            <button
              type="button"
              className="gal-pick"
              aria-pressed={mine.includes(x)}
              onClick={() => {
                toggle("effects", x);
                setN((v) => ({ ...v, [x]: (v[x] ?? 0) + 1 }));
              }}
            >
              <span className="gal-img">
                <Fx id={x} n={n[x] ?? 0} />
                <Check size={20} aria-hidden="true" />
              </span>
              <b>{label(w, "effects", x)}</b>
              <small>{(w.d.effects as Record<string, string>)[x]}</small>
            </button>
          </li>
        ))}
      </ul>
      {asks(a, "motion") && (
        <div data-in>
          <Chips {...p} k="motion" title={w.f.motion} then={() => setN((v) => Object.fromEntries(idsOf("effects").map((x) => [x, (v[x] ?? 0) + 1])))} />
        </div>
      )}
    </>
  );
}

/* --- Couleurs et écriture --- */
function Palettes(p: Props) {
  const { a, w, set, toggle } = p;
  const c: Colors = a.colors ?? { main: "#1c64f2", second: "#a9ccff", third: "#e8f1ff" };
  return (
    <>
      <ul className="gal gal-mini">
        {Object.keys(PALETTES).map((k) => (
          <li key={k} data-on={a.palette === k || undefined}>
            <button
              type="button"
              className="gal-pick"
              aria-pressed={a.palette === k}
              onClick={() => {
                toggle("palette", k);
                const [, , main, second, third] = (PALETTES as Record<string, string[]>)[k];
                /* point de départ si le client veut ensuite ses propres couleurs */
                if (a.palette !== "custom") set("colors", { main, second, third });
              }}
            >
              <span className="gal-img">
                <Mini colors={(PALETTES as Record<string, string[]>)[k]} name={str(a, "name")} w={w} />
                <Check size={20} aria-hidden="true" />
              </span>
              <b>{label(w, "palette", k)}</b>
            </button>
          </li>
        ))}
      </ul>
      <div className="bf-pair">
        {["custom", "unsure"].map((k) => (
          <button
            key={k}
            type="button"
            className="bf-chip bf-solo"
            aria-pressed={a.palette === k}
            onClick={() => {
              if (k === "custom" && !a.colors) set("colors", c);
              toggle("palette", k);
            }}
          >
            <span>{label(w, "palette", k)}</span>
          </button>
        ))}
      </div>
      {asks(a, "colors") && (
        <div className="bf-own" data-in>
          <Mini colors={colorsOf(a)} name={str(a, "name")} w={w} />
          <div>
            {(["main", "second", "third"] as const).map((k) => (
              <label key={k}>
                <input type="color" value={c[k] || "#ffffff"} onChange={(e) => set("colors", { ...c, [k]: e.target.value })} />
                {w.f[k]}
              </label>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
function Fonts({ a, w, toggle }: Props) {
  return (
    <>
      <ul className="bf-fonts">
        {Object.keys(FONTS).map((k) => (
          <li key={k}>
            <button type="button" aria-pressed={a.font === k} onClick={() => toggle("font", k)}>
              <b style={FONTS[k]}>{str(a, "name") || w.ui.sample}</b>
              <small>{label(w, "font", k)}</small>
              <Check size={20} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="bf-chip bf-solo" aria-pressed={a.font === "unsure"} onClick={() => toggle("font", "unsure")}>
        <span>{label(w, "font", "unsure")}</span>
      </button>
    </>
  );
}

/* --- Pages et fonctions --- */
const order = (l: string[]) => CHOICES.pages.ids.filter((x) => l.includes(x));
const preset = (a: Answers, scope: string) => order([...suggestPages(a), ...(scope === "full" ? ["about", "services", "portfolio", "faq", "blog"] : [])]);
function Pages(p: Props) {
  const { a, w, set, toggle, pre } = p;
  const mine = picked(a, "pages");
  return (
    <>
      <Chips
        {...p}
        k="scope"
        title={w.f.scope}
        toggle={(k, id) => {
          /* la liste suit la taille voulue tant que le client n'y a pas touché */
          const same = ["simple", "full"].some((s) => preset(a, s).join() === order(mine).join());
          if (same && a.scope !== id) set("pages", preset(a, id));
          toggle(k, id);
        }}
      />
      {pre && <p className="bf-note">{w.ui.pre}</p>}
      <ul className="gal gal-pages">
        {idsOf("pages").map((x) => (
          <li key={x} data-on={mine.includes(x) || undefined}>
            <button type="button" className="gal-pick" aria-pressed={mine.includes(x)} onClick={() => toggle("pages", x)}>
              <span className="gal-img">
                <Wire id={x} />
                <Check size={18} aria-hidden="true" />
              </span>
              <b>{label(w, "pages", x)}</b>
            </button>
          </li>
        ))}
      </ul>
      {asks(a, "pagesText") && <Field {...p} k="pagesText" open maxLength={300} />}
    </>
  );
}
const USUAL = ["forms", "gallery", "booking", "shop", "pay", "reviews", "langs", "cms"];
function Features(p: Props) {
  const { a, w, toggle, pre } = p;
  const mine = picked(a, "features");
  /* l'ordre est fixé à l'ouverture : rien ne bouge sous le doigt */
  const [first] = useState(() => [...mine, ...USUAL.filter((x) => !mine.includes(x))].slice(0, Math.max(8, mine.length)));
  const [all, setAll] = useState(false);
  const seen = all ? [...first, ...idsOf("features").filter((x) => !first.includes(x))] : first;
  return (
    <>
      {pre && mine.length > 0 && <p className="bf-note">{w.ui.pre}</p>}
      <ul className="bf-feats">
        {seen.map((x) => {
          const Icon = iconOf("features", x);
          const on = mine.includes(x);
          return (
            <li key={x}>
              <button type="button" aria-pressed={on} onClick={() => toggle("features", x)}>
                {on ? <Check size={24} aria-hidden="true" /> : <Icon size={24} aria-hidden="true" />}
                <b>{label(w, "features", x)}</b>
                <small>{(w.d.features as Record<string, string>)[x]}</small>
              </button>
            </li>
          );
        })}
      </ul>
      {!all && (
        <button type="button" className="btn btn-line gal-all" onClick={() => setAll(true)}>
          {w.ui.more}
        </button>
      )}
      {asks(a, "featuresText") && <Field {...p} k="featuresText" long open maxLength={800} />}
    </>
  );
}

/* --- Détails posés seulement si besoin --- */
const Shop = (p: Props) => (
  <>
    <Chips {...p} k="shopKind" title={p.w.f.shopKind} />
    <Chips {...p} k="shopCount" title={p.w.f.shopCount} />
    {asks(p.a, "shopShip") && (
      <div data-in>
        <Chips {...p} k="shopShip" title={p.w.f.shopShip} />
      </div>
    )}
    <Field {...p} k="shopText" long maxLength={400} />
  </>
);
const Booking = (p: Props) => (
  <>
    <Chips {...p} k="bookWhat" title={p.w.f.bookWhat} />
    <Chips {...p} k="bookHow" title={p.w.f.bookHow} />
    <Field {...p} k="bookText" long maxLength={300} />
  </>
);
const Works = (p: Props) => (
  <>
    <Chips {...p} k="worksCount" title={p.w.f.worksCount} />
    <Chips {...p} k="worksKind" title={p.w.f.worksKind} />
    <Field {...p} k="worksText" long maxLength={400} />
  </>
);
const Members = (p: Props) => (
  <>
    <Chips {...p} k="memberWhat" title={p.w.f.memberWhat} />
    <Field {...p} k="memberText" long maxLength={400} />
  </>
);
const Editing = (p: Props) => <Chips {...p} k="cmsWho" then={p.next} wide />;
const Langs = (p: Props) => (
  <>
    <Chips {...p} k="langs" />
    {asks(p.a, "langsText") && <Field {...p} k="langsText" open maxLength={120} />}
  </>
);
const Content = (p: Props) => (
  <>
    {(["logo", "texts", "photos", "domain"] as const).map((k) => (
      <Chips key={k} {...p} k={k} title={p.w.f[k]} />
    ))}
    <Field {...p} k="current" maxLength={200} inputMode="url" autoCapitalize="none" placeholder={p.w.ph.link} />
    <Field {...p} k="tools" long maxLength={400} />
    <Field {...p} k="contentText" long maxLength={400} />
  </>
);

/* --- Références --- */
function Refs(p: Props) {
  const { a, w, set, shelf, say } = p;
  const r = w.refs;
  const files = a.files ?? [];
  const links = a.links ?? [];
  const [busy, setBusy] = useState(false);
  const { lang } = useI18n();
  const [errors, setErrors] = useState<string[]>([]);
  const [over, setOver] = useState(false);
  const [zoom, setZoom] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [bad, setBad] = useState(false);
  const list = useRef<FileRef[]>(files);
  useEffect(() => {
    list.current = files;
  });
  const images = files.filter((f) => shelf.types[f.key]?.startsWith("image/"));
  const go = (d: number) => setZoom((z) => (z ? images[(images.findIndex((f) => f.key === z) + d + images.length) % images.length].key : z));
  const swipe = useSwipe(go);

  const add = async (chosen: File[]) => {
    setBusy(true);
    const wrong: string[] = [];
    let much = false;
    for (const f of chosen) {
      if (list.current.length >= FILES) {
        wrong.push(r.many);
        much = true;
        break;
      }
      try {
        const b = await prepare(f);
        const key = newKey();
        await shelf.add(key, b);
        list.current = [...list.current, { key, name: f.name.slice(0, 80), like: "" }];
        set("files", list.current);
      } catch (e) {
        const big = e instanceof Bad && e.why === "big";
        much ||= big;
        wrong.push(fill(big ? r.big : r.unread, f.name));
      }
    }
    setErrors(wrong);
    setOver(much);
    setBusy(false);
  };
  const like = (key: string, v: string) => set("files", files.map((f) => (f.key === key ? { ...f, like: v } : f)));
  const remove = (key: string) => {
    shelf.drop(key);
    set("files", files.filter((f) => f.key !== key));
  };
  const addLink = () => {
    if (!url.trim()) return;
    const u = cleanUrl(url);
    setBad(!u);
    if (!u) return;
    if (!links.some((l) => l.url === u)) set("links", [...links, { url: u, like: "" } satisfies LinkRef]);
    setUrl("");
  };
  const shown = images.find((f) => f.key === zoom);
  return (
    <>
      <section className="bf-set" aria-label={r.imgs}>
        <label className="bf-drop btn btn-line" data-busy={busy || undefined} aria-disabled={busy || files.length >= FILES || undefined}>
          <Plus size={20} aria-hidden="true" />
          {r.addFile}
          <input
            type="file"
            multiple
            accept="image/*,application/pdf"
            disabled={busy || files.length >= FILES}
            onChange={(e) => {
              const chosen = [...(e.target.files ?? [])];
              e.target.value = "";
              add(chosen);
            }}
          />
        </label>
        <p className="bf-hint">{r.hint}</p>
        {shelf.lost > 0 && <p className="pay-err">{fill(r.lost, String(shelf.lost))}</p>}
        {errors.length > 0 && (
          <div role="alert" className="pay-err">
            {errors.map((x) => (
              <p key={x}>{x}</p>
            ))}
          </div>
        )}
        {over && (
          <div className="refs-over">
            <p>{r.swiss}</p>
            <a className="btn btn-acid" href="https://www.swisstransfer.com/" target="_blank" rel="noopener noreferrer">
              {TALK[lang].big.open}
            </a>
          </div>
        )}
        {files.length > 0 && (
          <ul className="refs">
            {files.map((f) => (
              <li key={f.key}>
                {shelf.types[f.key]?.startsWith("image/") ? (
                  <button type="button" className="refs-img" onClick={() => setZoom(f.key)} aria-label={`${w.ui.zoom}, ${f.name}`}>
                    <img src={shelf.urls[f.key]} alt="" />
                  </button>
                ) : (
                  <a className="refs-img refs-pdf" href={shelf.urls[f.key]} download={f.name}>
                    PDF
                  </a>
                )}
                <label>
                  <span className="refs-name">{f.name}</span>
                  <input value={f.like} onChange={(e) => like(f.key, e.target.value)} maxLength={300} placeholder={w.f.like} aria-label={`${w.f.like}, ${f.name}`} />
                </label>
                <button type="button" className="refs-x" onClick={() => remove(f.key)} aria-label={`${r.remove}, ${f.name}`}>
                  <Trash size={20} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="bf-set" aria-label={w.f.links}>
        {links.length < 6 && (
          <form method="post"
            className="bf-link"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              addLink();
            }}
          >
            <label className="bf-field">
              <span>{r.addLink}</span>
              <input value={url} onChange={(e) => (setUrl(e.target.value), setBad(false))} onBlur={addLink} inputMode="url" autoCapitalize="none" autoComplete="off" spellCheck={false} placeholder={w.ph.link} maxLength={300} aria-invalid={bad || undefined} aria-describedby={bad ? "bf-bad" : undefined} />
            </label>
            <button type="submit" className="btn btn-line" aria-label={r.addLink}>
              <Plus size={20} aria-hidden="true" />
            </button>
            {bad && (
              <p id="bf-bad" role="alert" className="ask-err">
                {r.badLink}
              </p>
            )}
          </form>
        )}
        {links.length > 0 && (
          <ul className="refs">
            {links.map((l) => (
              <li key={l.url}>
                <label>
                  <a href={l.url} target="_blank" rel="noopener noreferrer nofollow" className="refs-name">
                    {l.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                  </a>
                  <input value={l.like} onChange={(e) => set("links", links.map((x) => (x.url === l.url ? { ...x, like: e.target.value } : x)))} maxLength={300} placeholder={w.f.like} aria-label={`${w.f.like}, ${l.url}`} />
                </label>
                <button type="button" className="refs-x" onClick={() => set("links", links.filter((x) => x.url !== l.url))} aria-label={`${r.remove}, ${l.url}`}>
                  <Cross size={20} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Field {...p} k="avoid" long open maxLength={600} placeholder={w.ph.avoid} />
      <p className="bf-hint">{r.rights}</p>
      {shown && (
        <Over
          name={shown.name}
          w={w}
          onClose={() => setZoom(null)}
          bar={
            <>
              {images.length > 1 ? (
                <Arrows w={w} go={go}>
                  <span>
                    {images.indexOf(shown) + 1} / {images.length}
                  </span>
                </Arrows>
              ) : (
                <span />
              )}
              <button
                type="button"
                className="btn btn-line"
                onClick={() => {
                  const k = shown.key;
                  if (images.length > 1) go(1);
                  else history.back();
                  remove(k);
                  say(`${r.remove} : ${shown.name}`);
                }}
              >
                <Trash size={18} aria-hidden="true" />
                {r.remove}
              </button>
            </>
          }
        >
          <img src={shelf.urls[shown.key]} alt={shown.name} className="over-img" {...swipe} />
        </Over>
      )}
    </>
  );
}

function Budget(p: Props) {
  const { a, w, set } = p;
  const today = new Date().toLocaleDateString("sv-SE");
  return (
    <>
      <Chips {...p} k="budget" title={w.f.budget} />
      <Chips {...p} k="deadline" title={w.f.deadline} />
      <label className="bf-field bf-date">
        <span>
          {w.f.launch} <small>({w.ui.optional})</small>
        </span>
        <input type="date" min={today} value={str(a, "launch")} onChange={(e) => set("launch", e.target.value || undefined)} />
      </label>
      <Chips {...p} k="priorities" title={`${w.f.priorities} (${fill(w.ui.upTo, "3").toLowerCase()})`} />
      <Field {...p} k="priorityText" long maxLength={400} />
    </>
  );
}

function Contact({ a, w, set, bad }: Props & { bad?: { name: boolean; contact: boolean } }) {
  return (
    <div className="bf-fields">
      <label className="bf-field">
        <span>{w.f.contactName}</span>
        <input id="bf-nom" value={str(a, "contactName")} onChange={(e) => set("contactName", e.target.value)} autoComplete="name" maxLength={80} aria-invalid={bad?.name || undefined} aria-describedby={bad?.name ? "bf-nom-err" : undefined} />
        {bad?.name && (
          <small id="bf-nom-err" role="alert" className="ask-err">
            {w.recap.nameErr}
          </small>
        )}
      </label>
      <label className="bf-field">
        <span>{w.f.contact}</span>
        <input id="bf-contact" value={str(a, "contact")} onChange={(e) => set("contact", e.target.value)} autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} maxLength={160} aria-invalid={bad?.contact || undefined} aria-describedby={bad?.contact ? "bf-contact-err" : undefined} />
        {bad?.contact && (
          <small id="bf-contact-err" role="alert" className="ask-err">
            {w.recap.contactErr}
          </small>
        )}
      </label>
      <label className="bf-field">
        <span>
          {w.f.message} <small>({w.ui.optional})</small>
        </span>
        <textarea rows={3} value={str(a, "message")} onChange={(e) => set("message", e.target.value || undefined)} maxLength={2000} />
      </label>
    </div>
  );
}

export const SCREENS: Record<string, (p: Props & { bad?: { name: boolean; contact: boolean } }) => React.ReactNode> = {
  sector: Sector, site: Site, story: (p) => <Story a={p.a} w={p.w} set={p.set} quick={p.quick} />, goal: Goal, audience: Audience, styles: Styles, render: Render, space: Space, effects: Effects, palette: Palettes, font: Fonts, pages: Pages, features: Features, shop: Shop, booking: Booking, works: Works, members: Members, editing: Editing, langs: Langs, content: Content, refs: Refs, media: Files, legal: Legal, budget: Budget, contact: Contact,
};
