import * as React from "react";
import { useGSAP } from "@gsap/react";
import { Check, Copy } from "lucide-react";
import { initMotion, revealGroups } from "@/lib/motion";
import { Heading, Text, Container } from "@/components/ui/typography";
import { Button, ButtonLink } from "@/components/ui/button";
import { AssistantChatVignette } from "@/components/sections/feature-vignettes";
import { LINKS } from "@/lib/links";

const CLAUDE_CODE_COMMAND = `claude mcp add --transport http wheretopark ${LINKS.mcpUrl}`;

const DEFAULT_QUESTIONS = [
  "Where can I park near ION Orchard for 3 hours?",
  "What is the cheapest parking near postcode 238801 tomorrow at 7pm?",
  "Which carparks near Tampines Mall have free lots right now?",
  "Is there EV charging near Marina Bay Sands?",
];

const DEFAULT_ANSWERS = [
  "Carparks within about 600 m of the place you name",
  "The estimated price for your stay, for the time you arrive",
  "Live free lots, where the carpark publishes them",
  "Walking time to where you're going",
  "Height limit, EV chargers, motorcycle and heavy-vehicle lots",
  "A link that opens the carpark on wheretopark.sg",
];

/** A line of text to copy, with a Copy button that says "Copied" (also to screen readers) once it has. */
function CopyLine({ value, label }: { value: string; label: string }) {
  const [state, setState] = React.useState<"idle" | "copied" | "failed">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
    window.setTimeout(() => setState("idle"), 2500);
  };
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <code className="min-w-0 flex-1 rounded-[0.9rem] bg-ploy-neutral-inverse-s3 px-4 py-3.5 font-mono text-sm [overflow-wrap:anywhere] text-ploy-text-inverse sm:text-base">
        {value}
      </code>
      <Button type="button" variant="primary" size="lg" onClick={copy} aria-label={`Copy ${label}`}>
        {state === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        <span aria-live="polite">
          {state === "copied" ? "Copied" : state === "failed" ? "Select and copy it" : "Copy"}
        </span>
      </Button>
    </div>
  );
}

/**
 * Body of /assistants: the MCP address with a copy button, how to add it to an assistant, questions to try (with a chat example that shows no numbers), what the answers contain, and the tools for developers. Each block reveals as it scrolls in.
 */
export function AssistantGuide({
  questions = DEFAULT_QUESTIONS,
  answers = DEFAULT_ANSWERS,
}: {
  questions?: string[];
  answers?: string[];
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
    <section ref={ref} className="assistant-guide bg-ploy-background-primary pb-24 lg:pb-32">
      <Container className="space-y-6">
        <div data-group className="assistant-guide__address rounded-card bg-ploy-background-inverse p-6 sm:p-10 lg:p-14">
          <Heading size="lg" tone="inverse" data-m="split">
            The address to give your assistant
          </Heading>
          <Text tone="inverse-muted" className="mt-4 max-w-2xl" data-m="fade">
            It's free, and there's no account or key. Paste it wherever your assistant asks for an MCP server or a
            custom connector.
          </Text>
          <div className="mt-8 max-w-3xl" data-m="fade">
            <CopyLine value={LINKS.mcpUrl} label="the MCP address" />
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <article data-group className="assistant-guide__add rounded-card bg-ploy-background-secondary p-6 sm:p-10">
            <Heading size="md" data-m="split">
              Add it to your assistant
            </Heading>
            <div className="mt-6 space-y-5" data-m="fade">
              <div>
                <p className="font-heading text-lg font-semibold text-ploy-text-primary">Claude</p>
                <Text className="mt-1">
                  Open Settings, then Connectors, and add a custom connector with the address above.
                </Text>
              </div>
              <div>
                <p className="font-heading text-lg font-semibold text-ploy-text-primary">Claude Code</p>
                <Text className="mt-1">Run this in your terminal:</Text>
                <code className="mt-3 block rounded-[0.9rem] bg-ploy-neutral-primary-s0 px-4 py-3 font-mono text-sm [overflow-wrap:anywhere] text-ploy-text-primary">
                  {CLAUDE_CODE_COMMAND}
                </code>
              </div>
              <div>
                <p className="font-heading text-lg font-semibold text-ploy-text-primary">Other assistants</p>
                <Text className="mt-1">
                  Any assistant or agent that supports MCP over HTTP can use the same address. Look for "MCP server" or
                  "custom connector" in its settings.
                </Text>
              </div>
            </div>
          </article>

          <article data-group className="assistant-guide__ask rounded-card bg-ploy-background-secondary p-6 sm:p-10">
            <Heading size="md" data-m="split">
              Then just ask
            </Heading>
            <ul className="mt-6 space-y-3" data-m="fade">
              {questions.map((q) => (
                <li
                  key={q}
                  className="rounded-[1rem] border border-ploy-border-primary bg-ploy-neutral-primary-s0 px-4 py-3 text-sm font-semibold text-ploy-text-primary sm:text-base"
                >
                  {q}
                </li>
              ))}
            </ul>
            <div className="mt-6" data-m="rise">
              <AssistantChatVignette />
            </div>
          </article>
        </div>

        <article
          data-group
          className="assistant-guide__answers grid gap-10 rounded-card bg-ploy-background-secondary p-6 sm:p-10 lg:grid-cols-12 lg:p-14"
        >
          <div className="lg:col-span-5">
            <Heading size="md" data-m="split">
              What your assistant gets back
            </Heading>
            <Text className="mt-4" data-m="fade">
              The same carparks, prices and lot counts as the site and the apps. Singapore only.
            </Text>
            <Text className="mt-4" tone="default" data-m="fade">
              Prices are estimates. Check the signs at the carpark.
            </Text>
          </div>
          <ul className="space-y-3 lg:col-span-7" data-m="fade">
            {answers.map((a) => (
              <li key={a} className="flex items-start gap-3 text-base text-ploy-text-primary sm:text-lg">
                <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full bg-ploy-accent-primary text-ploy-text-on-accent-primary">
                  <Check className="size-4" aria-hidden="true" />
                </span>
                {a}
              </li>
            ))}
          </ul>
        </article>

        <article data-group className="assistant-guide__dev rounded-card bg-ploy-background-secondary p-6 sm:p-10 lg:p-14">
          <Heading size="md" data-m="split">
            For developers
          </Heading>
          <div className="mt-6 max-w-3xl space-y-4" data-m="fade">
            <Text>
              The server speaks MCP over Streamable HTTP at <code className="font-mono text-ploy-text-primary">/mcp</code>{" "}
              and has two tools. <code className="font-mono text-ploy-text-primary">find_parking</code> takes a place
              name, address, postcode or coordinates, with the hours you'll stay and an optional start time.{" "}
              <code className="font-mono text-ploy-text-primary">get_carpark</code> returns one carpark by its id.
            </Text>
            <Text>
              It only reads public parking data. Each caller can make 60 requests a minute. If you're building something
              that needs more, get in touch.
            </Text>
          </div>
          <div className="mt-8" data-m="fade">
            <ButtonLink href={LINKS.contact} variant="ink" size="lg">
              Contact us
            </ButtonLink>
          </div>
        </article>
      </Container>
    </section>
  );
}
