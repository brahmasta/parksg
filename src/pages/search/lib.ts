import type { Carpark } from '@/lib/types';

/** A carpark scored for the current destination and stay. */
export type Result = {
  cp: Carpark;
  id: string;
  name: string;
  lat: number;
  lng: number;
  meters: number;
  /** Walk to the destination, in minutes. */
  walk: number;
  /** Estimated dollars for the stay, from the app's price function; null when no rate is known. */
  cost: number | null;
  /** Live free car lots; null when the carpark doesn't publish them. */
  lots: number | null;
  /** The carpark of the place that was searched for. */
  atDestination: boolean;
};

export type SortKey = 'cheapest' | 'nearest' | 'lots';
export type FilterKey = 'free' | 'walk5' | 'motorcycle' | 'heavy' | 'ev';

export const SORTS: { key: SortKey; label: string }[] = [
  { key: 'cheapest', label: 'Cheapest' },
  { key: 'nearest', label: 'Nearest' },
  { key: 'lots', label: 'Most free lots' },
];

export const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'free', label: 'Has free lots' },
  { key: 'walk5', label: '5 min walk or less' },
  { key: 'motorcycle', label: 'Motorcycle lots' },
  { key: 'heavy', label: 'Heavy vehicles' },
  { key: 'ev', label: 'EV charging' },
];

/** Stay lengths offered, in minutes. */
export const DURATIONS = [30, 60, 90, 120, 180, 240, 360, 480, 720];

export const formatDuration = (min: number) =>
  min < 60 ? `${min} min` : min % 60 === 0 ? `${min / 60} hr` : `${Math.floor(min / 60)} hr ${min % 60} min`;

export type LotState = 'plenty' | 'few' | 'full' | 'unknown';
export const lotState = (lots: number | null): LotState =>
  lots == null ? 'unknown' : lots === 0 ? 'full' : lots <= 10 ? 'few' : 'plenty';

/** What a lot badge says. Words carry the state; colour only backs them up. */
export const lotText = (lots: number | null): string => {
  const state = lotState(lots);
  return state === 'unknown' ? 'No live count' : state === 'full' ? 'Full' : state === 'few' ? `${lots} left` : `${lots} free`;
};

export function applySortAndFilters(results: Result[], sort: SortKey, filters: FilterKey[]): Result[] {
  const vehicle = filters.includes('motorcycle') || filters.includes('heavy');
  const filtered = results
    .filter((r) => {
      if (filters.includes('motorcycle') && !r.cp.lotTypes.includes('M')) return false;
      if (filters.includes('heavy') && !r.cp.lotTypes.includes('H')) return false;
      if (filters.includes('ev') && r.cp.ev?.hasCharging !== true) return false;
      if (filters.includes('free') && !(r.lots != null && r.lots > 0)) return false;
      if (filters.includes('walk5') && r.walk > 5) return false;
      return true;
    })
    // Live counts are car lots. Under a motorcycle or heavy-vehicle filter they
    // would read as lots for that vehicle, so they are left out.
    .map((r) => (vehicle && r.lots != null ? { ...r, lots: null } : r));
  const priced = (r: Result) => (r.cost == null ? Number.POSITIVE_INFINITY : r.cost);
  const sorted = filtered.sort((a, b) => {
    if (sort === 'nearest') return a.meters - b.meters;
    if (sort === 'lots') return (b.lots ?? -1) - (a.lots ?? -1) || a.meters - b.meters;
    return priced(a) - priced(b) || a.meters - b.meters;
  });
  // The searched place's own carpark leads the list, whatever the sort.
  const own = sorted.find((r) => r.atDestination);
  return own ? [own, ...sorted.filter((r) => r !== own)] : sorted;
}

/**
 * Best pick: the cheapest priced carpark within a 10 minute walk that is not
 * known to be full, preferring ones with a live count showing free lots.
 */
export function bestPick(results: Result[]): Result | null {
  const near = results.filter((r) => r.cost != null && r.walk <= 10 && r.lots !== 0);
  if (near.length === 0) return null;
  const withLots = near.filter((r) => r.lots != null && r.lots > 0);
  const pool = withLots.length ? withLots : near;
  return pool.slice().sort((a, b) => a.cost! - b.cost! || a.meters - b.meters)[0];
}

/** Value for <input type="datetime-local"> in local time. */
export const toLocalInput = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
