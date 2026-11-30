import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanEvents } from './beta-events';

test('keeps known events, stamps the surface and drops everything else', () => {
  const out = cleanEvents([
    { name: 'carpark_viewed', props: { carpark_id: 'hdb:bj45', query: 'my home address', count: 3 }, ts: '2026-11-30T08:00:00Z' },
    { name: 'made_up_event', props: {} },
    { name: 'ui_click', props: { target: 'beta_default_on', extra: { nested: true } } },
    { name: 'search_submitted', props: { method: '<script>' } },
    'nonsense',
  ]);
  assert.deepEqual(out.map((e) => e.name), ['carpark_viewed', 'ui_click', 'search_submitted']);
  assert.deepEqual(out[0].props, { surface: 'beta', carpark_id: 'hdb:bj45', count: 3 });
  assert.equal(out[0].ts, '2026-11-30T08:00:00.000Z');
  assert.deepEqual(out[1].props, { surface: 'beta', target: 'beta_default_on' });
  assert.deepEqual(out[2].props, { surface: 'beta' });
});

test('caps a batch at 20 and ignores a body that is not a list', () => {
  assert.equal(cleanEvents(Array.from({ length: 40 }, () => ({ name: 'app_open' }))).length, 20);
  assert.deepEqual(cleanEvents({ name: 'app_open' }), []);
});
