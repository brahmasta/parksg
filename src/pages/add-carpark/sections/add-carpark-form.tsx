import * as React from "react";
import { Plus, ShieldCheck, Smartphone, Trash2 } from "lucide-react";
import { Heading, Text, Container } from "@/components/ui/typography";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { PlaceSearch } from "@/components/PlaceSearch";
import { LatLngPicker } from "@/components/LatLngPicker";
import { toCents, toIntOrNull, type EditableRate } from "@/components/rateGrid";
import { submitNewCarpark } from "@/lib/api/carparkEdit";
import type { User } from "@/lib/types";

/** One rate row as typed: everything stays text until the form is sent. */
type RateDraft = {
  id: number;
  day: EditableRate["day_type"];
  start: string;
  end: string;
  firstPrice: string;
  firstMinutes: string;
  blockPrice: string;
  blockMinutes: string;
  entry: string;
  cap: string;
  grace: string;
  system: string;
};

const DAYS: { value: EditableRate["day_type"]; label: string }[] = [
  { value: "WEEKDAY", label: "Weekdays" },
  { value: "SAT", label: "Saturday" },
  { value: "SUN_PH", label: "Sunday and public holidays" },
];
const SYSTEMS: { value: string; label: string }[] = [
  { value: "EPS", label: "Electronic gantry (EPS)" },
  { value: "COUPON", label: "Coupon" },
  { value: "GANTRY_PRIVATE", label: "Private gantry" },
  { value: "FLAT", label: "Flat rate" },
];

let nextRateId = 1;
const blankRate = (): RateDraft => ({
  id: nextRateId++,
  day: "WEEKDAY",
  start: "",
  end: "",
  firstPrice: "",
  firstMinutes: "",
  blockPrice: "",
  blockMinutes: "30",
  entry: "",
  cap: "",
  grace: "",
  system: "EPS",
});

const toRate = (r: RateDraft): EditableRate => ({
  day_type: r.day,
  start_time: r.start || null,
  end_time: r.end || null,
  first_hour_cents: toCents(r.firstPrice),
  first_block_minutes: toIntOrNull(r.firstMinutes),
  per_block_cents: toCents(r.blockPrice),
  block_minutes: toIntOrNull(r.blockMinutes),
  per_entry_cents: toCents(r.entry),
  cap_cents: toCents(r.cap),
  grace_minutes: toIntOrNull(r.grace),
  system: r.system,
});

type Status = "idle" | "submitting" | "success" | "error";

/** Add carpark page body: the submit-for-review form in three parts (location with place search and a map pin, carpark details with an optional rate schedule, and who is sending it), beside notes on the review and on reporting a wrong rate. Sends through the same review queue as the apps. */
export function AddCarparkForm({ user }: { user: User | null }) {
  const [name, setName] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [lat, setLat] = React.useState<number | null>(null);
  const [lng, setLng] = React.useState<number | null>(null);
  const [totalLots, setTotalLots] = React.useState("");
  const [rates, setRates] = React.useState<RateDraft[]>([]);
  const [note, setNote] = React.useState("");
  const [contactName, setContactName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [touched, setTouched] = React.useState(false);
  const [status, setStatus] = React.useState<Status>("idle");

  const hasPin = lat != null && lng != null;
  const missingName = touched && !name.trim();
  const missingPin = touched && !hasPin;
  const missingEmail = !user && touched && !email.trim();

  const setRate = (id: number, patch: Partial<RateDraft>) =>
    setRates((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  function reset() {
    setName("");
    setAddress("");
    setLat(null);
    setLng(null);
    setTotalLots("");
    setRates([]);
    setNote("");
    setTouched(false);
    setStatus("idle");
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched(true);
    if (!name.trim() || lat == null || lng == null || (!user && !email.trim())) return;
    setStatus("submitting");
    const ok = await submitNewCarpark({
      name: name.trim(),
      lat,
      lng,
      address: address.trim() || null,
      totalLots: totalLots.trim() === "" ? null : Math.round(Number(totalLots)) || null,
      rates: rates.map(toRate),
      note: note.trim() || null,
      userId: user?.id ?? null,
      email: (user?.email ?? email).trim() || null,
      contactName: (user?.name ?? contactName).trim() || null,
    });
    setStatus(ok ? "success" : "error");
  }

  return (
    <section className="add-carpark-form bg-ploy-background-primary pb-24 lg:pb-32">
      <Container className="grid gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="add-carpark-form__panel isolate min-w-0 rounded-card bg-ploy-background-secondary p-6 sm:p-10 lg:col-span-7 lg:p-12">
          {status === "success" ? (
            <div role="status" className="flex min-h-96 flex-col justify-center">
              <Heading size="lg">Sent for review</Heading>
              <Text className="mt-4">
                Thanks. An admin will review this carpark before it&rsquo;s added to wheretopark.sg.
              </Text>
              <Button variant="secondary" className="mt-8 self-start" onClick={reset}>
                Add another carpark
              </Button>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="space-y-12">
              <div role="group" aria-labelledby="add-carpark-part-1" className="min-w-0 space-y-5">
                <Heading as="h2" size="sm" id="add-carpark-part-1">
                  Where is it?
                </Heading>
                <div className="flex flex-col gap-2">
                  <span id="add-carpark-search-label" className="text-sm font-semibold text-ploy-text-primary">
                    Find the location
                  </span>
                  <PlaceSearch
                    placeholder="Search a building or address…"
                    onSelect={(p) => {
                      if (!name.trim()) setName(p.name);
                      setAddress(p.address);
                      setLat(p.lat);
                      setLng(p.lng);
                    }}
                  />
                </div>
                <div className="overflow-hidden rounded-input">
                  <LatLngPicker
                    lat={lat}
                    lng={lng}
                    onChange={(la, ln) => {
                      setLat(la);
                      setLng(ln);
                    }}
                    height={320}
                  />
                </div>
                <Text
                  size="sm"
                  role={missingPin ? "alert" : undefined}
                  className={missingPin ? "font-semibold text-[var(--bad)]" : undefined}
                >
                  {hasPin
                    ? `Pin: ${lat.toFixed(5)}, ${lng.toFixed(5)}`
                    : "Tap the map or pick a search result to drop a pin."}
                </Text>
              </div>

              <div role="group" aria-labelledby="add-carpark-part-2" className="min-w-0 space-y-6">
                <Heading as="h2" size="sm" id="add-carpark-part-2">
                  About the carpark
                </Heading>
                <Field label="Carpark name" htmlFor="add-carpark-name">
                  <Input
                    id="add-carpark-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Marina Square Car Park"
                    aria-invalid={missingName || undefined}
                    aria-describedby={missingName ? "add-carpark-name-error" : undefined}
                  />
                  {missingName && (
                    <Text size="sm" role="alert" id="add-carpark-name-error" className="font-semibold text-[var(--bad)]">
                      Please give the carpark a name.
                    </Text>
                  )}
                </Field>
                <div className="grid gap-6 sm:grid-cols-3">
                  <Field label="Address" hint="Optional" htmlFor="add-carpark-address" className="sm:col-span-2">
                    <Input
                      id="add-carpark-address"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Street / building address"
                    />
                  </Field>
                  <Field label="Total lots" hint="Optional" htmlFor="add-carpark-lots">
                    <Input
                      id="add-carpark-lots"
                      inputMode="numeric"
                      value={totalLots}
                      onChange={(e) => setTotalLots(e.target.value.replace(/[^0-9]/g, ""))}
                      placeholder="If you know it"
                    />
                  </Field>
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-semibold text-ploy-text-primary">
                      Rate schedule
                      <span className="ml-2 font-normal text-ploy-text-secondary">Optional</span>
                    </p>
                    <Text size="sm" className="mt-1">
                      Add the rate schedule if you know it. Amounts in dollars. Leave the times blank for all day.
                    </Text>
                  </div>
                  {rates.map((r, i) => (
                    <RateCard
                      key={r.id}
                      index={i}
                      rate={r}
                      onChange={(patch) => setRate(r.id, patch)}
                      onRemove={() => setRates((prev) => prev.filter((x) => x.id !== r.id))}
                    />
                  ))}
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    data-track="add_carpark_add_rate"
                    onClick={() => setRates((prev) => [...prev, blankRate()])}
                  >
                    <Plus aria-hidden="true" />
                    {rates.length === 0 ? "Add a rate" : "Add another rate"}
                  </Button>
                </div>

                <Field label="Note for the reviewer" hint="Optional" htmlFor="add-carpark-note">
                  <Textarea
                    id="add-carpark-note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Anything that helps verify this carpark…"
                    className="min-h-24"
                  />
                </Field>
              </div>

              <div role="group" aria-labelledby="add-carpark-part-3" className="min-w-0 space-y-6">
                <Heading as="h2" size="sm" id="add-carpark-part-3">
                  About you
                </Heading>
                {user ? (
                  <Text>
                    Submitting as <strong className="font-semibold text-ploy-text-primary">{user.name || user.email}</strong>
                    {user.name ? ` (${user.email})` : ""}
                  </Text>
                ) : (
                  <div className="grid gap-6 sm:grid-cols-2">
                    <Field label="Your name" hint="Optional" htmlFor="add-carpark-contact">
                      <Input
                        id="add-carpark-contact"
                        autoComplete="name"
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                      />
                    </Field>
                    <Field label="Your email" htmlFor="add-carpark-email">
                      <Input
                        id="add-carpark-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        aria-invalid={missingEmail || undefined}
                        aria-describedby={missingEmail ? "add-carpark-email-error" : undefined}
                      />
                      {missingEmail && (
                        <Text size="sm" role="alert" id="add-carpark-email-error" className="font-semibold text-[var(--bad)]">
                          Please leave an email so we can follow up.
                        </Text>
                      )}
                    </Field>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-4">
                  <Button type="submit" size="lg" disabled={status === "submitting"} data-track="add_carpark_submit">
                    {status === "submitting" ? "Submitting…" : "Submit for review"}
                  </Button>
                  {status === "error" && (
                    <Text size="sm" role="alert">
                      Couldn&rsquo;t submit. Please check your connection and try again.
                    </Text>
                  )}
                </div>
              </div>
            </form>
          )}
        </div>

        <div className="add-carpark-form__aside min-w-0 space-y-6 lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
          <div className="rounded-card bg-ploy-background-inverse p-8 text-ploy-text-inverse sm:p-10">
            <span className="flex size-12 items-center justify-center rounded-[0.9rem] bg-ploy-accent-primary text-ploy-text-on-accent-primary">
              <ShieldCheck className="size-6" aria-hidden="true" />
            </span>
            <Heading size="sm" tone="inverse" className="mt-6">
              Checked before it goes live
            </Heading>
            <p className="mt-3 text-ploy-text-inverse/80">
              An admin reviews every new carpark before it goes live.
            </p>
          </div>
          <div className="rounded-card bg-ploy-accent-primary-100 p-8 sm:p-10">
            <span className="flex size-12 items-center justify-center rounded-[0.9rem] bg-ploy-neutral-primary-s0 text-ploy-accent-secondary-700">
              <Smartphone className="size-6" aria-hidden="true" />
            </span>
            <Heading size="sm" className="mt-6">
              Wrong rate on a carpark?
            </Heading>
            <Text className="mt-3">You can report it straight from the carpark&rsquo;s page in the app.</Text>
          </div>
        </div>
      </Container>
    </section>
  );
}

/** One rate in the schedule: when it applies, what it costs and how it is paid. */
function RateCard({
  index,
  rate,
  onChange,
  onRemove,
}: {
  index: number;
  rate: RateDraft;
  onChange: (patch: Partial<RateDraft>) => void;
  onRemove: () => void;
}) {
  const id = (key: string) => `add-carpark-rate-${rate.id}-${key}`;
  const money = (key: keyof RateDraft, label: string) => (
    <Field label={label} htmlFor={id(key)}>
      <Input
        id={id(key)}
        inputMode="decimal"
        placeholder="0.00"
        value={rate[key] as string}
        onChange={(e) => onChange({ [key]: e.target.value.replace(/[^0-9.]/g, "") })}
      />
    </Field>
  );
  const minutes = (key: keyof RateDraft, label: string, placeholder?: string) => (
    <Field label={label} htmlFor={id(key)}>
      <Input
        id={id(key)}
        inputMode="numeric"
        placeholder={placeholder}
        value={rate[key] as string}
        onChange={(e) => onChange({ [key]: e.target.value.replace(/[^0-9]/g, "") })}
      />
    </Field>
  );

  return (
    <div
      role="group"
      aria-label={`Rate ${index + 1}`}
      className="rounded-[1.25rem] border border-ploy-border-primary bg-ploy-neutral-primary-s0 p-5 sm:p-6"
    >
      <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
        <Field label="Days" htmlFor={id("day")} className="col-span-2">
          <Select id={id("day")} value={rate.day} onChange={(e) => onChange({ day: e.target.value as RateDraft["day"] })}>
            {DAYS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="From" htmlFor={id("start")}>
          <Input id={id("start")} type="time" value={rate.start} onChange={(e) => onChange({ start: e.target.value })} />
        </Field>
        <Field label="To" htmlFor={id("end")}>
          <Input id={id("end")} type="time" value={rate.end} onChange={(e) => onChange({ end: e.target.value })} />
        </Field>
        {money("firstPrice", "First period ($)")}
        {minutes("firstMinutes", "Lasts (min)", "60")}
        {money("blockPrice", "Then ($)")}
        {minutes("blockMinutes", "Every (min)")}
        {money("entry", "Per entry ($)")}
        {money("cap", "Daily cap ($)")}
        {minutes("grace", "Grace (min)")}
        <Field label="Paid by" htmlFor={id("system")} className="col-span-2">
          <Select id={id("system")} value={rate.system} onChange={(e) => onChange({ system: e.target.value })}>
            {SYSTEMS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-button text-sm font-semibold text-ploy-text-secondary underline-offset-4 hover:text-[var(--bad)] hover:underline focus-visible:text-[var(--bad)] focus-visible:underline"
      >
        <Trash2 className="size-4" aria-hidden="true" />
        Remove this rate
      </button>
    </div>
  );
}
