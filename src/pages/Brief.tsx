import { act } from "../lib/measure";
import { use, useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, Check, Cross, List, Pen } from "@getpapillon/papicons";
import { QUICK, filled, missing, mustOf, stepsFor, suggestFeatures, suggestPages } from "../../server/brief/catalog.js";
import Layout from "../components/Layout";
import StepList from "../components/Steps";
import { takeWish } from "../lib/wish";
import { useI18n } from "../i18n";
import { usePageMeta } from "../lib/head";
import { fill, reachable } from "../lib/pay";
import { dropAll, dropFile, keepFile, readFiles } from "../brief/files";
import { freshDraft, maxOf, picked, readDraft, str, writeDraft } from "../brief/model";
import type { Answers, ChoiceKey, Draft } from "../brief/model";
import { loadWords, readWords } from "../brief/words";
import { Over } from "../brief/parts";
import { Big, Hide, Pair, See, Site } from "../brief/Live";
import { SCREENS, Story } from "../brief/Steps";
import Recap, { Done, upload } from "../brief/Recap";
import "../brief/brief.css";

const useShelf = (keys: string[], onLost: (keys: string[]) => void) => {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [types, setTypes] = useState<Record<string, string>>({});
  const [lost, setLost] = useState(0);
  const put = useCallback((key: string, b: Blob) => {
    setUrls((v) => ({ ...v, [key]: URL.createObjectURL(b) }));
    setTypes((v) => ({ ...v, [key]: b.type }));
  }, []);
  const restore = useCallback(async () => {
    if (!keys.length) return;
    const got = await readFiles(keys);
    got.forEach((b, k) => put(k, b));
    const gone = keys.filter((k) => !got.has(k));
    if (gone.length) {
      setLost(gone.length);
      onLost(gone);
    }
    /* lancé une seule fois, au retour du client */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys.join()]);
  return {
    urls,
    types,
    lost,
    restore,
    add: async (key: string, b: Blob) => {
      await keepFile(key, b);
      put(key, b);
    },
    drop: (key: string) => {
      dropFile(key);
      setUrls((v) => {
        if (v[key]) URL.revokeObjectURL(v[key]);
        const { [key]: _, ...rest } = v;
        return rest;
      });
    },
  };
};

/* écrans où chaque choix change le site : l'aperçu reste sous les yeux */
const STAGED = ["styles", "render", "palette", "font", "pages", "features"];

export default function Brief() {
  const { lang } = useI18n();
  if (!readWords(lang)) use(loadWords(lang));
  const w = readWords(lang);
  usePageMeta(w.meta.title, w.meta.desc);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [step, setStep] = useState(""); // vide : écran d'accueil ; "recap" : relecture
  const [back, setBack] = useState(false);
  const [saved, setSaved] = useState(true);
  const [note, setNote] = useState("");
  const [bad, setBad] = useState<{ name: boolean; contact: boolean }>();
  const [pre, setPre] = useState<Record<string, boolean>>({});
  const [tried, setTried] = useState(""); // écran que le client a voulu quitter sans répondre
  const [again, setAgain] = useState("");
  const [writing, setWriting] = useState(false);
  const [big, setBig] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const lastDraft = useRef<Draft | null>(null);
  const a: Answers = draft?.answers ?? {};
  const shelf = useShelf(
    (a.files ?? []).map((f) => f.key),
    (gone) => setDraft((d) => d && { ...d, answers: { ...d.answers, files: (d.answers.files ?? []).filter((f) => !gone.includes(f.key)) } })
  );

  /* parcours court, sauf le temps de préciser une question depuis la relecture */
  const quick = Boolean(draft?.quick);
  const detour = quick && step !== "" && step !== "recap" && !QUICK.includes(step);
  const steps = quick && !detour ? stepsFor(a).filter((s) => QUICK.includes(s.id)) : stepsFor(a);
  const ids = [...steps.map((s) => s.id), "recap"];
  /* une question disparue (réponse changée ailleurs) renvoie à la suivante */
  const at = Math.max(0, ids.indexOf(step));
  const current = steps[at];
  const hole = quick ? stepsFor(a).find((s) => QUICK.includes(s.id) && missing(a, s.id).length)?.id : undefined;

  /* Au chargement : reprendre là où on en était si la page a été rechargée. */
  useEffect(() => {
    const d = readDraft();
    if (d) setDraft(d);
    if (d && history.state?.bf) setStep(d.sent ? "recap" : history.state.bf);
    else if (d?.sent) setStep("recap");
  }, []);
  const known = draft?.key;
  useEffect(() => {
    if (known) shelf.restore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [known]);

  useEffect(() => {
    lastDraft.current = draft;
    if (!draft || (draft.sent && !draft.sent.left.length)) return;
    const id = window.setTimeout(() => setSaved(writeDraft(draft)), 150);
    return () => window.clearTimeout(id);
  }, [draft]);
  /* téléphone verrouillé ou onglet fermé juste après une réponse */
  useEffect(() => {
    const flush = () => {
      const d = lastDraft.current;
      if (d && !(d.sent && !d.sent.left.length)) writeDraft(d);
    };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  /* Le bouton retour du téléphone revient à la question d'avant. */
  useEffect(() => {
    const pop = () => {
      const to = history.state?.bf ?? "";
      setBack(true);
      setNote("");
      setStep(to);
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);

  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    head.current?.focus({ preventScroll: true });
  }, [step]);

  /* Pages et fonctions évidentes cochées d'avance, une seule fois, et c'est dit au client. */
  useEffect(() => {
    if (!draft) return;
    if (step === "pages" && !a.pages) {
      set("pages", suggestPages(a));
      setPre((p) => ({ ...p, pages: true }));
    }
    if (step === "features" && !a.features) {
      set("features", suggestFeatures(a));
      setPre((p) => ({ ...p, features: true }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, draft?.key]);

  const set = (k: string, v: Answers[string]) => {
    setNote("");
    setDraft((d) => d && { ...d, answers: { ...d.answers, [k]: v } });
  };
  const toggle = (k: ChoiceKey, id: string) => {
    const mine = picked(a, k);
    const max = maxOf(k);
    if (max === 1) return set(k, a[k] === id ? undefined : id);
    if (mine.includes(id)) return set(k, mine.filter((x) => x !== id));
    if (mine.length >= max) return setNote(fill(w.ui.full, String(max)));
    set(k, [...mine, id]);
  };

  /* client déjà connecté : son pseudo et son e-mail sont proposés, sans rien écraser */
  useEffect(() => {
    if (step !== "contact") return;
    let on = true;
    fetch("/api/order")
      .then((r) => (r.ok ? r.json() : null))
      .then((me: { email?: string | null; name?: string | null } | null) => {
        const email = me?.email;
        if (!on || !email) return;
        setDraft((d) => d && { ...d, answers: { ...d.answers, contactName: str(d.answers, "contactName") || me.name || "", contact: str(d.answers, "contact") || email } });
      })
      .catch(() => {});
    return () => {
      on = false;
    };
  }, [step]);

  const look = (hide: boolean) => setDraft((d) => d && { ...d, hide });
  const go = (to: string, replace = false) => {
    moved.current = true;
    setBack(false);
    setNote("");
    setDraft((d) => d && { ...d, step: to });
    history[replace ? "replaceState" : "pushState"]({ bf: to, n: (history.state?.n ?? 0) + (replace ? 0 : 1), p: replace ? undefined : step }, "");
    setStep(to);
  };
  /* questions déjà connues au moment où le client corrige une réponse depuis la relecture */
  const fromRecap = useRef<Set<string> | null>(null);
  const next = () => {
    if (step === "contact") {
      const wrong = { name: !str(a, "contactName").trim(), contact: !reachable(str(a, "contact")) };
      setBad(wrong);
      if (wrong.name || wrong.contact) return document.getElementById(wrong.name ? "bf-nom" : "bf-contact")?.focus();
    }
    if (quick && missing(a, step).length) {
      setTried(step);
      setNote(step === "story" ? w.ui.needStory : w.ui.need);
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLElement>(".bf-in [data-miss], .bf-story");
        el?.scrollIntoView({ block: "center", behavior: "instant" });
        el?.querySelector<HTMLElement>("input, textarea, button")?.focus({ preventScroll: true });
      });
      return;
    }
    /* une réponse corrigée peut en demander une autre : elle est posée avant de revenir à la relecture */
    if (quick && (fromRecap.current || detour)) return go(hole ?? "recap");
    if (fromRecap.current) {
      /* une réponse modifiée peut ouvrir une nouvelle question : on la pose avant de revenir */
      const added = ids.find((x) => !fromRecap.current!.has(x));
      if (added) fromRecap.current.add(added);
      return go(added ?? "recap");
    }
    go(ids[at + 1]);
  };
  const latest = useRef(next);
  useEffect(() => {
    latest.current = next;
  });
  /* la réponse touchée reste visible un instant avant la question suivante */
  const soon = () => void window.setTimeout(() => latest.current(), 170);
  const previous = () => {
    if (detour) return go("recap", true);
    if (at > 0 && (history.state?.p === ids[at - 1] || history.state?.p === "recap")) return history.back();
    if (at > 0) {
      go(ids[at - 1], true);
      setBack(true);
    } else leave();
  };
  const leave = () => {
    const n = history.state?.n ?? 0;
    if (n > 0) history.go(-n);
    else setStep("");
    window.scrollTo(0, 0);
  };
  const edit = (to: string) => {
    fromRecap.current = new Set(ids);
    if (to === "contact!") setBad({ name: !str(a, "contactName").trim(), contact: !reachable(str(a, "contact")) });
    go(to.replace("!", ""));
  };
  /* en bas de la relecture, le vrai bouton d'envoi est sous les yeux : le raccourci s'efface */
  const [low, setLow] = useState(false);
  useEffect(() => {
    const zone = step === "recap" && document.querySelector(".rc-send");
    if (!zone) return;
    const o = new IntersectionObserver(([e]) => setLow(e.isIntersecting));
    o.observe(zone);
    return () => o.disconnect();
  }, [step]);
  useEffect(() => {
    if (step === "recap" || !step) fromRecap.current = null;
  }, [step]);

  const begin = (fresh: boolean) => {
    if (fresh) {
      dropAll();
      writeDraft(null);
      const { like, ...seen } = takeWish();
      setDraft({ ...freshDraft(true), answers: { ...seen, ...(like ? { story: like } : {}) } });
      setPre({});
    }
    go(fresh ? "sector" : draft!.step || "sector");
  };
  const onSent = (sent: NonNullable<Draft["sent"]>) => {
    setDraft((d) => d && { ...d, sent });
    act("demande");
    if (!sent.left.length) {
      writeDraft(null);
      dropAll();
    }
    moved.current = true;
    window.scrollTo({ top: 0, behavior: "instant" });
    requestAnimationFrame(() => document.querySelector<HTMLElement>(".rc-done h1")?.focus({ preventScroll: true }));
  };
  const retry = async () => {
    const s = draft!.sent!;
    setAgain(w.recap.sending);
    const left = await upload(s.pass, s.left, (n) => setAgain(fill(w.recap.up, String(n), String(s.left.length))));
    setAgain("");
    onSent({ ...s, left });
  };

  if (!step || !draft)
    return (
      <Layout>
        <section className="tone-base phero bf-home" data-measure="accueil">
          <div className="wrap">
            <div>
              <h1 className="display phero-title">{w.intro.h1}</h1>
              <p className="phero-lead">{w.intro.lead}</p>
              <div className="bf-home-go">
                {draft && !draft.sent ? (
                  <>
                    <button type="button" className="btn btn-acid" onClick={() => begin(false)}>
                      {w.intro.resume}
                      <ArrowRight size={18} aria-hidden="true" />
                    </button>
                    <button type="button" className="ask-back" onClick={() => begin(true)}>
                      {w.intro.restart}
                    </button>
                    <p>{w.intro.kept}</p>
                  </>
                ) : (
                  <>
                    <button type="button" className="btn btn-acid" onClick={() => begin(true)}>
                      {w.intro.start}
                      <ArrowRight size={18} aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
              <StepList />
            </div>
            <div className="bf-fan" role="img" aria-label={w.intro.alt}>
              {["naturel", "premium", "colore"].map((s) => (
                <img key={s} src={`/styles/${s}-m.webp`} alt="" width={468} height={960} fetchPriority={s === "premium" ? "high" : undefined} />
              ))}
            </div>
          </div>
        </section>
      </Layout>
    );

  const isRecap = at === steps.length;
  if (draft.sent && isRecap)
    return (
      <main className="tone-base bf">
        <div className="wrap bf-in">
          <Done a={a} w={w} sent={draft.sent} retry={retry} busy={again} />
        </div>
      </main>
    );

  const [title, hint] = (w.steps as Record<string, string[]>)[isRecap ? "recap" : current.id];
  const Screen = isRecap ? null : SCREENS[current.id];
  const must = quick && !isRecap ? mustOf(a, current.id) : [];
  const miss = must.length ? missing(a, current.id) : [];
  const answered = !isRecap && (must.length ? !miss.length : current.keys.some((k) => filled(a[k])));
  const chapter = isRecap ? 4 : current.chapter;
  return (
    <main className="tone-base bf">
      <header className="bf-top">
        <div className="wrap">
          <button
            type="button"
            className="bf-x"
            aria-label={w.ui.leave}
            onClick={leave}
          >
            <Cross size={22} aria-hidden="true" />
          </button>
          <p className="bf-bar" role="img" aria-label={isRecap ? w.ui.sum : fill(w.ui.step, String(at + 1), String(steps.length))}>
            {w.chapters.map((c, n) => {
              const mine = steps.filter((s) => s.chapter === n);
              if (!mine.length) return null;
              const done = isRecap ? 1 : n < chapter ? 1 : n > chapter ? 0 : (mine.findIndex((s) => s.id === current.id) + 1) / (mine.length + (n === 4 ? 1 : 0));
              return (
                <span key={c} data-on={n === chapter || undefined}>
                  <i style={{ transform: `scaleX(${done})` }} />
                  {c}
                </span>
              );
            })}
          </p>
          <div className="bf-eye" data-hide={draft.hide || undefined} data-near={(!isRecap && !draft.hide && STAGED.includes(current.id)) || undefined}>
            <Site a={a} w={w} />
            <See w={w} open={() => setBig(true)} />
          </div>
          {!isRecap && !quick && at > 3 && (
            <button type="button" className="bf-sum" onClick={() => go("recap")}>
              <List size={22} aria-hidden="true" />
              <span>{w.ui.sum}</span>
            </button>
          )}
        </div>
      </header>
      {!saved && (
        <p className="wrap pay-err" role="alert">
          {w.ui.unsaved}
        </p>
      )}
      <div className="wrap bf-body" data-side={(!isRecap && !draft.hide) || undefined}>
      <div className="bf-in" key={isRecap ? "recap" : current.id} data-move={moved.current ? (back ? "back" : "on") : undefined} data-step={isRecap ? "recap" : current.id}>
        <h1 ref={head} tabIndex={-1} className="display bf-q">
          {title}
        </h1>
        {hint && <p className="bf-lead">{hint}</p>}
        {!isRecap && !draft.hide && STAGED.includes(current.id) && (
          <div className="bf-stage">
            <Pair a={a} w={w} open={() => setBig(true)} />
            <Hide w={w} onHide={() => look(true)} />
          </div>
        )}
        {Screen ? <Screen a={a} w={w} set={set} toggle={toggle} next={soon} shelf={shelf} quick={quick} must={must} miss={tried === current.id ? miss : []} pre={Boolean(pre[current.id])} say={setNote} bad={bad} /> : <Recap a={a} w={w} draft={draft} shelf={shelf} edit={edit} onSent={onSent} see={() => setBig(true)} hole={hole} />}
      </div>
        {!isRecap && !draft.hide && (
          <aside className="bf-side">
            <div className="bf-side-site">
              <Site a={a} w={w} />
              <See w={w} open={() => setBig(true)} />
            </div>
            <p>{w.live.how}</p>
            <button type="button" className="ask-back" onClick={() => look(true)}>
              {w.live.hide}
            </button>
          </aside>
        )}
      </div>
      <footer className="bf-foot">
        {note && (
          <p role="status" className="bf-say">
            {note}
          </p>
        )}
        <div className="wrap">
          <button type="button" className="ask-back" onClick={previous}>
            <ArrowLeft size={20} aria-hidden="true" />
            {w.ui.back}
          </button>
          {!quick && current?.id !== "story" && (
            <button type="button" className="bf-pen" aria-label={`${w.ui.write}, ${w.steps.story[0]}`} onClick={() => setWriting(true)}>
              <Pen size={20} aria-hidden="true" />
              <span>{w.ui.write}</span>
            </button>
          )}
          {isRecap ? (
            !low && <button type="button" className="btn btn-line" onClick={() => document.querySelector(".rc-plan")?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })}>
              {w.ui.next}
              <ArrowDown size={18} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className={answered || step === "contact" ? "btn btn-acid" : "btn btn-line"} onClick={next}>
              {fromRecap.current || detour ? w.ui.toRecap : step === "contact" ? w.ui.next : answered || must.length ? w.ui.next : w.ui.skip}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      </footer>
      {big && (
        <Big
          a={a}
          w={w}
          onClose={() => setBig(false)}
          more={
            draft.hide ? (
              <button type="button" className="btn btn-line" onClick={() => (look(false), history.back())}>
                {w.live.show}
              </button>
            ) : undefined
          }
        />
      )}
      {writing && (
        <Over
          name={w.steps.story[0]}
          w={w}
          onClose={() => setWriting(false)}
          bar={
            <button type="button" className="btn btn-acid" onClick={() => history.back()}>
              <Check size={18} aria-hidden="true" />
              {w.ui.close}
            </button>
          }
        >
          <Story a={a} w={w} set={set} sheet />
        </Over>
      )}
    </main>
  );
}
