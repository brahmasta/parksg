import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleMcpRequest, handleMessage, clampDays, stripPersonal, tokenMatches, TOOLS, type McpDeps } from './mcp';

const TOKEN = 'a'.repeat(40);

type Call = { url: string; init?: RequestInit };

/** Deps whose fetch records each call and answers from `respond`. */
function fakeDeps(respond: (url: string) => Response, adminEmails = ['owner@example.com']) {
  const calls: Call[] = [];
  const deps: McpDeps = {
    sbUrl: 'https://db.example',
    sbHeaders: (extra) => ({ apikey: 'service', ...(extra || {}) }),
    adminEmails,
    fetch: (async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      return respond(url);
    }) as typeof fetch,
    upstream: async () => ({}),
  };
  return { deps, calls };
}

const post = (body: unknown, token: string | null = TOKEN) =>
  new Request('https://wheretopark.sg/api/mcp', {
    method: 'POST',
    headers: token ? { authorization: `Bearer ${token}` } : {},
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const call = (name: string, args: Record<string, unknown> = {}) => ({
  jsonrpc: '2.0',
  id: 1,
  method: 'tools/call',
  params: { name, arguments: args },
});

type Result = { content: { text: string }[]; isError?: boolean };
const resultOf = async (msg: unknown, deps: McpDeps) => (await handleMessage(msg, deps))!.result as Result;

test('rejects a missing or wrong token, and is off when no token is configured', async () => {
  const { deps, calls } = fakeDeps(() => new Response('{}'));
  const init = { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} };
  assert.equal((await handleMcpRequest(post(init, null), { token: TOKEN, deps })).status, 401);
  assert.equal((await handleMcpRequest(post(init, 'b'.repeat(40)), { token: TOKEN, deps })).status, 401);
  assert.equal((await handleMcpRequest(post(init, 'short'), { token: 'short', deps })).status, 503);
  assert.equal((await handleMcpRequest(post(init, ''), { token: '', deps })).status, 503);
  assert.equal(calls.length, 0);
  assert.equal(await tokenMatches(TOKEN, TOKEN), true);
  assert.equal(await tokenMatches('short', 'short'), false);
});

test('initialize echoes a known protocol version and falls back for an unknown one', async () => {
  const { deps } = fakeDeps(() => new Response('{}'));
  const res = await handleMcpRequest(
    post({ jsonrpc: '2.0', id: 7, method: 'initialize', params: { protocolVersion: '2025-03-26' } }),
    { token: TOKEN, deps },
  );
  assert.equal(res.status, 200);
  const body = (await res.json()) as { id: number; result: { protocolVersion: string; capabilities: object; serverInfo: { name: string } } };
  assert.equal(body.id, 7);
  assert.equal(body.result.protocolVersion, '2025-03-26');
  assert.deepEqual(body.result.capabilities, { tools: {} });
  assert.equal(body.result.serverInfo.name, 'wheretopark-admin');

  const other = await handleMessage({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '1999-01-01' } }, deps);
  assert.equal((other!.result as { protocolVersion: string }).protocolVersion, '2025-11-25');
});

test('notifications get 202 with no body; GET is refused; bad JSON is a parse error', async () => {
  const { deps } = fakeDeps(() => new Response('{}'));
  const note = await handleMcpRequest(post({ jsonrpc: '2.0', method: 'notifications/initialized' }), { token: TOKEN, deps });
  assert.equal(note.status, 202);
  assert.equal(await note.text(), '');

  const get = await handleMcpRequest(new Request('https://wheretopark.sg/api/mcp'), { token: TOKEN, deps });
  assert.equal(get.status, 405);

  const bad = await handleMcpRequest(post('{not json'), { token: TOKEN, deps });
  assert.equal(bad.status, 400);
  assert.equal(((await bad.json()) as { error: { code: number } }).error.code, -32700);
});

test('every listed tool is read-only, and unknown methods and tools are errors', async () => {
  const { deps } = fakeDeps(() => new Response('{}'));
  const list = await handleMessage({ jsonrpc: '2.0', id: 1, method: 'tools/list' }, deps);
  const tools = (list!.result as { tools: { name: string; annotations: { readOnlyHint: boolean } }[] }).tools;
  assert.deepEqual(tools.map((t) => t.name), TOOLS.map((t) => t.name));
  assert.ok(tools.length >= 5 && tools.every((t) => t.annotations.readOnlyHint === true));

  assert.equal((await handleMessage({ jsonrpc: '2.0', id: 2, method: 'resources/list' }, deps))!.error!.code, -32601);
  assert.equal((await handleMessage(call('drop_everything'), deps))!.error!.code, -32602);
  assert.deepEqual((await handleMessage({ jsonrpc: '2.0', id: 3, method: 'ping' }, deps))!.result, {});
});

test('window reports clamp days and leave admin activity out unless asked', async () => {
  const { deps, calls } = fakeDeps(() => new Response(JSON.stringify({ window_days: 90 })));
  const out = JSON.parse((await resultOf(call('get_usage_overview', { days: 400 }), deps)).content[0].text);
  assert.deepEqual(out, { filters: { days: 90, admin_activity_excluded: true }, data: { window_days: 90 } });
  assert.equal(calls[0].url, 'https://db.example/rest/v1/rpc/admin_analytics');
  assert.deepEqual(JSON.parse(String(calls[0].init!.body)), { p_days: 90, p_exclude_emails: ['owner@example.com'] });

  await resultOf(call('get_traffic_audit', { days: 7, exclude_admin: false }), deps);
  assert.equal(calls[1].url, 'https://db.example/rest/v1/rpc/admin_traffic_analytics');
  assert.deepEqual(JSON.parse(String(calls[1].init!.body)), { p_days: 7 });

  await resultOf(call('get_event_funnel'), deps);
  assert.equal(calls[2].url, 'https://db.example/rest/v1/rpc/admin_event_analytics');
  assert.equal(clampDays('abc'), 30);
  assert.equal(clampDays(0), 1);
});

test('with no admin emails configured, nothing is excluded and the result says so', async () => {
  const { deps, calls } = fakeDeps(() => new Response('{}'), []);
  const out = JSON.parse((await resultOf(call('get_usage_overview'), deps)).content[0].text);
  assert.equal(out.filters.admin_activity_excluded, false);
  assert.deepEqual(JSON.parse(String(calls[0].init!.body)), { p_days: 30 });
});

test('a failed query is a tool error that does not leak the upstream body', async () => {
  const { deps } = fakeDeps(() => new Response('secret detail', { status: 500 }));
  const res = await resultOf(call('get_usage_overview'), deps);
  assert.equal(res.isError, true);
  assert.equal(res.content[0].text, 'admin_analytics query failed (500).');
});

test('data health adds a verdict per source', async () => {
  const fresh = new Date().toISOString();
  const { deps } = fakeDeps(() =>
    new Response(JSON.stringify({ sources: [{ source: 'URA', rate_rows: 10, carparks: 5, latest_rate_at: fresh }], runs: [] })),
  );
  const out = JSON.parse((await resultOf(call('get_data_health'), deps)).content[0].text);
  assert.ok(Array.isArray(out.verdicts));
  assert.ok(out.verdicts.some((v: { source: string }) => v.source === 'URA'));
});

test('review queue reads exact counts; a table that cannot be read is null', async () => {
  const { deps, calls } = fakeDeps((url) =>
    url.includes('app_feedback')
      ? new Response('nope', { status: 404 })
      : new Response('[]', { headers: { 'content-range': url.includes('edit') ? '0-0/4' : '*/0' } }),
  );
  const out = JSON.parse((await resultOf(call('get_review_queue'), deps)).content[0].text);
  assert.deepEqual(out, { inaccuracy_reports_new: 0, app_feedback_new: null, carpark_edits_pending: 4 });
  assert.ok(calls.every((c) => (c.init!.headers as Record<string, string>).Prefer === 'count=exact'));
  assert.ok(calls.every((c) => !c.init!.method));
});

test('feedback comes back without sender details and never above the limit', async () => {
  const { deps, calls } = fakeDeps(() =>
    new Response(
      JSON.stringify([
        { id: '1', category: 'idea', message: 'add EV filter', email: 'a@b.c', user_id: 'u', client_id: 'c', user_agent: 'UA', status: 'new' },
      ]),
    ),
  );
  const out = JSON.parse((await resultOf(call('list_feedback', { limit: 9999, status: 'new' }), deps)).content[0].text);
  assert.deepEqual(out.items, [{ id: '1', category: 'idea', message: 'add EV filter', status: 'new' }]);
  const url = new URL(calls[0].url);
  assert.equal(url.pathname, '/rest/v1/app_feedback');
  assert.equal(url.searchParams.get('limit'), '100');
  assert.equal(url.searchParams.get('status'), 'eq.new');

  await resultOf(call('list_feedback', { kind: 'reports', status: "new'; drop" }), deps);
  const second = new URL(calls[1].url);
  assert.equal(second.pathname, '/rest/v1/inaccuracy_reports');
  assert.equal(second.searchParams.get('status'), null);
  assert.deepEqual(stripPersonal({ carpark_name: 'VivoCity', name: 'Sam', ip: '1.2.3.4' }), { carpark_name: 'VivoCity' });
});

test('no tool ever writes: every database call is a GET or an admin_* read function', async () => {
  const { deps, calls } = fakeDeps(() => new Response(JSON.stringify({ sources: [], runs: [] })));
  for (const t of TOOLS) await handleMessage(call(t.name), deps);
  assert.ok(calls.length >= TOOLS.length);
  for (const c of calls) {
    const method = c.init?.method ?? 'GET';
    if (method === 'GET') continue;
    assert.equal(method, 'POST');
    assert.match(c.url, /\/rest\/v1\/rpc\/admin_(analytics|traffic_analytics|event_analytics|data_freshness)$/);
  }
});
