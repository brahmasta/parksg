import { SearchBox, type SearchBoxProps } from "@/components/sections/search-box";
import { clampHours, roundedSoon, type Stay } from "@/lib/stay";
import { cn } from "@/lib/utils";
import { DURATIONS, FILTERS, SORTS, formatDuration, toLocalInput, type FilterKey, type SortKey } from "../lib";

const controlClass =
  "h-12 rounded-input border border-ploy-input-border bg-ploy-input-background px-3 text-base font-semibold text-ploy-text-primary transition-colors hover:border-ploy-accent-secondary focus:border-ploy-accent-secondary focus:outline-none focus:ring-4 focus:ring-ploy-accent-primary/30";

/**
 * Results page toolbar, sticky under the nav: compact SearchBox, Arriving (date and time, with a Now reset) and Staying (30 min to 12 hr) controls that re-price every result instantly, then sort (Cheapest, Nearest, Most free lots) and filter chips.
 */
export function SearchToolbar({
  label,
  onPick,
  stay,
  onStay,
  sort,
  onSort,
  filters,
  onToggleFilter,
}: {
  /** The place being shown, for the search box. */
  label: string;
  /** Without it, the box opens /search for the picked place. */
  onPick?: SearchBoxProps["onPick"];
  stay: Stay;
  onStay: (s: Stay) => void;
  sort: SortKey;
  onSort: (s: SortKey) => void;
  filters: FilterKey[];
  onToggleFilter: (f: FilterKey) => void;
}) {
  const isNow = stay.startMode === "now";
  const minutes = Math.round(stay.hours * 60);
  // A stay length set elsewhere (the carpark page) still shows in the list.
  const durations = DURATIONS.includes(minutes) ? DURATIONS : [...DURATIONS, minutes].sort((a, b) => a - b);

  return (
    <div className="search-toolbar border-b border-ploy-border-primary bg-ploy-background-primary">
      <div className="mx-auto max-w-[96rem] space-y-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <SearchBox size="compact" defaultValue={label} onPick={onPick} className="lg:max-w-xl" />
          <div className="flex gap-2">
            <label className="flex min-w-0 flex-1 flex-col lg:flex-none">
              <span className="sr-only">Arriving</span>
              <span className="relative">
                <span className="pointer-events-none absolute top-1.5 left-3 text-[0.68rem] font-semibold text-ploy-text-secondary">
                  Arriving
                </span>
                <input
                  type="datetime-local"
                  value={toLocalInput(isNow ? new Date() : stay.startAt)}
                  onChange={(e) => {
                    if (e.target.value) onStay({ ...stay, startMode: "later", startAt: new Date(e.target.value) });
                  }}
                  className={cn(controlClass, "block w-full min-w-0 appearance-none pt-4 lg:w-56 [&::-webkit-date-and-time-value]:text-left")}
                />
              </span>
            </label>
            {!isNow && (
              <button
                type="button"
                onClick={() => onStay({ ...stay, startMode: "now", startAt: roundedSoon() })}
                className={cn(controlClass, "shrink-0 cursor-pointer")}
              >
                Now
              </button>
            )}
            <label className="flex shrink-0 flex-col">
              <span className="sr-only">Staying</span>
              <span className="relative">
                <span className="pointer-events-none absolute top-1.5 left-3 text-[0.68rem] font-semibold text-ploy-text-secondary">
                  Staying
                </span>
                <select
                  value={minutes}
                  onChange={(e) => onStay({ ...stay, hours: clampHours(Number(e.target.value) / 60) })}
                  className={cn(controlClass, "w-28 pt-4 sm:w-32")}
                >
                  {durations.map((m) => (
                    <option key={m} value={m}>
                      {formatDuration(m)}
                    </option>
                  ))}
                </select>
              </span>
            </label>
          </div>
        </div>

        <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
          <div role="group" aria-label="Sort" className="flex shrink-0 rounded-button bg-ploy-neutral-primary-s3 p-1">
            {SORTS.map((s) => (
              <button
                key={s.key}
                type="button"
                aria-pressed={sort === s.key}
                onClick={() => onSort(s.key)}
                data-track={`sort_${s.key}`}
                className={cn(
                  "h-10 cursor-pointer whitespace-nowrap rounded-[0.65rem] px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ploy-accent-secondary",
                  sort === s.key
                    ? "bg-ploy-neutral-primary-s0 text-ploy-text-primary shadow-[0_1px_3px_var(--ploy-shadow-color)]"
                    : "text-ploy-text-secondary hover:text-ploy-text-primary",
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
          <span aria-hidden="true" className="mx-1 h-6 w-px shrink-0 bg-ploy-border-primary" />
          {FILTERS.map((f) => {
            const on = filters.includes(f.key);
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={on}
                onClick={() => onToggleFilter(f.key)}
                data-track={`filter_${f.key}`}
                className={cn(
                  "h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ploy-accent-secondary",
                  on
                    ? "border-ploy-accent-secondary bg-ploy-accent-secondary text-ploy-text-inverse"
                    : "border-ploy-border-primary bg-ploy-neutral-primary-s0 text-ploy-text-primary hover:border-ploy-accent-secondary",
                )}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
