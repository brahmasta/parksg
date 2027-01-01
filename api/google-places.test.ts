import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import autocomplete from './google-places-autocomplete';
import details from './google-places-details';

const realFetch = globalThis.fetch;
let calls: { url: string; headers: Record<string, string> }[] = [];
let reply: unknown = {};

beforeEach(() => {
  process.env.GOOGLE_PLACES_API_KEY = 'test';
  calls = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url: String(url), headers: init.headers as Record<string, string> });
    return new Response(JSON.stringify(reply));
  }) as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

const ask = async (handler: (r: Request) => Promise<Response>, params: Record<string, string>) =>
  (await handler(new Request(`https://x.test/?${new URLSearchParams(params)}`))).json();

test('a picked suggestion keeps its name, and Google is asked for Essentials fields only', async () => {
  const name = 'Café | 乌节 & Co';
  reply = { suggestions: [{ placePrediction: { placeId: 'ChIJ_a-1', structuredFormat: { mainText: { text: name } } } }] };
  const { suggestions } = await ask(autocomplete, { q: 'cafe', sessiontoken: 't' });
  assert.equal(suggestions[0].primary, name);

  reply = { id: 'ChIJ_a-1', formattedAddress: '1 Orchard Rd, Singapore 238801', location: { latitude: 1.3, longitude: 103.8 } };
  const { place } = await ask(details, { place_id: suggestions[0].placeId, sessiontoken: 't' });
  assert.deepEqual(place, { label: name, address: '1 Orchard Rd, Singapore 238801', lat: 1.3, lng: 103.8 });
  assert.equal(calls[1].url, 'https://places.googleapis.com/v1/places/ChIJ_a-1?sessionToken=t');
  // Any Pro field here multiplies the bill: see _places/ref.ts.
  assert.equal(calls[1].headers['X-Goog-FieldMask'], 'id,formattedAddress,location');
});

test('a plain Google place id still works, named by its address', async () => {
  reply = { formattedAddress: '1 Orchard Rd', location: { latitude: 1.3, longitude: 103.8 } };
  const { place } = await ask(details, { place_id: 'ChIJ_a-1' });
  assert.equal(place.label, '1 Orchard Rd');
});

test('a ref with no place id is refused without calling Google', async () => {
  assert.equal((await ask(details, { place_id: '|ION Orchard' })).ok, false);
  assert.equal(calls.length, 0);
});

test('two Latin letters are not sent to Google; two Chinese characters are', async () => {
  reply = { suggestions: [] };
  await ask(autocomplete, { q: 'or' });
  assert.equal(calls.length, 0);
  await ask(autocomplete, { q: '乌节' });
  assert.equal(calls.length, 1);
});
