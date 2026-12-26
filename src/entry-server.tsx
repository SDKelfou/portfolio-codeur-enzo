import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import App from "./App";
import { HeadCollector } from "./lib/head";
import type { HeadData } from "./lib/head";

import Home from "./pages/Home";
import Catalogue from "./pages/Catalogue";
import PricingPage from "./pages/PricingPage";
import Offer from "./pages/Offer";
import Contact from "./pages/Contact";
import Pay from "./pages/Pay";
import Withdraw from "./pages/Withdraw";
import Legal from "./pages/Legal";
import NotFound from "./pages/NotFound";
import { setPage } from "./pages/registry";
import type { PageKey } from "./pages/registry";
import { registerDict } from "./i18n";
import type { Lang } from "./i18n";
import fr from "./i18n/fr";
import en from "./i18n/en";
import es from "./i18n/es";
import de from "./i18n/de";
import it from "./i18n/it";
import pt from "./i18n/pt";
import nl from "./i18n/nl";
export { LANGS, localizedPath } from "./i18n";

export const DICTS = { fr, en, es, de, it, pt, nl };
for (const [k, v] of Object.entries(DICTS)) registerDict(k as Lang, v);
for (const [k, c] of Object.entries({ home: Home, work: Catalogue, pricing: PricingPage, offer: Offer, contact: Contact, pay: Pay, withdraw: Withdraw, legal: Legal, lost: NotFound })) setPage(k as PageKey, c as never);
export { OFFERS } from "./lib/offers";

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
