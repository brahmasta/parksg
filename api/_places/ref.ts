// The `placeId` our autocomplete route hands out: Google's place id plus the
// name shown in the suggestion, so the details route can give the name back
// without asking Google for it.
//
// Why: `displayName` is a Pro field. A typeahead session that ends in a details
// call with any Pro field is billed as Place Details Enterprise + Atmosphere
// (US$25 per 1,000, 1,000 free a month). With Essentials fields only it is
// US$5 per 1,000 with 10,000 free.
// https://developers.google.com/maps/documentation/places/web-service/session-pricing
//
// Clients, including installed apps, treat the value as opaque and send it back
// URL-encoded, so this needs no app update. Plain Google ids still work.

const SEP = '|'; // never in a Google place id (letters, digits, - and _)

export function packPlaceRef(placeId: string, name: string): string {
  return `${placeId}${SEP}${name}`;
}

export function unpackPlaceRef(ref: string): { placeId: string; name: string } {
  const at = ref.indexOf(SEP);
  if (at < 0) return { placeId: ref.trim(), name: '' };
  return { placeId: ref.slice(0, at).trim(), name: ref.slice(at + 1).trim().slice(0, 200) };
}
