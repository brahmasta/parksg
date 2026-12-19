import { useMemo, useState } from "react";
import { Bookmark, Plus, X } from "lucide-react";
import type { MergedSaveItem, User } from "@/lib/types";
import { savedAgo } from "@/lib/saves";
import { cn } from "@/lib/utils";
import { AppPage } from "@/components/sections/app-page";
import { DestinationIcon } from "@/components/DestinationIcon";
import { Button } from "@/components/ui/button";
import { Heading, Text } from "@/components/ui/typography";

type Filter = "all" | "destination" | "carpark";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "destination", label: "Destinations" },
  { id: "carpark", label: "Carparks" },
];

export type SavedPageProps = {
  user: User | null;
  onAddCarpark: () => void;
  merged: MergedSaveItem[];
  destinationCount: number;
  carparkCount: number;
  onSearchDestination: (item: MergedSaveItem & { kind: "destination" }) => void;
  onOpenCarpark: (item: MergedSaveItem & { kind: "carpark" }) => void;
  onRemoveDestination: (id: string) => void;
  onUnsaveCarpark: (id: string) => void;
  onAddDestination: () => void;
  onGoFindCarpark: () => void;
};

/**
 * Saved page on the web, in the Features and Contact layout: saved destinations (tap to search there) and saved carparks (tap to open), newest first, with an All / Destinations / Carparks filter and an Add a destination button.
 */
export function SavedPage({
  user,
  onAddCarpark,
  merged,
  destinationCount,
  carparkCount,
  onSearchDestination,
  onOpenCarpark,
  onRemoveDestination,
  onUnsaveCarpark,
  onAddDestination,
  onGoFindCarpark,
}: SavedPageProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const items = useMemo(() => (filter === "all" ? merged : merged.filter((i) => i.kind === filter)), [merged, filter]);
  const counts: Record<Filter, number> = { all: merged.length, destination: destinationCount, carpark: carparkCount };
  const empty = merged.length === 0;

  return (
    <AppPage
      current="/saved"
      title="Saved"
      intro={empty ? undefined : "Sorted by recency, with live data when you open one."}
      actions={
        empty ? undefined : (
          <Button onClick={onAddDestination} data-track="add_destination">
            <Plus aria-hidden="true" />
            Add a destination
          </Button>
        )
      }
      user={user}
      onAddCarpark={onAddCarpark}
    >
      {empty ? (
        <div className="rounded-card bg-ploy-background-secondary p-6 sm:p-10">
          <Heading size="md">Nothing saved yet</Heading>
          <Text className="mt-4">
            Two ways to save: bookmark a carpark from the results list, or name a destination like{" "}
            <strong className="font-semibold text-ploy-text-primary">Office</strong> for one-tap search.
          </Text>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button onClick={onAddDestination} data-track="add_destination">
              <Plus aria-hidden="true" />
              Add a destination
            </Button>
            <Button variant="secondary" onClick={onGoFindCarpark} data-track="nav_find_parking">
              Find a carpark to save
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(f.id)}
                  className={cn(
                    "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ploy-accent-secondary",
                    active
                      ? "border-ploy-background-inverse bg-ploy-background-inverse text-ploy-text-inverse"
                      : "border-ploy-border-primary bg-ploy-neutral-primary-s0 text-ploy-text-primary hover:border-ploy-accent-secondary",
                  )}
                >
                  {f.label}
                  <span className={active ? "text-ploy-text-inverse-secondary" : "text-ploy-text-secondary"}>
                    {counts[f.id]}
                  </span>
                </button>
              );
            })}
          </div>

          {items.length === 0 ? (
            <div className="mt-6 rounded-card bg-ploy-background-secondary p-6 sm:p-10">
              <Heading size="sm">{filter === "destination" ? "No saved destinations" : "No saved carparks"}</Heading>
              <Text className="mt-3">
                {filter === "destination"
                  ? "Name a place like Office or Mum's place for one-tap search."
                  : "Tap the bookmark on any carpark in the results list."}
              </Text>
              <Button
                className="mt-6"
                onClick={filter === "destination" ? onAddDestination : onGoFindCarpark}
                data-track={filter === "destination" ? "add_destination" : "nav_find_parking"}
              >
                {filter === "destination" && <Plus aria-hidden="true" />}
                {filter === "destination" ? "Add a destination" : "Find a carpark"}
              </Button>
            </div>
          ) : (
            <ul className="mt-6 space-y-3">
              {items.map((item) => (
                <li
                  key={`${item.kind}-${item.id}`}
                  className="flex items-stretch rounded-[1.25rem] border border-ploy-border-primary bg-ploy-neutral-primary-s0 transition-colors focus-within:border-ploy-accent-secondary hover:border-ploy-accent-secondary"
                >
                  <button
                    type="button"
                    data-track="saved_open"
                    onClick={() => (item.kind === "destination" ? onSearchDestination(item) : onOpenCarpark(item))}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-4 rounded-l-[1.25rem] p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ploy-accent-secondary sm:p-5"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-12 shrink-0 items-center justify-center rounded-2xl text-ploy-text-primary",
                        item.kind === "destination" ? "bg-ploy-accent-primary-100" : "bg-ploy-neutral-primary-s3",
                      )}
                    >
                      {item.kind === "destination" ? (
                        <DestinationIcon name={item.destination.icon} size={20} />
                      ) : (
                        <Bookmark className="size-5 fill-current" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-heading text-lg font-semibold tracking-tight text-ploy-text-primary">
                        {item.kind === "destination" ? item.destination.name : item.carpark.name}
                      </span>
                      <span className="mt-0.5 block truncate text-sm text-ploy-text-secondary">
                        {item.kind === "destination"
                          ? item.destination.address
                          : `${item.carpark.area} · $${item.carpark.lastCost.toFixed(2)}`}
                      </span>
                      <span className="mt-0.5 block text-xs text-ploy-text-secondary">
                        {item.kind === "destination" ? "Destination" : "Carpark"} · {savedAgo(item.savedAt)}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    data-track="saved_remove"
                    aria-label={
                      item.kind === "destination"
                        ? `Remove ${item.destination.name}`
                        : `Remove ${item.carpark.name} from saved`
                    }
                    onClick={() =>
                      item.kind === "destination"
                        ? onRemoveDestination(item.destination.id)
                        : onUnsaveCarpark(item.carpark.id)
                    }
                    className="flex w-14 shrink-0 cursor-pointer items-center justify-center rounded-r-[1.25rem] text-ploy-text-secondary transition-colors hover:text-ploy-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ploy-accent-secondary"
                  >
                    <X className="size-5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </AppPage>
  );
}
