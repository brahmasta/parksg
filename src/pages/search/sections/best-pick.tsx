import { Footprints } from "lucide-react";
import { formatCost } from "@/lib/availability";
import type { Result } from "../lib";
import { formatDuration } from "../lib";
import { LotsBadge } from "./lots-badge";

/**
 * Top-of-results recommendation on the ink surface: the cheapest priced carpark within a 10 minute walk that isn't full (live free lots preferred), with a one-line reason, price for the stay and live lots. Clicking selects it in the list and on the map.
 */
export function BestPick({ result, duration, onSelect }: { result: Result; duration: number; onSelect: () => void }) {
  const reason =
    result.lots != null && result.lots > 0
      ? `Cheapest for your stay within a ${Math.max(result.walk, 3)} min walk, with free lots right now.`
      : `Cheapest for your stay within a ${Math.max(result.walk, 3)} min walk.`;
  return (
    <button
      type="button"
      onClick={onSelect}
      data-track="best_pick"
      className="best-pick group w-full cursor-pointer rounded-[1.5rem] bg-ploy-background-inverse p-5 text-left text-ploy-text-inverse transition-colors hover:bg-ploy-neutral-inverse-s3 focus-visible:bg-ploy-neutral-inverse-s3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ploy-accent-secondary sm:p-6"
    >
      <span className="flex items-start justify-between gap-4">
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-ploy-accent-primary dark:text-ploy-accent-secondary-800">Best pick</span>
          <span className="mt-1 block font-heading text-2xl leading-tight font-semibold tracking-tight">{result.name}</span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block font-heading text-3xl leading-none font-semibold tracking-tight text-ploy-accent-primary dark:text-ploy-accent-secondary-800">
            {formatCost(result.cost!)}
          </span>
          <span className="mt-1 block text-xs text-ploy-text-inverse/75">for {formatDuration(duration)}</span>
        </span>
      </span>
      <span className="mt-3 block text-sm text-ploy-text-inverse/80">{reason}</span>
      <span className="mt-4 flex flex-wrap items-center gap-3 text-sm">
        <LotsBadge lots={result.lots} solid />
        <span className="inline-flex items-center gap-1 text-ploy-text-inverse/80">
          <Footprints className="size-3.5" aria-hidden="true" />
          About {result.walk} min walk
        </span>
        <span className="ml-auto font-semibold underline-offset-4 group-hover:underline group-focus-visible:underline">
          Show details
        </span>
      </span>
    </button>
  );
}
