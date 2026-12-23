import { afterEach, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { GET as handler } from './onemap-search';
import { forgetOneMapToken } from './_onemap/token';

const realFetch = globalThis.fetch;
const realError = console.error;
const hit = { SEARCHVAL: 'PIXEL', LATITUDE: '1.29', LONGITUDE: '103.78' };

let calls: { url: string; auth: string | null }[] = [];

/** Sign-ins return token-1, token-2, …; searches are answered by `search`. */
function stubOneMap(search: (auth: string | null) => Response, signIn?: () => Response) {
  let tokens = 0;
  globalThis.fetch = (async (input: string, init?: RequestInit) => {
    const auth = new Headers(init?.headers).get('authorization');
    calls.push({ url: String(input), auth });
    if (String(input).includes('/getToken')) {
      return signIn?.() ?? Response.json({ access_token: `token-${++tokens}`, expiry_timestamp: Date.now() / 1000 + 86_400 });
    }
    return search(auth);
  }) as typeof fetch;
}

const ask = (q: string) => handler(new Request(`https://x.test/api/onemap-search?q=${encodeURIComponent(q)}`));

beforeEach(() => {
  calls = [];
  forgetOneMapToken();
  process.env.ONEMAP_EMAIL = 'a@example.com';
  process.env.ONEMAP_PASSWORD = 'pw';
  console.error = () => {};
});
afterEach(() => {
  globalThis.fetch = realFetch;
  console.error = realError;
});

test('sends the token and returns the matches', async () => {
  stubOneMap(() => Response.json({ results: [hit] }));
  const res = await ask('Pixel building');
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, results: [hit] });
  assert.equal(calls[1].auth, 'Bearer token-1');
  assert.equal(new URL(calls[1].url).searchParams.get('searchVal'), 'Pixel building');
});

test('no match is an answer, not a failure', async () => {
  stubOneMap(() => Response.json({ found: 0, results: [] }));
  assert.deepEqual(await (await ask('uoovgd')).json(), { ok: true, results: [] });
});

test('a stale token is replaced once', async () => {
  stubOneMap((auth) => (auth === 'Bearer token-1' ? new Response('', { status: 401 }) : Response.json({ results: [hit] })));
  assert.equal((await ask('Pixel')).status, 200);
  assert.equal(calls.length, 4);
});

test('refusals are failures, never "no match"', async () => {
  stubOneMap(() => Response.json({ error: 'token required' }));
  assert.equal((await ask('Pixel')).status, 502);
  forgetOneMapToken();
  stubOneMap(() => Response.json({ results: [] }), () => new Response('Forbidden', { status: 403 }));
  assert.equal((await ask('Pixel')).status, 502);
});

test('an empty or oversized query is refused before calling OneMap', async () => {
  stubOneMap(() => Response.json({ results: [] }));
  assert.equal((await ask(' ')).status, 400);
  assert.equal((await ask('x'.repeat(201))).status, 400);
  assert.equal(calls.length, 0);
});
