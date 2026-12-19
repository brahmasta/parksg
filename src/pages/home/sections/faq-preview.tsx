import * as React from "react";
import { useGSAP } from "@gsap/react";
import { initMotion, revealGroups } from "@/lib/motion";
import { Heading, Text, Container } from "@/components/ui/typography";
import { ButtonLink } from "@/components/ui/button";
import { LINKS } from "@/lib/links";
import { FAQ_ITEMS, type FaqItem } from "@/lib/faq";

const DEFAULT_PREVIEW = [
  "Is wheretopark.sg free?",
  "How is the price for my stay worked out?",
  "Which carparks show live free lots?",
  "Is wheretopark.sg run by LTA, URA or HDB?",
]
  .map((q) => FAQ_ITEMS.find((item) => item.q === q))
  .filter((item): item is FaqItem => Boolean(item));

/**
 * Four common questions answered in the open (no accordion) in two columns, with a link to the full FAQ page. Items come from the shared FAQ list in src/lib/faq.ts.
 */
export function HomeFaqPreview({
  title = "Quick answers",
  items = DEFAULT_PREVIEW,
}: {
  title?: string;
  items?: FaqItem[];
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
    <section ref={ref} className="faq-preview bg-ploy-background-secondary py-24 lg:py-32">
      <Container className="grid gap-12 lg:grid-cols-[1fr_2fr] lg:gap-20">
        <div data-group>
          <Heading size="lg" data-m="split">
            {title}
          </Heading>
          <div className="mt-8" data-m="fade">
            <ButtonLink href={LINKS.faq} variant="secondary">
              Read all questions
            </ButtonLink>
          </div>
        </div>
        <dl className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
          {items.map((item) => (
            <div key={item.q} data-group>
              <dt data-m="fade">
                <Heading as="h3" size="sm">
                  {item.q}
                </Heading>
              </dt>
              <dd data-m="fade">
                <Text className="mt-3">{item.a}</Text>
              </dd>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
