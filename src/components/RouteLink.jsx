import React from "react";
import { routePath } from "../services/routes";
import { useReader } from "../reader-context";

// Real links work before hydration, without JavaScript and with open-in-new-tab.
// Only the offline Vite demo intercepts ordinary clicks for its lightweight router.
export function RouteLink({ page, id = "", hash = "", search = "", onNavigate, href, children, ...props }) {
  const { runtime } = useReader();
  const cleanSearch = search ? (search.startsWith("?") ? search : `?${search}`) : "";
  const cleanHash = hash ? (hash.startsWith("#") ? hash : `#${hash}`) : "";
  const resolvedHref = href || `${routePath(page, id)}${cleanSearch}${cleanHash}`;
  return <a {...props} href={resolvedHref} onClick={event => {
    if (!runtime.serverRendered && onNavigate && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault(); onNavigate();
    }
  }}>{children}</a>;
}
