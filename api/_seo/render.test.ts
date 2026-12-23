import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rankByEstimate, renderAreaPage, renderCarparkPage } from './render';
import type { SeoCarpark } from './db';
import { SEO_AREAS } from './areas';
import type { RateRow } from '../../src/lib/types';

const base: SeoCarpark = {
  id: 'x',
  slug: 'operator-cuppage_plaza',
  name: 'Cuppage Plaza',
  address: '5 Koek Road',
  operator: 'Operator',
  lat: 1.3014,
  lng: 103.8408,
  totalLots: null,
  parkingSystem: 'EPS',
  rates: { weekday: [], saturday: [], sundayPH: [] },
};

test('a carpark inside a curated area links to that area page', () => {
  const page = renderCarparkPage(base);
  assert.match(page.body, /<a class="cta" href="\/parking-near\/somerset">Compare carparks near Somerset<\/a>/);
  assert.match(page.body, /cheapest for your stay/);
  // The breadcrumb runs site → area → carpark.
  const crumbs = /"@type":"BreadcrumbList","itemListElement":(\[.*?\])/.exec(page.head);
  assert.ok(crumbs);
  const items = JSON.parse(crumbs[1]) as { name: string; item: string }[];
  assert.deepEqual(
    items.map((i) => i.item),
    [
      'https://wheretopark.sg/',
      'https://wheretopark.sg/parking-near/somerset',
      'https://wheretopark.sg/carpark/operator-cuppage_plaza',
    ],
  );
});

test('a carpark outside every area gets no area link', () => {
  const page = renderCarparkPage({ ...base, lat: 1.2445, lng: 103.8415 });
  assert.doesNotMatch(page.body, /parking-near/);
  assert.doesNotMatch(page.head, /parking-near/);
});

const halfHourly = (cents: number): RateRow => ({
  dayType: 'WEEKDAY',
  startTime: '00:00',
  endTime: '23:59',
  perBlockCents: cents,
  blockMinutes: 30,
  system: 'EPS',
  vehCat: 'CAR',
  source: 'HDB',
});

function carpark(slug: string, weekday: RateRow[], operator = 'HDB'): SeoCarpark {
  return {
    id: slug,
    slug,
    name: `Carpark ${slug}`,
    address: null,
    operator,
    lat: 1.3,
    lng: 103.85,
    totalLots: 50,
    parkingSystem: 'EPS',
    rates: { weekday, saturday: [], sundayPH: [] },
  };
}

test('carpark page with rates shows the estimate and schedule', () => {
  const page = renderCarparkPage(carpark('a', [halfHourly(60)]));
  assert.match(page.body, /Estimated cost \(weekday\)/);
  assert.match(page.body, /Weekday rates/);
  assert.match(page.head, /priceRange/);
});

test('carpark page with no rates says "Rate unknown" and invents no figure', () => {
  const page = renderCarparkPage(carpark('jtc-site', [], 'JTC'));
  assert.match(page.body, /Rate unknown/);
  assert.doesNotMatch(page.body, /Estimated cost/);
  assert.doesNotMatch(page.body, /Weekday rates/);
  assert.doesNotMatch(page.body, /\$\d/);
  assert.doesNotMatch(page.head, /priceRange/);
  assert.doesNotMatch(page.head, /with estimated costs/);
});

test('area ranking puts rate-unknown carparks last with no price', () => {
  const ranked = rankByEstimate([carpark('none', []), carpark('cheap', [halfHourly(60)])]);
  assert.deepEqual(
    ranked.map((c) => [c.slug, c.estOneHourCents]),
    [
      ['cheap', 120],
      ['none', null],
    ],
  );
  const html = renderAreaPage(SEO_AREAS[0], [carpark('none', [])]).body;
  assert.doesNotMatch(html, /~\$/);
});
