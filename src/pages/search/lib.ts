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

const priced = (r: Result) => (r.cost == null ? Number.POSITIVE_INFINITY : r.cost);

const compareBy = (sort: SortKey) => (a: Result, b: Result) => {
  if (sort === 'nearest') return a.meters - b.meters;
  if (sort === 'lots') return (b.lots ?? -1) - (a.lots ?? -1) || a.meters - b.meters;
  // Not a plain subtraction: two unpriced carparks would give Infinity - Infinity = NaN.
  const [pa, pb] = [priced(a), priced(b)];
  return pa === pb ? a.meters - b.meters : pa - pb;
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
  const sorted = filtered.sort(compareBy(sort));
  // The searched place's own carpark leads the list, whatever the sort.
  const own = sorted.find((r) => r.atDestination);
  return own ? [own, ...sorted.filter((r) => r !== own)] : sorted;
}

/**
 * The carpark that wins the chosen sort, highlighted in the list. Usually the
 * first one, but the searched place's own carpark can sit above it. Null when
 * nothing can win: no known price for cheapest, no free lots for most lots.
 */
export function topResult(shown: Result[], sort: SortKey): Result | null {
  const top = shown.slice().sort(compareBy(sort))[0];
  if (!top) return null;
  if (sort === 'cheapest' && top.cost == null) return null;
  if (sort === 'lots' && !top.lots) return null;
  return top;
}

/** Value for <input type="datetime-local"> in local time. */
export const toLocalInput = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
