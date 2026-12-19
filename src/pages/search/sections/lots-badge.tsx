import { cn } from "@/lib/utils";
import { lotState, lotText } from "../lib";

/**
 * Live lot status pill for a carpark: "N free" (mint), "N left" when 10 or fewer (amber), "Full", or "No live count" when the carpark doesn't publish lots. Colour carries state and the words always say it too.
 */
export function LotsBadge({ lots, solid, className }: { lots: number | null; solid?: boolean; className?: string }) {
  const state = lotState(lots);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold",
        // `solid` is for the ink surface, where the tinted fills would vanish.
        state === "plenty" && (solid ? "bg-ploy-accent-primary text-ploy-text-on-accent-primary" : "bg-ploy-accent-primary-100 text-ploy-accent-secondary-800"),
        state === "few" && (solid ? "bg-ploy-accent-tertiary text-ploy-text-on-accent-primary" : "bg-ploy-accent-tertiary/25 text-ploy-text-primary"),
        state === "full" && "bg-ploy-neutral-primary-s4 text-ploy-text-primary",
        state === "unknown" && (solid ? "bg-ploy-text-inverse/15 text-ploy-text-inverse" : "bg-ploy-neutral-primary-s3 text-ploy-text-secondary"),
        className,
      )}
    >
      {state !== "unknown" && (
        <span
          aria-hidden="true"
          className={cn(
            "size-1.5 rounded-full",
            state === "plenty" && (solid ? "bg-ploy-text-on-accent-primary" : "bg-ploy-accent-secondary"),
            state === "few" && (solid ? "bg-ploy-text-on-accent-primary" : "bg-ploy-accent-tertiary"),
            state === "full" && "bg-ploy-text-primary",
          )}
        />
      )}
      {lotText(lots)}
    </span>
  );
}
