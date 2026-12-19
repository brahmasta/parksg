import { Newspaper } from "lucide-react";
import type { User } from "@/lib/types";
import { SiteNav } from "@/components/sections/site-nav";
import { SiteFooter } from "@/components/sections/site-footer";
import { PageHeader } from "@/components/sections/page-header";
import { CoverageSections } from "@/components/CoverageSections";
import { ButtonLink } from "@/components/ui/button";
import { Container, Heading, Text } from "@/components/ui/typography";
import {
  FOUNDER_INITIALS,
  FOUNDER_LINKEDIN_URL,
  FOUNDER_NAME,
  FOUNDER_NOTE,
  FOUNDER_NOTE_TITLE,
  FOUNDER_ROLE,
  FOUNDER_SIGNOFF,
  FOUNDER_THREADS_URL,
  FOUNDER_X_URL,
  LAUNCH_THREAD_URL,
  PRESS,
  THREADS_COMMENTS,
} from "@/lib/aboutCopy";

const textLink =
  "inline-flex min-h-10 items-center font-semibold underline-offset-4 hover:underline focus-visible:underline";

/** About page on the web: the founder's note beside his profile and links, press coverage, replies from the launch thread on Threads, then the data sources and licence. */
export function AboutPage({ user, onAddCarpark }: { user: User | null; onAddCarpark: () => void }) {
  return (
    <div className="about-page min-h-screen bg-ploy-background-primary">
      <SiteNav current="/about" user={user} onAddCarpark={onAddCarpark} />
      <main>
        <PageHeader title={FOUNDER_NOTE_TITLE} />

        <section className="about-page__story pb-20 lg:pb-28">
          <Container className="grid gap-10 lg:grid-cols-12 lg:gap-16">
            <div className="min-w-0 space-y-5 lg:col-span-7">
              {FOUNDER_NOTE.map((para, i) => (
                <Text key={para} size={i === 0 ? "lg" : "md"} tone={i === 0 ? "default" : "muted"}>
                  {para}
                </Text>
              ))}
              <p className="font-heading pt-2 text-2xl font-semibold tracking-tight text-ploy-text-primary">
                {FOUNDER_SIGNOFF}
              </p>
            </div>

            <aside className="min-w-0 lg:col-span-5">
              <div className="rounded-card bg-ploy-background-inverse p-8 text-ploy-text-inverse sm:p-10 lg:sticky lg:top-28">
                <span
                  aria-hidden="true"
                  className="font-heading flex size-16 items-center justify-center rounded-full bg-ploy-accent-primary text-xl font-semibold tracking-tight text-ploy-text-on-accent-primary"
                >
                  {FOUNDER_INITIALS}
                </span>
                <Heading size="md" tone="inverse" className="mt-6">
                  {FOUNDER_NAME}
                </Heading>
                <p className="mt-2 text-ploy-text-inverse/80">{FOUNDER_ROLE}</p>
                <ButtonLink
                  href={FOUNDER_LINKEDIN_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="primary"
                  className="mt-8 w-full"
                  data-track="founder_linkedin_link"
                >
                  Connect on LinkedIn
                </ButtonLink>
                <div className="mt-4 flex flex-wrap gap-x-6 text-ploy-text-inverse">
                  <a href={FOUNDER_THREADS_URL} target="_blank" rel="noopener noreferrer" data-track="founder_threads_link" className={textLink}>
                    Threads
                  </a>
                  <a href={FOUNDER_X_URL} target="_blank" rel="noopener noreferrer" data-track="founder_x_link" className={textLink}>
                    X (@brahmasta)
                  </a>
                </div>
              </div>
            </aside>
          </Container>
        </section>

        <section className="about-page__said bg-ploy-background-secondary py-20 lg:py-28">
          <Container>
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
              <Heading className="max-w-3xl">What people said on Threads</Heading>
              <a
                href={LAUNCH_THREAD_URL}
                target="_blank"
                rel="noopener noreferrer"
                data-track="about_launch_thread"
                className={`${textLink} text-ploy-accent-secondary-700`}
              >
                Read the whole thread
              </a>
            </div>
            <ul className="mt-10 grid gap-6 md:grid-cols-3">
              {THREADS_COMMENTS.map((c) => (
                <li key={c.handle} className="flex min-w-0">
                  <figure className="flex w-full flex-col rounded-card bg-ploy-neutral-primary-s0 p-8">
                    <blockquote className="font-heading text-2xl font-semibold tracking-tight text-ploy-text-primary [overflow-wrap:anywhere]">
                      {c.quote}
                    </blockquote>
                    {c.after && <Text size="sm" tone="muted" className="mt-4">{c.after}</Text>}
                    <figcaption className="mt-auto pt-6">
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${textLink} text-ploy-text-secondary [overflow-wrap:anywhere]`}
                      >
                        @{c.handle} on Threads
                      </a>
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>

            <Heading size="md" className="mt-16">
              In the news
            </Heading>
            <ul className="mt-6 grid gap-6">
              {PRESS.map((p) => (
                <li key={p.url}>
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-track="about_press_link"
                    className="group flex flex-col gap-5 rounded-card bg-ploy-background-inverse p-8 text-ploy-text-inverse transition-colors hover:bg-ploy-neutral-inverse-s3 focus-visible:bg-ploy-neutral-inverse-s3 sm:flex-row sm:items-center sm:gap-8 sm:p-10"
                  >
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-[0.9rem] bg-ploy-accent-primary text-ploy-text-on-accent-primary">
                      <Newspaper className="size-6" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-ploy-text-inverse/80">
                        {p.outlet}, {p.date}
                      </span>
                      <span
                        lang={p.lang}
                        className="font-heading mt-1 block text-2xl font-semibold tracking-tight underline-offset-4 group-hover:underline group-focus-visible:underline sm:text-3xl"
                      >
                        {p.headline}
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Container>
        </section>

        <section className="about-page__data py-20 lg:py-28">
          <Container>
            <div className="app-page__body max-w-3xl">
              <CoverageSections />
              <Text size="sm" tone="muted" className="mt-10">
                Carpark &amp; availability data © Singapore Land Transport Authority, HDB and URA, under the Singapore
                Open Data Licence. Rates are estimates. Check the signs at the carpark.
              </Text>
            </div>
          </Container>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
