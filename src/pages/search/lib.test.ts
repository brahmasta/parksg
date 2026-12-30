import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applySortAndFilters, formatDuration, lotText, topResult, type Result } from './lib';
import type { Carpark } from '../../lib/types';

function result(id: string, over: Partial<Result> & { lotTypes?: Carpark['lotTypes']; ev?: boolean } = {}): Result {
  const { lotTypes = ['C'], ev = false, ...rest } = over;
  const cp = { id, name: id, lotTypes, ev: { hasCharging: ev } } as unknown as Carpark;
  return { cp, id, name: id, lat: 1.3, lng: 103.8, meters: 100, walk: 2, cost: 2, lots: 50, atDestination: false, ...rest };
}

test('lot badges always say the state in words', () => {
  assert.equal(lotText(120), '120 free');
  assert.equal(lotText(10), '10 left');
  assert.equal(lotText(0), 'Full');
  assert.equal(lotText(null), 'No live count');
});

test('formatDuration matches the stay picker labels', () => {
  assert.equal(formatDuration(30), '30 min');
  assert.equal(formatDuration(60), '1 hr');
  assert.equal(formatDuration(90), '1 hr 30 min');
});

test('cheapest sort puts unpriced carparks last and breaks ties by distance', () => {
  const out = applySortAndFilters(
    [result('none', { cost: null, meters: 10 }), result('far', { cost: 1, meters: 300 }), result('near', { cost: 1, meters: 50 }), result('dear', { cost: 4 })],
    'cheapest',
    [],
  );
  assert.deepEqual(out.map((r) => r.id), ['near', 'far', 'dear', 'none']);
});

test('most free lots sort puts carparks with no live count last', () => {
  const out = applySortAndFilters([result('a', { lots: null }), result('b', { lots: 5 }), result('c', { lots: 80 })], 'lots', []);
  assert.deepEqual(out.map((r) => r.id), ['c', 'b', 'a']);
});

test('filters keep only matching carparks', () => {
  const list = [
    result('full', { lots: 0 }),
    result('unknown', { lots: null }),
    result('walk9', { walk: 9 }),
    result('moto', { lotTypes: ['C', 'M'] }),
    result('ev', { ev: true }),
  ];
  assert.deepEqual(applySortAndFilters(list, 'nearest', ['free']).map((r) => r.id), ['walk9', 'moto', 'ev']);
  assert.deepEqual(applySortAndFilters(list, 'nearest', ['walk5']).map((r) => r.id).includes('walk9'), false);
  assert.deepEqual(applySortAndFilters(list, 'nearest', ['ev']).map((r) => r.id), ['ev']);
  const moto = applySortAndFilters(list, 'nearest', ['motorcycle']);
  assert.deepEqual(moto.map((r) => r.id), ['moto']);
  assert.equal(moto[0].lots, null, 'car lot counts are hidden under a motorcycle filter');
});

test("the searched place's own carpark leads the list", () => {
  const out = applySortAndFilters([result('cheap', { cost: 1 }), result('own', { cost: 9, atDestination: true })], 'cheapest', []);
  assert.deepEqual(out.map((r) => r.id), ['own', 'cheap']);
});

test('the highlight follows the chosen sort, even under a pinned destination carpark', () => {
  const list = [
    result('own', { cost: 9, meters: 40, lots: 5, atDestination: true }),
    result('cheap', { cost: 1, meters: 300, lots: 0 }),
    result('close', { cost: 4, meters: 10, lots: 20 }),
    result('roomy', { cost: 5, meters: 200, lots: 900 }),
  ];
  const top = (sort: 'cheapest' | 'nearest' | 'lots') => topResult(applySortAndFilters(list, sort, []), sort)?.id;
  assert.equal(top('cheapest'), 'cheap');
  assert.equal(top('nearest'), 'close');
  assert.equal(top('lots'), 'roomy');
});

test('nothing is highlighted when no carpark can win the sort', () => {
  assert.equal(topResult([], 'nearest'), null);
  assert.equal(topResult([result('a', { cost: null }), result('b', { cost: null })], 'cheapest'), null);
  assert.equal(topResult([result('a', { lots: null }), result('b', { lots: 0 })], 'lots'), null);
});
