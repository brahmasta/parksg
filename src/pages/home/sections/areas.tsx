import * as React from "react";
import { useGSAP } from "@gsap/react";
import { initMotion, revealGroups } from "@/lib/motion";
import { Heading, Text, Container } from "@/components/ui/typography";
import { POPULAR_AREAS } from "@/lib/popularAreas";
import { searchHref } from "@/lib/searchUrl";

type Area = { name: string; slug: string };

/** Slugs from the wheretopark.sg sitemap (/parking-near/<slug>). */
const DEFAULT_AREAS: Area[] = [
  { name: "Orchard", slug: "orchard" },
  { name: "Marina Bay", slug: "marina-bay" },
  { name: "HarbourFront", slug: "harbourfront" },
  { name: "CBD", slug: "cbd" },
  { name: "Bugis", slug: "bugis" },
  { name: "Chinatown", slug: "chinatown" },
  { name: "Little India", slug: "little-india" },
  { name: "Tiong Bahru", slug: "tiong-bahru" },
  { name: "Novena", slug: "novena" },
  { name: "Toa Payoh", slug: "toa-payoh" },
  { name: "Ang Mo Kio", slug: "ang-mo-kio" },
  { name: "Bishan", slug: "bishan" },
];

const DEFAULT_SOURCES = ["LTA DataMall", "URA", "HDB (data.gov.sg)", "OneMap"];

/**
 * Where the data comes from (public sources listed large) and popular areas as one-tap searches that open /search. Area tiles fill mint on hover and focus.
 */
export function HomeAreas({
  title = "Built on Singapore's own carpark data.",
  body = "Rates and live lots come from public sources, plus operator rates and reports from drivers. Rates can change, so check the signs at the carpark.",
  sources = DEFAULT_SOURCES,
  areasTitle = "Parking near popular spots",
  areas = DEFAULT_AREAS,
}: {
  title?: string;
  body?: string;
  sources?: string[];
  areasTitle?: string;
  areas?: Area[];
}) {
  const ref = React.useRef<HTMLElement>(null);
  useGSAP(
    () => {
      initMotion();
      revealGroups(ref.current!);
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className="areas bg-ploy-background-primary py-24 lg:py-32">
      <Container>
        <div data-group className="grid gap-10 lg:grid-cols-2 lg:gap-20">
          <div>
            <Heading size="lg" data-m="split">
              {title}
            </Heading>
            <Text size="lg" className="mt-5 max-w-lg" data-m="fade">
              {body}
            </Text>
          </div>
          <ul className="flex flex-col justify-center" data-m="fade">
            {sources.map((s) => (
              <li
                key={s}
                className="font-heading border-b border-ploy-border-primary py-4 text-2xl font-semibold tracking-tight text-ploy-text-primary sm:text-3xl"
              >
                {s}
              </li>
            ))}
          </ul>
        </div>

        <div data-group className="mt-24">
          <Heading as="h3" size="md" data-m="fade">
            {areasTitle}
          </Heading>
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" data-m="rise">
            {areas.map((a) => (
              <li key={a.slug}>
                <a
                  href={searchHref({ label: POPULAR_AREAS.find((p) => p.label === a.name)?.query ?? a.name })}
                  data-via="area_chip"
                  data-track="home_area"
                  className="flex h-16 items-center rounded-[1rem] border border-ploy-border-primary bg-ploy-neutral-primary-s0 px-5 font-semibold text-ploy-text-primary transition-colors hover:border-ploy-accent-primary hover:bg-ploy-accent-primary hover:text-ploy-text-on-accent-primary focus-visible:bg-ploy-accent-primary"
                >
                  {a.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
