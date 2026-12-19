import * as React from "react";
import { useGSAP } from "@gsap/react";
import { gsap, initMotion, revealGroups, MEDIA } from "@/lib/motion";
import { Heading, Text, Container } from "@/components/ui/typography";
import { MEDIA_URLS } from "@/lib/links";

/**
 * EV charging band: a wide photo of an electric car charging in a carpark that opens from an inset frame to full width as it scrolls in (desktop), with the heading and line set over its lower-left corner.
 */
export function HomeEvCharging({
  title = "Charge where it's cheapest to park.",
  body = "Turn on the EV charging filter and you'll see carparks with chargers, sorted by what your stay will cost.",
}: {
  title?: string;
  body?: string;
}) {
  const ref = React.useRef<HTMLElement>(null);
  useGSAP(
    () => {
      initMotion();
      revealGroups(ref.current!);
      const mm = gsap.matchMedia();
      mm.add(MEDIA.desktop, () => {
        gsap.fromTo(
          "[data-ev-frame]",
          { clipPath: "inset(4% 3% 4% 3% round 1.5rem)" },
          {
            clipPath: "inset(0% 0% 0% 0% round 1.5rem)",
            ease: "none",
            scrollTrigger: { trigger: ref.current, start: "top 85%", end: "center 55%", scrub: true },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className="ev bg-ploy-background-primary pb-24 lg:pb-32">
      <Container width="wide">
        <div
          data-ev-frame
          className="relative isolate flex min-h-[560px] items-end overflow-hidden rounded-card bg-ploy-background-inverse lg:min-h-[680px]"
        >
          <img
            src={MEDIA_URLS.evCharging}
            alt="An electric car plugged into a wall charger in a carpark"
            width={2048}
            height={1536}
            loading="lazy"
            className="absolute inset-0 -z-10 h-full w-full object-cover"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ploy-neutral-inverse-950/90 via-ploy-neutral-inverse-950/30 to-transparent" />
          <div data-group className="max-w-2xl p-7 sm:p-12 lg:p-20">
            <Heading size="xl" tone="inverse" data-m="split">
              {title}
            </Heading>
            <Text size="lg" tone="inverse-muted" className="mt-5 max-w-lg" data-m="fade">
              {body}
            </Text>
          </div>
        </div>
      </Container>
    </section>
  );
}
