import * as React from "react";
import { useGSAP } from "@gsap/react";
import { Search, LocateFixed, Navigation } from "lucide-react";
import { initMotion, revealGroups } from "@/lib/motion";
import { Heading, Text, Container } from "@/components/ui/typography";

/** Small UI vignettes, one per step. Labels only, no invented figures. */
function SearchVignette() {
  return (
    <div className="space-y-2">
      <div className="flex h-11 items-center gap-2.5 rounded-input border border-ploy-border-primary bg-ploy-neutral-primary-s0 px-3.5 text-sm text-ploy-text-secondary">
        <Search className="size-4" aria-hidden="true" /> Destination, mall or postcode
      </div>
      <div className="flex h-11 items-center justify-center gap-2 rounded-input border border-ploy-border-primary bg-ploy-neutral-primary-s0 text-sm font-semibold text-ploy-text-primary">
        <LocateFixed className="size-4 text-ploy-accent-secondary" aria-hidden="true" /> Use my location
      </div>
    </div>
  );
}

function CompareVignette() {
  const rows = [
    { name: "Coliwoo Orchard", rate: "~$1.64/hr", w: "w-[38%]" },
    { name: "Lucky Plaza", rate: "~$2.20/hr", w: "w-[52%]" },
    { name: "Paragon", rate: "~$3.00/hr", w: "w-[70%]" },
  ];
  return (
    <div className="space-y-3 rounded-[1rem] border border-ploy-border-primary bg-ploy-neutral-primary-s0 p-4">
      {rows.map((r, i) => (
        <div key={r.name}>
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-ploy-text-primary">{r.name}</span>
            <span className="text-ploy-text-secondary">{r.rate}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-ploy-neutral-primary-s3">
            <div
              data-m="scale"
              className={`h-2 origin-left rounded-full ${r.w} ${i === 0 ? "bg-ploy-accent-primary" : "bg-ploy-neutral-primary-s5"}`}
            />
          </div>
        </div>
      ))}
      <p className="text-xs text-ploy-text-secondary">Weekday estimates near Orchard Road</p>
    </div>
  );
}

function DriveVignette() {
  return (
    <div className="grid grid-cols-3 gap-2">
      {["Apple Maps", "Google Maps", "Waze"].map((app) => (
        <div
          key={app}
          className="flex flex-col items-center gap-2 rounded-[1rem] border border-ploy-border-primary bg-ploy-neutral-primary-s0 px-2 py-3 text-center text-xs font-semibold text-ploy-text-primary"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-ploy-accent-primary-50 text-ploy-accent-secondary-700">
            <Navigation className="size-4" aria-hidden="true" />
          </span>
          {app}
        </div>
      ))}
    </div>
  );
}

type Step = { title: string; body: string; vignette: React.ReactNode };

const DEFAULT_STEPS: Step[] = [
  {
    title: "Search where you're going",
    body: "Type a destination, mall or postcode. Or tap Use my location to see what's around you.",
    vignette: <SearchVignette />,
  },
  {
    title: "Compare the real cost",
    body: "Carparks line up by the estimated price for your stay, with weekend and evening rates counted in.",
    vignette: <CompareVignette />,
  },
  {
    title: "Drive straight in",
    body: "One tap opens directions in your map app, with the walk from carpark to door already worked out.",
    vignette: <DriveVignette />,
  },
];

/**
 * How the app works in three cards, each with a small piece of the app's UI (search, price comparison bars from real Orchard rates, map app handoff). Order shows by position, never numbers. Cards and price bars reveal as they scroll in.
 */
export function HomeHowItWorks({
  title = "From search to parked, without the guesswork.",
  steps = DEFAULT_STEPS,
}: {
  title?: string;
  steps?: Step[];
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
    <section ref={ref} className="how bg-ploy-background-secondary py-24 lg:py-32">
      <Container>
        <div data-group className="max-w-3xl">
          <Heading size="lg" data-m="split">
            {title}
          </Heading>
        </div>
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {steps.map((step) => (
            <article
              key={step.title}
              data-group
              className="how__step flex flex-col rounded-card bg-ploy-neutral-primary-s0 p-6 shadow-[0_1px_0_var(--ploy-shadow-color)] lg:p-8"
            >
              <div data-m="rise" className="rounded-[1.25rem] bg-ploy-neutral-primary-s2 p-4">
                {step.vignette}
              </div>
              <Heading as="h3" size="sm" className="mt-7" data-m="fade">
                {step.title}
              </Heading>
              <Text size="md" className="mt-3" data-m="fade">
                {step.body}
              </Text>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
