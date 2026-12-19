import * as React from "react";
import { useGSAP } from "@gsap/react";
import { gsap, initMotion, revealGroups, MEDIA } from "@/lib/motion";
import { Heading, Text, Container } from "@/components/ui/typography";
import { MEDIA_URLS } from "@/lib/links";

/**
 * The problem beat: a big statement about circling a full carpark beside a tall photo of a car climbing a mall ramp. The photo drifts slowly against the scroll on desktop.
 */
export function HomeTheLoop({
  title = "The third lap around a full carpark.",
  body = [
    "You find out the price at the exit gantry, and that the lots are gone only after you've joined the queue. Meanwhile the carpark one street over had space all along, for less.",
    "wheretopark.sg puts the price and the free lots in front of you before you start the engine.",
  ],
}: {
  title?: string;
  body?: string[];
}) {
  const ref = React.useRef<HTMLElement>(null);

  useGSAP(
    () => {
      initMotion();
      revealGroups(ref.current!);
      const mm = gsap.matchMedia();
      mm.add(MEDIA.desktop, () => {
        gsap.fromTo(
          "[data-parallax]",
          { yPercent: -8 },
          {
            yPercent: 8,
            ease: "none",
            scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className="loop bg-ploy-background-primary pt-24 pb-24 lg:pt-32 lg:pb-32">
      <Container className="grid items-center gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
        <div data-group className="loop__copy">
          <Heading size="xl" data-m="split">
            {title}
          </Heading>
          <div className="mt-8 max-w-lg space-y-5">
            {body.map((p) => (
              <Text key={p} size="lg" data-m="fade">
                {p}
              </Text>
            ))}
          </div>
        </div>
        <div data-group className="loop__media">
          <div data-m="frame" className="relative aspect-[4/5] overflow-hidden rounded-card">
            <img
              data-parallax
              src={MEDIA_URLS.circlingRamp}
              alt="A car climbing the ramp of a full basement carpark"
              width={1637}
              height={2048}
              loading="lazy"
              className="absolute inset-[-10%_0] h-[120%] w-full object-cover"
            />
          </div>
        </div>
      </Container>
    </section>
  );
}
