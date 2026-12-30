import * as React from "react";
import { Footprints, ChevronDown, Ruler, Bike, Truck, Navigation, Zap, Bookmark, Share2 } from "lucide-react";
import { CheckinCard } from "@/components/CheckinCard";
import { CHECKINS_ENABLED } from "@/lib/api/checkins";
import { trackNavigation } from "@/hooks/useCarparkNavigation";
import { formatCost, formatDistance, googleRateHint } from "@/lib/availability";
import { MAPS_PROVIDER_LABELS, mapsDirectionsUrl, setLastProvider, type MapsProvider } from "@/lib/maps";
import { synthesizeCap, synthesizeRate, synthesizeWindow } from "@/lib/rateDisplay";
import { effectiveStart, type Stay } from "@/lib/stay";
import type { Carpark, User } from "@/lib/types";
import { currentDayType } from "@/lib/uraJoin";
import { cn } from "@/lib/utils";
import type { Result } from "../lib";
import { formatDuration } from "../lib";
import { LotsBadge } from "./lots-badge";

const AGENCY: Record<string, string> = { HDB: "HDB", URA: "URA", LTA: "Mall or building", OPERATOR: "Private" };
const DIRECTIONS: MapsProvider[] = ["google", "apple", "waze"];
const DAY_KEY = { WEEKDAY: "weekday", SAT: "saturday", SUN_PH: "sundayPH" } as const;

/** Today's rate windows as plain lines: "7am – 5pm: $0.60 / 30 min, $12.00 cap". */
function rateLines(cp: Carpark, at: Date): string[] {
  const rows = cp.rates[DAY_KEY[currentDayType(at)]] ?? [];
  return rows.map((row) => {
    const cap = synthesizeCap(row);
    return `${synthesizeWindow(row)}: ${synthesizeRate(row)}${cap ? `, ${cap}` : ""}`;
  });
}

const chip = "flex items-center gap-1.5 rounded-full bg-ploy-neutral-primary-s2 px-3 py-1.5";
const action =
  "inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-button border border-ploy-border-primary bg-ploy-neutral-primary-s0 px-4 text-sm font-semibold text-ploy-text-primary transition-colors hover:border-ploy-accent-secondary focus-visible:border-ploy-accent-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ploy-accent-secondary";

/**
 * One carpark in the results list: name, type, about-walk time, live lot badge and the estimated price for the chosen stay. Navigate opens directions in the last-used maps app, asking which one the first time. `highlight` names the sort this carpark wins ("Cheapest") and puts it on the ink surface. The header expands today's rate windows, height limit, lot counts, directions in a chosen maps app, Save and Share and a link to the full carpark page. `selected` ties it to the map marker; hover and focus call onHover.
 */
export function ResultCard({
  result,
  stay,
  duration,
  highlight,
  selected,
  expanded,
  saved,
  shareNote,
  user,
  onToggle,
  onNavigate,
  onHover,
  onToggleSave,
  onShare,
  onOpenDetail,
  onRequireSignIn,
}: {
  result: Result;
  stay: Stay;
  /** Stay length in minutes. */
  duration: number;
  /** The sort this carpark wins, e.g. "Cheapest"; unset for the rest. */
  highlight?: string;
  selected?: boolean;
  expanded?: boolean;
  saved: boolean;
  /** "Link copied" after a share that fell back to the clipboard. */
  shareNote?: string | null;
  user: User | null;
  onToggle: () => void;
  onNavigate: () => void;
  onHover?: (id: string | null) => void;
  onToggleSave: () => void;
  onShare: () => void;
  onOpenDetail: () => void;
  onRequireSignIn: () => void;
}) {
  const r = result;
  const cp = r.cp;
  const google = cp.source === "GOOGLE";
  const rates = expanded && !google ? rateLines(cp, effectiveStart(stay)) : [];
  const ref = React.useRef<HTMLLIElement>(null);
  const motorcycleLots = cp.lotCounts?.M;
  const heavyLots = cp.lotCounts?.H;
  const summaryId = React.useId();
  // On the ink surface; the dark theme inverts it to a light one.
  const inkAccent = "text-ploy-accent-primary dark:text-ploy-accent-secondary-800";
  const muted = highlight ? "text-ploy-text-inverse/80" : "text-ploy-text-secondary";

  React.useEffect(() => {
    if (!selected || !ref.current) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ref.current.scrollIntoView({ block: "nearest", behavior: smooth ? "smooth" : "auto" });
  }, [selected]);

  return (
    <li
      ref={ref}
      onMouseEnter={() => onHover?.(r.id)}
      onMouseLeave={() => onHover?.(null)}
      className={cn(
        "result-card scroll-mt-[calc(var(--tb,0px)+6rem+var(--safe-top))] rounded-[1.25rem] border bg-ploy-neutral-primary-s0 transition-[border-color,box-shadow]",
        selected
          ? "border-ploy-accent-secondary shadow-[0_0_0_3px_var(--ploy-accent-primary)]"
          : "border-ploy-border-primary hover:border-ploy-accent-secondary",
      )}
    >
      <div
        className={cn(
          "relative rounded-[1.2rem] p-4 transition-colors sm:p-5",
          highlight && "bg-ploy-background-inverse text-ploy-text-inverse hover:bg-ploy-neutral-inverse-s3",
          highlight && expanded && "rounded-b-none",
        )}
      >
        {/* The whole header toggles the card. It sits under the content, so Navigate is a button of its own rather than one nested in another. */}
        <button
          type="button"
          aria-expanded={expanded}
          aria-labelledby={summaryId}
          onClick={onToggle}
          onFocus={() => onHover?.(r.id)}
          onBlur={() => onHover?.(null)}
          data-track={expanded ? "result_card_close" : "result_card_open"}
          className="absolute inset-0 cursor-pointer rounded-[inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ploy-accent-secondary"
        />
        <div id={summaryId} className="pointer-events-none relative flex items-start gap-4">
          <div className="min-w-0 flex-1">
            {highlight && <p className={cn("mb-1 text-sm font-semibold", inkAccent)}>{highlight}</p>}
            <p className={cn("font-heading text-lg leading-tight font-semibold tracking-tight", !highlight && "text-ploy-text-primary")}>
              {r.name}
            </p>
            <p className={cn("mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm", muted)}>
              <span className="inline-flex items-center gap-1">
                <Footprints className="size-3.5" aria-hidden="true" />
                About {r.walk} min walk
              </span>
              <span>{google ? "From Google Maps" : (AGENCY[cp.operator] ?? cp.operator)}</span>
              {r.atDestination && (
                <span className={cn("font-semibold", highlight ? inkAccent : "text-ploy-accent-secondary-700")}>At your destination</span>
              )}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end text-right">
            {r.cost == null ? (
              <span className={cn("text-sm font-semibold", muted)}>Rate unknown</span>
            ) : (
              <>
                <span
                  className={cn(
                    "font-heading text-2xl leading-none font-semibold tracking-tight",
                    highlight ? inkAccent : "text-ploy-text-primary",
                  )}
                >
                  {formatCost(r.cost)}
                </span>
                <span className={cn("mt-1 text-xs", muted)}>for {formatDuration(duration)}</span>
              </>
            )}
          </div>
        </div>
        <div className="pointer-events-none relative mt-3 flex items-center gap-3">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <LotsBadge lots={r.lots} solid={!!highlight} />
            {cp.ev?.hasCharging && (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
                  highlight ? "bg-ploy-text-inverse/15" : "bg-ploy-neutral-primary-s3 text-ploy-text-primary",
                )}
              >
                <Zap className="size-3" aria-hidden="true" />
                EV charging
              </span>
            )}
          </div>
          <button
            type="button"
            aria-label={`Navigate to ${r.name}`}
            onClick={onNavigate}
            data-track="card_navigate"
            className={cn(
              "pointer-events-auto inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-button px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ploy-accent-secondary",
              highlight
                ? "bg-ploy-accent-primary text-ploy-text-on-accent-primary hover:bg-ploy-accent-primary/85"
                : "border border-ploy-border-primary bg-ploy-neutral-primary-s0 text-ploy-text-primary hover:border-ploy-accent-secondary",
            )}
          >
            <Navigation className="size-4" aria-hidden="true" />
            Navigate
          </button>
          <ChevronDown
            aria-hidden="true"
            className={cn("size-5 shrink-0 transition-transform", muted, expanded && "rotate-180")}
          />
        </div>
      </div>

      {expanded && (
        <div className="space-y-5 border-t border-ploy-border-primary px-4 pt-4 pb-5 sm:px-5">
          {cp.block && <p className="text-sm text-ploy-text-secondary">{cp.block}</p>}
          <div>
            <p className="text-sm font-semibold text-ploy-text-primary">Rates on the day you arrive</p>
            {google ? (
              <p className="mt-2 text-sm text-ploy-text-secondary">{googleRateHint(cp.googleParking)}</p>
            ) : rates.length ? (
              <ul className="mt-2 space-y-1.5 text-sm text-ploy-text-secondary">
                {rates.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-ploy-text-secondary">
                {cp.rateMissing
                  ? "We don't have this carpark's rates yet. Check the signage at the gantry."
                  : "No rates listed for this day."}
              </p>
            )}
          </div>
          <dl className="flex flex-wrap gap-2 text-sm">
            <div className={chip}>
              <dt className="sr-only">Distance</dt>
              <dd>{formatDistance(r.meters)} away</dd>
            </div>
            {cp.lotsTotal > 0 && (
              <div className={chip}>
                <dt className="sr-only">Car lots</dt>
                <dd>{cp.lotsTotal.toLocaleString()} car lots</dd>
              </div>
            )}
            {cp.heightLimitM != null && (
              <div className={chip}>
                <Ruler className="size-3.5" aria-hidden="true" />
                <dt className="sr-only">Height limit</dt>
                <dd>{cp.heightLimitM} m height limit</dd>
              </div>
            )}
            {cp.lotTypes.includes("M") && (
              <div className={chip}>
                <Bike className="size-3.5" aria-hidden="true" />
                <dt className="sr-only">Motorcycle lots</dt>
                <dd>{motorcycleLots ? `${motorcycleLots} motorcycle lots` : "Motorcycle lots"}</dd>
              </div>
            )}
            {cp.lotTypes.includes("H") && (
              <div className={chip}>
                <Truck className="size-3.5" aria-hidden="true" />
                <dt className="sr-only">Heavy vehicle lots</dt>
                <dd>{heavyLots ? `${heavyLots} heavy vehicle lots` : "Heavy vehicle lots"}</dd>
              </div>
            )}
          </dl>
          <div>
            <p className="text-sm font-semibold text-ploy-text-primary">Directions</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {DIRECTIONS.map((provider) => (
                <a
                  key={provider}
                  href={mapsDirectionsUrl(provider, r.lat, r.lng)}
                  target="_blank"
                  rel="noopener"
                  onClick={() => {
                    setLastProvider(provider);
                    trackNavigation(cp, provider, "card");
                  }}
                  data-track="card_navigate"
                  className="flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-button bg-ploy-background-inverse px-2 text-[0.8125rem] font-semibold text-ploy-text-inverse transition-colors hover:bg-ploy-neutral-inverse-s3 focus-visible:bg-ploy-neutral-inverse-s3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ploy-accent-secondary"
                >
                  <Navigation className="size-3.5 text-ploy-accent-primary max-[420px]:hidden" aria-hidden="true" />
                  {MAPS_PROVIDER_LABELS[provider]}
                </a>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" aria-pressed={saved} onClick={onToggleSave} data-track="result_save" className={action}>
              <Bookmark className={cn("size-4", saved && "fill-current text-ploy-accent-secondary")} aria-hidden="true" />
              {saved ? "Saved" : "Save"}
            </button>
            <button type="button" onClick={onShare} data-track="result_share" className={action}>
              <Share2 className="size-4" aria-hidden="true" />
              Share
            </button>
            <button type="button" onClick={onOpenDetail} data-track="result_details" className={action}>
              Full details
            </button>
            <span role="status" className="text-sm font-medium text-ploy-text-secondary">
              {shareNote}
            </span>
          </div>
          {CHECKINS_ENABLED && !google && (
            <CheckinCard carparkId={cp.id} user={user} onRequireSignIn={onRequireSignIn} hasSensor={cp.lotsAvailable != null} />
          )}
        </div>
      )}
    </li>
  );
}
