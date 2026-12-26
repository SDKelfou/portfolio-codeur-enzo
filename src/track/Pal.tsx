import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ArrowRight, Check, Cross } from "@getpapillon/papicons";
import { buildPrompt, dayPrompt, fixPrompt, gatherPrompt, helpPrompt, mocksPrompt, nudgePrompt, plugPrompt, replyPrompt, statsPrompt } from "../../server/brief/prompts.js";
import { openClaude } from "../lib/claude";
import { pickOf, plugsOf, questOf } from "./quest";
import type { Stop, Work } from "./quest";
import { HIGH, INK, STILL, WIDE, frame } from "./sprite";
import type { Mood } from "./sprite";
import { named } from "./Stats";
import type { Numbers } from "./Stats";

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Le compagnon bouge tant qu'on le voit. Une image fixe si la personne préfère sans animation. */
export function Buddy({ mood }: { mood: Mood }) {
  const at = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = at.current?.getContext("2d");
    if (!c) return;
    const draw = (t: number) => {
      c.clearRect(0, 0, WIDE, HIGH);
      frame(mood, t).forEach((r, y) => {
        for (let x = 0; x < WIDE; x++) {
          if (r[x] === ".") continue;
          c.fillStyle = INK[r[x]];
          c.fillRect(x, y, 1, 1);
        }
      });
    };
    if (calm()) return draw(STILL[mood]);
    let t = 0;
    draw(t);
    const id = window.setInterval(() => document.visibilityState === "visible" && at.current?.offsetParent !== null && draw(++t), 125);
    return () => window.clearInterval(id);
  }, [mood]);
  return <canvas ref={at} className="pal-pic" data-mood={mood} width={WIDE} height={HIGH} aria-hidden="true" />;
}

/* La bonne consigne pour l'étape où en est ce client. */
function stepPrompt(x: Work, s: Stop, next?: string) {
  const all = { ...x, pick: pickOf(x), plugs: plugsOf(x), next };
  if (s.plug) return s.plug.when === "after" ? plugPrompt(all, s.plug) : gatherPrompt(all, s.plug);
  return s.k === "ask" ? mocksPrompt(all) : s.k === "build" ? buildPrompt(all) : s.k === "fix" ? fixPrompt(all) : helpPrompt(s.k, all);
}

/* Les onze étapes du widget du téléphone. */
const SPOT: Record<string, number> = { hello: 0, price: 1, ask: 2, send: 3, pick: 4, deal: 5, start: 6, build: 6, news: 6, show: 7, fix: 8, balance: 9, online: 10 };
export function widgetList(works: Work[]) {
  let out = "";
  for (const x of works) {
    const { list, now } = questOf(x);
    let at = now >= list.length ? 11 : 0;
    if (now < list.length) for (let i = now; i >= 0; i--) if (list[i].k in SPOT) { at = SPOT[list[i].k]; break; }
    const one = `${x.name.replace(/[=,]/g, " ").replace(/\s+/g, " ").trim().slice(0, 40)}=${at}`;
    /* le widget lit 500 lettres au plus */
    if (`Gestion : ${out}, ${one}`.length > 490) break;
    out += out ? `, ${one}` : one;
  }
  return `Gestion : ${out}`;
}

function Row({ on, off, ok, children, sub }: { on: () => void; off?: boolean; ok?: boolean; children: ReactNode; sub?: string }) {
  return (
    <button type="button" onClick={on} disabled={off} data-ok={ok || undefined}>
      <span>
        <b>{children}</b>
        {(ok || sub) && <small>{ok ? "Copié" : sub}</small>}
      </span>
      {ok ? <Check size={22} aria-hidden="true" /> : <ArrowRight size={22} aria-hidden="true" />}
    </button>
  );
}

const many = (n: number) => `${n} chose${n > 1 ? "s" : ""} à faire`;

export default function Pal({ works, first, jobs, busy, visit, numbers }: { works: Work[]; first?: string; jobs: number; busy: boolean; visit: (id: string) => void; numbers: () => Promise<Numbers> }) {
  const box = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(true);
  const [nap, setNap] = useState(false);
  const [did, setDid] = useState("");
  const [pose, setPose] = useState<Mood>("work");
  const [mark, setMark] = useState("");
  const [raw, setRaw] = useState("");
  const [who, setWho] = useState("");
  const [stats, setStats] = useState<Numbers | null>(null);

  /* ce qui se passe vraiment chez les clients */
  const all = works.map((w) => {
    const q = questOf(w);
    return { w, q, step: q.list[q.now], last: w.steps.at(-1) };
  });
  const wrote = all.filter((a) => a.last?.by === "client" && a.last.word);
  const late = all.filter((a) => a.step?.late);
  const hour = new Date().getHours();
  const night = hour >= 22 || hour < 6;
  const rest: Mood = nap || night ? "sleep" : wrote.length ? "mail" : late.length ? "call" : jobs ? "ready" : "coffee";
  const mood: Mood = busy ? "work" : raw || did ? pose : open ? "listen" : hi ? "hello" : rest;
  const news = wrote.length ? (wrote.length > 1 ? `${wrote.length} clients vous ont écrit` : `${wrote[0].w.name} vous a écrit`) : late.length ? `${late[0].w.name} : ${late[0].step.title.toLowerCase()}, en retard` : jobs ? many(jobs) : "Tout est à jour";

  useEffect(() => {
    const id = window.setTimeout(() => setHi(false), 6000);
    return () => window.clearTimeout(id);
  }, []);
  /* il s'endort après deux minutes sans rien toucher */
  useEffect(() => {
    let id = 0;
    const wake = () => {
      setNap(false);
      window.clearTimeout(id);
      id = window.setTimeout(() => setNap(true), 120000);
    };
    wake();
    const on = ["pointerdown", "keydown", "scroll"];
    on.forEach((n) => window.addEventListener(n, wake, { passive: true, capture: true }));
    return () => {
      window.clearTimeout(id);
      on.forEach((n) => window.removeEventListener(n, wake, { capture: true }));
    };
  }, []);
  /* il fête la copie, puis se met au travail */
  useEffect(() => {
    if (pose !== "done") return;
    const id = window.setTimeout(() => setPose(mark === "site" ? "read" : "work"), 3000);
    return () => window.clearTimeout(id);
  }, [pose, mark]);
  useEffect(() => {
    if (!open) return;
    box.current?.showModal();
    let on = true;
    numbers().then((s) => on && setStats(s), () => {});
    return () => {
      on = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const it = all.find((a) => a.w.id === (who || first)) ?? all[0];
  const x = it?.w;
  const quest = it?.q;
  const step = it?.step;
  const talked = x?.steps.some((s) => s.by === "client" && s.word);
  const reset = () => (setDid(""), setRaw(""), setMark(""));
  const shut = () => box.current?.close();
  const give = async (name: string, text: string, said: string, claude = true) => {
    try {
      await navigator.clipboard.writeText(text);
      setRaw("");
      setDid(said);
      setMark(name);
      setPose("done");
      if (claude) openClaude();
    } catch {
      setMark("");
      setPose("oops");
      setDid("Votre navigateur bloque la copie. Copiez ce texte à la main.");
      setRaw(text);
    }
  };
  const PASTE = "C'est copié. Collez dans Claude, il s'y met.";
  return (
    <>
      <button type="button" className="pal" aria-label={`Demander de l'aide, ${news}`} aria-haspopup="dialog" onClick={() => (reset(), setWho(""), setHi(false), setOpen(true))}>
        <Buddy mood={mood} />
        {hi && !open && <span className="pal-say">{news}</span>}
      </button>
      {open && (
        <dialog ref={box} className="pal-box" aria-labelledby="pal-t" onClose={() => (setOpen(false), reset())} onClick={(e) => e.target === e.currentTarget && shut()}>
          <div>
            <header>
              <Buddy mood={mood} />
              <div>
                <h2 id="pal-t">{raw ? "Copie bloquée" : did ? "Au travail" : "Je fais quoi ?"}</h2>
                <p role="status">{did || news}</p>
              </div>
              <button type="button" onClick={shut} aria-label="Fermer">
                <Cross size={22} aria-hidden="true" />
              </button>
            </header>
            {raw && <textarea readOnly rows={5} value={raw} aria-label="Texte à copier" onFocus={(e) => e.currentTarget.select()} />}
            {x && quest && (
              <>
                <label>
                  Pour
                  <select value={x.id} onChange={(e) => (setWho(e.target.value), reset())}>
                    {works.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </label>
                {talked && (
                  <Row ok={mark === "reply"} on={() => give("reply", replyPrompt({ ...x, next: step?.title }), PASTE)}>
                    Répondre à son message
                  </Row>
                )}
                {step && (
                  <Row ok={mark === "step"} on={() => give("step", stepPrompt(x, step, quest.list[quest.now + 1]?.title), PASTE)} sub={`Étape ${quest.now + 1} sur ${quest.list.length}`}>
                    {step.title}
                  </Row>
                )}
                {step?.wait && !step.hold && it.last?.by !== "client" && (
                  <Row ok={mark === "nudge"} on={() => give("nudge", nudgePrompt({ ...x, next: step.title }), PASTE)}>
                    Le relancer gentiment
                  </Row>
                )}
                <Row on={() => (shut(), visit(x.id))}>Ouvrir sa fiche</Row>
              </>
            )}
            <h3>Mon activité</h3>
            {works.length > 0 && (
              <Row ok={mark === "day"} on={() => give("day", dayPrompt(all.map((a) => ({ name: a.w.name, title: a.step?.title ?? "Site en ligne", wait: Boolean(a.step?.wait), late: a.step?.late ?? 0, last: a.last?.by === "client" }))), PASTE)}>
                Organiser ma journée
              </Row>
            )}
            <Row off={!stats} ok={mark === "site"} on={() => stats && give("site", statsPrompt(named(stats)), PASTE)} sub={stats ? undefined : "Chiffres pas encore prêts"}>
              Analyser mon site
            </Row>
            {works.length > 0 && (
              <Row ok={mark === "list"} on={() => give("list", widgetList(works), "Liste copiée. Dans le widget, touchez + puis collez.", false)}>
                Copier mes clients pour le widget
              </Row>
            )}
          </div>
        </dialog>
      )}
    </>
  );
}
