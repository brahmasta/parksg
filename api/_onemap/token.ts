/**
 * OneMap access token, shared by the routes that call OneMap for the browser
 * (onemap-route.ts, onemap-search.ts).
 *
 * The token comes from POSTing the account's email and password and lasts
 * about 3 days. It is cached in module scope: warm instances reuse it, a cold
 * start signs in once.
 *
 * Callers must run on the Node runtime. OneMap's firewall answers sign-ins
 * from Vercel's Edge runtime with a 403 page, from any region, and accepts
 * the same request from Node (checked 2026-12-23).
 */
const AUTH_URL = 'https://www.onemap.gov.sg/api/auth/post/getToken';

type TokenCache = { token: string; expiresAt: number };
let cachedToken: TokenCache | null = null;

/** Drop the cached token, after OneMap has refused it. */
export function forgetOneMapToken(): void {
  cachedToken = null;
}

export async function getOneMapToken(
  email: string,
  password: string,
  signal?: AbortSignal,
): Promise<string> {
  // Refresh ~5 minutes before actual expiry to avoid mid-request invalidation.
  if (cachedToken && Date.now() < cachedToken.expiresAt - 5 * 60 * 1000) {
    return cachedToken.token;
  }
  const res = await fetch(AUTH_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
    signal,
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    // A block page is HTML: keep its words, which say why, not its markup.
    const text = body.replace(/<(style|script)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    throw new Error(`auth ${res.status}: ${text.slice(0, 400)}`);
  }
  const body = (await res.json()) as {
    access_token?: string;
    expiry_timestamp?: string | number;
  };
  if (!body.access_token) throw new Error('auth response missing access_token');
  const expiryMs = Number(body.expiry_timestamp) * 1000;
  cachedToken = {
    token: body.access_token,
    expiresAt: Number.isFinite(expiryMs) && expiryMs > Date.now()
      ? expiryMs
      : Date.now() + 60 * 60 * 1000, // safety: 1 hour
  };
  return cachedToken.token;
}
