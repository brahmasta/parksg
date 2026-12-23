import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type JSX, type LazyExoticComponent } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import type {
  Carpark,
  MergedSaveItem,
  RecentDestination,
  SavedDestination,
  Screen,
  User,
} from './lib/types';
import { DetailScreen, type CompareTarget } from './screens/DetailScreen';
import { AboutScreen } from './screens/AboutScreen';
import { AccountScreen } from './screens/AccountScreen';
import { SavedScreen } from './screens/SavedScreen';
import {
  IconBookmark,
  IconCheck,
  IconSignOut,
  IconTrash,
  IconWarning,
} from './components/icons';
import { useCarparks, type Trigger } from './hooks/useCarparks';
import { useMediaQuery } from './hooks/useMediaQuery';
import { AboutPage } from './pages/about/page';
import { AddCarparkPage } from './pages/add-carpark/page';
import { SavedPage } from './pages/saved/page';
import { AccountPage } from './pages/account/page';
import { clampHours, estCostForStay, roundedSoon, type Stay } from './lib/stay';
import { findArea } from './lib/seoAreas';
import { haversineMeters, inSingapore, walkMinutesFromMeters } from './lib/geo';
import { loadRecents, pushRecent } from './lib/recents';
import { shareResults } from './lib/shareResults';
import { useSession } from './lib/auth';
import { recordSearch, recordVisit } from './lib/api/analytics';
import { resultsQuality, QUERY_MAX } from './lib/resultsQuality';
import { getCurrentCoords, NEAR_ME_LABEL } from './lib/geolocation';
import { hapticTap } from './lib/nativeShell';
import {
  trackAppOpen,
  trackEvent,
  setEventUser,
  initClickTracking,
  setCurrentScreen,
} from './lib/api/events';
import { snapshotFromCarpark, useSaves } from './lib/saves';
import { SignOutSheet } from './components/SignOutSheet';
import { AddDestSheet, type AddDestPrefill } from './components/AddDestSheet';
import { Toast, useToast } from './components/Toast';
import { InstallPrompt } from './components/InstallPrompt';
import { isNative } from './lib/platform';
import type { SignInProvider } from './lib/nativeAuth';
import { Spinner } from './components/atoms';
import { navigate, replaceUrl, useNavigation, type NavState } from './lib/router';
import { parseSearchParams } from './lib/searchUrl';
import { HomePage } from './pages/home/page';
import { SearchPage } from './pages/search/page';
import { AddCarparkDialog } from './components/AddCarparkDialog';
import { SiteNav, SiteNavSpacer } from './components/sections/site-nav';

/** The pages that only inform: no search state behind them. */
type InfoPageProps = { user: User | null; onAddCarpark: () => void };
// Loaded on demand: they bring the scroll-animation library with them.
const INFO_PAGES: Record<string, LazyExoticComponent<(p: InfoPageProps) => JSX.Element> | undefined> = {
  '/features': lazy(() => import('./pages/features/page').then((m) => ({ default: m.FeaturesPage }))),
  '/faq': lazy(() => import('./pages/faq/page').then((m) => ({ default: m.FaqPage }))),
  '/contact': lazy(() => import('./pages/contact/page').then((m) => ({ default: m.ContactPage }))),
  '/assistants': lazy(() => import('./pages/assistants/page').then((m) => ({ default: m.AssistantsPage }))),
};
const DEFAULT_TITLE = 'wheretopark.sg — Find parking before you leave';
const INFO_TITLES: Record<string, string> = {
  '/search': 'Find parking | wheretopark.sg',
  '/features': 'Features | wheretopark.sg',
  '/faq': 'FAQ | wheretopark.sg',
  '/contact': 'Contact | wheretopark.sg',
  '/assistants': 'Use it in your AI assistant | wheretopark.sg',
  '/add-carpark': 'Add a carpark | wheretopark.sg',
};

/** What the cold-load URL maps to. Parsed once, synchronously, so the app can
 * boot straight into the right screen (results / detail) with no home-screen
 * flash before an effect redirects. */
type InitialRoute =
  | { kind: 'area'; slug: string; name: string; lat: number; lng: number }
  | { kind: 'carpark'; slug: string }
  | { kind: 'query'; q: string }
  | { kind: 'cp'; id: string }
  // A shared carpark link: open carpark `cpId` (if any) with the walk distance
  // to the destination at (lat,lng) labelled `dest`. See the Share button in
  // DetailScreen.
  | { kind: 'share'; cpId: string | null; dest: string; lat: number; lng: number }
  // Home-screen shortcuts in the iOS app (`?open=near-me`, `?open=saved`; see
  // ios/App/App/SceneDelegate.swift).
  | { kind: 'near-me' }
  | { kind: 'saved' }
  | null;

/** Where each app page sits in the phone flow. */
const PATH_SCREEN: Record<string, Screen> = {
  '/saved': 'saved',
  '/about': 'about',
  '/account': 'account',
};

/** Pages the URL alone picks, whatever the `screen` state says. */
const PAGE_PATHS = new Set(['/features', '/faq', '/contact', '/assistants', '/add-carpark']);

function parseInitialRoute(): InitialRoute {
  const route = readInitialRoute();
  // `/` is the marketing homepage on the web. A deep link that lands there
  // (`/?cp=`, `/?to=`, `/?q=`, an app shortcut) opens the app instead, so it
  // moves to /search with its parameters before anything renders.
  if (route && !isNative && window.location.pathname === '/') {
    replaceUrl('/search' + window.location.search);
  }
  return route;
}

function readInitialRoute(): InitialRoute {
  if (typeof window === 'undefined') return null;
  const { pathname, search } = window.location;
  const params = new URLSearchParams(search);

  const open = params.get('open');
  if (open === 'near-me') return { kind: 'near-me' };
  if (open === 'saved') return { kind: 'saved' };

  const areaMatch = /^\/parking-near\/([^/]+)\/?$/.exec(pathname);
  if (areaMatch) {
    const area = findArea(decodeURIComponent(areaMatch[1]));
    if (area) {
      return { kind: 'area', slug: area.slug, name: area.name, lat: area.lat, lng: area.lng };
    }
  }

  const cpMatch = /^\/carpark\/([^/]+)\/?$/.exec(pathname);
  if (cpMatch) return { kind: 'carpark', slug: decodeURIComponent(cpMatch[1]) };

  // A results link: `?q=<place>&lat=&lng=` (+ optional `cp`). With coordinates
  // it is the same thing as a shared link below; a bare `q` is looked up.
  const place = parseSearchParams(search);
  if (place.q && place.lat != null && place.lng != null) {
    return { kind: 'share', cpId: place.cp, dest: place.q, lat: place.lat, lng: place.lng };
  }
  if (place.q) return { kind: 'query', q: place.q };

  // Shared link: `?to=lat,lng` (+ optional `cp`, `dest`) restores the carpark
  // and the walk distance to the shared destination.
  const cpId = params.get('cp');
  const to = params.get('to');
  if (to) {
    const [latS, lngS] = to.split(',');
    const lat = Number.parseFloat(latS ?? '');
    const lng = Number.parseFloat(lngS ?? '');
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { kind: 'share', cpId: cpId || null, dest: params.get('dest')?.trim() || '', lat, lng };
    }
  }
  if (cpId) return { kind: 'cp', id: cpId };

  return null;
}

function App() {
  // ≥768px renders the desktop/tablet shell; below keeps the phone flow.
  // 768 rather than 960 so a tablet in portrait gets the real two-pane view
  // instead of a 390px column centred in a screen with room to spare.
  const isDesktop = useMediaQuery('(min-width: 768px)');

  // Cold-load routing parsed once from the URL, so the app boots straight into
  // the right screen — no home flash before an effect redirects. An SEO URL
  // like /parking-near/orchard lands directly on the (loading) results screen;
  // /carpark/:slug lands on Detail.
  const [initialRoute] = useState(parseInitialRoute);
  const [screen, setScreen] = useState<Screen>(() =>
    initialRoute?.kind === 'area' || initialRoute?.kind === 'query'
      ? 'results'
      : initialRoute?.kind === 'carpark' || initialRoute?.kind === 'cp'
        ? 'detail'
        : initialRoute?.kind === 'share'
          ? initialRoute.cpId
            ? 'detail'
            : 'results'
          : initialRoute?.kind === 'saved'
            ? 'saved'
            : (PATH_SCREEN[window.location.pathname] ?? 'home'),
  );
  const nav = useNavigation();
  const [destinationInput, setDestinationInput] = useState<string>(() =>
    initialRoute?.kind === 'query'
      ? initialRoute.q
      : initialRoute?.kind === 'share'
        ? initialRoute.dest
        : '',
  );
  // True while a deep-linked carpark (/carpark/:slug, ?cp=, or a shared link) is
  // still loading, so Detail shows a spinner instead of falling back to home.
  const [detailLoading, setDetailLoading] = useState<boolean>(
    () =>
      initialRoute?.kind === 'carpark' ||
      initialRoute?.kind === 'cp' ||
      (initialRoute?.kind === 'share' && !!initialRoute.cpId),
  );

  // The home → results → detail funnel is tracked through lib/api/events.ts
  // (Supabase `app_events`), not Vercel. Vercel's track() custom events are a
  // Pro-plan feature — on Hobby they are silently dropped, so the screen_view
  // events that used to fire here never reached any dashboard. <Analytics />
  // stays for page views, which Hobby does include.

  const [recents, setRecents] = useState<RecentDestination[]>(() => loadRecents());

  // Desktop planned-stay (now/later + 0.5–24h). Drives arbitrary-duration cost
  // in the desktop Find view; the phone flow keeps the preset `duration`.
  const [stay, setStay] = useState<Stay>(() => {
    // A results link can carry the stay length: /search?...&hrs=2.
    const hrs = Number.parseFloat(new URLSearchParams(window.location.search).get('hrs') ?? '');
    return { startMode: 'now', startAt: roundedSoon(), hours: hrs > 0 ? clampHours(hrs) : 1 };
  });

  // Fire the matching search on mount for area/query cold loads, so the results
  // screen starts in its loading state from the first render (no home flash).
  const initialTrigger: Trigger | null =
    initialRoute?.kind === 'area'
      ? { kind: 'coords', label: initialRoute.name, lat: initialRoute.lat, lng: initialRoute.lng }
      : initialRoute?.kind === 'query'
        ? { kind: 'query', query: initialRoute.q }
        : initialRoute?.kind === 'share'
          ? { kind: 'coords', label: initialRoute.dest || 'Shared destination', lat: initialRoute.lat, lng: initialRoute.lng }
          : null;

  const {
    result,
    search,
    searchAtCoords,
    retry,
    loadCarparkById,
    loadCarparkBySlug,
  } = useCarparks(initialTrigger);

  // The tab title follows the page. Results set their own ("Parking near …").
  useEffect(() => {
    if (/^\/(parking-near|carpark)\//.test(nav.path)) return;
    // Results name their place once it is found; until then, the plain title.
    if (nav.path === '/search' && result.destination) return;
    document.title = INFO_TITLES[nav.path] ?? DEFAULT_TITLE;
  }, [nav.path, result.destination]);


  // Deep-link cold loads open a carpark and resolve a search without anyone
  // touching anything. Crawlers hitting /carpark/:slug and /parking-near/:area
  // do exactly that, and they demonstrably run JS (they are in `visits`, which
  // only client JS writes). Left untagged, those auto-fired events would count
  // as human interaction and unpick the bot classifier. These refs mark which
  // events came from a real gesture; `auto: true` rides along on the rest.
  const carparkOpenedByUser = useRef(false);
  const searchStartedByUser = useRef(false);

  // Once a destination resolves, remember it — coords included so the
  // next tap on this recent replays the exact same location instead of
  // re-geocoding the label (which may resolve to a different place).
  useEffect(() => {
    if (result.destination) {
      setRecents(
        pushRecent({
          name: result.destination.label,
          hint: result.destination.postal || result.destination.address.split(' ')[0] || '',
          lat: result.destination.lat,
          lng: result.destination.lng,
          address: result.destination.address,
        }),
      );
    }
  }, [result.destination]);

  const headerDestination = useMemo(
    () => result.destination?.label ?? destinationInput,
    [result.destination, destinationInput],
  );

  const [selectedCarpark, setSelectedCarpark] = useState<Carpark | null>(null);
  // If the result list refreshes (e.g. new lot counts), keep the selected
  // carpark in sync with the latest data.
  useEffect(() => {
    if (!selectedCarpark) return;
    const updated = result.carparks.find((c) => c.id === selectedCarpark.id);
    if (updated && updated !== selectedCarpark) setSelectedCarpark(updated);
  }, [result.carparks, selectedCarpark]);

  // From a carpark opened on its own (an SEO `/carpark/:slug` landing, a saved
  // carpark): run the search that page has no results for. Inside a curated
  // area the address bar becomes that area's page, so a refresh or a share
  // gives the same list; elsewhere it drops the carpark path it no longer shows.
  const goCompareNearby = (place: CompareTarget) => {
    searchStartedByUser.current = true;
    trackEvent('search_submitted', { via: 'carpark_page' });
    if (!isNative) {
      replaceUrl(place.areaSlug ? `/parking-near/${place.areaSlug}` : '/search');
    }
    setSelectedCarpark(null);
    setScreen('results');
    searchAtCoords(place.label, place.lat, place.lng);
  };

  const onNearMe = useCallback(() => {
    getCurrentCoords().then(
      ({ latitude, longitude }) => {
        if (!inSingapore(latitude, longitude)) {
          alert('wheretopark.sg covers carparks in Singapore only. Search for a place in Singapore instead, for example Orchard Road.');
          return;
        }
        setDestinationInput(NEAR_ME_LABEL);
        searchStartedByUser.current = true;
        trackEvent('search_submitted', { via: 'near_me' });
        setScreen('results');
        searchAtCoords(NEAR_ME_LABEL, latitude, longitude);
      },
      (err: Error) => {
        alert(err.message);
      },
    );
  }, [searchAtCoords]);

  // ── Accounts & Save ──────────────────────────────────────────────
  const { user, signIn, signOut, deleteAccount, markSynced, error: authError } = useSession();
  const saves = useSaves(user?.id ?? null, {
    onSynced: (ts) => markSynced(ts),
  });
  const { toast, pop } = useToast();

  // Funnel step 4. Keyed on the id rather than the object so the periodic
  // live-lots refresh (which swaps in a new Carpark with the same id) doesn't
  // re-fire, and placed here rather than in goDetail because the desktop shell
  // and the deep-link loaders set the carpark directly.
  useEffect(() => {
    if (!selectedCarpark) return;
    const byUser = carparkOpenedByUser.current;
    carparkOpenedByUser.current = false;
    trackEvent('carpark_viewed', {
      carpark: selectedCarpark.id,
      source: selectedCarpark.source,
      ...(byUser ? {} : { auto: true }),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCarpark?.id]);

  // Stamp later events with the Google `sub` once signed in (and clear it on
  // sign-out), so a funnel can be split by signed-in vs anonymous.
  useEffect(() => {
    setEventUser(user?.id ?? null);
  }, [user?.id]);

  // Log one visit per app load (DAU / device / referrer for all visitors),
  // plus funnel step 1. `entry` distinguishes a deep-linked carpark/area page
  // from a real home-screen arrival — the admin traffic audit leans on that
  // split to tell crawlers apart from people.
  useEffect(() => {
    recordVisit();
    trackAppOpen(
      window.location.pathname === '/' ? 'home' : 'deep_link',
    );
    // Blanket click coverage, so "which features does nobody use?" is
    // answerable without hand-instrumenting all 89 buttons.
    initClickTracking();
  }, []);

  // Stamp each click with the screen it happened on.
  useEffect(() => {
    setCurrentScreen(screen);
  }, [screen]);

  // Best-effort: log every resolved destination search to Supabase so the
  // owner can query top searches. Fires once per resolved destination (the
  // object identity changes on each search); attaches the user id when known.
  useEffect(() => {
    // A search that failed after the place resolved is logged as
    // `search_failed` below, not as a result with zero carparks.
    if (result.destination && result.state !== 'error') {
      const byUser = searchStartedByUser.current;
      searchStartedByUser.current = false;
      // A near-me search is the device's own position: log it without coords.
      const nearMe = result.destination.label === NEAR_ME_LABEL;
      recordSearch({
        query: result.destination.label,
        lat: nearMe ? null : result.destination.lat,
        lng: nearMe ? null : result.destination.lng,
        userId: user?.id ?? null,
        auto: !byUser,
      });
      // Funnel step 3: a resolved destination means results are on screen.
      // Carries the destination and how many results were actually priced,
      // so zero/low/unpriced outcomes can be ranked by place.
      trackEvent('results_viewed', {
        ...resultsQuality(result.carparks),
        query: result.destination.label.slice(0, QUERY_MAX),
        ...(byUser ? {} : { auto: true }),
      });
    }
    // Intentionally keyed only on the resolved destination so re-renders
    // (e.g. a later sign-in) don't double-count the same search.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result.destination]);

  // A search that could not be completed (lib/searchFailure.ts). Logged with
  // its reason and what was searched, so the weekly review can tell a failed
  // lookup from an area that has no carparks. A retry that fails again passes
  // through 'loading' first, so it is counted again.
  useEffect(() => {
    if (result.state !== 'error') return;
    searchStartedByUser.current = false;
    trackEvent('search_failed', {
      reason: result.failure ?? 'unknown',
      query: (result.failedQuery ?? '').slice(0, QUERY_MAX),
    });
  }, [result.state, result.failure, result.failedQuery]);

  // Surface OAuth errors (missing client ID, popup blocked, user cancelled)
  // as a toast so the user gets actionable feedback.
  useEffect(() => {
    if (authError) {
      pop({
        icon: <IconWarning size={15} stroke={2} />,
        title: "Couldn't sign in",
        sub: authError,
      });
    }
  }, [authError, pop]);
  const [signOutOpen, setSignOutOpen] = useState(false);

  // Android hardware/gesture back: step up one screen like the on-screen back
  // buttons do, close the sign-out prompt first, and leave the app from home.
  // Registered once; the latest state is read through a ref.
  const backState = useRef({ screen, user, signOutOpen: false });
  useEffect(() => {
    backState.current = { screen, user, signOutOpen };
  });
  useEffect(() => {
    if (!isNative) return;
    const handle = CapApp.addListener('backButton', () => {
      const { screen: s, user: u, signOutOpen: open } = backState.current;
      if (open) setSignOutOpen(false);
      // Features, FAQ, Contact and Add carpark are picked by the URL.
      else if (PAGE_PATHS.has(window.location.pathname)) navigate('/search');
      else if (s === 'detail') setScreen('results');
      else if (s === 'saved') setScreen(u ? 'account' : 'home');
      else if (s !== 'home') setScreen('home');
      else void CapApp.exitApp();
    });
    return () => {
      void handle.then((h) => h.remove());
    };
  }, []);
  const [addDestOpen, setAddDestOpen] = useState(false);
  const [destPrefill, setDestPrefill] = useState<AddDestPrefill | null>(null);

  const toggleSaveCarpark = useCallback(
    (cp: Carpark) => {
      // Google supplementary carparks are view-only — never persisted (ToS).
      // The UI hides the save affordance; this guards the path defensively.
      if (cp.source === 'GOOGLE') return;
      const isSaved = saves.isCarparkSaved(cp.id);
      trackEvent('carpark_saved', { carpark: cp.id, removed: isSaved });
      const snapshot = snapshotFromCarpark(cp, estCostForStay(cp, stay) ?? 0);
      saves.toggleCarpark(cp.id, snapshot);
      hapticTap();
      pop({
        icon: <IconBookmark filled={!isSaved} size={15} stroke={2} />,
        title: isSaved ? 'Removed from saved' : 'Saved to your account',
        sub: cp.name,
      });
    },
    [saves, stay, pop],
  );

  const handleSignIn = useCallback((provider?: SignInProvider) => {
    // The Account screens call this with a provider once the privacy policy
    // is ticked: it opens Google's popup (web) or the OS sign-in sheet (apps)
    // and the user state lands asynchronously. The "Welcome back" toast fires
    // from the useEffect below, once we have a real name to greet. A request
    // from anywhere else (a check-in tap) opens Account, where the policy is.
    if (!provider) {
      setScreen('account');
      return;
    }
    signIn(provider, { privacyAccepted: true });
  }, [signIn]);

  // Called straight from the confirm click (the web popup needs the gesture).
  const handleDeleteAccount = useCallback(
    () =>
      deleteAccount().then(() => {
        setScreen('home');
        pop({
          icon: <IconCheck size={15} stroke={2} />,
          title: 'Account deleted',
          sub: 'Your account and its data have been removed.',
        });
      }),
    [deleteAccount, pop],
  );

  // After sign-in resolves, route the user to the Account screen and pop
  // a greeting with their real first name. Seed the ref with the already
  // persisted session id so a cold load of an existing session is a no-op —
  // only a *fresh* sign-in (user transitions from null) redirects + greets.
  const prevUserId = useRef<string | null>(user ? user.id : null);
  useEffect(() => {
    if (user && user.id !== prevUserId.current) {
      prevUserId.current = user.id;
      const firstName = user.name.split(/\s+/)[0] || user.name;
      setScreen('account');
      pop({
        icon: <IconCheck size={15} stroke={2.5} />,
        title: `Welcome back, ${firstName}`,
        sub: 'Saves synced',
      });
    } else if (!user) {
      prevUserId.current = null;
    }
  }, [user, pop]);

  const handleSignOut = useCallback(() => {
    signOut();
    setSignOutOpen(false);
    setScreen('home');
    pop({
      icon: <IconSignOut size={15} stroke={2} />,
      title: 'Signed out',
      sub: 'Your saves are kept on your account',
    });
  }, [signOut, pop]);

  const handleAddDest = useCallback(
    (d: {
      name: string;
      address: string;
      icon: SavedDestination['icon'];
      lat?: number;
      lng?: number;
    }) => {
      // Persist coords when the sheet forwarded them (hot-path save).
      // Chip tap later uses searchAtCoords with d.name as the header label,
      // so the friendly name survives and the exact location is preserved.
      saves.addDestination(d);
      setAddDestOpen(false);
      setDestPrefill(null);
      pop({
        icon: <IconCheck size={15} stroke={2.5} />,
        title: 'Destination saved',
        sub: d.name,
      });
    },
    [saves, pop],
  );

  const handleRemoveDest = useCallback(
    (id: string) => {
      saves.removeDestination(id);
      pop({
        icon: <IconTrash size={14} stroke={2} />,
        title: 'Destination removed',
      });
    },
    [saves, pop],
  );

  const handleSearchSavedDestination = useCallback(
    (d: SavedDestination) => {
      searchStartedByUser.current = true;
      trackEvent('search_submitted', { via: 'saved_destination' });
      if (typeof d.lat === 'number' && typeof d.lng === 'number') {
        setScreen('results');
        searchAtCoords(d.name, d.lat, d.lng, d.address);
      } else {
        setDestinationInput(d.name);
        setScreen('results');
        search(d.address || d.name);
      }
    },
    [search, searchAtCoords],
  );

  /** From the Home merged strip or the Saved feed: open the carpark's Detail
   * screen directly. If it's already in the current Results window we reuse
   * that (live lots already attached); otherwise we fetch it by id from the
   * DB — anchored on its own coords, so walk distance is ~0 and Detail runs
   * without a surrounding destination search. */
  const handleOpenSavedCarpark = useCallback(
    async (item: MergedSaveItem & { kind: 'carpark' }) => {
      const existing = result.carparks.find((c) => c.id === item.id);
      if (existing) {
        setSelectedCarpark(existing);
        setScreen('detail');
        return;
      }
      const loaded = await loadCarparkById(item.id).catch(() => null);
      if (loaded) {
        setSelectedCarpark(loaded);
        setScreen('detail');
      } else {
        pop({
          icon: <IconWarning size={15} stroke={2} />,
          title: "Couldn't open this carpark",
          sub: item.carpark.name,
        });
      }
    },
    [result.carparks, loadCarparkById, pop],
  );

  // Cold-load routing from the SSR/SEO URLs. The same URL that serves crawlable
  // HTML to Google/LLMs boots the SPA here and lands the human on the matching
  // *live* screen — so `/parking-near/orchard` gives the same instant results as
  // typing "Orchard Road", and `/carpark/:slug` opens straight to Detail. Runs
  // once on mount. Path routes keep their clean (shareable) URL; query-param
  // deep links (`?cp=`, `?q=`) are stripped afterwards so a refresh doesn't
  // re-trigger them.
  const deepLinkDone = useRef(false);
  useEffect(() => {
    if (deepLinkDone.current) return;
    deepLinkDone.current = true;

    const route = initialRoute;
    if (!route) return;

    const stripParam = (key: string) => {
      const params = new URLSearchParams(window.location.search);
      params.delete(key);
      const qs = params.toString();
      window.history.replaceState(
        null,
        '',
        window.location.pathname + (qs ? `?${qs}` : ''),
      );
    };

    if (route.kind === 'near-me' || route.kind === 'saved') {
      stripParam('open');
      // Next tick: onNearMe sets state, which an effect body shouldn't do directly.
      if (route.kind === 'near-me') setTimeout(onNearMe, 0);
      return;
    }

    void (async () => {
      // Detail deep links (`/carpark/:slug` or `?cp=<id>`) — load async then
      // swap the spinner for the carpark. The screen was already set to
      // 'detail' synchronously so there's no home flash; a failed load falls
      // back to home rather than a blank screen.
      if (route.kind === 'carpark' || route.kind === 'cp') {
        const loaded =
          route.kind === 'carpark'
            ? await loadCarparkBySlug(route.slug).catch(() => null)
            : await loadCarparkById(route.id).catch(() => null);
        if (loaded) setSelectedCarpark(loaded);
        else setScreen('home');
        setDetailLoading(false);
        if (route.kind === 'cp') stripParam('cp');
        return;
      }

      // Shared link (`?cp=&to=&dest=`). The initial trigger already searched the
      // shared destination (so result.destination drives Detail's walk card and
      // gives a populated Results screen to back out to). Open the shared carpark
      // with its walk distance computed from the shared destination; the
      // selected-carpark sync effect then swaps in the live results instance if
      // the carpark falls inside the search.
      if (route.kind === 'share') {
        if (route.cpId) {
          const loaded = await loadCarparkById(route.cpId).catch(() => null);
          if (loaded) {
            const meters = haversineMeters(
              { lat: route.lat, lng: route.lng },
              { lat: loaded.coords.entrance[0], lng: loaded.coords.entrance[1] },
            );
            setSelectedCarpark({
              ...loaded,
              walkMeters: Math.round(meters),
              walkMin: walkMinutesFromMeters(meters),
            });
          } else {
            // e.g. an ephemeral Google carpark that can't be re-fetched — leave
            // the recipient on the destination's live Results.
            setScreen('results');
          }
          setDetailLoading(false);
        }
        stripParam('cp');
        stripParam('to');
        stripParam('dest');
        return;
      }

      // `?q=<query>` powered the search via the initial trigger; just tidy the
      // URL so a refresh/share doesn't carry the param.
      // On /search the place stays in the URL, which is the link to share.
      if (route.kind === 'query' && window.location.pathname !== '/search') stripParam('q');

      // `area`: the initial trigger already ran the search and the clean
      // `/parking-near/:slug` URL is already correct and shareable — nothing
      // more to do here.
    })();
  }, [initialRoute, loadCarparkById, loadCarparkBySlug, onNearMe]);

  // In-app navigation. A link or the search box changes the URL; this puts the
  // matching screen up. `/search?q=&lat=&lng=` starts that search; the other
  // app pages map straight to a screen. Cold loads are handled above.
  useEffect(() => {
    if (nav.seq === 0) return;
    const pageScreen = PATH_SCREEN[nav.path];
    if (pageScreen) {
      // The URL is the outside system here: the screen follows it.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setScreen(pageScreen);
      return;
    }
    if (nav.path !== '/search') return;
    const place = parseSearchParams(nav.search);
    const state = window.history.state as NavState;
    if (!place.q && state?.place) {
      // "Use my location": the position travels with the navigation, not in the URL.
      searchStartedByUser.current = true;
      trackEvent('search_submitted', { via: state.via ?? 'near_me' });
      setSelectedCarpark(null);
      setDestinationInput(state.place.label);
      setScreen('results');
      searchAtCoords(state.place.label, state.place.lat, state.place.lng);
      return;
    }
    if (!place.q) {
      // Plain /search: the search home, unless a search is already up.
      setSelectedCarpark(null);
      setScreen((s) => (s === 'results' ? s : 'home'));
      return;
    }
    const via = state?.via;
    searchStartedByUser.current = !!via;
    trackEvent('search_submitted', { via: via ?? 'link' });
    setSelectedCarpark(null);
    setDestinationInput(place.q);
    setScreen('results');
    if (place.lat != null && place.lng != null) searchAtCoords(place.q, place.lat, place.lng);
    else search(place.q);
    // Keyed on the navigation alone: `search` and `searchAtCoords` are stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nav.seq]);

  const [addCarparkOpen, setAddCarparkOpen] = useState(false);
  // Add carpark is a page, on the web and in the apps.
  const openAddCarpark = () => navigate('/add-carpark');

  const openSaveDestSheet = useCallback(() => {
    if (!result.destination) return;
    setDestPrefill({
      name: result.destination.label,
      address: result.destination.address,
      icon: 'star',
      // Capture coords so the saved record round-trips back to the exact
      // location on chip tap (rather than re-geocoding the address, which
      // can drift if the address string isn't a perfect OneMap match).
      lat: result.destination.lat,
      lng: result.destination.lng,
    });
    setAddDestOpen(true);
  }, [result.destination]);

  // Share the current "Carparks near X" results (see lib/shareResults).
  const shareCurrentResults = useCallback(async () => {
    const d = result.destination;
    if (!d) return;
    const outcome = await shareResults({ label: d.label, lat: d.lat, lng: d.lng });
    if (outcome === 'copied') {
      pop({ icon: <IconCheck size={15} stroke={2.25} />, title: 'Link copied', sub: `Carparks near ${d.label}` });
    } else if (outcome === 'failed') {
      pop({ icon: <IconWarning size={15} stroke={2} />, title: "Couldn't copy the link" });
    }
  }, [result.destination, pop]);

  const destAlreadySaved = useMemo(() => {
    if (!result.destination) return false;
    return (
      saves.isDestinationSaved(result.destination.label) ||
      saves.isDestinationSaved(result.destination.address)
    );
  }, [result.destination, saves]);

  // ── Homepage ────────────────────────────────────────────────────────
  // `/` on the web, at every width. The apps never show it: they open on
  // search. Its search box and area chips go to /search.
  if (!isNative && nav.path === '/') {
    return (
      <>
        <Analytics />
        <SpeedInsights />
        <HomePage user={user} onAddCarpark={openAddCarpark} />
        <AddCarparkDialog
          key={addCarparkOpen ? 'add-open' : 'add-closed'}
          open={addCarparkOpen}
          onClose={() => setAddCarparkOpen(false)}
          variant={isDesktop ? 'modal' : 'sheet'}
          user={user}
        />
        <Toast toast={toast} bottomOffset={28} />
      </>
    );
  }

  // ── Add carpark ─────────────────────────────────────────────────────
  if (nav.path === '/add-carpark') {
    return (
      <>
        <Analytics />
        <SpeedInsights />
        <AddCarparkPage user={user} />
      </>
    );
  }

  // ── Features, FAQ, Contact ──────────────────────────────────────────
  const InfoPage = INFO_PAGES[nav.path];
  if (InfoPage) {
    return (
      <>
        <Analytics />
        <SpeedInsights />
        <Suspense fallback={<div className="min-h-screen bg-ploy-background-primary" />}>
          <InfoPage user={user} onAddCarpark={openAddCarpark} />
        </Suspense>
        <AddCarparkDialog
          key={addCarparkOpen ? 'add-open' : 'add-closed'}
          open={addCarparkOpen}
          onClose={() => setAddCarparkOpen(false)}
          variant={isDesktop ? 'modal' : 'sheet'}
          user={user}
        />
        <Toast toast={toast} bottomOffset={28} />
      </>
    );
  }

  // ── Find parking ────────────────────────────────────────────────────
  // The search and results page, at every width and in the apps. On wide
  // screens an open carpark shows beside the map; on a phone it is its own
  // screen below.
  const onFindPage = isDesktop ? !PATH_SCREEN[nav.path] : screen === 'home' || screen === 'results';
  if (onFindPage) {
    return (
      <>
        <Analytics />
        <SpeedInsights />
        <SearchPage
          result={result}
          query={destinationInput}
          onRetry={retry}
          stay={stay}
          setStay={setStay}
          recents={recents}
          saved={saves.merged}
          onSavedDestination={(item) => handleSearchSavedDestination(item.destination)}
          onSavedCarpark={(item) => void handleOpenSavedCarpark(item)}
          onOpenDetail={(cp) => {
            carparkOpenedByUser.current = true;
            setSelectedCarpark(cp);
            if (!isDesktop) setScreen('detail');
          }}
          detailCp={isDesktop ? selectedCarpark : null}
          detailLoading={isDesktop && detailLoading}
          onCloseDetail={() => setSelectedCarpark(null)}
          onCompareNearby={goCompareNearby}
          isCarparkSaved={(id) => saves.isCarparkSaved(id)}
          onToggleSaveCarpark={toggleSaveCarpark}
          user={user}
          // Sign-in needs the privacy policy ticked, which lives on Account.
          onRequireSignIn={isDesktop ? () => navigate('/account') : handleSignIn}
          onShareResults={() => void shareCurrentResults()}
          destinationSaved={destAlreadySaved}
          onSaveDestination={openSaveDestSheet}
          onAddCarpark={openAddCarpark}
        />
        <AddCarparkDialog
          key={addCarparkOpen ? 'add-open' : 'add-closed'}
          open={addCarparkOpen}
          onClose={() => setAddCarparkOpen(false)}
          variant={isDesktop ? 'modal' : 'sheet'}
          user={user}
        />
        <AddDestSheet
          open={addDestOpen}
          onClose={() => {
            setAddDestOpen(false);
            setDestPrefill(null);
          }}
          onSave={handleAddDest}
          prefill={destPrefill}
        />
        <Toast toast={toast} bottomOffset={28} />
        {!isNative && !isDesktop && !result.destination && result.state !== 'loading' && <InstallPrompt />}
      </>
    );
  }

  // ── Saved, About and Account ────────────────────────────────────────
  // One page layout at every width and in the apps (pages/saved, about,
  // account), sharing every data hook and handler with the app flow. On wide
  // screens the URL picks the page; on phones and in the apps the `screen`
  // state does.
  const webPage: Screen | undefined = isDesktop
    ? PATH_SCREEN[nav.path]
    : screen === 'saved' || screen === 'about' || screen === 'account'
      ? screen
      : undefined;
  if (webPage) {
    const go = (next: 'home' | 'saved' | 'about' | 'account') => {
      if (isDesktop) navigate(next === 'home' ? '/search' : `/${next}`);
      else setScreen(next);
    };
    return (
      <>
        <Analytics />
        <SpeedInsights />
        {webPage === 'about' && <AboutPage user={user} onAddCarpark={openAddCarpark} />}
        {webPage === 'saved' && (
          <SavedPage
            user={user}
            onAddCarpark={openAddCarpark}
            merged={saves.merged}
            destinationCount={saves.destinations.length}
            carparkCount={saves.savedCarparks.length}
            onSearchDestination={(item) => {
              handleSearchSavedDestination(item.destination);
              if (isDesktop) navigate('/search');
            }}
            onOpenCarpark={(item) => {
              handleOpenSavedCarpark(item);
              if (isDesktop) navigate('/search');
            }}
            onRemoveDestination={handleRemoveDest}
            onUnsaveCarpark={(id) => saves.toggleCarpark(id)}
            onAddDestination={() => {
              setDestPrefill(null);
              setAddDestOpen(true);
            }}
            onGoFindCarpark={() => go('home')}
          />
        )}
        {webPage === 'account' && (
          <AccountPage
            user={user}
            onAddCarpark={openAddCarpark}
            savedItemCount={saves.merged.length}
            onSignIn={handleSignIn}
            onOpenSaved={() => go('saved')}
            onRequestSignOut={() => setSignOutOpen(true)}
            onDeleteAccount={handleDeleteAccount}
          />
        )}
        <AddCarparkDialog
          key={addCarparkOpen ? 'add-open' : 'add-closed'}
          open={addCarparkOpen}
          onClose={() => setAddCarparkOpen(false)}
          variant={isDesktop ? 'modal' : 'sheet'}
          user={user}
        />
        <SignOutSheet
          open={signOutOpen}
          onClose={() => setSignOutOpen(false)}
          onConfirm={handleSignOut}
        />
        <AddDestSheet
          open={addDestOpen}
          onClose={() => {
            setAddDestOpen(false);
            setDestPrefill(null);
          }}
          onSave={handleAddDest}
          prefill={destPrefill}
        />
        <Toast toast={toast} bottomOffset={28} />
      </>
    );
  }

  let body: React.ReactNode = null;
  if (screen === 'about') {
    body = (
      <AboutScreen
        onBack={() => setScreen('home')}
      />
    );
  } else if (screen === 'detail' && selectedCarpark) {
    body = (
      <DetailScreen
        cp={selectedCarpark}
        destination={headerDestination}
        destinationCoords={
          result.destination
            ? [result.destination.lat, result.destination.lng]
            : null
        }
        stay={stay}
        setStay={setStay}
        onBack={() => setScreen('results')}
        refreshedSecondsAgo={result.refreshedSecondsAgo}
        degraded={result.state === 'degraded'}
        saved={saves.isCarparkSaved(selectedCarpark.id)}
        onToggleSave={() => toggleSaveCarpark(selectedCarpark)}
        user={user}
        onRequireSignIn={handleSignIn}
        onCompareNearby={goCompareNearby}
      />
    );
  } else if (screen === 'detail') {
    // Deep-linked carpark (/carpark/:slug or ?cp=) still resolving.
    body = (
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          color: 'var(--text-3)',
          fontSize: 13,
        }}
      >
        <Spinner /> Loading carpark…
      </div>
    );
  } else if (screen === 'account') {
    body = (
      <AccountScreen
        user={user}
        savedItemCount={saves.merged.length}
        onBack={() => setScreen('home')}
        onSignIn={handleSignIn}
        onOpenSaved={() => setScreen('saved')}
        onRequestSignOut={() => setSignOutOpen(true)}
        onDeleteAccount={handleDeleteAccount}
        onOpenAbout={() => setScreen('about')}
      />
    );
  } else if (screen === 'saved') {
    body = (
      <SavedScreen
        merged={saves.merged}
        destinationCount={saves.destinations.length}
        carparkCount={saves.savedCarparks.length}
        onBack={() => setScreen(user ? 'account' : 'home')}
        onSearchDestination={(item) =>
          handleSearchSavedDestination(item.destination)
        }
        onOpenCarpark={(item) => handleOpenSavedCarpark(item)}
        onRemoveDestination={handleRemoveDest}
        onUnsaveCarpark={(id) => saves.toggleCarpark(id)}
        onAddDestination={() => {
          setDestPrefill(null);
          setAddDestOpen(true);
        }}
        onGoFindCarpark={() => setScreen('home')}
      />
    );
  }

  // On the web the phone pages sit under the site header, like every other
  // page. A carpark's page is full-screen with its own back button, and the
  // apps keep their own chrome.
  const phoneNav = !isNative && screen !== 'detail';

  return (
    <div className="psg-frame-wrap">
      <Analytics />
      <SpeedInsights />
      <div className="psg-frame">
        <div
          className="psg-app"
          data-screen={screen}
          // Under the site header the screens need only a small gap on top.
          style={phoneNav ? ({ '--screen-top': '16px' } as React.CSSProperties) : undefined}
        >
          {phoneNav && (
            <>
              <SiteNav current={`/${screen}`} user={user} onAddCarpark={openAddCarpark} />
              <SiteNavSpacer />
              <AddCarparkDialog
                key={addCarparkOpen ? 'add-open' : 'add-closed'}
                open={addCarparkOpen}
                onClose={() => setAddCarparkOpen(false)}
                variant="sheet"
                user={user}
              />
            </>
          )}
          {body}

          <SignOutSheet
            open={signOutOpen}
            onClose={() => setSignOutOpen(false)}
            onConfirm={handleSignOut}
          />
          <AddDestSheet
            open={addDestOpen}
            onClose={() => {
              setAddDestOpen(false);
              setDestPrefill(null);
            }}
            onSave={handleAddDest}
            prefill={destPrefill}
          />
          <Toast toast={toast} bottomOffset={screen === 'detail' ? 90 : 28} />
        </div>
      </div>
    </div>
  );
}

export default App;
