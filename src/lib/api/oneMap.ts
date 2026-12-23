// OneMap geocoder, through our own proxy (api/onemap-search.ts): OneMap's
// search API needs an access token, which has to stay on the server.

import { apiUrl } from '../apiBase';

export type GeocodedPlace = {
  label: string;
  address: string;
  postal: string;
  lat: number;
  lng: number;
};

type RawResult = {
  SEARCHVAL: string;
  BUILDING: string;
  ADDRESS: string;
  POSTAL: string;
  LATITUDE: string;
  LONGITUDE: string;
};

export async function geocode(query: string): Promise<GeocodedPlace | null> {
  const res = await fetch(apiUrl(`/api/onemap-search?q=${encodeURIComponent(query.trim())}`));
  if (!res.ok) throw new Error(`OneMap search failed: ${res.status}`);
  const body = (await res.json()) as { ok: boolean; results?: RawResult[]; error?: string };
  if (!body.ok) throw new Error(body.error ?? 'OneMap search returned ok=false');
  const first = body.results?.[0];
  if (!first) return null;

  const lat = parseFloat(first.LATITUDE);
  const lng = parseFloat(first.LONGITUDE);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  // Prefer the building name if it's not "NIL", otherwise the address.
  const label =
    first.BUILDING && first.BUILDING !== 'NIL' ? properCase(first.BUILDING) : query.trim();

  return {
    label,
    address: properCase(first.ADDRESS),
    postal: first.POSTAL,
    lat,
    lng,
  };
}

const ALL_CAPS = /\b(HDB|URA|LTA|MSCP|MRT|SMRT|CBD|JEM|VIP|PIE|BKE|TPE|KPE|ECP|NSE|AYE|CTE|ICA|SAFRA|NTUC|NUS|NTU|SMU|SIM)\b/gi;

function properCase(s: string): string {
  return s
    .toLowerCase()
    .replace(/\b([a-z])/g, (_, c) => c.toUpperCase())
    .replace(ALL_CAPS, (m) => m.toUpperCase());
}
