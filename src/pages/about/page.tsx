import type { ComponentType, SVGProps } from "react";
import { Newspaper } from "lucide-react";
import type { User } from "@/lib/types";
import { SiteNav } from "@/components/sections/site-nav";
import { SiteFooter } from "@/components/sections/site-footer";
import { PageHeader } from "@/components/sections/page-header";
import { Container, Heading, Text } from "@/components/ui/typography";
import {
  FOUNDER_ABOUT,
  FOUNDER_LINKEDIN_URL,
  FOUNDER_NAME,
  FOUNDER_NOTE,
  FOUNDER_NOTE_TITLE,
  FOUNDER_PHOTO,
  FOUNDER_SIGNOFF,
  FOUNDER_THREADS_URL,
  FOUNDER_X_URL,
  MANFAAT_LABS_URL,
  PEOPLE_SAID,
  PRESS,
} from "@/lib/aboutCopy";
import { LinkedInIcon, ManfaatLabsIcon, ThreadsIcon, XIcon } from "./sections/brand-icons";
import { Coverage } from "./sections/coverage";

const FOUNDER_LINKS: { label: string; href: string; track: string; Icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { label: "LinkedIn", href: FOUNDER_LINKEDIN_URL, track: "founder_linkedin_link", Icon: LinkedInIcon },
  { label: "Threads", href: FOUNDER_THREADS_URL, track: "founder_threads_link", Icon: ThreadsIcon },
  { label: "X", href: FOUNDER_X_URL, track: "founder_x_link", Icon: XIcon },
  { label: "Manfaat Labs", href: MANFAAT_LABS_URL, track: "founder_manfaat_link", Icon: ManfaatLabsIcon },
];

const textLink =
  "inline-flex min-h-10 items-center font-semibold underline-offset-4 hover:underline focus-visible:underline";

/** About page on the web: the story behind the site, an About me band with the founder's photo and links, what people said, press coverage, then the data sources and licence. */
export function AboutPage({ user, onAddCarpark }: { user: User | null; onAddCarpark: () => void }) {
  return (
    <div className="about-page min-h-screen bg-ploy-background-primary">
      <SiteNav current="/about" user={user} onAddCarpark={onAddCarpark} />
      <main>
        <PageHeader title="About wheretopark.sg" />

        <section className="about-page__story pb-20 lg:pb-28">
          <Container>
            <div className="max-w-3xl space-y-5">
              <Heading>{FOUNDER_NOTE_TITLE}</Heading>
              {FOUNDER_NOTE.map((para, i) => (
                <Text key={para} size={i === 0 ? "lg" : "md"} tone={i === 0 ? "default" : "muted"}>
                  {para}
                </Text>
              ))}
              <p className="font-heading pt-2 text-2xl font-semibold tracking-tight text-ploy-text-primary">
                {FOUNDER_SIGNOFF}
              </p>
            </div>
          </Container>
        </section>

        <section className="about-page__me bg-ploy-background-inverse py-20 text-ploy-text-inverse lg:py-28">
          <Container className="grid gap-10 lg:grid-cols-12 lg:gap-16">
            <div className="min-w-0 lg:col-span-6">
              <Heading tone="inverse">About me</Heading>
              <div className="mt-8 flex items-center gap-4">
                <img
                  src={FOUNDER_PHOTO}
                  alt=""
                  width={64}
                  height={64}
                  className="size-16 shrink-0 rounded-full object-cover"
                />
                <p className="font-heading text-2xl font-semibold tracking-tight">{FOUNDER_NAME}</p>
              </div>
              <p className="mt-6 max-w-xl text-lg text-ploy-text-inverse/80">{FOUNDER_ABOUT}</p>
            </div>
            <ul className="grid min-w-0 gap-4 self-center sm:grid-cols-2 lg:col-span-6">
              {FOUNDER_LINKS.map(({ label, href, track, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-track={track}
                    className="flex min-h-16 items-center gap-4 rounded-button border border-ploy-border-inverse px-5 font-heading text-lg font-semibold tracking-tight transition-colors hover:border-ploy-accent-primary hover:text-ploy-accent-primary focus-visible:border-ploy-accent-primary focus-visible:text-ploy-accent-primary"
                  >
                    <Icon className="size-6 shrink-0" />
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </Container>
        </section>

        <section className="about-page__said bg-ploy-background-secondary py-20 lg:py-28">
          <Container>
            <Heading>What people said</Heading>
            <ul className="mt-10 gap-6 md:columns-2 lg:columns-3">
              {PEOPLE_SAID.map((c) => (
                <li key={c.name} className="mb-6 break-inside-avoid">
                  <figure className="rounded-card bg-ploy-neutral-primary-s0 p-8">
                    <blockquote className="font-heading text-2xl font-semibold tracking-tight text-ploy-text-primary [overflow-wrap:anywhere]">
                      {c.quote}
                    </blockquote>
                    {c.after && (
                      <Text size="sm" className="mt-4">
                        {c.after}
                      </Text>
                    )}
                    <figcaption className="mt-4">
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${textLink} text-ploy-text-secondary [overflow-wrap:anywhere]`}
                      >
                        {c.name}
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

        <Coverage />
      </main>
      <SiteFooter />
    </div>
  );
}
