import type { AnchorHTMLAttributes, MouseEvent } from "react";
import { useLocation, useRouter } from "wouter";
import { withPageTransition } from "../lib/pageTransition";
import { loadPage, pageFor } from "../pages/registry";
import { jumpToTop, scrollToEl, scrollToTop } from "../lib/motion";

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

export default function TLink({ href, onClick, ...rest }: Props) {
  const [location, navigate] = useLocation();
  const { base } = useRouter();
  const absolute = href.startsWith("~");
  const target = absolute ? href.slice(1) : `${base}${href}`;
  const [path, hash] = (absolute ? href.slice(1) : href).split("#");

  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rest.target === "_blank") return;
    e.preventDefault();

    const samePage = !absolute && (path || "/") === location;
    if (samePage) {
      const el = hash ? document.getElementById(hash) : null;
      if (el) scrollToEl(el, true);
      else if (!hash) scrollToTop();
      if (hash) history.replaceState(null, "", `#${hash}`);
      return;
    }

    const leave = () => withPageTransition(
      () => navigate(href),
      () => {
        const el = hash ? document.getElementById(hash) : null;
        if (el) scrollToEl(el, false);
        else jumpToTop();
      },
      location,
      path || "/"
    );
    if (absolute) return leave();
    /* page introuvable sur le réseau : le navigateur la demande lui-même */
    loadPage(pageFor(path || "/")).then(leave, () => window.location.assign(target));
  };

  const warm = () => {
    if (!absolute) loadPage(pageFor(path || "/")).catch(() => {});
  };

  return <a href={target} onClick={handle} onPointerEnter={warm} onTouchStart={warm} onFocus={warm} {...rest} />;
}
