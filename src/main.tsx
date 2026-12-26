import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { loadDict, splitPath } from "./i18n";
import { watchScroll } from "./lib/motion";
import { loadPage, pageFor } from "./pages/registry";

const el = document.getElementById("root")!;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

const { lang, rest } = splitPath(window.location.pathname.replace(/\/+$/, "") || "/");

Promise.all([loadDict(lang), rest === "/gestion" ? null : loadPage(pageFor(rest))]).then(() => {
  if (el.firstElementChild) hydrateRoot(el, app);
  else createRoot(el).render(app);
  watchScroll();
});
