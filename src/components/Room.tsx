import { useState } from "react";
import { ArrowRight, Check, Code, Globe, PenAlt, Search, User } from "@getpapillon/papicons";
import { useI18n } from "../i18n";
import { bySlug } from "../lib/projects";
import TLink from "./TLink";

const ICONS = [Search, PenAlt, Code, User, Globe];
const NOW = 2;
const MOCKS = bySlug(["cafe-mistral", "soleiade", "boucherie-ferrand"]);
const PHOTOS = ["plats", "croissants", "poisson"];

export default function Room() {
  const { t } = useI18n();
  const r = t.desk.room;
  const [tab, setTab] = useState(0);
  const [mock, setMock] = useState(0);
  return (
    <section id="espace" className="tone-base sec sec-first on-desk" aria-labelledby="espace-heading">
      <div className="wrap room">
        <div>
          <h2 id="espace-heading" className="display sec-title">
            {r.title}
          </h2>
          <div className="room-tabs">
            {r.tabs.map(([a, b], i) => (
              <button key={a} type="button" aria-pressed={tab === i} onClick={() => setTab(i)}>
                <b>{a}</b>
                <span>{b}</span>
              </button>
            ))}
          </div>
          <TLink href="/suivi" className="btn btn-line">
            {r.go}
            <ArrowRight size={18} aria-hidden="true" />
          </TLink>
        </div>
        <figure>
          <div className="room-view" key={tab}>
            {tab === 0 && (
              <>
                <b className="display room-now">{r.now}</b>
                <p>{r.nowS}</p>
                <ol className="room-line">
                  {r.line.map((x, i) => {
                    const Icon = i < NOW ? Check : ICONS[i];
                    return (
                      <li key={x} data-state={i < NOW ? "done" : i === NOW ? "now" : undefined} aria-current={i === NOW ? "step" : undefined}>
                        <i aria-hidden="true">
                          <Icon size={22} />
                        </i>
                        {x}
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
            {tab === 1 && (
              <>
                <img className="room-big" src={MOCKS[mock].image.replace("-hd.webp", ".webp")} alt={r.mock.replace("{x}", String(mock + 1))} width={800} height={500} loading="lazy" decoding="async" />
                <div className="room-picks">
                  {MOCKS.map((m, i) => (
                    <button key={m.slug} type="button" aria-pressed={mock === i} onClick={() => setMock(i)}>
                      <img src={m.image.replace("-hd.webp", ".webp")} alt="" width={800} height={500} loading="lazy" decoding="async" />
                      {r.mock.replace("{x}", String(i + 1))}
                    </button>
                  ))}
                </div>
              </>
            )}
            {tab === 2 && (
              <div className="room-chat">
                <p data-by="you">{r.chat[0]}</p>
                <div data-by="you">
                  {PHOTOS.map((x) => (
                    <img key={x} src={`/vitrine/${x}-p.webp`} alt="" loading="lazy" decoding="async" />
                  ))}
                </div>
                <p>{r.chat[1]}</p>
                <p data-by="you">{r.chat[2]}</p>
              </div>
            )}
          </div>
          <figcaption>{r.note}</figcaption>
        </figure>
      </div>
    </section>
  );
}
