import { Search, MapPin, Footprints } from "lucide-react";
import { cn } from "@/lib/utils";

export type CarparkResult = { name: string; rate: string; address: string };

/**
 * Real rows from wheretopark.sg/parking-near/orchard (weekday estimate, cheapest
 * first). Keep these as published there; do not invent lot counts or prices.
 */
const DEFAULT_ORCHARD_RESULTS: CarparkResult[] = [
  { name: "Coliwoo Orchard", rate: "~$1.64/hr", address: "2 Mount Elizabeth Link" },
  { name: "Shaw House", rate: "~$2.00/hr", address: "350 Orchard Road" },
  { name: "Shaw Centre", rate: "~$2.00/hr", address: "1 Scotts Road" },
];

/**
 * A small working piece of the app's UI: a search field with a query and carparks sorted cheapest first. `animate` plays the CSS typing and row entrance from the first frame (server HTML stays complete; reduced motion shows the final state). Data defaults to real Orchard Road rows.
 */
export function CarparkResultsCard({
  query = "Orchard Road",
  summary = "51 carparks nearby · sorted by price",
  results = DEFAULT_ORCHARD_RESULTS,
  moreLabel = "48 more carparks",
  animate = false,
  className,
}: {
  query?: string;
  summary?: string;
  results?: CarparkResult[];
  moreLabel?: string;
  animate?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "carpark-card w-full rounded-card border border-ploy-border-primary bg-ploy-neutral-primary-s0 p-3 text-left shadow-[0_30px_80px_-20px_var(--ploy-shadow-color)] sm:p-4",
        className,
      )}
    >
      <div className="carpark-card__search flex h-14 items-center gap-3 rounded-input border border-ploy-border-primary bg-ploy-neutral-primary-s2 px-4">
        <Search className="size-5 shrink-0 text-ploy-text-secondary" aria-hidden="true" />
        <span className="relative flex items-center text-base font-medium text-ploy-text-primary sm:text-lg">
          <span className={cn(animate && "wtp-type")}>{query}</span>
          <span
            aria-hidden="true"
            className={cn("ml-0.5 h-5 w-0.5 bg-ploy-accent-secondary", animate && "wtp-caret")}
          />
        </span>
      </div>

      <div className="flex items-center justify-between px-2 pt-4 pb-2">
        <p className="text-xs font-semibold text-ploy-text-secondary sm:text-sm">{summary}</p>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-ploy-accent-secondary-50 px-2.5 py-1 text-xs font-semibold text-ploy-accent-secondary-700">
          <span className="relative flex size-2">
            <span className="wtp-pulse-dot absolute inset-0 rounded-full bg-ploy-accent-secondary" />
            <span className="relative size-2 rounded-full bg-ploy-accent-secondary" />
          </span>
          Live
        </span>
      </div>

      <ul className="carpark-card__results space-y-2">
        {results.map((r, i) => (
          <li
            key={r.name}
            className={cn(
              "carpark-card__row flex items-center gap-3 rounded-[1rem] border p-3 sm:gap-4 sm:p-4",
              i === 0
                ? "border-ploy-accent-primary bg-ploy-accent-primary-50"
                : "border-ploy-border-primary bg-ploy-neutral-primary-s0",
              animate && "wtp-rise",
            )}
            style={animate ? { animationDelay: `${2.1 + i * 0.18}s` } : undefined}
          >
            <span
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-[0.75rem]",
                i === 0
                  ? "bg-ploy-accent-primary text-ploy-text-on-accent-primary"
                  : "bg-ploy-neutral-primary-s3 text-ploy-text-secondary",
              )}
            >
              <MapPin className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-ploy-text-primary">{r.name}</span>
              <span className="flex items-center gap-1.5 truncate text-xs text-ploy-text-secondary sm:text-sm">
                <Footprints className="size-3.5 shrink-0" aria-hidden="true" />
                {r.address}
              </span>
            </span>
            <span className="text-right">
              <span className="font-heading block text-lg font-bold tracking-tight text-ploy-text-primary sm:text-xl">
                {r.rate}
              </span>
              {i === 0 && (
                <span className="block text-xs font-semibold text-ploy-accent-secondary-700">Cheapest</span>
              )}
            </span>
          </li>
        ))}
      </ul>
      {moreLabel && (
        <p
          className={cn("px-2 pt-3 pb-1 text-center text-xs font-medium text-ploy-text-secondary", animate && "wtp-rise")}
          style={animate ? { animationDelay: `${2.1 + results.length * 0.18}s` } : undefined}
        >
          {moreLabel}
        </p>
      )}
    </div>
  );
}
