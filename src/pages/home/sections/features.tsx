import * as React from "react";
import { useGSAP } from "@gsap/react";
import { CarFront } from "lucide-react";
import { initMotion, revealGroups } from "@/lib/motion";
import { Heading, Text, Container } from "@/components/ui/typography";
import { ButtonLink } from "@/components/ui/button";
import { LINKS } from "@/lib/links";
import {
  FilterChipsVignette,
  SavedPlacesVignette,
  CheckInVignette,
  LiveLotsVignette,
} from "@/components/sections/feature-vignettes";
import { cn } from "@/lib/utils";

function Tile({
  title,
  body,
  children,
  className,
  tone = "light",
}: {
  title: string;
  body: string;
  children?: React.ReactNode;
  className?: string;
  tone?: "light" | "ink" | "mint";
}) {
  return (
    <article
      data-group
      className={cn(
        "features__tile flex flex-col justify-between gap-8 rounded-card p-6 lg:p-8",
        tone === "light" && "bg-ploy-background-secondary",
        tone === "ink" && "bg-ploy-background-inverse",
        tone === "mint" && "bg-ploy-accent-primary",
        className,
      )}
    >
      <div>
        <Heading
          as="h3"
          size="md"
          tone={tone === "ink" ? "inverse" : "default"}
          className={cn(tone === "mint" && "text-ploy-text-on-accent-primary")}
          data-m="fade"
        >
          {title}
        </Heading>
        <Text
          size="md"
          tone={tone === "ink" ? "inverse-muted" : "muted"}
          className={cn("mt-3 max-w-md", tone === "mint" && "text-ploy-text-on-accent-primary")}
          data-m="fade"
        >
          {body}
        </Text>
      </div>
      {children && <div data-m="rise">{children}</div>}
    </article>
  );
}

/**
 * Feature bento: live lots, filters (tappable), saved places, community check-in (tappable demo) and CarPlay, each with a small piece of the app's UI. Ends with a link to the Features page.
 */
export function HomeFeatures({
  title = "Everything you'd want to know before the gantry.",
  intro = "Real rates for thousands of carparks across Singapore: HDB, URA, malls, offices and more.",
}: {
  title?: string;
  intro?: string;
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
    <section ref={ref} id="features" className="features bg-ploy-background-primary py-24 lg:py-32">
      <Container>
        <div data-group className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <Heading size="lg" data-m="split">
              {title}
            </Heading>
            <Text size="lg" className="mt-5 max-w-xl" data-m="fade">
              {intro}
            </Text>
          </div>
          <div data-m="fade">
            <ButtonLink href={LINKS.features} variant="secondary">
              See every feature
            </ButtonLink>
          </div>
        </div>

        <div className="mt-14 grid gap-5 lg:grid-cols-6">
          <Tile
            className="lg:col-span-3"
            title="Free lots, live"
            body="See which carparks have space before you leave. Live counts show wherever the carpark publishes them."
          >
            <LiveLotsVignette />
          </Tile>
          <Tile
            className="lg:col-span-3"
            title="Filter for what you drive"
            body="Narrow the list to carparks with free lots, EV chargers, motorcycle lots or space for heavy vehicles."
          >
            <FilterChipsVignette />
          </Tile>
          <Tile
            className="lg:col-span-2"
            tone="ink"
            title="Now on CarPlay"
            body="Find parking near you or near a saved place from the car screen, with prices, free lots and directions."
          >
            <span className="inline-flex size-12 items-center justify-center rounded-[0.9rem] bg-ploy-accent-primary text-ploy-text-on-accent-primary">
              <CarFront className="size-6" aria-hidden="true" />
            </span>
          </Tile>
          <Tile
            className="lg:col-span-2"
            title="One tap to the usual places"
            body="Save carparks and favourite destinations. Sign in with Apple or Google if you want them on every device."
          >
            <SavedPlacesVignette />
          </Tile>
          <Tile
            className="lg:col-span-2"
            tone="mint"
            title="Drivers keep it honest"
            body="Spot a wrong rate or a missing carpark? Report it in the app, or check in to tell others when a carpark is full."
          >
            <CheckInVignette />
          </Tile>
        </div>
      </Container>
    </section>
  );
}
