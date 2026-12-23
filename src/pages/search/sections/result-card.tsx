import * as React from "react";
import { Footprints, ChevronDown, Ruler, Bike, Truck, Navigation, Zap, Bookmark, Share2 } from "lucide-react";
import { CheckinCard } from "@/components/CheckinCard";
import { CHECKINS_ENABLED } from "@/lib/api/checkins";
import { trackNavigation } from "@/hooks/useCarparkNavigation";
import { formatCost, formatDistance, googleRateHint } from "@/lib/availability";
import { MAPS_PROVIDER_LABELS, mapsDirectionsUrl, type MapsProvider } from "@/lib/maps";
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
 * One carpark in the results list: name, type, about-walk time, live lot badge and the estimated price for the chosen stay. The header is a button that expands today's rate windows, height limit, lot counts, one-tap directions (Google Maps, Apple Maps, Waze), Save and Share and a link to the full carpark page. `selected` ties it to the map marker; hover and focus call onHover.
 */
export function ResultCard({
  result,
  stay,
  duration,
  selected,
  expanded,
  saved,
  shareNote,
  user,
  onToggle,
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
  selected?: boolean;
  expanded?: boolean;
  saved: boolean;
  /** "Link copied" after a share that fell back to the clipboard. */
  shareNote?: string | null;
  user: User | null;
  onToggle: () => void;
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
      <button
        type="button"
        aria-expanded={expanded}
        onClick={onToggle}
        onFocus={() => onHover?.(r.id)}
        onBlur={() => onHover?.(null)}
        data-track={expanded ? "result_card_close" : "result_card_open"}
        className="flex w-full cursor-pointer items-start gap-4 rounded-[1.25rem] p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ploy-accent-secondary sm:p-5"
      >
        <span className="min-w-0 flex-1">
          <span className="block font-heading text-lg leading-tight font-semibold tracking-tight text-ploy-text-primary">
            {r.name}
          </span>
          <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ploy-text-secondary">
            <span className="inline-flex items-center gap-1">
              <Footprints className="size-3.5" aria-hidden="true" />
              About {r.walk} min walk
            </span>
            <span>{google ? "From Google Maps" : (AGENCY[cp.operator] ?? cp.operator)}</span>
            {r.atDestination && <span className="font-semibold text-ploy-accent-secondary-700">At your destination</span>}
          </span>
          <span className="mt-3 flex flex-wrap items-center gap-2">
            <LotsBadge lots={r.lots} />
            {cp.ev?.hasCharging && (
              <span className="inline-flex items-center gap-1 rounded-full bg-ploy-neutral-primary-s3 px-2.5 py-1 text-xs font-semibold text-ploy-text-primary">
                <Zap className="size-3" aria-hidden="true" />
                EV charging
              </span>
            )}
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-end text-right">
          {r.cost == null ? (
            <span className="text-sm font-semibold text-ploy-text-secondary">Rate unknown</span>
          ) : (
            <>
              <span className="font-heading text-2xl leading-none font-semibold tracking-tight text-ploy-text-primary">
                {formatCost(r.cost)}
              </span>
              <span className="mt-1 text-xs text-ploy-text-secondary">for {formatDuration(duration)}</span>
            </>
          )}
          <ChevronDown
            aria-hidden="true"
            className={cn("mt-3 size-5 text-ploy-text-secondary transition-transform", expanded && "rotate-180")}
          />
        </span>
      </button>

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
                  onClick={() => trackNavigation(cp, provider, "card")}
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
