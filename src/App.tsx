import { Suspense, createElement, lazy, use, useEffect, useState } from "react";
import { Redirect, Route, Router, Switch, useLocation } from "wouter";
import { ConsentProvider, useConsent } from "./lib/consent";
import { I18nProvider, useI18n, langBase, splitPath } from "./i18n";
import { usePageMeta } from "./lib/head";
import { countVisit } from "./lib/visit";
import { unwatch, watch } from "./lib/measure";
import { armReveals } from "./lib/reveal";
import DemoViewer from "./components/DemoViewer";
import CookieBanner from "./components/CookieBanner";
import { loadPage, readPage } from "./pages/registry";
import type { PageKey } from "./pages/registry";
import { TRADES } from "./lib/trades";

const Manage = lazy(() => import("./pages/Manage"));

function Private() {
  usePageMeta("Gestion | enzo.dev", "Espace privé.");
  const [here, setHere] = useState(false);
  useEffect(() => setHere(true), []);
  const wait = (
    <main className="tone-base man">
      <div className="wrap">
        <h1 className="display sec-title">Gestion</h1>
      </div>
    </main>
  );
  return here ? (
    <Suspense fallback={wait}>
      <Manage />
    </Suspense>
  ) : (
    wait
  );
}

function Page({ k, ...props }: { k: PageKey; [prop: string]: unknown }) {
  if (!readPage(k)) use(loadPage(k));
  return createElement(readPage(k)!, props as never);
}

function Routes() {
  const [location] = useLocation();
  useEffect(() => armReveals(), [location]);
  useEffect(countVisit, []);
  return (
    <Suspense fallback={<main className="tone-base wait" aria-busy="true" />}>
    <Switch>
      <Route path="/">{() => <Page k="home" />}</Route>
      <Route path="/projets">{() => <Page k="work" />}</Route>
      <Route path="/tarifs">{() => <Page k="pricing" />}</Route>
      <Route path="/offres/:slug">{({ slug }) => <Page k="offer" slug={slug} />}</Route>
      {TRADES.map((x, i) => (
        <Route key={x.path} path={x.path}>{() => <Page k="trade" i={i} />}</Route>
      ))}
      <Route path="/paiement">{() => <Page k="pay" />}</Route>
      <Route path="/suivi">{() => <Page k="track" />}</Route>
      <Route path="/retractation">{() => <Page k="withdraw" />}</Route>
      <Route path="/gestion" component={Private} />
      <Route path="/contact">{() => <Redirect to="/configurateur" replace />}</Route>
      <Route path="/configurateur">{() => <Page k="brief" />}</Route>
      <Route path="/fichiers">{() => <Page k="files" />}</Route>
      <Route path="/mentions-legales">{() => <Page k="legal" page="notice" />}</Route>
      <Route path="/confidentialite">{() => <Page k="legal" page="privacy" />}</Route>
      <Route path="/cgv">{() => <Page k="legal" page="terms" />}</Route>
      <Route>{() => <Page k="lost" />}</Route>
    </Switch>
    </Suspense>
  );
}

/* chaque page, présente ou à venir, est mesurée ici si la personne a accepté */
function Measure() {
  const [path] = useLocation();
  const { consent } = useConsent();
  const { lang } = useI18n();
  const yes = Boolean(consent?.analytics);
  useEffect(() => {
    if (yes) watch(path, lang);
    else unwatch();
  }, [yes, path, lang]);
  return null;
}

function Shell({ ssrPath }: { ssrPath?: string }) {
  const [fullPath] = useLocation();
  const { lang } = splitPath(fullPath.replace(/\/+$/, "") || "/");
  const base = langBase(lang);
  return (
    <I18nProvider lang={lang}>
      <ConsentProvider>
        <Router base={base} ssrPath={ssrPath}>
          <Routes />
          <DemoViewer />
          <Measure />
        </Router>
        <CookieBanner />
      </ConsentProvider>
    </I18nProvider>
  );
}

export default function App({ ssrPath }: { ssrPath?: string }) {
  return (
    <Router ssrPath={ssrPath}>
      <Shell ssrPath={ssrPath} />
    </Router>
  );
}
