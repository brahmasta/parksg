import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PRICE_NOTE,
  TOOLS,
  carparkUrl,
  clampHours,
  clampLimit,
  createRateLimiter,
  handleMessage,
  handlePublicMcpRequest,
  knownArea,
  parseStart,
  type NearbyCarpark,
  type NearbyQuery,
  type PublicDeps,
} from './public';

const NOW = Date.parse('2026-12-19T12:00:00+08:00');

const cp = (id: string, over: Partial<NearbyCarpark> = {}): NearbyCarpark => ({
  id,
  name: `Carpark ${id}`,
  subtitle: 'Blk 1',
  lat: 1.3,
  lng: 103.85,
  distanceM: 200,
  walkMin: 3,
  cost: 2.4,
  lotsAvailable: 50,
  lotsTotal: 100,
  heightLimitM: 2.1,
  evAvailable: null,
  evTotal: null,
  evOperators: [],
  motorcycle: false,
  heavy: false,
  rateLines: ['7am – 5pm: $0.60 / 30 min'],
  ...over,
});

function fakeDeps(over: Partial<PublicDeps> = {}) {
  const nearbyCalls: NearbyQuery[] = [];
  const geocodeCalls: string[] = [];
  const deps: PublicDeps = {
    nearby: async (q) => {
      nearbyCalls.push(q);
      return { live: true, carparks: [cp('hdb:a1'), cp('ura:b2', { cost: null, lotsAvailable: null })] };
    },
    geocode: async (place) => {
      geocodeCalls.push(place);
      return { label: 'ION Orchard', address: '2 Orchard Turn', lat: 1.304, lng: 103.832 };
    },
    carparkPoint: async (id) => (id === 'hdb:a1' ? { id: 'HDB:A1', name: 'Carpark', lat: 1.3, lng: 103.85 } : null),
    now: () => NOW,
    ...over,
  };
  return { deps, nearbyCalls, geocodeCalls };
}

type ToolResult = { content: { text: string }[]; isError?: boolean };

async function call(deps: PublicDeps, name: string, args: unknown) {
  const res = await handleMessage({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }, deps);
  const result = res!.result as ToolResult;
  return { isError: !!result.isError, text: result.content[0].text };
}

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('https://wheretopark.sg/mcp', {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

test('initialize echoes a known protocol version and says prices are estimates', async () => {
  const { deps } = fakeDeps();
  const res = await handleMessage({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } }, deps);
  const r = res!.result as { protocolVersion: string; instructions: string; serverInfo: { name: string } };
  assert.equal(r.protocolVersion, '2025-03-26');
  assert.equal(r.serverInfo.name, 'wheretopark');
  assert.match(r.instructions, /estimates/);
  assert.match(r.instructions, /check the signs/);
});

test('tools/list offers two read-only tools', async () => {
  const { deps } = fakeDeps();
  const res = await handleMessage({ jsonrpc: '2.0', id: 1, method: 'tools/list' }, deps);
  const tools = (res!.result as { tools: { name: string; annotations: { readOnlyHint: boolean } }[] }).tools;
  assert.deepEqual(tools.map((t) => t.name), ['find_parking', 'get_carpark']);
  assert.ok(tools.every((t) => t.annotations.readOnlyHint));
  assert.equal(TOOLS.length, 2);
});

test('find_parking by place geocodes, passes the stay through and links back with the destination', async () => {
  const { deps, nearbyCalls, geocodeCalls } = fakeDeps();
  const out = await call(deps, 'find_parking', { place: ' ion orchard ', hours: 3.2, start: '2026-12-20T18:30', limit: 2 });
  assert.equal(out.isError, false);
  assert.deepEqual(geocodeCalls, ['ion orchard']);
  assert.deepEqual(nearbyCalls[0], { lat: 1.304, lng: 103.832, hours: 3, start: '2026-12-20T18:30', limit: 2, label: 'ION Orchard' });
  const data = JSON.parse(out.text);
  assert.equal(data.price_note, PRICE_NOTE);
  assert.equal(data.destination.name, 'ION Orchard');
  assert.equal(data.stay.start, '2026-12-20T18:30 Singapore time');
  assert.equal(data.carparks[0].estimated_cost_sgd, 2.4);
  assert.equal(data.carparks[0].url, 'https://wheretopark.sg/?cp=hdb%3Aa1&to=1.30400%2C103.83200&dest=ION+Orchard');
  // Unknown stays unknown: no invented price or lot count.
  assert.equal(data.carparks[1].estimated_cost_sgd, null);
  assert.equal(data.carparks[1].free_lots, null);
});

test('find_parking by coordinates skips the place search and keeps the point out of links', async () => {
  const { deps, nearbyCalls, geocodeCalls } = fakeDeps();
  const out = await call(deps, 'find_parking', { lat: 1.35, lng: 103.9 });
  const data = JSON.parse(out.text);
  assert.equal(geocodeCalls.length, 0);
  assert.deepEqual(nearbyCalls[0], { lat: 1.35, lng: 103.9, hours: 2, start: undefined, limit: 5, label: undefined });
  assert.equal(data.destination.name, null);
  assert.equal(data.carparks[0].url, 'https://wheretopark.sg/?cp=hdb%3Aa1');
  assert.ok(!out.text.includes('1.35'));
});

test('a curated area needs no place search', async () => {
  const { deps, geocodeCalls, nearbyCalls } = fakeDeps();
  await call(deps, 'find_parking', { place: 'Orchard Road' });
  assert.equal(geocodeCalls.length, 0);
  assert.equal(nearbyCalls[0].label, 'Orchard Road');
  assert.equal(knownArea('marina-bay')?.label, 'Marina Bay');
  assert.equal(knownArea('nowhere special'), null);
});

test('find_parking refuses bad input with a readable tool error', async () => {
  const { deps } = fakeDeps();
  assert.match((await call(deps, 'find_parking', {})).text, /place name/);
  assert.match((await call(deps, 'find_parking', { lat: 51.5, lng: -0.1 })).text, /Singapore only/);
  assert.match((await call(deps, 'find_parking', { place: 'x', start: 'tomorrow' })).text, /YYYY-MM-DDTHH:mm/);
  const none = fakeDeps({ geocode: async () => null });
  const out = await call(none.deps, 'find_parking', { place: 'zzzz' });
  assert.equal(out.isError, true);
  assert.match(out.text, /No place in Singapore/);
});

test('upstream failures become a plain message, not a stack trace', async () => {
  const { deps } = fakeDeps({
    nearby: async () => {
      throw new Error('secret upstream detail');
    },
  });
  const out = await call(deps, 'find_parking', { lat: 1.3, lng: 103.85 });
  assert.equal(out.isError, true);
  assert.match(out.text, /unavailable right now/);
  assert.ok(!out.text.includes('secret'));
});

test('get_carpark looks the carpark up and returns its details without a walk distance', async () => {
  const { deps, nearbyCalls } = fakeDeps();
  const out = await call(deps, 'get_carpark', { id: 'HDB:A1', hours: 1 });
  const data = JSON.parse(out.text);
  assert.equal(nearbyCalls[0].limit, 60);
  assert.equal(data.carpark.id, 'hdb:a1');
  assert.equal(data.carpark.url, 'https://wheretopark.sg/?cp=hdb%3Aa1');
  assert.equal(data.price_note, PRICE_NOTE);
  assert.ok(!('walk_minutes' in data.carpark));
  assert.match((await call(deps, 'get_carpark', { id: 'hdb:zz' })).text, /No carpark/);
  assert.match((await call(deps, 'get_carpark', { id: 'not an id' })).text, /carpark id/);
});

test('input clamps', () => {
  assert.equal(clampHours(undefined), 2);
  assert.equal(clampHours(0), 0.5);
  assert.equal(clampHours(99), 24);
  assert.equal(clampHours('1.3'), 1.5);
  assert.equal(clampLimit(undefined), 5);
  assert.equal(clampLimit(500), 10);
  assert.equal(parseStart(undefined, NOW), undefined);
  assert.equal(parseStart('2026-12-19T09:00', NOW), '2026-12-19T09:00');
  assert.throws(() => parseStart('2027-03-01T09:00', NOW));
  assert.equal(carparkUrl('lta:65'), 'https://wheretopark.sg/?cp=lta%3A65');
});

test('unknown methods and tools are protocol errors; notifications get no reply', async () => {
  const { deps } = fakeDeps();
  assert.equal((await handleMessage({ jsonrpc: '2.0', id: 1, method: 'nope' }, deps))!.error!.code, -32601);
  const bad = await handleMessage({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'drop_tables' } }, deps);
  assert.equal(bad!.error!.code, -32602);
  assert.equal(await handleMessage({ jsonrpc: '2.0', method: 'notifications/initialized' }, deps), null);
});

test('transport: no sign-in needed, POST only, CORS open, bad bodies refused', async () => {
  const { deps } = fakeDeps();
  const good = await handlePublicMcpRequest(post({ jsonrpc: '2.0', id: 1, method: 'ping' }), { deps });
  assert.equal(good.status, 200);
  assert.equal(good.headers.get('access-control-allow-origin'), '*');
  assert.equal(good.headers.get('cache-control'), 'no-store');

  const get = await handlePublicMcpRequest(new Request('https://wheretopark.sg/mcp'), { deps });
  assert.equal(get.status, 405);
  const pre = await handlePublicMcpRequest(new Request('https://wheretopark.sg/mcp', { method: 'OPTIONS' }), { deps });
  assert.equal(pre.status, 204);

  assert.equal((await handlePublicMcpRequest(post('{nope'), { deps })).status, 400);
  assert.equal((await handlePublicMcpRequest(post('x'.repeat(30_000)), { deps })).status, 413);
  assert.equal((await handlePublicMcpRequest(post(new Array(6).fill({ jsonrpc: '2.0', id: 1, method: 'ping' })), { deps })).status, 400);
  assert.equal((await handlePublicMcpRequest(post({ jsonrpc: '2.0', method: 'notifications/initialized' }), { deps })).status, 202);
  assert.equal((await handlePublicMcpRequest(post({ jsonrpc: '2.0', id: 1, method: 'ping' }), { deps: null })).status, 500);
});

test('rate limit counts tool calls per caller and leaves other messages alone', async () => {
  const { deps } = fakeDeps();
  let t = 0;
  const allow = createRateLimiter(2, 60_000, () => t);
  const toolCall = { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'find_parking', arguments: { lat: 1.3, lng: 103.85 } } };
  const from = (ip: string, body: unknown) => handlePublicMcpRequest(post(body, { 'x-forwarded-for': ip }), { deps, allow });

  assert.equal((await from('1.1.1.1', toolCall)).status, 200);
  assert.equal((await from('1.1.1.1', toolCall)).status, 200);
  const third = await from('1.1.1.1', toolCall);
  assert.equal(third.status, 429);
  assert.equal(third.headers.get('retry-after'), '60');
  // Another caller, and messages that do no work, are unaffected.
  assert.equal((await from('2.2.2.2', toolCall)).status, 200);
  assert.equal((await from('1.1.1.1', { jsonrpc: '2.0', id: 1, method: 'tools/list' })).status, 200);
  // The window passes.
  t = 61_000;
  assert.equal((await from('1.1.1.1', toolCall)).status, 200);
});
