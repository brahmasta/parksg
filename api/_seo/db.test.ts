import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

process.env.SUPABASE_URL = 'https://db.example';
process.env.SUPABASE_ANON_KEY = 'anon';

const { default: carparkPage } = await import('../carpark');
const { default: areaPage } = await import('../parking-near');
const { default: sitemap } = await import('../sitemap');

const row = {
  id: 'HDB:A1', slug: 'hdb-a1', agency: 'HDB', source_code: 'A1', name: 'BLK 1 TEST ROAD', address: 'BLK 1 TEST ROAD',
  lat: 1.3, lng: 103.8, car_park_type: null, parking_system: 'EPS', central_area: false, total_lots: 10, source: 'HDB', rate_rows: [],
};
const near = { slug: 'hdb-a2', name: 'BLK 2 TEST ROAD', address: 'BLK 2 TEST ROAD', lat: 1.301, lng: 103.8 };
const corner = { slug: 'hdb-a3', name: 'BLK 3 FAR ROAD', address: null, lat: 1.3044, lng: 103.8044 };

let dbCalls: URL[] = [];
let answer: (u: URL) => Response;
globalThis.fetch = (async (input: string | URL | Request) => {
  const u = new URL(input instanceof Request ? input.url : String(input));
  if (u.host !== 'db.example') return new Response('', { status: 404 }); // no SPA shell: pages fall back to plain HTML
  dbCalls.push(u);
  return answer(u);
}) as typeof fetch;

beforeEach(() => {
  dbCalls = [];
});

const get = (path: string) => new Request(`https://site.example${path}`);

test('a carpark page lists its neighbours without downloading their rates', async () => {
  answer = (u) => Response.json(u.searchParams.has('slug') ? [row] : [row, near, corner]);
  const res = await carparkPage(get('/api/carpark?slug=hdb-a1'));
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /href="\/carpark\/hdb-a2"/);
  assert.doesNotMatch(html, /href="\/carpark\/hdb-a3"/); // in the box, outside the radius
  const box = dbCalls.find((u) => !u.searchParams.has('slug'));
  assert.equal(box?.searchParams.get('select'), 'slug,name,address,lat,lng');
});

test('a carpark that does not exist is a 404', async () => {
  answer = () => Response.json([]);
  assert.equal((await carparkPage(get('/api/carpark?slug=nope'))).status, 404);
});

test('when the database refuses, pages answer 503 and are not cached', async () => {
  answer = () => new Response('quota', { status: 402 });
  for (const res of [
    await carparkPage(get('/api/carpark?slug=hdb-a1')),
    await areaPage(get('/api/parking-near?area=orchard')),
    await sitemap(get('/api/sitemap')),
  ]) {
    assert.equal(res.status, 503);
    assert.equal(res.headers.get('cache-control'), 'no-store');
  }
});

test('a failed neighbour lookup still renders the carpark page', async () => {
  answer = (u) => (u.searchParams.has('slug') ? Response.json([row]) : new Response('', { status: 402 }));
  assert.equal((await carparkPage(get('/api/carpark?slug=hdb-a1'))).status, 200);
});
