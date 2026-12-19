/** A place to search around. Coordinates are optional: a bare name is looked up. */
export type SearchPlace = { label: string; lat?: number; lng?: number };

/** The shareable results URL for a place: `/search?q=&lat=&lng=`. */
export function searchHref(dest: SearchPlace): string {
  const p = new URLSearchParams({ q: dest.label });
  if (dest.lat != null && dest.lng != null) {
    p.set('lat', dest.lat.toFixed(6));
    p.set('lng', dest.lng.toFixed(6));
  }
  return `/search?${p.toString()}`;
}

/** Read a place back out of a results URL's query string. */
export function parseSearchParams(search: string): { q: string; lat: number | null; lng: number | null; cp: string | null } {
  const p = new URLSearchParams(search);
  const lat = Number.parseFloat(p.get('lat') ?? '');
  const lng = Number.parseFloat(p.get('lng') ?? '');
  const ok = Number.isFinite(lat) && Number.isFinite(lng);
  return { q: p.get('q')?.trim() ?? '', lat: ok ? lat : null, lng: ok ? lng : null, cp: p.get('cp') || null };
}
