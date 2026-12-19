import * as React from "react";
import { Heading, Text, Container } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

/**
 * Inner-page opening on the light page colour, below the fixed nav: large heading, one intro line and optional actions (children), with a soft mint wash in the top corner. Entrance is CSS so it shows from the first frame.
 */
export function PageHeader({
  title,
  intro,
  children,
  className,
}: {
  title: string;
  intro?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "page-header relative isolate overflow-x-clip bg-ploy-background-primary pt-[calc(9rem+var(--safe-top))] pb-16 sm:pt-[calc(11rem+var(--safe-top))] lg:pb-20",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="absolute -top-32 -right-32 -z-10 size-72 sm:-top-40 sm:-right-40 sm:size-[36rem] rounded-full bg-ploy-accent-primary-100"
      />
      <Container>
        <Heading as="h1" size="display" className="page-header__title wtp-rise max-w-5xl">
          {title}
        </Heading>
        {intro && (
          <Text size="lg" className="page-header__intro wtp-rise mt-6 max-w-2xl" style={{ animationDelay: "0.12s" }}>
            {intro}
          </Text>
        )}
        {children && (
          <div className="page-header__actions wtp-rise mt-9" style={{ animationDelay: "0.24s" }}>
            {children}
          </div>
        )}
      </Container>
    </section>
  );
}
