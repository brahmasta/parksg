import * as React from "react";
import { useGSAP } from "@gsap/react";
import { gsap, initMotion, revealGroups, MEDIA } from "@/lib/motion";
import { Heading, Text, Container } from "@/components/ui/typography";
import { StoreButtons } from "@/components/ui/store-buttons";
import { MEDIA_URLS } from "@/lib/links";

/**
 * Closing download section (anchor #download, the target of every "Get the app" button). Full-bleed dusk photo of someone walking from a carpark to a shopping street, slow scroll drift on desktop, heading, one line and the store buttons plus web link. Shared by every page.
 */
export function DownloadCta({
  title = "Leave home knowing where you'll park.",
  body = "Free on iPhone and Android. Or use it right now in your browser.",
  image = MEDIA_URLS.arrivalWalk,
}: {
  title?: string;
  body?: string;
  image?: string;
}) {
  const ref = React.useRef<HTMLElement>(null);
  useGSAP(
    () => {
      initMotion();
      revealGroups(ref.current!);
      const mm = gsap.matchMedia();
      mm.add(MEDIA.desktop, () => {
        gsap.fromTo(
          "[data-drift]",
          { yPercent: -6 },
          {
            yPercent: 6,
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
    <section
      ref={ref}
      id="download"
      className="download on-photo relative isolate scroll-mt-16 overflow-hidden bg-ploy-background-inverse"
    >
      <img
        data-drift
        src={image}
        alt="Someone walking from a carpark towards a tree-lined shopping street at dusk"
        width={2048}
        height={1152}
        loading="lazy"
        className="absolute inset-x-0 -top-[8%] -z-10 h-[116%] w-full object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ploy-neutral-inverse-950/90 via-ploy-neutral-inverse-950/65 to-ploy-neutral-inverse-950/20" />
      <Container className="py-28 lg:py-40">
        <div data-group className="max-w-2xl">
          <Heading size="xl" tone="inverse" data-m="split">
            {title}
          </Heading>
          <Text size="lg" tone="inverse-muted" className="mt-5" data-m="fade">
            {body}
          </Text>
          <div className="mt-9" data-m="fade">
            <StoreButtons tone="inverse" />
          </div>
        </div>
      </Container>
    </section>
  );
}
