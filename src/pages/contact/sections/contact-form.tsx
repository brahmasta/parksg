import * as React from "react";
import { useGSAP } from "@gsap/react";
import { Mail, Smartphone } from "lucide-react";
import { initMotion, revealGroups } from "@/lib/motion";
import { Heading, Text, Container } from "@/components/ui/typography";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { submitAppFeedback, type AppFeedbackCategory } from "@/lib/api/feedback";
import type { User } from "@/lib/types";
import { LINKS } from "@/lib/links";

/** Each topic, and the app-feedback category it is filed under. */
const TOPICS: { label: string; category: AppFeedbackCategory }[] = [
  { label: "A wrong rate or a missing carpark", category: "problem" },
  { label: "A problem with the app", category: "problem" },
  { label: "An idea or feedback", category: "idea" },
  { label: "Something else", category: "other" },
];
/** The feedback store keeps messages to this length. */
const MAX_MESSAGE = 2000;

type Status = "idle" | "sending" | "sent" | "error";

/** Contact page body: a form (name, email, topic, message) stored with the app's own feedback (the name and topic lead the message), beside the contact email and a note that wrong rates can be reported in the app. Shows sending, success and error states inline. */
export function ContactForm({ user }: { user: User | null }) {
  const ref = React.useRef<HTMLElement>(null);
  const [status, setStatus] = React.useState<Status>("idle");

  useGSAP(
    () => {
      initMotion();
      revealGroups(ref.current!);
    },
    { scope: ref },
  );

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const topic = TOPICS.find((t) => t.label === text("topic")) ?? TOPICS[TOPICS.length - 1];
    setStatus("sending");
    const outcome = await submitAppFeedback({
      category: topic.category,
      message: `From ${text("name")}\nAbout: ${topic.label}\n\n${text("message")}`.slice(0, MAX_MESSAGE),
      email: text("email"),
      userId: user?.id ?? null,
    });
    if (outcome === "ok") {
      form.reset();
      setStatus("sent");
    } else {
      setStatus("error");
    }
  }

  return (
    <section ref={ref} className="contact-form bg-ploy-background-primary pb-24 lg:pb-32">
      <Container className="grid gap-10 lg:grid-cols-12 lg:gap-16">
        <div data-group className="contact-form__panel min-w-0 rounded-card bg-ploy-background-secondary p-6 sm:p-10 lg:col-span-7 lg:p-12">
          {status === "sent" ? (
            <div role="status" className="flex min-h-96 flex-col justify-center">
              <Heading size="lg">Thanks, it's on its way.</Heading>
              <Text className="mt-4">If you asked a question, the reply will go to the email you gave.</Text>
              <Button variant="secondary" className="mt-8 self-start" onClick={() => setStatus("idle")}>
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="grid gap-6 sm:grid-cols-2" data-m="fade">
              <Field label="Name" htmlFor="contact-name">
                <Input id="contact-name" name="name" autoComplete="name" required />
              </Field>
              <Field label="Email" htmlFor="contact-email">
                <Input id="contact-email" name="email" type="email" autoComplete="email" required />
              </Field>
              <Field label="What's it about?" htmlFor="contact-topic" className="sm:col-span-2">
                <Select id="contact-topic" name="topic" defaultValue={TOPICS[0].label}>
                  {TOPICS.map((topic) => (
                    <option key={topic.label}>{topic.label}</option>
                  ))}
                </Select>
              </Field>
              <Field
                label="Message"
                htmlFor="contact-message"
                hint="Add the carpark name if it's about one"
                className="sm:col-span-2"
              >
                <Textarea id="contact-message" name="message" maxLength={1800} required />
              </Field>
              <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
                <Button type="submit" size="lg" disabled={status === "sending"}>
                  {status === "sending" ? "Sending..." : "Send message"}
                </Button>
                {status === "error" && (
                  <Text size="sm" role="alert">
                    That didn't send. Try again, or email {LINKS.email}.
                  </Text>
                )}
              </div>
            </form>
          )}
        </div>

        <div className="contact-form__aside min-w-0 space-y-6 lg:col-span-5">
          <a
            data-group
            href={`mailto:${LINKS.email}`}
            className="group block rounded-card bg-ploy-background-inverse p-8 text-ploy-text-inverse transition-colors hover:bg-ploy-neutral-inverse-s3 focus-visible:bg-ploy-neutral-inverse-s3 focus-visible:outline-none sm:p-10"
          >
            <span data-m="fade" className="flex size-12 items-center justify-center rounded-[0.9rem] bg-ploy-accent-primary text-ploy-text-on-accent-primary">
              <Mail className="size-6" aria-hidden="true" />
            </span>
            <p data-m="fade" className="mt-6 text-ploy-text-inverse/80">Prefer email?</p>
            <p data-m="fade" className="mt-1 font-heading text-2xl font-semibold tracking-tight [overflow-wrap:anywhere] underline-offset-4 group-hover:underline group-focus-visible:underline sm:text-3xl">
              {LINKS.email}
            </p>
          </a>
          <div data-group className="rounded-card bg-ploy-accent-primary-100 p-8 sm:p-10">
            <span data-m="fade" className="flex size-12 items-center justify-center rounded-[0.9rem] bg-ploy-neutral-primary-s0 text-ploy-accent-secondary-700">
              <Smartphone className="size-6" aria-hidden="true" />
            </span>
            <Heading size="sm" className="mt-6" data-m="fade">
              Wrong rate on a carpark?
            </Heading>
            <Text className="mt-3" data-m="fade">
              You can report it straight from the carpark's page in the app, or add a missing carpark there too.
            </Text>
          </div>
        </div>
      </Container>
    </section>
  );
}
