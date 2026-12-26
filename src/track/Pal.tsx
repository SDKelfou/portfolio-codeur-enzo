import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ArrowRight, Cross } from "@getpapillon/papicons";
import { buildPrompt, dayPrompt, fixPrompt, gatherPrompt, helpPrompt, mocksPrompt, plugPrompt, replyPrompt, statsPrompt } from "../../server/brief/prompts.js";
import { openClaude } from "../lib/claude";
import { pickOf, plugsOf, questOf } from "./quest";
import type { Stop, Work } from "./quest";
import { named } from "./Stats";
import type { Numbers } from "./Stats";

export type Mood = "hello" | "work" | "sleep" | "call";

/* Le compagnon, dessiné carré par carré. */
const BODY = ["......#.....", "............", "..########..", ".##########.", ".##########.", ".##########.", ".##########.", "..########..", "...##..##..."];
export function Buddy({ mood }: { mood: Mood }) {
  return (
    <svg className="pal-pic" data-mood={mood} viewBox="-1 -3 15 13" shapeRendering="crispEdges" aria-hidden="true">
      <g className="pal-body">
        {BODY.flatMap((r, y) => [...r].map((c, x) => c === "#" && <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} />))}
        <rect className="pal-wire" x={6.3} y={1} width={0.4} height={1} />
        <g className="pal-eyes">
          <rect x={3} y={mood === "sleep" ? 5.4 : 4} width={1.4} height={mood === "sleep" ? 0.5 : 2} />
          <rect x={7.6} y={mood === "sleep" ? 5.4 : 4} width={1.4} height={mood === "sleep" ? 0.5 : 2} />
        </g>
        <rect className="pal-left" x={0} y={5} width={1.02} height={2} />
        <rect className="pal-right" x={11} y={mood === "hello" || mood === "call" ? 2 : 5} width={1.02} height={mood === "hello" || mood === "call" ? 3 : 2} />
      </g>
      {mood === "work" && (
        <g className="pal-desk">
          <rect x={2} y={6.4} width={8} height={2.6} />
          <rect x={5.4} y={7.3} width={1.2} height={0.8} />
        </g>
      )}
      {mood === "sleep" && (
        <g className="pal-z">
          <path d="M10.5 0h2v.5l-1.3 1h1.3v.5h-2v-.5l1.3-1h-1.3z" />
          <path d="M12.3-2.4h1.4v.4l-.9.7h.9v.4h-1.4v-.4l.9-.7h-.9z" />
        </g>
      )}
      {mood === "call" && <path className="pal-hey" d="M12.4-2.8h1.3v2.4h-1.3zM12.4 0h1.3v1.2h-1.3z" />}
    </svg>
  );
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

function Row({ on, off, children, sub }: { on: () => void; off?: boolean; children: ReactNode; sub?: string }) {
  return (
    <button type="button" onClick={on} disabled={off}>
      <span>
        <b>{children}</b>
        {sub && <small>{sub}</small>}
      </span>
      <ArrowRight size={22} aria-hidden="true" />
    </button>
  );
}

export default function Pal({ works, first, jobs, busy, visit, numbers }: { works: Work[]; first?: string; jobs: number; busy: boolean; visit: (id: string) => void; numbers: () => Promise<Numbers> }) {
  const box = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(true);
  const [did, setDid] = useState("");
  const [raw, setRaw] = useState("");
  const [who, setWho] = useState("");
  const [stats, setStats] = useState<Numbers | null>(null);
  const [beat, setBeat] = useState(0);
  const hour = new Date().getHours();
  const rest: Mood = !jobs || hour >= 22 || hour < 6 ? "sleep" : "call";
  const mood: Mood = busy || did ? "work" : open || hi ? "hello" : rest;

  useEffect(() => {
    const id = window.setTimeout(() => setHi(false), 4000);
    return () => window.clearTimeout(id);
  }, []);
  /* un petit geste de temps en temps, jamais sans arrêt */
  useEffect(() => {
    const id = window.setInterval(() => document.visibilityState === "visible" && setBeat((n) => n + 1), 14000);
    return () => window.clearInterval(id);
  }, []);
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

  const x = works.find((w) => w.id === (who || first)) ?? works[0];
  const quest = x && questOf(x);
  const step = quest?.list[quest.now];
  const talked = x?.steps.some((s) => s.by === "client" && s.word);
  const shut = () => box.current?.close();
  const give = async (text: string, said: string, claude = true) => {
    try {
      await navigator.clipboard.writeText(text);
      setRaw("");
      setDid(said);
      if (claude) openClaude();
    } catch {
      setDid("Votre navigateur bloque la copie. Copiez ce texte à la main.");
      setRaw(text);
    }
  };
  const PASTE = "C'est copié. Collez dans Claude, il s'y met.";
  return (
    <>
      <button type="button" className="pal" aria-label={`Demander de l'aide${jobs ? `, ${jobs} chose${jobs > 1 ? "s" : ""} à faire` : ""}`} aria-haspopup="dialog" onClick={() => (setDid(""), setRaw(""), setWho(""), setOpen(true))}>
        <Buddy key={`${mood}${beat}`} mood={mood} />
      </button>
      {open && (
        <dialog ref={box} className="pal-box" aria-labelledby="pal-t" onClose={() => (setOpen(false), setDid(""))} onClick={(e) => e.target === e.currentTarget && shut()}>
          <div>
            <header>
              <Buddy key={mood} mood={mood} />
              <h2 id="pal-t">{did ? "Au travail" : "Je fais quoi ?"}</h2>
              <button type="button" onClick={shut} aria-label="Fermer">
                <Cross size={22} aria-hidden="true" />
              </button>
            </header>
            <p role="status">{did}</p>
            {raw && <textarea readOnly rows={5} value={raw} aria-label="Texte à copier" onFocus={(e) => e.currentTarget.select()} />}
            {x && quest && (
              <>
                <label>
                  Pour
                  <select value={x.id} onChange={(e) => (setWho(e.target.value), setDid(""), setRaw(""))}>
                    {works.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </label>
                {step && (
                  <Row on={() => give(stepPrompt(x, step, quest.list[quest.now + 1]?.title), PASTE)} sub={`Étape ${quest.now + 1} sur ${quest.list.length}`}>
                    {step.title}
                  </Row>
                )}
                <Row off={!talked} on={() => give(replyPrompt({ ...x, next: step?.title }), PASTE)} sub={talked ? undefined : "Aucun message reçu"}>
                  Répondre à ses messages
                </Row>
                <Row on={() => (shut(), visit(x.id))}>Ouvrir sa fiche</Row>
              </>
            )}
            <h3>Mon activité</h3>
            {works.length > 0 && (
              <Row on={() => give(dayPrompt(works.map((w) => { const q = questOf(w); const s = q.list[q.now]; return { name: w.name, title: s?.title ?? "Site en ligne", wait: Boolean(s?.wait), late: s?.late ?? 0, last: w.steps.at(-1)?.by === "client" }; })), PASTE)}>Organiser ma journée</Row>
            )}
            <Row off={!stats} on={() => stats && give(statsPrompt(named(stats)), PASTE)} sub={stats ? undefined : "Chiffres pas encore prêts"}>
              Analyser mon site
            </Row>
            {works.length > 0 && <Row on={() => give(widgetList(works), "Liste copiée. Dans le widget, touchez + puis collez.", false)}>Copier mes clients pour le widget</Row>}
          </div>
        </dialog>
      )}
    </>
  );
}
