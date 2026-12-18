import { useEffect, useRef, useState } from "react";
import { contentKey, useReader } from "./reader-context";
import { legacyRoutePath, parseRoute, routePath } from "./services/routes";

export function useContent(method, args) {
  const { preloaded, repository } = useReader();
  const key = JSON.stringify(args);
  const initial = preloaded[contentKey(method, args)];
  const consumedInitial = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({
    key,
    data: initial || null,
    loading: !initial,
    error: null,
  });
  useEffect(() => {
    if (!consumedInitial.current && initial && attempt === 0) {
      consumedInitial.current = true;
      return;
    }
    consumedInitial.current = true;
    let active = true;
    const controller = new AbortController();
    setState({ key, data: null, loading: true, error: null });
    const values = JSON.parse(key);
    repository[method](...values, { signal: controller.signal })
      .then((data) => {
        if (active) setState({ key, data, loading: false, error: null });
      })
      .catch((error) => {
        if (active && error.name !== "AbortError")
          setState({ key, data: null, loading: false, error: error.message });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [method, key, attempt, repository]);
  return {
    ...(state.key === key ? state : { data: null, loading: true, error: null }),
    retry: () => setAttempt((a) => a + 1),
  };
}

function readSearchQuery(page) {
  if (page !== "indicators" || typeof window === "undefined") return "";
  const raw = new URLSearchParams(window.location.search).get("q") || "";
  return raw.trim().slice(0, 200);
}

function readRoute() {
  const legacyPath = legacyRoutePath(window.location.hash);
  if (legacyPath) {
    window.history.replaceState(window.history.state, "", legacyPath + window.location.search);
  }
  const parsed = parseRoute(window.location.pathname);
  if (parsed.page === "indicators") {
    return { ...parsed, query: readSearchQuery(parsed.page) };
  }
  if (parsed.page === "coread") {
    return { ...parsed, search: window.location.search || "" };
  }
  return parsed;
}
export function useRoute(initialRoute, serverRendered = false) {
  const [route, setRoute] = useState(() => initialRoute || (typeof window === "undefined" ? { page: "map", id: "" } : readRoute()));
  const routeKey = useRef(`${route.page}:${route.id}:${route.query || ""}:${route.search || ""}`);
  useEffect(() => {
    if (serverRendered) {
      const legacyPath = legacyRoutePath(window.location.hash);
      if (legacyPath) window.location.replace(legacyPath + window.location.search);
      const refreshRestoredPage = event => { if (event.persisted) window.location.reload(); };
      window.addEventListener("pageshow", refreshRestoredPage);
      return () => window.removeEventListener("pageshow", refreshRestoredPage);
    }
    const update = () => {
      const next = readRoute();
      const key = `${next.page}:${next.id}:${next.query || ""}:${next.search || ""}`;
      // Ordinary section anchors are native document navigation, not new pages.
      if (routeKey.current === key) return;
      routeKey.current = key;
      setRoute(next);
      if (!window.location.hash) {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    };
    window.addEventListener("hashchange", update);
    window.addEventListener("popstate", update);
    return () => {
      window.removeEventListener("hashchange", update);
      window.removeEventListener("popstate", update);
    };
  }, [serverRendered]);
  function navigate(page, id = "", hash = "", search = "") {
    const path = routePath(page, id);
    const cleanSearch = search ? (search.startsWith("?") ? search : `?${search}`) : "";
    const cleanHash = hash ? (hash.startsWith("#") ? hash : `#${hash}`) : "";
    const target = `${path}${cleanSearch}${cleanHash}`;
    // The article is already mounted. pushState alone would only change
    // the URL, so let the browser follow (or revisit) the section.
    if (page === "article" && cleanHash.startsWith("#article-") && window.location.pathname === path) {
      window.location.assign(target);
      return;
    }
    if (window.location.pathname === path && window.location.search === cleanSearch && window.location.hash === cleanHash) return;
    if (serverRendered) { window.location.assign(target); return; }
    window.history.pushState({ zhiyu: true }, "", target);
    window.dispatchEvent(new PopStateEvent("popstate"));
    if (cleanHash) {
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    }
  }
  return {
    route,
    navigate,
    back: () =>
      (serverRendered ? document.referrer.startsWith(window.location.origin + "/") && window.history.length > 1 : window.history.state?.zhiyu)
        ? window.history.back()
        : navigate("indicators"),
  };
}
