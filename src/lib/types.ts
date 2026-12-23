export type Operator = 'HDB' | 'URA' | 'LTA';
export type LotType = 'C' | 'M' | 'H';

// ── EV charging ──────────────────────────────────────────────────────
export type ConnectorStatus = 'Available' | 'Occupied' | 'Not Available';
export type Current = 'AC' | 'DC';
export type PlugType = 'Type 2' | 'CCS2' | 'CHAdeMO' | 'GB/T';

export type EVConnector = {
  /** Stable id per physical connector — used as a React key. */
  id: string;
  operator: string;
  /** Human-readable position, e.g. "L1 Bay A1". */
  position: string;
  /** "24/7" or "7am–11pm". */
  hours: string;
  plugType: PlugType;
  current: Current;
  kw: number;
  /** SGD, numeric. */
  price: number;
  priceType: '/kWh' | '/h';
  status: ConnectorStatus;
};

export type CarparkEV = {
  hasCharging: boolean;
  /** Age of the LTA snapshot in minutes. >5 → treat feed as stale. */
  lastUpdatedMin?: number;
  /** Distinct operators, ordered by connector count desc. */
  operators?: string[];
  /** Omit when hasCharging is false. */
  connectors?: EVConnector[];
};

export type RateSource =
  | 'URA'
  | 'HDB'
  | 'LTA_DATAGOV'
  | 'LTA_DATAMALL'
  | 'CAG'
  | 'OPERATOR'
  | 'MANUAL'
  /** Rider-reported (r/singapore motorcycle map, Dec 2022). Migration 016. */
  | 'COMMUNITY';

/** Day bucket a band applies to. Carpark.rates groups by these for display,
 * but each row also carries the value explicitly so flatter shapes (e.g.
 * `RateRow[]` straight off the URA proxy) round-trip without losing
 * information. */
export type DayType = 'WEEKDAY' | 'SAT' | 'SUN_PH';

export type RateSystem = 'EPS' | 'COUPON' | 'GANTRY_PRIVATE' | 'FLAT';
export type VehCat = 'CAR' | 'MOTORCYCLE' | 'HEAVY';

/**
 * A row in a carpark's rate schedule.
 *
 * The cosmetic `window` / `rate` / `cap` fields render the schedule in the
 * UI. They're optional — when omitted, RateTable falls back to the
 * `synthesizeWindow` / `synthesizeRate` helpers in `rateDisplay.ts` which
 * derive readable strings from the structured fields below.
 *
 * The structured fields are populated for sources the cost calculator can
 * reason about (URA, LTA_DATAGOV, …); when present they let estByHours
 * compute a real estimate instead of a flat fallback.
 *
 * Time bands use 'HH:mm' (24h). `endTime` may be lexically less than
 * `startTime` to express crossing midnight, e.g. "18:00"–"03:30".
 *
 * Within one structured row a per-block schedule sets BOTH `perBlockCents`
 * and `blockMinutes` (and may also set `firstHourCents` for a tiered first
 * hour and `capCents` for a cap). A per-entry row sets `perEntryCents`. A
 * "free" or "varies" row may have none of the structured fields — the cost
 * calculator treats that band as zero contribution.
 */
export type RateRow = {
  /** Cosmetic — derived if missing. */
  window?: string;
  /** Cosmetic — derived if missing. */
  rate?: string;
  /** Cosmetic — derived if missing. */
  cap?: string;
  // ── Structured fields ──────────────────────────────────────────────
  /** Which day bucket this row applies to. */
  dayType?: DayType;
  /** 'HH:mm' 24h start of the band, inclusive. */
  startTime?: string;
  /** 'HH:mm' 24h end of the band, exclusive. May be < startTime to express crossing midnight. */
  endTime?: string;
  /** Cents charged for the first tier of a tiered schedule. */
  firstHourCents?: number;
  /** Duration of the first tier in minutes. Defaults to 60 when omitted. */
  firstBlockMinutes?: number;
  /** Cents per `blockMinutes`-minute block after the first hour. */
  perBlockCents?: number;
  /** Block size in minutes for `perBlockCents`. */
  blockMinutes?: number;
  /** Flat per-entry charge, in cents. */
  perEntryCents?: number;
  /** Daily / session cap in cents. */
  capCents?: number;
  /** Grace period at entry/exit, in minutes. */
  graceMinutes?: number;
  /** Charging mechanism — EPS gantry, paper coupon, private gantry, flat. */
  system?: RateSystem;
  /** Vehicle category this row priced for. v1 only renders CAR rows. */
  vehCat?: VehCat;
  /** Where this row came from — drives "rates may be outdated" hints. */
  source: RateSource;
  /** ISO date the source data was effective (e.g. '2018-11-01'). */
  effectiveFrom?: string;
};

export type DurationHours = 0.5 | 1 | 1.5 | 2 | 3 | 4;

export type Carpark = {
  id: string;
  name: string;
  block: string;
  operator: Operator;
  lotTypes: LotType[];
  /** Lot counts per vehicle type, where a source publishes them. */
  lotCounts?: Partial<Record<LotType, number>>;
  lotsAvailable: number | null;
  lotsTotal: number;
  walkMin: number;
  walkMeters: number;
  grace: number;
  coords: { entrance: [number, number] };
  rates: {
    weekday: RateRow[];
    saturday: RateRow[];
    sundayPH: RateRow[];
  };
  estByHours: Record<DurationHours, number>;
  /** Motorcycle rate schedule, when the source publishes one (URA). Car
   * costs never use these rows. */
  motorcycleRates?: Carpark['rates'];
  /** Height clearance in metres (multi-storey / basement), when known. */
  heightLimitM?: number;
  /** Source carpark type, e.g. 'MULTI-STOREY CAR PARK' (HDB), 'MALL'. */
  carParkType?: string;
  /** EV charging data from LTA /EVCBatch joined by haversine ≤50m. */
  ev?: CarparkEV;
  // ── Supplementary (Google Maps) provenance ──────────────────────────
  /** Provenance. Absent ⇒ our own DB/feeds; 'GOOGLE' ⇒ a supplementary,
   * unverified carpark pulled from Google Places to fill a coverage gap.
   * Google data is held in memory only — never persisted to our DB. */
  source?: 'GOOGLE';
  /** True when no usable rate is known (Google carparks, and DB carparks with
   * no priceable rate rows): the UI renders "—" / "Rate unknown" instead of a
   * fabricated estimate and the carpark is left out of the cheapest ranking.
   * When set, `estByHours` holds sentinel zeros that are NEVER displayed. */
  rateUnknown?: boolean;
  /** True when a DB carpark (not Google) is `rateUnknown` because it has no
   * usable rate rows of its own — a gap in our data rather than a supplementary
   * result. Logged with results_viewed so search quality can count rate gaps. */
  rateMissing?: boolean;
  /** Coarse free/paid hint from Google `parkingOptions` (null when unknown). */
  googleParking?: { free: boolean | null; paid: boolean | null };
  /** Bare Google place id (no `google:` prefix) for the "Open in Google Maps" link. */
  placeId?: string;
};

export type Destination = {
  label: string;
  address: string;
  area: string;
};

export type RecentDestination = {
  name: string;
  hint: string;
  // Resolved coords from the original search. Optional so older entries
  // (and the seeded list) still work — the caller falls back to a text
  // search when these are missing.
  lat?: number;
  lng?: number;
  address?: string;
};

export type DurationOption = { value: DurationHours; label: string };

export type AvailabilityStatus = 'available' | 'limited' | 'full' | 'unknown';
/** 'empty' = the search worked and found no carparks; 'error' = it could not
 *  be completed (see lib/searchFailure.ts). */
export type ResultsState = 'loading' | 'loaded' | 'degraded' | 'empty' | 'error';
export type Screen =
  | 'home'
  | 'results'
  | 'detail'
  | 'about'
  | 'account'
  | 'saved';
export type ViewMode = 'list' | 'map';

// ── Accounts & Save ─────────────────────────────────────────────────
export type User = {
  id: string;
  name: string;
  email: string;
  initials: string;
  avatarUrl?: string;
  /** How they signed in; absent on web sessions (always Google). */
  provider?: 'google' | 'apple';
};

export type Session = {
  user: User | null;
  syncedAt: number | null;
};

export type DestIcon =
  | 'briefcase'
  | 'home'
  | 'star'
  | 'heart'
  | 'pin'
  | 'building';

export const DESTINATION_ICONS: DestIcon[] = [
  'briefcase',
  'home',
  'star',
  'heart',
  'pin',
  'building',
];

export type SavedDestination = {
  id: string;
  name: string;
  address: string;
  lat?: number;
  lng?: number;
  icon: DestIcon;
  /** Epoch ms — drives the latest-first sort on the merged Saved feed. */
  savedAt: number;
};

export type SavedCarpark = {
  /** Carpark id. */
  id: string;
  /** Epoch ms — drives the latest-first sort on the merged Saved feed. */
  savedAt: number;
};

/**
 * Merged Saved feed item — destinations and carparks share a row layout
 * but carry kind-specific payload for tap targets and trailing affordances.
 * The "carpark" branch carries the lightweight snapshot we cache at save
 * time so the screen can render without a live carpark fetch.
 */
export type MergedSaveItem =
  | {
      kind: 'destination';
      id: string;
      savedAt: number;
      destination: SavedDestination;
    }
  | {
      kind: 'carpark';
      id: string;
      savedAt: number;
      carpark: SavedCarparkSnapshot;
    };

/**
 * Lightweight snapshot of a carpark, persisted so the Saved Carparks list
 * can render even when the user has never visited Results / Detail in the
 * current session. Live lot counts and EV state come back when they open
 * the carpark's Detail screen. (Mirrored in lib/saves.ts but re-exported
 * here so the type can be referenced without importing the module.)
 */
export type SavedCarparkSnapshot = {
  id: string;
  name: string;
  block: string;
  area: string;
  operator: Operator;
  lastCost: number;
  savedAt: number;
};
