import { Heading, Text, Container } from "@/components/ui/typography";
import { StoreButtons } from "@/components/ui/store-buttons";
import { SearchBox } from "@/components/sections/search-box";
import { POPULAR_AREAS } from "@/lib/popularAreas";
import { searchHref } from "@/lib/searchUrl";
import { MEDIA_URLS } from "@/lib/links";

/**
 * Search-first homepage hero. Full-bleed dusk photo of an HDB rooftop carpark (slow ambient zoom) under an ink gradient, headline, one line, then the working SearchBox (place suggestions and Use my location) that opens /search. Popular-area chips start a search in one tap; store buttons sit underneath as the secondary action. Entrance motion is CSS so it plays from the first frame.
 */
export function HomeHero({
  title = "Circle less. Pay less.",
  subtitle = "See what parking will cost for your stay, and which carparks have free lots, before you leave.",
  image = MEDIA_URLS.heroCarpark,
}: {
  title?: string;
  subtitle?: string;
  image?: string;
}) {
  return (
    <section id="search" className="hero on-photo relative isolate scroll-mt-20 bg-ploy-background-inverse">
      <div className="hero__media absolute inset-0 -z-10 overflow-hidden">
        <img
          src={image}
          alt="Rooftop of an HDB carpark at dusk with free parking lots and housing blocks behind"
          width={2048}
          height={878}
          fetchPriority="high"
          className="wtp-ken-burns h-full w-full object-cover object-[50%_70%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ploy-neutral-inverse-950/85 via-ploy-neutral-inverse-950/60 to-ploy-neutral-inverse-950/85" />
      </div>

      <Container className="flex min-h-[88svh] flex-col items-center justify-center pt-28 pb-16 text-center sm:pt-32 lg:pb-24">
        <Heading as="h1" size="display" tone="inverse" className="hero__title wtp-rise max-w-5xl">
          {title}
        </Heading>
        <Text
          size="lg"
          tone="inverse"
          className="hero__subtitle wtp-rise mt-5 max-w-xl font-medium sm:text-xl"
          style={{ animationDelay: "0.12s" }}
        >
          {subtitle}
        </Text>

        <div className="hero__search wtp-rise relative z-20 mt-10 w-full max-w-2xl" style={{ animationDelay: "0.24s" }}>
          <SearchBox size="hero" />
          <nav aria-label="Popular areas" className="mt-5 flex flex-wrap justify-center gap-2">
            {POPULAR_AREAS.slice(0, 6).map((area) => (
              <a
                key={area.label}
                href={searchHref({ label: area.query })}
                data-via="area_chip"
                data-track="hero_area_chip"
                className="inline-flex min-h-10 items-center rounded-full border border-ploy-text-inverse/25 px-4 py-2 text-sm font-semibold text-ploy-text-inverse transition-colors hover:border-ploy-accent-primary hover:bg-ploy-accent-primary hover:text-ploy-text-on-accent-primary focus-visible:border-ploy-accent-primary focus-visible:bg-ploy-accent-primary focus-visible:text-ploy-text-on-accent-primary focus-visible:outline-none"
              >
                {area.label}
              </a>
            ))}
          </nav>
        </div>

        <div className="hero__apps wtp-rise mt-12 flex flex-col items-center gap-4" style={{ animationDelay: "0.36s" }}>
          <Text size="sm" tone="inverse-muted">
            Free on iPhone and Android, with live lots on CarPlay.
          </Text>
          <StoreButtons tone="inverse" align="center" showWeb={false} />
        </div>
      </Container>
    </section>
  );
}
