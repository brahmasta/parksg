import { cn } from "@/lib/utils";

/**
 * WhereToPark wordmark: the mint "P" app tile plus "wheretopark.sg" in Space Grotesk, matching wheretopark.sg. `tone` default (dark text) or inverse (light text on dark/photo backgrounds); `size` sm or md.
 */
export function Logo({
  tone = "default",
  size = "md",
  className,
}: {
  tone?: "default" | "inverse";
  size?: "sm" | "md";
  className?: string;
}) {
  const tile = size === "md" ? "size-8 text-xl rounded-[11px]" : "size-7 text-lg rounded-[10px]";
  const word = size === "md" ? "text-xl" : "text-lg";
  return (
    <span className={cn("logo inline-flex items-center gap-2.5", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "logo__tile font-heading inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-ploy-accent-primary to-ploy-accent-primary-500 font-bold text-ploy-text-on-accent-primary shadow-[0_4px_14px_var(--ploy-shadow-color)]",
          tile,
        )}
      >
        P
      </span>
      <span
        className={cn(
          "logo__word font-heading font-bold tracking-tight whitespace-nowrap",
          word,
          tone === "inverse" ? "text-ploy-text-inverse" : "text-ploy-text-primary",
        )}
      >
        wheretopark
        <span
          className={cn(
            "font-medium",
            tone === "inverse" ? "text-ploy-text-inverse-secondary" : "text-ploy-text-secondary",
          )}
        >
          .sg
        </span>
      </span>
    </span>
  );
}
