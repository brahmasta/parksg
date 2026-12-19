import { Logo } from "@/components/ui/logo";
import { Container, Text } from "@/components/ui/typography";
import { LINKS } from "@/lib/links";
import { isNative } from "@/lib/platform";

type FooterColumn = { title: string; links: { label: string; href: string; external?: boolean }[] };

const ALL_FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: "Explore",
    links: [
      { label: "Features", href: LINKS.features },
      { label: "FAQ", href: LINKS.faq },
      { label: "AI assistants", href: LINKS.assistants },
      { label: "Contact", href: LINKS.contact },
    ],
  },
  {
    title: "Get the app",
    links: [
      { label: "App Store", href: LINKS.appStore, external: true },
      { label: "Google Play", href: LINKS.googlePlay, external: true },
      { label: "Find parking on the web", href: LINKS.findParking },
      { label: "3D map (beta)", href: LINKS.map3d },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy policy", href: LINKS.privacy },
      { label: LINKS.email, href: `mailto:${LINKS.email}` },
    ],
  },
];

// Inside the apps there is nothing to download.
const DEFAULT_FOOTER_COLUMNS = isNative ? ALL_FOOTER_COLUMNS.filter((c) => c.title !== "Get the app") : ALL_FOOTER_COLUMNS;

/**
 * Site footer on the deep ink-green surface: logo, one-line promise, link columns (DEFAULT_FOOTER_COLUMNS), data sources and the independence note from the app listing.
 */
export function SiteFooter({ columns = DEFAULT_FOOTER_COLUMNS }: { columns?: FooterColumn[] }) {
  return (
    <footer className="site-footer bg-ploy-background-inverse text-ploy-text-inverse">
      <Container className="pt-16 pb-[calc(4rem+var(--safe-bottom))] lg:pt-20 lg:pb-[calc(5rem+var(--safe-bottom))]">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div className="max-w-sm">
            <a href="/" aria-label="wheretopark.sg home" className="inline-flex min-h-10 items-center rounded-button">
              <Logo tone="inverse" />
            </a>
            <Text tone="inverse-muted" size="sm" className="mt-5">
              Know the price before the ramp. Real carpark rates and live free lots across Singapore.
            </Text>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            {columns.map((col) => (
              <div key={col.title}>
                <p className="font-heading text-sm font-semibold text-ploy-accent-primary">{col.title}</p>
                <ul className="mt-2">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        {...(link.external ? { target: "_blank", rel: "noopener" } : {})}
                        className="inline-flex min-h-10 items-center text-sm [overflow-wrap:anywhere] text-ploy-text-inverse-secondary underline-offset-4 transition-colors hover:text-ploy-text-inverse hover:underline"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-14 space-y-3 border-t border-ploy-border-inverse pt-8">
          <Text tone="inverse-muted" size="xs">
            Carpark data comes from public sources including LTA DataMall, URA, HDB (data.gov.sg) and
            OneMap, plus operator rates and community reports. Rates can change, so check the signs at
            the carpark.
          </Text>
          <Text tone="inverse-muted" size="xs">
            wheretopark.sg is independent and not affiliated with any government agency or carpark
            operator.
          </Text>
        </div>
      </Container>
    </footer>
  );
}
