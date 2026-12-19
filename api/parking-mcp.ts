/**
 * POST /mcp (rewritten to /api/parking-mcp): the public MCP server (Model
 * Context Protocol, Streamable HTTP).
 *
 * Lets an AI assistant answer "where should I park near X?" from the same
 * data as the site. No sign-in and read-only: it serves what the website
 * already shows. The admin metrics server is a different endpoint (/api/mcp).
 *
 * Protocol and tools live in _mcp/public.ts. Setup: docs/public-mcp.md.
 */
import {
  createRateLimiter,
  handlePublicMcpRequest,
  type NearbyCarpark,
  type NearbyQuery,
  type Place,
  type PublicDeps,
} from './_mcp/public';

export const config = { runtime: 'edge' };

const URL_BASE = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';

/** Tool calls per caller per minute, per server instance. */
const allow = createRateLimiter(30, 60_000);

/** Our own routes, called by absolute URL so their keys, caches and logic stay in one place. */
async function self<T>(req: Request, path: string): Promise<T> {
  const res = await fetch(new URL(path, req.url), { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`${path.split('?')[0]} ${res.status}`);
  return (await res.json()) as T;
}

function depsFor(req: Request): PublicDeps {
  return {
    nearby: async (q: NearbyQuery) => {
      const p = new URLSearchParams({
        lat: String(q.lat),
        lng: String(q.lng),
        hours: String(q.hours),
        limit: String(q.limit),
      });
      if (q.start) p.set('start', q.start);
      if (q.label) p.set('label', q.label);
      const r = await self<{ ok: boolean; live?: boolean; carparks?: NearbyCarpark[] }>(req, `/api/car/nearby?${p}`);
      if (!r.ok) throw new Error('nearby not ok');
      return { live: !!r.live, carparks: r.carparks ?? [] };
    },

    // The site's own place search: suggestions, then the first one's details.
    // One session token ties the two calls together so they bill as one lookup.
    geocode: async (place: string): Promise<Place | null> => {
      const token = crypto.randomUUID();
      const s = await self<{ ok: boolean; suggestions?: { placeId: string }[] }>(
        req,
        `/api/google-places-autocomplete?q=${encodeURIComponent(place)}&sessiontoken=${token}`,
      );
      const first = s.suggestions?.[0];
      if (!first) return null;
      const d = await self<{ ok: boolean; place?: Place }>(
        req,
        `/api/google-places-details?place_id=${encodeURIComponent(first.placeId)}&sessiontoken=${token}`,
      );
      const p = d.place;
      return p && Number.isFinite(p.lat) && Number.isFinite(p.lng) ? p : null;
    },

    carparkPoint: async (id: string) => {
      // The database keeps ids upper-case; the app and this server use lower-case.
      const params = new URLSearchParams({ id: `eq.${id.toUpperCase()}`, select: 'id,name,lat,lng', limit: '1' });
      const res = await fetch(`${URL_BASE}/rest/v1/carparks?${params}`, {
        headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`carparks ${res.status}`);
      const row = ((await res.json()) as { id: string; name: string; lat: number | null; lng: number | null }[])[0];
      return row && row.lat != null && row.lng != null ? { id: row.id, name: row.name, lat: row.lat, lng: row.lng } : null;
    },
  };
}

export default function handler(req: Request): Promise<Response> {
  return handlePublicMcpRequest(req, { deps: URL_BASE && ANON_KEY ? depsFor(req) : null, allow });
}
