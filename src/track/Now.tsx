import { useState } from "react";
import { Code, Globe, Pause, PenAlt, Play, Search } from "@getpapillon/papicons";
import { Site } from "../brief/Live";
import { readWords } from "../brief/words";
import type { Answers } from "../brief/model";
import type { Lang } from "../i18n";
import { BOT } from "./bot";
import { FILES } from "./fileWords";
import { Viewer } from "./Files";
import { thumbUrl } from "./send";
import type { Project } from "./types";
import { TRACK } from "./words";

const TOOL = { ask: null, learn: Search, sketch: PenAlt, build: Code, review: null, fix: Code, launch: Globe, online: null };

/* Ce qui se passe : la dernière maquette d'Enzo, sinon le site du client qui prend forme. */
export default function Now({ p, lang }: { p: Project; lang: Lang }) {
  const b = BOT[lang];
  const [still, setStill] = useState(false);
  const [big, setBig] = useState(false);
  const news = p.steps.findLast((s) => s.by === "me" && s.files.some(thumbUrl));
  const pic = news?.files.find(thumbUrl);
  const Tool = TOOL[p.stage];
  if (news && pic)
    return (
      <figure className="tk-news">
        <h2>{b.last}</h2>
        <button type="button" onClick={() => setBig(true)} aria-label={FILES[lang].zoom}>
          <img src={thumbUrl(pic)} alt="" />
        </button>
        {big && <Viewer list={news.files.filter(thumbUrl)} start={pic} lang={lang} close={() => setBig(false)} />}
        <figcaption>
          {news.word && <p>{news.word}</p>}
          <time dateTime={news.at}>{new Date(news.at).toLocaleString(lang, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}</time>
        </figcaption>
      </figure>
    );
  return (
    <figure className="tk-draw" data-stage={p.stage} data-still={still || undefined}>
      <div>
        <Site a={p.brief ?? ({} as Answers)} w={readWords(lang)} on="tel" />
        {Tool && (
          <span className="tk-tool" aria-hidden="true">
            <Tool size={24} />
          </span>
        )}
      </div>
      <figcaption>
        {p.brief ? TRACK[lang].draw : b.art}
        {Tool && (
          <button type="button" onClick={() => setStill(!still)} aria-label={still ? b.play : b.pause}>
            {still ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
