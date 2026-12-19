import { Bolt, ExternalLink, Footprints, type LucideIcon, Bike, Search } from "lucide-react";
import { Container, Heading, Text } from "@/components/ui/typography";
import { COVERAGE } from "@/lib/coverageData";

const LAYER_ICONS: Record<string, LucideIcon> = { EV: Bolt, WALK: Footprints, MOTO: Bike, GEO: Search };

/** About page data section: four headline counts, a bar showing each source's share with a card per source, the extra data layers, and the data licence. Figures come from the shared coverage data. */
export function Coverage() {
  const c = COVERAGE;
  const stats = [
    { value: c.totalCarparks.toLocaleString(), label: "Carparks covered" },
    { value: c.onMap.toLocaleString(), label: "On the map" },
    { value: c.withRates.toLocaleString(), label: "With rate estimates" },
    { value: String(c.agencies), label: "Sources" },
  ];
  return (
    <section className="about-coverage py-20 lg:py-28">
      <Container>
        <Heading className="max-w-3xl">Every public carpark in Singapore, from the source.</Heading>

        <dl className="mt-10 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {stats.map((s, i) => (
            <div
              key={s.label}
              className={
                i === 0
                  ? "flex flex-col-reverse rounded-card bg-ploy-background-inverse p-6 text-ploy-text-inverse sm:p-8"
                  : "flex flex-col-reverse rounded-card bg-ploy-background-secondary p-6 sm:p-8"
              }
            >
              <dt className={i === 0 ? "mt-2 text-ploy-text-inverse/80" : "mt-2 text-ploy-text-secondary"}>{s.label}</dt>
              <dd className="font-heading text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">{s.value}</dd>
            </div>
          ))}
        </dl>

        <Heading as="h3" size="md" className="mt-16">
          Breakdown by source
        </Heading>
        <div
          role="img"
          aria-label={c.sources.map((s) => `${s.name}: ${s.carparks.toLocaleString()} carparks`).join(", ")}
          className="mt-6 flex h-5 gap-1 overflow-hidden rounded-full"
        >
          {c.sources.map((s) => (
            <span key={s.key} style={{ flexGrow: s.carparks, background: `var(${s.colorVar})` }} className="min-w-1.5 basis-0" />
          ))}
        </div>
        <ul className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {c.sources.map((s) => (
            <li key={s.key} className="flex min-w-0 flex-col rounded-card bg-ploy-background-secondary p-8">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="size-3.5 shrink-0 rounded-[4px]" style={{ background: `var(${s.colorVar})` }} />
                <Heading as="h4" size="sm">
                  {s.name}
                </Heading>
              </div>
              <Text size="sm" className="mt-1">
                via {s.provider}
              </Text>
              <p className="font-heading mt-6 text-4xl font-semibold tracking-tight text-ploy-text-primary">
                {s.carparks.toLocaleString()}
                <span className="ml-2 font-body text-base font-normal tracking-normal text-ploy-text-secondary">
                  carparks, {((s.carparks / c.totalCarparks) * 100).toFixed(1)}%
                </span>
              </p>
              <Text size="sm" className="mt-1">
                {s.onMap.toLocaleString()} on the map
              </Text>
              <Text className="mt-5">{s.desc}</Text>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 pt-6">
                <span className="text-sm font-semibold text-ploy-text-primary">{s.freshness}</span>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-ploy-accent-secondary-700 underline-offset-4 hover:underline focus-visible:underline"
                >
                  Source
                  <ExternalLink className="size-4" aria-hidden="true" />
                </a>
              </div>
            </li>
          ))}
        </ul>

        <Heading as="h3" size="md" className="mt-16">
          Enriched with
        </Heading>
        <ul className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {c.layers.map((l) => {
            const Icon = LAYER_ICONS[l.key] ?? Search;
            return (
              <li key={l.key} className="min-w-0 rounded-card bg-ploy-accent-primary-100 p-8">
                <span className="flex size-12 items-center justify-center rounded-[0.9rem] bg-ploy-neutral-primary-s0 text-ploy-accent-secondary-700">
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <Heading as="h4" size="sm" className="mt-6">
                  {l.name}
                </Heading>
                <Text size="sm" className="mt-1">
                  via {l.provider}, {l.value}
                </Text>
                <Text className="mt-4">{l.desc}</Text>
              </li>
            );
          })}
        </ul>

        <Text size="sm" className="mt-12 max-w-3xl">
          Counts from the live carpark database · availability refreshes about every minute
        </Text>
        <Text size="sm" className="mt-3 max-w-3xl">
          Carpark &amp; availability data © Singapore Land Transport Authority, HDB and URA, under the Singapore Open Data
          Licence. Rates are estimates. Check the signs at the carpark.
        </Text>
      </Container>
    </section>
  );
}
