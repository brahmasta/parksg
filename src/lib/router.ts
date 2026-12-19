import { useSyncExternalStore } from 'react';

/**
 * Path routing for the single-page app, with no library.
 *
 * The app's pages are real URLs (`/`, `/search`, `/saved`, ...). Links to them
 * are plain `<a href>` anchors; `installLinkRouting()` catches those clicks and
 * swaps the page without a reload. Everything else (the server-rendered
 * `/parking-near/` and `/carpark/` pages, `/privacy`, `/beta`, the store
 * redirects, other sites) loads normally.
 */

/** Paths the app renders itself. Kept exact: anything else is a real page load. */
const APP_PATHS = new Set(['/', '/search', '/saved', '/about', '/account', '/features', '/faq', '/contact', '/assistants', '/add-carpark']);

export type Navigation = {
  path: string;
  search: string;
  /** Goes up by one on every navigation, so an effect can react to each. */
  seq: number;
};

let current: Navigation = {
  path: typeof window === 'undefined' ? '/' : window.location.pathname,
  search: typeof window === 'undefined' ? '' : window.location.search,
  seq: 0,
};
const listeners = new Set<() => void>();

function sync(): void {
  current = {
    path: window.location.pathname,
    search: window.location.search,
    seq: current.seq + 1,
  };
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** The current location. Re-renders the caller on every navigation. */
export function useNavigation(): Navigation {
  return useSyncExternalStore(subscribe, () => current);
}

/**
 * What started a navigation, read by the page it lands on. `place` carries a
 * place that must not go in the address bar: the visitor's own location.
 */
export type NavState = {
  via?: string;
  place?: { label: string; lat: number; lng: number };
} | null;

/**
 * Go to an in-app URL. `via` says what the visitor did (picked a place, tapped
 * an area chip), so the search it starts is counted as theirs.
 */
export function navigate(
  url: string,
  opts: { replace?: boolean; via?: string; place?: { label: string; lat: number; lng: number } } = {},
): void {
  const state: NavState = opts.via || opts.place ? { via: opts.via, place: opts.place } : null;
  if (opts.replace) window.history.replaceState(state, '', url);
  else window.history.pushState(state, '', url);
  window.scrollTo(0, 0);
  sync();
}

/**
 * Rewrite the address bar without it counting as a navigation: nothing
 * re-renders and no page reacts. For keeping a shareable URL in step with what
 * is already on screen.
 */
export function replaceUrl(url: string): void {
  window.history.replaceState(window.history.state, '', url);
  current = { ...current, path: window.location.pathname, search: window.location.search };
}

export function isAppPath(pathname: string): boolean {
  return APP_PATHS.has(pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname);
}

/** Start following in-app links and the back and forward buttons. Call once. */
export function installLinkRouting(): void {
  window.addEventListener('popstate', sync);
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const start = event.target as Element | null;
    const link = start?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
    let url: URL;
    try {
      url = new URL(link.href, window.location.href);
    } catch {
      return;
    }
    if (url.origin !== window.location.origin || !isAppPath(url.pathname)) return;
    // A link to a section of the page already on screen: let the browser scroll.
    if (url.hash && url.pathname === window.location.pathname && url.search === window.location.search) return;
    event.preventDefault();
    const via = link.dataset.via;
    navigate(url.pathname + url.search + url.hash, via ? { via } : {});
    if (url.hash) document.getElementById(url.hash.slice(1))?.scrollIntoView();
  });
}
