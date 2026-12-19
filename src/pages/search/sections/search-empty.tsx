import { Clock, Bookmark, CircleParking } from "lucide-react";
import { Heading, Text, Container } from "@/components/ui/typography";
import { SearchBox } from "@/components/sections/search-box";
import { POPULAR_AREAS } from "@/lib/popularAreas";
import { searchHref } from "@/lib/searchUrl";
import type { MergedSaveItem, RecentDestination } from "@/lib/types";

const chipClass =
  "inline-flex cursor-pointer items-center gap-2 rounded-full border border-ploy-border-primary bg-ploy-neutral-primary-s0 min-h-10 px-4 py-2 text-sm font-semibold text-ploy-text-primary transition-colors hover:border-ploy-accent-primary hover:bg-ploy-accent-primary hover:text-ploy-text-on-accent-primary focus-visible:border-ploy-accent-primary focus-visible:bg-ploy-accent-primary focus-visible:text-ploy-text-on-accent-primary focus-visible:outline-none";

/**
 * /search with no place yet: headline, the hero-size SearchBox (focused) and every popular area as a one-tap search. Saved places, saved carparks and recent searches follow when there are any.
 */
export function SearchEmpty({
  autoFocus = true,
  recents,
  saved,
  onRecent,
  onSavedDestination,
  onSavedCarpark,
}: {
  autoFocus?: boolean;
  recents: RecentDestination[];
  saved: MergedSaveItem[];
  onRecent: (r: RecentDestination) => void;
  onSavedDestination: (item: MergedSaveItem & { kind: "destination" }) => void;
  onSavedCarpark: (item: MergedSaveItem & { kind: "carpark" }) => void;
}) {
  return (
    <section className="search-empty relative isolate overflow-x-clip py-20 sm:py-28">
      <div aria-hidden="true" className="absolute -top-32 -right-32 -z-10 size-72 rounded-full bg-ploy-accent-primary-100 sm:size-[32rem]" />
      <Container width="narrow" className="text-center">
        <Heading as="h1" size="xl" className="wtp-rise">
          Where are you parking?
        </Heading>
        <Text size="lg" className="wtp-rise mx-auto mt-4 max-w-lg" style={{ animationDelay: "0.1s" }}>
          Type a place, mall or postcode to see prices for your stay and free lots nearby.
        </Text>
        <div className="wtp-rise relative z-20 mt-10" style={{ animationDelay: "0.2s" }}>
          <SearchBox size="hero" autoFocus={autoFocus} />
        </div>
        <nav aria-label="Popular areas" className="mt-8 flex flex-wrap justify-center gap-2">
          {POPULAR_AREAS.map((area) => (
            <a key={area.label} href={searchHref({ label: area.query })} data-via="area_chip" data-track="search_area_chip" className={chipClass}>
              {area.label}
            </a>
          ))}
        </nav>

        {saved.length > 0 && (
          <div className="mt-12">
            <Heading as="h2" size="sm">
              Saved
            </Heading>
            <ul className="mt-4 flex flex-wrap justify-center gap-2">
              {saved.slice(0, 8).map((item) => (
                <li key={`${item.kind}-${item.id}`}>
                  {item.kind === "destination" ? (
                    <button type="button" onClick={() => onSavedDestination(item)} data-track="saved_destination" className={chipClass}>
                      <Bookmark className="size-4" aria-hidden="true" />
                      {item.destination.name}
                    </button>
                  ) : (
                    <button type="button" onClick={() => onSavedCarpark(item)} data-track="saved_carpark" className={chipClass}>
                      <CircleParking className="size-4" aria-hidden="true" />
                      {item.carpark.name}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {recents.length > 0 && (
          <div className="mt-12">
            <Heading as="h2" size="sm">
              Recent searches
            </Heading>
            <ul className="mt-4 flex flex-wrap justify-center gap-2">
              {recents.slice(0, 6).map((r) => (
                <li key={`${r.name}-${r.hint}`}>
                  <button type="button" onClick={() => onRecent(r)} data-track="recent_search" className={chipClass}>
                    <Clock className="size-4" aria-hidden="true" />
                    {r.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Container>
    </section>
  );
}
