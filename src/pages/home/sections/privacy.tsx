import * as React from "react";
import { useGSAP } from "@gsap/react";
import { initMotion, revealGroups } from "@/lib/motion";
import { Heading, Text, Container } from "@/components/ui/typography";
import { LINKS } from "@/lib/links";

type Promise = { title: string; body: string };

/** Each line comes from the app listings and the wheretopark.sg privacy policy. */
const DEFAULT_PROMISES: Promise[] = [
  {
    title: "Use it without signing up",
    body: "Search, compare and get directions with no account. Sign in only if you want your saves on every device.",
  },
  {
    title: "Your location stays yours",
    body: "It's used to find carparks near you and isn't stored.",
  },
  {
    title: "No ads, no selling data",
    body: "Nothing is sold, and you aren't tracked across other apps and sites.",
  },
  {
    title: "Leave any time",
    body: "Delete your account from inside the app whenever you like.",
  },
];

/**
 * Privacy promises on the deep ink surface: a large heading, four promises in a two-by-two layout with mint rules, and a link to the full privacy policy. Copy is taken from the app listings and privacy policy.
 */
export function HomePrivacy({
  title = "No ads. No account needed.",
  promises = DEFAULT_PROMISES,
}: {
  title?: string;
  promises?: Promise[];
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
    <section ref={ref} className="privacy bg-ploy-background-inverse py-24 lg:py-32">
      <Container className="grid gap-14 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
        <div data-group>
          <Heading size="xl" tone="inverse" data-m="split">
            {title}
          </Heading>
          <Text tone="inverse-muted" size="md" className="mt-6" data-m="fade">
            Read the full{" "}
            <a
              href={LINKS.privacy}
              target="_blank"
              rel="noopener"
              className="font-semibold text-ploy-accent-primary underline underline-offset-4 hover:text-ploy-text-inverse"
            >
              privacy policy
            </a>
            .
          </Text>
        </div>
        <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2">
          {promises.map((p) => (
            <div key={p.title} data-group className="privacy__item">
              <div data-m="scale" className="h-1 w-12 origin-left rounded-full bg-ploy-accent-primary" />
              <Heading as="h3" size="sm" tone="inverse" className="mt-6" data-m="fade">
                {p.title}
              </Heading>
              <Text tone="inverse-muted" className="mt-3" data-m="fade">
                {p.body}
              </Text>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
