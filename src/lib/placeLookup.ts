/**
 * A typed place name to coordinates.
 *
 * The lookups are passed in (see PlaceSources) so the order and the failure
 * rules are unit-tested without a network.
 */
import type { GeocodedPlace } from './api/oneMap';
import type { ResolvedPlace } from './api/googlePlaces';

export type PlaceSources = {
  /** Google Places, what the search box suggests from. */
  places: (query: string) => Promise<ResolvedPlace | null>;
  /** OneMap's address search. */
  addresses: (query: string) => Promise<GeocodedPlace | null>;
};

/** "cheaper parking near", "where to park at", "nearest car park to" … */
const PARKING_PHRASE =
  /^(?:(?:where\s+(?:to|can\s+i)|find(?:\s+me)?|cheap(?:er|est)?|near(?:est|by)|closest|best|free|the|a)\s+)*(?:car\s?parks?|car\s?parking|parking|park)(?:\s+(?:lots?|spaces?|rates?))?\s+(?:near(?:by|est)?(?:\s+to)?|close\s+to|next\s+to|around|at|in|to|for)\s+(?=\S)/i;

/**
 * The place inside a question-like search. Neither place search understands
 * "Cheaper parking near Takashimaya"; both find "Takashimaya". Names that
 * merely start with "park" ("Parkway Parade", "Park Lane") are left alone.
 */
export function placeFromQuery(query: string): string {
  const q = query.trim();
  const place = q.replace(PARKING_PHRASE, '').trim();
  // "parking near me" names no place, so there is nothing better to look up.
  return /^(?:me|here)$/i.test(place) ? q : place;
}

/**
 * Google first, then OneMap if Google finds nothing or fails.
 *
 * Null means no such place. That needs one of the two to have answered: if
 * Google said "nothing" and OneMap is down, asking the person to check their
 * connection would be wrong. Throws only when neither could answer.
 */
export async function lookUpPlace(query: string, sources: PlaceSources): Promise<GeocodedPlace | null> {
  const q = placeFromQuery(query);
  let googleAnswered = false;
  try {
    const place = await sources.places(q);
    googleAnswered = true;
    if (place) {
      return {
        label: place.label,
        address: place.address,
        postal: extractSgPostal(place.address) ?? '',
        lat: place.lat,
        lng: place.lng,
      };
    }
  } catch {
    /* fall through to OneMap */
  }
  try {
    return await sources.addresses(q);
  } catch (err) {
    if (googleAnswered) return null;
    throw err;
  }
}

export function extractSgPostal(address: string | undefined): string | null {
  if (!address) return null;
  const m = /\b(\d{6})\b/.exec(address);
  return m ? m[1] : null;
}
