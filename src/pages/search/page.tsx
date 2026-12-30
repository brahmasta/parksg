import * as React from "react";
import { Map as MapIcon, List, RotateCw, Bookmark, Share2 } from "lucide-react";
import { SiteNav } from "@/components/sections/site-nav";
import { SiteFooter } from "@/components/sections/site-footer";
import { isNative } from "@/lib/platform";
import { Button } from "@/components/ui/button";
import { DegradedBanner } from "@/components/DegradedBanner";
import { PoweredByGoogle } from "@/components/PoweredByGoogle";
import { Spinner } from "@/components/atoms";
import { useCarparkNavigation } from "@/hooks/useCarparkNavigation";
import type { SearchResult } from "@/hooks/useCarparks";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { trackEvent } from "@/lib/api/events";
import { siteOrigin } from "@/lib/apiBase";
import { formatCost, formatDistance } from "@/lib/availability";
import { findDestinationCarparkId } from "@/lib/destinationMatch";
import { NEAR_ME_LABEL } from "@/lib/geolocation";
import { navigate, replaceUrl } from "@/lib/router";
import { searchHref } from "@/lib/searchUrl";
import { shareLink } from "@/lib/shareResults";
import { estCostForStay, type Stay } from "@/lib/stay";
import type { Carpark, MergedSaveItem, RecentDestination, User } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DetailScreen, type CompareTarget } from "@/screens/DetailScreen";
import { applySortAndFilters, formatDuration, SORTS, topResult, type FilterKey, type Result, type SortKey } from "./lib";
import { SearchToolbar } from "./sections/search-toolbar";
import { ResultCard } from "./sections/result-card";
import { ResultsMap } from "./sections/results-map";
import { SearchEmpty } from "./sections/search-empty";

export type SearchPageProps = {
  /** The app's search: place, carparks with live lots, and state. */
  result: SearchResult;
  /** What was asked for, shown while it is being looked up. */
  query: string;
  onRetry: () => void;
  stay: Stay;
  setStay: (s: Stay) => void;
  recents: RecentDestination[];
  saved: MergedSaveItem[];
  onSavedDestination: (item: MergedSaveItem & { kind: "destination" }) => void;
  onSavedCarpark: (item: MergedSaveItem & { kind: "carpark" }) => void;
  /** Open the full carpark page (check-ins, reports, the walk map). */
  onOpenDetail: (cp: Carpark) => void;
  /**
   * Wide screens show the carpark page beside the map. `detailCp` is the open
   * carpark; `detailLoading` is true while a linked carpark is still loading.
   */
  detailCp?: Carpark | null;
  detailLoading?: boolean;
  onCloseDetail?: () => void;
  onCompareNearby?: (place: CompareTarget) => void;
  isCarparkSaved: (id: string) => boolean;
  onToggleSaveCarpark: (cp: Carpark) => void;
  user: User | null;
  onRequireSignIn: () => void;
  onShareResults: () => void;
  destinationSaved: boolean;
  onSaveDestination: () => void;
  onAddCarpark: () => void;
};

/** Paths that keep their own address: the pages search engines index. */
const OWN_URL = /^\/(parking-near|carpark)\//;

function toResult(cp: Carpark, stay: Stay, ownId: string | null): Result {
  return {
    cp,
    id: cp.id,
    name: cp.name,
    lat: cp.coords.entrance[0],
    lng: cp.coords.entrance[1],
    meters: cp.walkMeters,
    walk: cp.walkMin,
    cost: estCostForStay(cp, stay),
    lots: cp.lotsAvailable,
    atDestination: cp.id === ownId,
  };
}

/**
 * Carpark search results (/search?q&lat&lng&hrs&cp). Shows the app's own search: carparks within 800 m (1.5 km when few), each priced for the chosen arrival and stay by the app's price function, with live lots refreshed each minute. A sortable, filterable list that highlights the carpark winning the sort, with Navigate on every card, and a map. Desktop: list beside a sticky map. Mobile: list or full-screen map toggle. With no place it shows the search empty state.
 */
export function SearchPage(props: SearchPageProps) {
  const {
    result, query, onRetry, stay, setStay, recents, saved, onSavedDestination, onSavedCarpark,
    onOpenDetail, detailCp = null, detailLoading = false, onCloseDetail, onCompareNearby,
    isCarparkSaved, onToggleSaveCarpark, user, onRequireSignIn, onShareResults,
    destinationSaved, onSaveDestination, onAddCarpark,
  } = props;
  const dest = result.destination;
  const duration = Math.round(stay.hours * 60);

  const [sort, setSort] = React.useState<SortKey>("cheapest");
  const [filters, setFilters] = React.useState<FilterKey[]>([]);
  // A link can name the carpark to open in the list: /search?...&cp=<id>.
  const [selectedId, setSelectedId] = React.useState<string | null>(() => new URLSearchParams(window.location.search).get("cp"));
  const [expandedId, setExpandedId] = React.useState<string | null>(selectedId);
  const [hoverId, setHoverId] = React.useState<string | null>(null);
  const [view, setView] = React.useState<"list" | "map">("list");
  const [shareNote, setShareNote] = React.useState<{ id: string; text: string } | null>(null);
  const toolbarRef = React.useRef<HTMLDivElement>(null);
  const [toolbarH, setToolbarH] = React.useState(128);

  const showingDetail = !!detailCp || detailLoading;
  const status: "empty" | "loading" | "error" | "notfound" | "none" | "ready" =
    result.state === "loading"
      ? "loading"
      : result.state === "error"
        ? result.failure === "place_not_found"
          ? "notfound"
          : "error"
        : result.state === "empty"
          ? "none"
          : dest
            ? "ready"
            : "empty";
  const label = dest?.label ?? result.failedQuery ?? query;

  // A new place starts with a clean list.
  const placeKey = dest ? `${dest.lat},${dest.lng}` : "";
  const lastPlace = React.useRef(placeKey);
  React.useEffect(() => {
    if (lastPlace.current === placeKey) return;
    const first = lastPlace.current === "";
    lastPlace.current = placeKey;
    if (first) return;
    setSelectedId(null);
    setExpandedId(null);
    setFilters([]);
    setView("list");
  }, [placeKey]);

  // Keep the address bar shareable: the place, the stay and the open carpark.
  React.useEffect(() => {
    const path = window.location.pathname;
    if (OWN_URL.test(path)) return;
    if (!dest) {
      if (status === "empty" && !showingDetail && path !== "/search") replaceUrl("/search");
      return;
    }
    document.title = `Parking near ${dest.label} | wheretopark.sg`;
    // The visitor's own position never goes in the address bar.
    if (dest.label === NEAR_ME_LABEL) {
      if (path !== "/search" || window.location.search) replaceUrl("/search");
      return;
    }
    const p = new URLSearchParams(searchHref(dest).split("?")[1]);
    if (duration !== 60) p.set("hrs", String(duration / 60));
    if (expandedId) p.set("cp", expandedId);
    replaceUrl(`/search?${p}`);
  }, [dest, duration, expandedId, status, showingDetail]);

  // Toolbar height drives the sticky map offset.
  const hasToolbar = status !== "empty" && !showingDetail;
  React.useEffect(() => {
    if (!hasToolbar || !toolbarRef.current) return;
    const ro = new ResizeObserver(([entry]) => setToolbarH(entry.contentRect.height));
    ro.observe(toolbarRef.current);
    return () => ro.disconnect();
  }, [hasToolbar]);

  const results: Result[] = React.useMemo(() => {
    const ownId = findDestinationCarparkId(result.carparks, dest?.label);
    return result.carparks.map((cp) => toResult(cp, stay, ownId));
  }, [result.carparks, dest?.label, stay]);

  const shown = React.useMemo(() => applySortAndFilters(results, sort, filters), [results, sort, filters]);
  const top = React.useMemo(() => topResult(shown, sort), [shown, sort]);
  // Asks for a maps app the first time, then repeats the last one used.
  const nav = useCarparkNavigation(useMediaQuery("(min-width: 768px)") ? "modal" : "sheet");
  const sortLabel = SORTS.find((s) => s.key === sort)!.label;
  const detailResult = React.useMemo(() => (detailCp ? toResult(detailCp, stay, null) : null), [detailCp, stay]);
  const mapResults = shown.length || !detailResult ? shown : [detailResult];

  // Funnel step 4 for a card opened in the list, whether from its header
  // or a map pin. The full carpark page logs its own in App.tsx. A
  // card already open because the link named it (`cp=`) was not a gesture, so
  // it is not logged.
  const trackCardOpened = React.useCallback(
    (id: string) => {
      const cp = result.carparks.find((c) => c.id === id);
      if (cp) trackEvent("carpark_viewed", { carpark: cp.id, source: cp.source, from: "card" });
    },
    [result.carparks],
  );

  const select = React.useCallback(
    (id: string) => {
      if (showingDetail) {
        const cp = result.carparks.find((c) => c.id === id);
        if (cp) onOpenDetail(cp);
        return;
      }
      if (id !== expandedId) trackCardOpened(id);
      setSelectedId(id);
      setExpandedId(id);
      setView("list");
    },
    [showingDetail, result.carparks, onOpenDetail, expandedId, trackCardOpened],
  );

  const toggleFilter = (f: FilterKey) => setFilters((cur) => (cur.includes(f) ? cur.filter((x) => x !== f) : [...cur, f]));

  // Share one carpark: the link reopens it with the same destination.
  const shareCarpark = async (r: Result) => {
    const params = new URLSearchParams();
    if (r.cp.source !== "GOOGLE") params.set("cp", r.id);
    if (dest) {
      params.set("to", `${dest.lat.toFixed(6)},${dest.lng.toFixed(6)}`);
      params.set("dest", dest.label);
    }
    const walkBit = dest ? `, ${r.walk} min (${formatDistance(r.meters)}) walk to ${dest.label}` : "";
    const costBit = r.cost != null ? `, about ${formatCost(r.cost)} for ${formatDuration(duration)}` : "";
    const outcome = await shareLink({
      title: `Parking: ${r.name}`,
      text: `Park at ${r.name}${walkBit}${costBit}`,
      url: `${siteOrigin()}/?${params}`,
    });
    if (outcome === "shared" || outcome === "cancelled") return;
    setShareNote({ id: r.id, text: outcome === "copied" ? "Link copied" : "Could not copy link" });
    window.setTimeout(() => setShareNote(null), 1800);
  };

  const onRecent = (r: RecentDestination) =>
    navigate(searchHref(r.lat != null && r.lng != null ? { label: r.name, lat: r.lat, lng: r.lng } : { label: r.name }), {
      via: "recent",
    });

  const liveCount = results.filter((r) => r.lots != null).length;
  // When the lot counts were last read. The search hook re-renders every second
  // with the age, so reading the clock here stays in step with it.
  // eslint-disable-next-line react-hooks/purity
  const liveAt = result.refreshedSecondsAgo != null ? new Date(Date.now() - result.refreshedSecondsAgo * 1000) : null;
  const hasGoogle = shown.some((r) => r.cp.source === "GOOGLE");
  const mapPlace = dest ? { label: dest.label, lat: dest.lat, lng: dest.lng } : null;

  return (
    <div className="search-page min-h-screen bg-ploy-background-primary" style={{ ["--tb" as string]: `${hasToolbar ? toolbarH : 0}px` }}>
      <SiteNav current="/search" user={user} onAddCarpark={onAddCarpark} />
      <main className="pt-[calc(4rem+var(--safe-top))] lg:pt-[calc(72px+var(--safe-top))]">
        {status === "empty" && !showingDetail ? (
          <SearchEmpty
            // On a phone the keyboard would cover the saved places.
            autoFocus={window.matchMedia("(min-width: 1024px)").matches}
            recents={recents}
            saved={saved}
            onRecent={onRecent}
            onSavedDestination={onSavedDestination}
            onSavedCarpark={onSavedCarpark}
          />
        ) : (
          <>
            {hasToolbar && (
              <div ref={toolbarRef} className="sticky top-[calc(64px+var(--safe-top))] z-30 lg:top-[calc(72px+var(--safe-top))]">
                <SearchToolbar
                  label={label}
                  stay={stay}
                  onStay={setStay}
                  sort={sort}
                  onSort={setSort}
                  filters={filters}
                  onToggleFilter={toggleFilter}
                />
              </div>
            )}

            <div className="mx-auto max-w-[96rem] lg:grid lg:grid-cols-[minmax(0,34rem)_1fr]">
              {showingDetail ? (
                <section
                  aria-label="Carpark"
                  className="flex h-[calc(100svh-64px-var(--safe-top))] flex-col overflow-hidden border-r border-ploy-border-primary lg:sticky lg:top-[calc(72px+var(--safe-top))] lg:h-[calc(100svh-72px-var(--safe-top))]"
                >
                  {detailCp ? (
                    <DetailScreen
                      cp={detailCp}
                      destination={dest?.label ?? ""}
                      destinationCoords={dest ? [dest.lat, dest.lng] : null}
                      stay={stay}
                      setStay={setStay}
                      hideWalkMap
                      navVariant="modal"
                      onBack={onCloseDetail ?? (() => {})}
                      refreshedSecondsAgo={result.refreshedSecondsAgo}
                      degraded={result.state === "degraded"}
                      saved={isCarparkSaved(detailCp.id)}
                      onToggleSave={() => onToggleSaveCarpark(detailCp)}
                      user={user}
                      onRequireSignIn={onRequireSignIn}
                      onCompareNearby={onCompareNearby}
                    />
                  ) : (
                    <p className="flex flex-1 items-center justify-center gap-2.5 text-sm text-ploy-text-secondary" aria-busy="true">
                      <Spinner /> Loading carpark…
                    </p>
                  )}
                </section>
              ) : (
                <section aria-label="Carparks" className="px-4 pt-5 pb-[calc(7rem+var(--safe-bottom))] sm:px-6 lg:px-8 lg:pb-16">
                  {status === "loading" && (
                    <div aria-busy="true" aria-live="polite">
                      <p className="text-sm font-semibold text-ploy-text-secondary">
                        {label ? `Finding ${label}...` : "Finding carparks..."}
                      </p>
                      <ul className="mt-4 space-y-3">
                        {Array.from({ length: 5 }, (_, i) => (
                          <li key={i} className="h-28 animate-pulse rounded-[1.25rem] bg-ploy-neutral-primary-s3" />
                        ))}
                      </ul>
                    </div>
                  )}

                  {status === "error" && (
                    <div className="rounded-card bg-ploy-background-secondary p-8 text-center">
                      <p className="font-heading text-xl font-semibold">We couldn't load carparks just now.</p>
                      <Button variant="secondary" className="mt-5" onClick={onRetry}>
                        <RotateCw aria-hidden="true" /> Try again
                      </Button>
                    </div>
                  )}

                  {status === "notfound" && (
                    <div className="rounded-card bg-ploy-background-secondary p-8 text-center">
                      <p className="font-heading text-xl font-semibold">We couldn't find "{label}".</p>
                      <p className="mt-2 text-ploy-text-secondary">Try a mall, street or postcode in the search box above.</p>
                    </div>
                  )}

                  {status === "none" && (
                    <div className="rounded-card bg-ploy-background-secondary p-8 text-center">
                      <p className="font-heading text-xl font-semibold">No carparks within 1.5 km.</p>
                    </div>
                  )}

                  {status === "ready" && dest && (
                    <>
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <h1 className="font-heading text-2xl font-semibold tracking-tight text-ploy-text-primary">
                          {results.length} carparks near {dest.label}
                        </h1>
                        {liveAt && liveCount > 0 && (
                          <p className="flex items-center gap-1.5 text-xs font-semibold text-ploy-text-secondary">
                            <span className="wtp-pulse-dot size-1.5 rounded-full bg-ploy-accent-secondary" aria-hidden="true" />
                            Live lots for {liveCount}, updated{" "}
                            {liveAt.toLocaleTimeString("en-SG", { hour: "numeric", minute: "2-digit" })}
                          </p>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-ploy-text-secondary">
                        Prices are estimates for your stay. Rates can change, so check the signs at the carpark.
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {dest.label !== NEAR_ME_LABEL && (
                          <button
                            type="button"
                            aria-pressed={destinationSaved}
                            disabled={destinationSaved}
                            onClick={onSaveDestination}
                            data-track="save_destination"
                            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-ploy-border-primary bg-ploy-neutral-primary-s0 px-4 text-sm font-semibold text-ploy-text-primary transition-colors hover:border-ploy-accent-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ploy-accent-secondary disabled:cursor-default"
                          >
                            <Bookmark className={cn("size-4", destinationSaved && "fill-current text-ploy-accent-secondary")} aria-hidden="true" />
                            {destinationSaved ? "Place saved" : "Save this place"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={onShareResults}
                          data-track="share_results"
                          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-ploy-border-primary bg-ploy-neutral-primary-s0 px-4 text-sm font-semibold text-ploy-text-primary transition-colors hover:border-ploy-accent-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ploy-accent-secondary"
                        >
                          <Share2 className="size-4" aria-hidden="true" />
                          Share these results
                        </button>
                      </div>

                      {result.state === "degraded" && (
                        <div className="mt-4">
                          <DegradedBanner onRetry={onRetry} />
                        </div>
                      )}

                      {shown.length === 0 ? (
                        <div className="mt-5 rounded-card bg-ploy-background-secondary p-8 text-center">
                          <p className="font-heading text-xl font-semibold">No carparks match these filters.</p>
                          {filters.length > 0 && (
                            <Button variant="secondary" className="mt-5" onClick={() => setFilters([])}>
                              Clear filters
                            </Button>
                          )}
                        </div>
                      ) : (
                        <ul className="mt-5 space-y-3">
                          {shown.map((r) => (
                            <ResultCard
                              key={r.id}
                              result={r}
                              stay={stay}
                              duration={duration}
                              highlight={top?.id === r.id ? sortLabel : undefined}
                              selected={selectedId === r.id}
                              expanded={expandedId === r.id}
                              saved={isCarparkSaved(r.id)}
                              shareNote={shareNote?.id === r.id ? shareNote.text : null}
                              user={user}
                              onToggle={() => {
                                if (expandedId !== r.id) trackCardOpened(r.id);
                                setSelectedId(r.id);
                                setExpandedId((cur) => (cur === r.id ? null : r.id));
                              }}
                              onNavigate={() => nav.navigate(r.cp)}
                              navApp={nav.lastProvider}
                              onChangeNavApp={() => nav.choose(r.cp)}
                              onHover={setHoverId}
                              onToggleSave={() => onToggleSaveCarpark(r.cp)}
                              onShare={() => void shareCarpark(r)}
                              onOpenDetail={() => onOpenDetail(r.cp)}
                              onRequireSignIn={onRequireSignIn}
                            />
                          ))}
                        </ul>
                      )}
                      {hasGoogle && <PoweredByGoogle note="some carparks come from Google Maps and have no rates" />}
                    </>
                  )}
                </section>
              )}

              {(mapPlace || detailResult) && (
                <div
                  className={cn(
                    "lg:sticky lg:top-[calc(72px+var(--safe-top)+var(--tb))] lg:z-0 lg:block lg:h-[calc(100svh-72px-var(--safe-top)-var(--tb))]",
                    view === "map" && !showingDetail ? "fixed inset-x-0 bottom-0 top-[calc(64px+var(--safe-top)+var(--tb))] z-20 block" : "hidden",
                  )}
                >
                  <ResultsMap
                    destination={mapPlace}
                    results={mapResults}
                    selectedId={detailCp?.id ?? hoverId ?? selectedId}
                    onSelect={select}
                  />
                </div>
              )}
            </div>

            {dest && status === "ready" && !showingDetail && (
              <button
                type="button"
                onClick={() => setView((v) => (v === "list" ? "map" : "list"))}
                data-track="toggle_map"
                className="fixed bottom-[calc(1.25rem+var(--safe-bottom))] left-1/2 z-40 flex h-12 -translate-x-1/2 cursor-pointer items-center gap-2 rounded-full bg-ploy-background-inverse px-5 font-semibold text-ploy-text-inverse shadow-[0_12px_30px_-10px_var(--ploy-shadow-color)] transition-colors hover:bg-ploy-neutral-inverse-s3 focus-visible:bg-ploy-neutral-inverse-s3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ploy-accent-secondary lg:hidden"
              >
                {view === "list" ? <MapIcon className="size-5" aria-hidden="true" /> : <List className="size-5" aria-hidden="true" />}
                {view === "list" ? "Show map" : "Show list"}
              </button>
            )}
          </>
        )}
      </main>
      {/* The phone's sheet fills its container, and this page scrolls the window, so it needs a screen-sized one. */}
      <div className="fixed inset-0 z-[90] empty:hidden">{nav.picker}</div>
      {!isNative && !showingDetail && view === "list" && <SiteFooter />}
    </div>
  );
}
