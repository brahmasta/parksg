/**
 * POST /api/beta-events
 *
 * Usage events from the /beta 3D map page (public/beta/beta.js). The page is a
 * plain script with no build step, so it cannot carry the database's public
 * key the way the app bundle does; it posts here and this route appends to the
 * same `app_events` stream through the `record_events` function.
 *
 * Body: { events: [{ name, props?, ts? }], clientId?, sessionId?, device? }
 *
 * Only the names and prop keys the page is meant to send are kept, and every
 * event is stamped `surface: 'beta'`, so the 3D map can be told apart from the
 * classic view in the same funnel. No user text, place names or coordinates.
 */
export const config = { runtime: 'edge' };

const URL_BASE = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';

const NAMES = new Set(['app_open', 'search_submitted', 'results_viewed', 'carpark_viewed', 'navigate_clicked', 'ui_click']);
/** Prop keys the page may send; values must be short tokens, numbers or booleans. */
const PROP_KEYS = new Set(['entry', 'method', 'count', 'carpark_id', 'provider', 'target', 'wide', 'in_app', 'default_view']);
const TOKEN = /^[A-Za-z0-9_:.\- ]{1,60}$/;
const ID = /^[A-Za-z0-9_.\-]{1,64}$/;
const DEVICES = new Set(['mobile', 'tablet', 'desktop']);

type Incoming = { name?: unknown; props?: unknown; ts?: unknown };

export function cleanEvents(raw: unknown): { name: string; props: Record<string, string | number | boolean>; ts?: string }[] {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const e of raw.slice(0, 20) as Incoming[]) {
    if (!e || typeof e.name !== 'string' || !NAMES.has(e.name)) continue;
    const props: Record<string, string | number | boolean> = { surface: 'beta' };
    if (e.props && typeof e.props === 'object') {
      for (const [k, v] of Object.entries(e.props as Record<string, unknown>)) {
        if (!PROP_KEYS.has(k)) continue;
        if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) props[k] = v;
        else if (typeof v === 'string' && TOKEN.test(v)) props[k] = v;
      }
    }
    const ts = typeof e.ts === 'string' && !Number.isNaN(Date.parse(e.ts)) ? new Date(e.ts).toISOString() : undefined;
    out.push({ name: e.name, props, ts });
  }
  return out;
}

const id = (v: unknown) => (typeof v === 'string' && ID.test(v) ? v : null);

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204 });
  if (req.method !== 'POST') return new Response(null, { status: 405 });
  let body: Record<string, unknown>;
  try {
    const text = await req.text();
    if (text.length > 8000) return new Response(null, { status: 413 });
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  const events = cleanEvents(body?.events);
  if (!events.length || !URL_BASE || !ANON_KEY) return new Response(null, { status: 204 });
  try {
    await fetch(`${URL_BASE}/rest/v1/rpc/record_events`, {
      method: 'POST',
      headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({
        p_events: events,
        p_client_id: id(body.clientId),
        p_user_id: null,
        p_session_id: id(body.sessionId),
        p_device: typeof body.device === 'string' && DEVICES.has(body.device) ? body.device : null,
      }),
    });
  } catch {
    /* best-effort: losing an event must never surface to the page */
  }
  return new Response(null, { status: 204 });
}
