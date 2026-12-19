import type { User } from "@/lib/types";
import { AppPage } from "@/components/sections/app-page";
import { CoverageSections } from "@/components/CoverageSections";
import { Heading, Text } from "@/components/ui/typography";
import { FOUNDER_LINKEDIN_URL, FOUNDER_NOTE, FOUNDER_NOTE_TITLE, FOUNDER_SIGNOFF, FOUNDER_X_URL } from "@/lib/aboutCopy";

const linkClass =
  "inline-flex min-h-10 items-center font-semibold text-ploy-accent-secondary-700 underline-offset-4 hover:underline focus-visible:underline";

/** About page on the web: the founder's note, the data coverage figures and the data licence, in the Features and Contact layout. */
export function AboutPage({ user, onAddCarpark }: { user: User | null; onAddCarpark: () => void }) {
  return (
    <AppPage
      current="/about"
      title="Find the nearest and cheapest carpark, before you start driving."
      user={user}
      onAddCarpark={onAddCarpark}
    >
      <section className="rounded-card bg-ploy-background-secondary p-6 sm:p-10">
        <Heading size="lg">{FOUNDER_NOTE_TITLE}</Heading>
        <div className="mt-5 space-y-4">
          {FOUNDER_NOTE.map((para) => (
            <Text key={para}>{para}</Text>
          ))}
          <Text className="font-semibold text-ploy-text-primary">{FOUNDER_SIGNOFF}</Text>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-6">
          <a href={FOUNDER_X_URL} target="_blank" rel="noopener noreferrer" data-track="founder_x_link" className={linkClass}>
            Say hi on X (@brahmasta)
          </a>
          <a href={FOUNDER_LINKEDIN_URL} target="_blank" rel="noopener noreferrer" data-track="founder_linkedin_link" className={linkClass}>
            Connect on LinkedIn
          </a>
        </div>
      </section>

      <CoverageSections />

      <Text size="sm" className="mt-10">
        Carpark &amp; availability data © Singapore Land Transport Authority, HDB and URA, under the Singapore Open Data
        Licence. Rates are estimates. Check the signs at the carpark.
      </Text>
    </AppPage>
  );
}
