import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import App from "./App";
import { HeadCollector } from "./lib/head";
import type { HeadData } from "./lib/head";

import Home from "./pages/Home";
import Catalogue from "./pages/Catalogue";
import PricingPage from "./pages/PricingPage";
import Offer from "./pages/Offer";
import Trade from "./pages/Trade";
import Brief from "./pages/Brief";
import { registerWords } from "./brief/words";
import Pay from "./pages/Pay";
import Track from "./pages/Track";
import Files from "./pages/Files";
import Withdraw from "./pages/Withdraw";
import Legal from "./pages/Legal";
import NotFound from "./pages/NotFound";
import { setPage } from "./pages/registry";
import type { PageKey } from "./pages/registry";
import { BAKED, baked, registerDict } from "./i18n";
import { live, pricesNow } from "../server/live.js";
import { TRADES as JOBS } from "./lib/trades";
import type { Lang } from "./i18n";
import fr from "./i18n/fr";
import en from "./i18n/en";
import es from "./i18n/es";
import de from "./i18n/de";
import it from "./i18n/it";
import pt from "./i18n/pt";
import nl from "./i18n/nl";
import wfr from "../server/brief/words-fr.js";
import wen from "./brief/i18n/words-en";
import wes from "./brief/i18n/words-es";
import wde from "./brief/i18n/words-de";
import wit from "./brief/i18n/words-it";
import wpt from "./brief/i18n/words-pt";
import wnl from "./brief/i18n/words-nl";
export { LANGS, localizedPath } from "./i18n";

export const WORDS = { fr: wfr, en: wen, es: wes, de: wde, it: wit, pt: wpt, nl: wnl };
const RAW = { fr, en, es, de, it, pt, nl };
for (const [k, v] of Object.entries(RAW)) registerDict(k as Lang, v);
/* avec les prix et les phrases du jour */
export const DICTS = Object.fromEntries(Object.entries(RAW).map(([k, v]) => [k, baked(k as Lang, v)]));
export const PRICES = pricesNow();
for (const [k, v] of Object.entries(WORDS)) registerWords(k as Lang, v);
for (const [k, c] of Object.entries({ home: Home, work: Catalogue, pricing: PricingPage, offer: Offer, trade: Trade, brief: Brief, files: Files, track: Track, pay: Pay, withdraw: Withdraw, legal: Legal, lost: NotFound })) setPage(k as PageKey, c as never);
export { OFFERS } from "./lib/offers";
export const TRADES = live(JOBS, BAKED && { prices: BAKED.prices, texts: {} }, "fr");
export { TRADE_FAQ } from "./lib/trades";
export { METIERS } from "./demos/metiers";

export function render(url: string) {
  const head: HeadData = { title: "", description: "" };
  const html = renderToString(
    <StrictMode>
      <HeadCollector.Provider value={head}>
        <App ssrPath={url} />
      </HeadCollector.Provider>
    </StrictMode>
  );
  return { html, head };
}
export { PROJECTS } from "./lib/projects";
