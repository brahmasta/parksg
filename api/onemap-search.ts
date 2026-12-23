// Vercel function: OneMap address-search proxy.
//
// OneMap's search API has required an access token since late November 2026,
// so the browser can no longer call it directly. This signs in with the same
// server-side login as onemap-route.ts and passes the matches back.
//
// Env vars: ONEMAP_EMAIL, ONEMAP_PASSWORD
//
// Query params:
//   q   required, a place name, address or postcode
//
// Returns:
//   200 { ok: true, results }  OneMap's first page of matches, [] for no match
//   400 { ok: false, error }   bad input
//   500 { ok: false, error }   login not configured
//   502 { ok: false, error }   sign-in or search failed

import { forgetOneMapToken, getOneMapToken } from './_onemap/token.js';

// Node, not Edge: see _onemap/token.ts.
export const config = { runtime: 'nodejs', regions: ['sin1'] };

const SEARCH_URL = 'https://www.onemap.gov.sg/api/common/elastic/search';
const MAX_QUERY = 200;
const TIMEOUT_MS = 8_000;

export async function GET(req: Request): Promise<Response> {
  const q = (new URL(req.url).searchParams.get('q') ?? '').trim();
  if (!q || q.length > MAX_QUERY) {
    return json({ ok: false, error: `q is required, up to ${MAX_QUERY} characters` }, 400);
  }

  const email = process.env.ONEMAP_EMAIL;
  const password = process.env.ONEMAP_PASSWORD;
  if (!email || !password) {
    return json({ ok: false, error: 'ONEMAP_EMAIL / ONEMAP_PASSWORD not set on the server' }, 500);
  }

  const url = new URL(SEARCH_URL);
  url.searchParams.set('searchVal', q);
  url.searchParams.set('returnGeom', 'Y');
  url.searchParams.set('getAddrDetails', 'Y');
  url.searchParams.set('pageNum', '1');

  try {
    const signal = AbortSignal.timeout(TIMEOUT_MS);
    const search = async () =>
      fetch(url.toString(), {
        headers: { Authorization: `Bearer ${await getOneMapToken(email, password, signal)}` },
        signal,
      });

    let res = await search();
    if (res.status === 401 || res.status === 403) {
      // The cached token may have gone stale: sign in again, once.
      forgetOneMapToken();
      res = await search();
    }
    if (!res.ok) throw new Error(`search ${res.status}`);
    const body = (await res.json()) as { results?: unknown[]; error?: string };
    // Some refusals arrive as a 200 with an error and no results.
    if (!Array.isArray(body.results)) throw new Error(body.error ?? 'search returned no results list');
    return json({ ok: true, results: body.results }, 200);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    // Shows in Vercel's runtime logs, so an outage is visible. No query text.
    console.error('onemap-search failed:', detail);
    return json({ ok: false, error: 'OneMap search failed', detail }, 502);
  }
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}
