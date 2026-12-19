import * as React from "react";
import { useGSAP } from "@gsap/react";
import { Navigation, Footprints, CarFront, Share2, Box } from "lucide-react";
import { initMotion, revealGroups } from "@/lib/motion";
import { Heading, Text, Container } from "@/components/ui/typography";
import { ButtonLink } from "@/components/ui/button";
import { CarparkResultsCard } from "@/components/sections/carpark-results-card";
import {
  FilterChipsVignette,
  SavedPlacesVignette,
  ReportVignette,
  AssistantChatVignette,
  LiveLotsVignette,
  SortToggleVignette,
} from "@/components/sections/feature-vignettes";
import { LINKS, MEDIA_URLS } from "@/lib/links";
import { cn } from "@/lib/utils";

function MapAppsVignette() {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 rounded-[1rem] border border-ploy-border-primary bg-ploy-neutral-primary-s0 p-4">
        <span className="flex size-10 items-center justify-center rounded-full bg-ploy-accent-primary-50 text-ploy-accent-secondary-700">
          <Footprints className="size-5" aria-hidden="true" />
        </span>
        <span className="text-sm font-semibold text-ploy-text-primary">Walking time and route to your destination</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {["Apple Maps", "Google Maps", "Waze"].map((app) => (
          <span
            key={app}
            className="flex h-12 items-center justify-center gap-2 rounded-button bg-ploy-background-inverse text-xs font-semibold text-ploy-text-inverse sm:text-sm"
          >
            <Navigation className="size-4 text-ploy-accent-primary" aria-hidden="true" />
            {app}
          </span>
        ))}
      </div>
      <div className="flex items-center gap-3 rounded-[1rem] bg-ploy-background-inverse p-4 text-ploy-text-inverse">
        <CarFront className="size-5 text-ploy-accent-primary" aria-hidden="true" />
        <span className="text-sm font-semibold">CarPlay on iPhone</span>
      </div>
    </div>
  );
}

/** Stay inputs (an example, not data) plus the working sort and view toggles. */
function StayVignette() {
  return (
    <div className="space-y-4 rounded-[1.25rem] border border-ploy-border-primary bg-ploy-neutral-primary-s0 p-5 shadow-[0_20px_50px_-30px_var(--ploy-shadow-color)]">
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "Arriving", value: "Sat, 7:00 pm" },
          { label: "Staying", value: "3 hours" },
        ].map((field) => (
          <div key={field.label} className="rounded-[0.9rem] bg-ploy-neutral-primary-s2 px-4 py-3">
            <p className="text-xs text-ploy-text-secondary">{field.label}</p>
            <p className="mt-1 font-semibold text-ploy-text-primary">{field.value}</p>
          </div>
        ))}
      </div>
      <p className="rounded-[0.9rem] bg-ploy-accent-primary-50 px-4 py-3 text-sm font-semibold text-ploy-accent-secondary-800">
        Weekend and evening rates included
      </p>
      <SortToggleVignette />
    </div>
  );
}

function ShareVignette() {
  return (
    <div className="space-y-3">
      <SavedPlacesVignette />
      <div className="flex items-center gap-3 rounded-[1rem] border border-dashed border-ploy-border-primary px-4 py-3 text-sm font-semibold text-ploy-text-secondary">
        <Share2 className="size-4" aria-hidden="true" /> Share a carpark or a whole list of results
      </div>
    </div>
  );
}

function Map3dVignette() {
  return (
    <div className="flex flex-col items-start gap-5 rounded-[1rem] bg-ploy-background-inverse p-6 text-ploy-text-inverse">
      <span className="flex size-12 items-center justify-center rounded-[0.9rem] bg-ploy-accent-primary text-ploy-text-on-accent-primary">
        <Box className="size-6" aria-hidden="true" />
      </span>
      <p className="font-heading text-2xl font-semibold tracking-tight">Try the 3D map</p>
      <ButtonLink href={LINKS.map3d} target="_blank" rel="noopener" variant="primary" size="md">
        Open the 3D map
      </ButtonLink>
    </div>
  );
}

type Row = { title: string; body: string[]; visual: React.ReactNode; link?: { label: string; href: string } };

const DEFAULT_ROWS: Row[] = [
  {
    title: "Search anywhere in Singapore",
    body: [
      "Search a destination, mall or postcode and see the carparks around it, sorted by the estimated price for your stay.",
      "Tap Use my location to find parking around you. On iPhone, long-press the app icon for Near me.",
    ],
    visual: <CarparkResultsCard />,
  },
  {
    title: "The price for your stay, not just the hourly rate",
    body: [
      "Tell it when you're arriving and how long you'll stay. The estimate counts weekend and evening rates, so a Saturday night dinner costs what it should.",
      "Switch between list and map, sort by cheapest or nearest, and open any carpark for its height limit and full rate schedule.",
    ],
    visual: <StayVignette />,
  },
  {
    title: "Free lots, right now",
    body: [
      "See live available lots wherever the carpark publishes them. HDB and many LTA and operator carparks report counts, updated about every minute.",
    ],
    visual: <LiveLotsVignette />,
  },
  {
    title: "Filters for what you drive",
    body: [
      "Show only carparks with free lots, EV chargers, motorcycle lots or room for heavy vehicles.",
      "Driving electric? Find carparks with chargers right next to the cheapest lot.",
    ],
    visual: (
      <div className="space-y-4">
        <FilterChipsVignette />
        <img
          src={MEDIA_URLS.evCharging}
          alt="An electric car charging in a carpark"
          width={2048}
          height={1536}
          loading="lazy"
          className="aspect-[4/3] w-full rounded-[1.25rem] object-cover"
        />
      </div>
    ),
  },
  {
    title: "From the carpark to the door",
    body: [
      "Each carpark shows the walking time and route to where you're going. One tap opens directions in Apple Maps, Google Maps or Waze (Google Maps or Waze on Android).",
      "On iPhone, CarPlay lets you find parking near you or a saved place from the car screen, with prices, free lots and directions.",
    ],
    visual: <MapAppsVignette />,
  },
  {
    title: "Save it once, find it in one tap",
    body: [
      "Save carparks and favourite destinations like Office or Home, then share a carpark or a list of results with friends.",
      "Sign in with Apple or Google if you want your saves synced between your phone and the web. It's optional.",
    ],
    visual: <ShareVignette />,
  },
  {
    title: "Drivers help keep it accurate",
    body: [
      "Spotted a wrong rate or a missing carpark? Report it in the app.",
    ],
    visual: <ReportVignette />,
  },
  {
    title: "Ask your AI assistant",
    body: [
      "wheretopark.sg has an MCP server, so an assistant like Claude can look up carparks, estimated prices and live free lots for you.",
      "It's free, with no account or key.",
    ],
    visual: <AssistantChatVignette />,
    link: { label: "How to add it", href: LINKS.assistants },
  },
  {
    title: "A 3D map of Singapore, in beta",
    body: [
      "The same prices and free lots on a toy map of Singapore. Tap Try the 3D map on the home screen of the app or the website.",
    ],
    visual: <Map3dVignette />,
  },
];

/** Features page body: alternating rows of heading, copy and a working piece of the app's UI (search results, sort toggles, live lots, filters with EV photo, directions, saves, reporting, AI assistants, 3D map). Copy follows the App Store and Google Play listings; a row can end with a link. Each row reveals as it scrolls in. */
export function FeatureRows({ rows = DEFAULT_ROWS }: { rows?: Row[] }) {
  const ref = React.useRef<HTMLElement>(null);
  useGSAP(
    () => {
      initMotion();
      revealGroups(ref.current!);
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className="feature-rows bg-ploy-background-primary pb-24 lg:pb-32">
      <Container className="space-y-6">
        {rows.map((row, i) => (
          <article
            key={row.title}
            data-group
            className="feature-rows__row grid items-center gap-10 rounded-card bg-ploy-background-secondary p-6 sm:p-10 lg:grid-cols-2 lg:gap-16 lg:p-14"
          >
            <div className={cn("min-w-0", i % 2 === 1 && "lg:order-2")}>
              <Heading size="lg" data-m="split">
                {row.title}
              </Heading>
              <div className="mt-6 space-y-4">
                {row.body.map((p) => (
                  <Text key={p} size="md" data-m="fade">
                    {p}
                  </Text>
                ))}
              </div>
              {row.link && (
                <ButtonLink href={row.link.href} variant="ink" size="md" className="mt-7" data-m="fade">
                  {row.link.label}
                </ButtonLink>
              )}
            </div>
            <div data-m="rise" className={cn("mx-auto w-full max-w-lg min-w-0", i % 2 === 1 && "lg:order-1")}>
              {row.visual}
            </div>
          </article>
        ))}
      </Container>
    </section>
  );
}
