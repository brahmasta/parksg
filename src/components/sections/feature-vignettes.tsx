import * as React from "react";
import {
  Star,
  Zap,
  Bike,
  Truck,
  CircleParking,
  Home,
  Briefcase,
  Heart,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * Small, working pieces of the app's UI used on the homepage bento and the
 * Features page. They carry labels from the app listing only; no invented
 * lot counts or prices.
 */

function Segment({
  options,
  value,
  onChange,
  label,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex rounded-button bg-ploy-neutral-primary-s3 p-1"
    >
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          aria-pressed={value === opt}
          onClick={() => onChange(opt)}
          className={cn(
            "h-10 rounded-[0.65rem] px-4 text-sm font-semibold transition-colors",
            value === opt
              ? "bg-ploy-neutral-primary-s0 text-ploy-text-primary shadow-[0_1px_3px_var(--ploy-shadow-color)]"
              : "text-ploy-text-secondary hover:text-ploy-text-primary"
          )}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

/**
 * The results controls: List or Map view and Cheapest or Nearest sort, as working segmented toggles.
 */
export function SortToggleVignette() {
  const [view, setView] = React.useState("List");
  const [sort, setSort] = React.useState("Cheapest");
  return (
    <div className="flex flex-wrap gap-3">
      <Segment
        label="View"
        options={["List", "Map"]}
        value={view}
        onChange={setView}
      />
      <Segment
        label="Sort"
        options={["Cheapest", "Nearest"]}
        value={sort}
        onChange={setSort}
      />
    </div>
  );
}

/**
 * The app's carpark filters as tappable chips (Available lots, EV charging, Motorcycles, Heavy vehicles). Tapping toggles a chip, like in the app.
 */
export function FilterChipsVignette() {
  const filters = [
    { label: "Available lots", icon: CircleParking },
    { label: "EV charging", icon: Zap },
    { label: "Motorcycles", icon: Bike },
    { label: "Heavy vehicles", icon: Truck },
  ];
  const [on, setOn] = React.useState<string[]>([
    "Available lots",
    "EV charging",
  ]);
  return (
    <div className="flex flex-wrap gap-2">
      {filters.map(({ label, icon: Icon }) => {
        const active = on.includes(label);
        return (
          <button
            key={label}
            type="button"
            aria-pressed={active}
            onClick={() =>
              setOn((cur) =>
                active ? cur.filter((l) => l !== label) : [...cur, label]
              )
            }
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors",
              active
                ? "border-ploy-accent-secondary bg-ploy-accent-secondary text-ploy-text-on-accent-secondary"
                : "border-ploy-border-primary bg-ploy-neutral-primary-s0 text-ploy-text-primary hover:border-ploy-accent-secondary"
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Saved favourite destinations (Office, Mum's place, Home) as one-tap rows, echoing the app's favourites.
 */
export function SavedPlacesVignette() {
  const places = [
    { label: "Office", icon: Briefcase },
    { label: "Mum's place", icon: Heart },
    { label: "Home", icon: Home },
  ];
  return (
    <ul className="space-y-2">
      {places.map(({ label, icon: Icon }) => (
        <li
          key={label}
          className="flex items-center gap-3 rounded-[1rem] border border-ploy-border-primary bg-ploy-neutral-primary-s0 px-3.5 py-3"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-ploy-accent-primary-50 text-ploy-accent-secondary-700">
            <Icon className="size-4" aria-hidden="true" />
          </span>
          <span className="flex-1 text-sm font-semibold text-ploy-text-primary">
            {label}
          </span>
          <Star
            className="size-4 fill-ploy-accent-tertiary text-ploy-accent-tertiary"
            aria-hidden="true"
          />
        </li>
      ))}
    </ul>
  );
}

/**
 * Reporting a wrong detail: "Something wrong at Shaw House?" with Wrong rate / Wrong lot count answers. Tapping an answer shows a thank-you state; it is a demo and sends nothing.
 */
export function ReportVignette({
  carpark = "Shaw House",
}: {
  carpark?: string;
}) {
  const [answer, setAnswer] = React.useState<null | "rate" | "lots">(null);
  return (
    <div className="rounded-[1rem] border border-ploy-border-primary bg-ploy-neutral-primary-s0 p-4">
      <p className="text-sm font-semibold text-ploy-text-primary">
        Something wrong at {carpark}?
      </p>
      {answer ? (
        <p className="mt-3 flex h-10 items-center gap-2 text-sm font-semibold text-ploy-accent-secondary-700">
          <Check className="size-4" aria-hidden="true" /> Thanks. We will check
          it.
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setAnswer("rate")}
            className="h-10 rounded-button bg-ploy-accent-primary text-sm font-semibold text-ploy-text-on-accent-primary transition-colors hover:bg-ploy-accent-primary-300"
          >
            Wrong rate
          </button>
          <button
            type="button"
            onClick={() => setAnswer("lots")}
            className="h-10 rounded-button border border-ploy-border-primary text-sm font-semibold text-ploy-text-primary transition-colors hover:border-ploy-accent-tertiary"
          >
            Wrong lot count
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * A short chat with an AI assistant: the driver's question, then a reply that lists what comes back (estimated price, free lots, walking time) without showing any numbers, so nothing is claimed for a real carpark.
 */
export function AssistantChatVignette({
  question = "Where can I park near ION Orchard for 3 hours?",
}: {
  question?: string;
}) {
  return (
    <div className="space-y-3 rounded-[1.25rem] border border-ploy-border-primary bg-ploy-neutral-primary-s0 p-4 sm:p-5">
      <p className="ml-auto w-fit max-w-[85%] rounded-[1rem] rounded-br-sm bg-ploy-background-inverse px-4 py-3 text-sm font-semibold text-ploy-text-inverse">
        {question}
      </p>
      <div className="w-fit max-w-[90%] rounded-[1rem] rounded-bl-sm bg-ploy-neutral-primary-s2 px-4 py-3">
        <p className="text-sm text-ploy-text-primary">
          Here are the carparks nearby, with the estimated price for 3 hours. Prices are estimates, so check the signs
          at the carpark.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {["Estimated price", "Free lots now", "Walking time"].map((chip) => (
            <span
              key={chip}
              className="rounded-full bg-ploy-accent-primary px-3 py-1 text-xs font-semibold text-ploy-text-on-accent-primary"
            >
              {chip}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Carpark rows with a pulsing "Live lots" marker on carparks that publish availability and "Rate only" on those that don't, matching how the app treats live data. Rows are carpark types, not named carparks, so no live status is claimed for a specific place.
 */
export function LiveLotsVignette() {
  const rows = [
    {
      name: "HDB carpark",
      rate: "Lot count updates about every minute",
      live: true,
    },
    {
      name: "Mall carpark",
      rate: "Live where the operator publishes it",
      live: true,
    },
    { name: "Private carpark", rate: "Rates and height limit", live: false },
  ];
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li
          key={r.name}
          className="flex items-center gap-3 rounded-[1rem] border border-ploy-border-primary bg-ploy-neutral-primary-s0 px-4 py-3"
        >
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-ploy-text-primary">
              {r.name}
            </span>
            <span className="text-xs text-ploy-text-secondary">{r.rate}</span>
          </span>
          {r.live ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-ploy-accent-secondary-50 px-2.5 py-1 text-xs font-semibold text-ploy-accent-secondary-700">
              <span className="relative flex size-2">
                <span className="wtp-pulse-dot absolute inset-0 rounded-full bg-ploy-accent-secondary" />
                <span className="relative size-2 rounded-full bg-ploy-accent-secondary" />
              </span>
              Live lots
            </span>
          ) : (
            <span className="rounded-full bg-ploy-neutral-primary-s3 px-2.5 py-1 text-xs font-semibold text-ploy-text-secondary">
              Rate only
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
