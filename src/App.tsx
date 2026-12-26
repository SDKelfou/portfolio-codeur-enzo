import { Suspense, lazy, useEffect, useState } from "react";
import { Route, Router, Switch, useLocation } from "wouter";
import { ConsentProvider } from "./lib/consent";
import { I18nProvider, langBase, splitPath } from "./i18n";
import { usePageMeta } from "./lib/head";
import { armReveals } from "./lib/reveal";
import DemoViewer from "./components/DemoViewer";
import CookieBanner from "./components/CookieBanner";
import Home from "./pages/Home";
import Catalogue from "./pages/Catalogue";
import Contact from "./pages/Contact";
import PricingPage from "./pages/PricingPage";
import Pay from "./pages/Pay";
import Withdraw from "./pages/Withdraw";
import Legal from "./pages/Legal";
import NotFound from "./pages/NotFound";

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

function Routes() {
  const [location] = useLocation();
  useEffect(() => armReveals(), [location]);
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/projets" component={Catalogue} />
      <Route path="/tarifs" component={PricingPage} />
      <Route path="/paiement" component={Pay} />
      <Route path="/retractation" component={Withdraw} />
      <Route path="/gestion" component={Private} />
      <Route path="/contact" component={Contact} />
      <Route path="/mentions-legales">{() => <Legal page="notice" />}</Route>
      <Route path="/confidentialite">{() => <Legal page="privacy" />}</Route>
      <Route path="/cgv">{() => <Legal page="terms" />}</Route>
      <Route component={NotFound} />
    </Switch>
  );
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
