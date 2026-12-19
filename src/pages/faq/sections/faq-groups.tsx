import * as React from "react";
import { useGSAP } from "@gsap/react";
import { Plus } from "lucide-react";
import { initMotion, revealGroups } from "@/lib/motion";
import { Heading, Text, Container } from "@/components/ui/typography";
import { ButtonLink } from "@/components/ui/button";
import { FAQ_ITEMS, type FaqItem } from "@/lib/faq";
import { LINKS } from "@/lib/links";

const GROUPS: FaqItem["group"][] = ["Basics", "Prices and lots", "Using the app", "Privacy"];

/** Full FAQ: every FAQ_ITEMS question in its group (Basics, Prices and lots, Using the app, Privacy), each as an accessible native details/summary row whose plus turns on open. Ends with a card pointing to /contact. */
export function FaqGroups({ items = FAQ_ITEMS }: { items?: FaqItem[] }) {
  const ref = React.useRef<HTMLElement>(null);
  useGSAP(
    () => {
      initMotion();
      revealGroups(ref.current!);
    },
    { scope: ref },
  );

  return (
    <section ref={ref} className="faq-groups bg-ploy-background-primary pb-24 lg:pb-32">
      <Container className="space-y-16 lg:space-y-20">
        {GROUPS.map((group) => {
          const groupItems = items.filter((item) => item.group === group);
          if (groupItems.length === 0) return null;
          return (
            <div key={group} data-group className="faq-groups__group grid gap-8 lg:grid-cols-12">
              <Heading size="md" data-m="split" className="lg:col-span-4">
                {group}
              </Heading>
              <div data-m="fade" className="divide-y divide-ploy-border-primary border-y border-ploy-border-primary lg:col-span-8">
                {groupItems.map((item) => (
                  <details key={item.q} className="faq-groups__item group">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-left [&::-webkit-details-marker]:hidden">
                      <span className="font-heading text-xl font-semibold tracking-tight text-ploy-text-primary transition-colors group-hover:text-ploy-accent-secondary-700 sm:text-2xl">
                        {item.q}
                      </span>
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ploy-neutral-primary-s3 text-ploy-text-primary transition-[transform,background-color] duration-300 group-open:rotate-45 group-open:bg-ploy-accent-primary">
                        <Plus className="size-5" aria-hidden="true" />
                      </span>
                    </summary>
                    <Text size="md" className="max-w-2xl pb-7">
                      {item.a}
                    </Text>
                  </details>
                ))}
              </div>
            </div>
          );
        })}

        <div
          data-group
          className="faq-groups__more flex flex-col items-start gap-6 rounded-card bg-ploy-background-inverse p-8 sm:flex-row sm:items-center sm:justify-between sm:p-12"
        >
          <div data-m="fade">
            <Heading size="md" tone="inverse">
              Didn't find your answer?
            </Heading>
            <Text tone="inverse-muted" className="mt-3">
              Send us a note and we'll take a look.
            </Text>
          </div>
          <ButtonLink href={LINKS.contact} variant="primary" size="lg" data-m="fade">
            Contact us
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
