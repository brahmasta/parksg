/**
 * Public MCP server core: the protocol handling and the two read-only tools
 * behind POST /mcp (see docs/public-mcp.md).
 *
 * Lets an AI assistant answer "where should I park near X?" with the same
 * carparks, estimated prices and live free lots the site shows. No sign-in:
 * everything here is already public on the website. It only reads.
 *
 * Kept free of env and network (everything arrives through `PublicDeps`) so
 * it is unit-tested directly with stubs. The admin server (api/_admin/mcp.ts)
 * is a separate endpoint with its own token and tools.
 */
import { SEO_AREAS } from '../../src/lib/seoAreas';

/** One carpark as GET /api/car/nearby returns it (api/_car/results.ts). */
export type NearbyCarpark = {
  id: string;
  name: string;
  subtitle: string;
  lat: number;
  lng: number;
  distanceM: number;
  walkMin: number;
  cost: number | null;
  lotsAvailable: number | null;
  lotsTotal: number | null;
  heightLimitM: number | null;
  evAvailable: number | null;
  evTotal: number | null;
  evOperators: string[];
  motorcycle: boolean;
  heavy: boolean;
  rateLines: string[];
};

export type NearbyQuery = { lat: number; lng: number; hours: number; start?: string; limit: number; label?: string };
export type Place = { label: string; address?: string; lat: number; lng: number };

export type PublicDeps = {
  /** Ranked, priced carparks around a point. Throws when the data is unavailable. */
  nearby: (q: NearbyQuery) => Promise<{ live: boolean; carparks: NearbyCarpark[] }>;
  /** A Singapore place name or postcode to a point; null when nothing matches. */
  geocode: (place: string) => Promise<Place | null>;
  /** Where a carpark in our database is; null for an unknown id. */
  carparkPoint: (id: string) => Promise<{ id: string; name: string; lat: number; lng: number } | null>;
  now?: () => number;
};

export const SERVER_INFO = { name: 'wheretopark', title: 'wheretopark.sg', version: '1.0.0' };

/** Newest first. The client's version is echoed back when it is one of these. */
export const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

export const PRICE_NOTE = 'Prices are estimates. Check the signs at the carpark.';

const INSTRUCTIONS =
  'Parking in Singapore from wheretopark.sg: carparks near a place, the estimated cost for a stay, ' +
  'and live free lots where the carpark publishes them. Singapore only. ' +
  'Always tell the user that prices are estimates and to check the signs at the carpark. ' +
  'A null cost or lot count means it is not known: say so, never guess a number. ' +
  'Give the user the carpark url so they can open it on wheretopark.sg.';

type Json = Record<string, unknown>;
type Args = Record<string, unknown>;

/** A failure the agent should see as a tool error rather than a protocol error. */
export class ToolError extends Error {}

// ── Inputs ────────────────────────────────────────────────────────────────

const SG = { latMin: 1.1, latMax: 1.5, lngMin: 103.5, lngMax: 104.1 };
export const inSingapore = (lat: number, lng: number): boolean =>
  Number.isFinite(lat) && Number.isFinite(lng) && lat >= SG.latMin && lat <= SG.latMax && lng >= SG.lngMin && lng <= SG.lngMax;

const num = (v: unknown): number => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN);

/** Half-hour steps from 0.5 to 24, as the site's stay picker. */
export function clampHours(v: unknown): number {
  const n = num(v);
  return Math.min(24, Math.max(0.5, Math.round((Number.isFinite(n) ? n : 2) * 2) / 2));
}

export function clampLimit(v: unknown): number {
  const n = Math.trunc(num(v));
  return Math.min(10, Math.max(1, Number.isFinite(n) ? n : 5));
}

/** `start` as Singapore time YYYY-MM-DDTHH:mm within a week either side, or undefined for now. */
export function parseStart(v: unknown, nowMs: number): string | undefined {
  if (v == null || v === '') return undefined;
  const t = typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? Date.parse(`${v}:00+08:00`) : NaN;
  if (!Number.isFinite(t) || Math.abs(t - nowMs) > 7 * 86_400_000)
    throw new ToolError('start must be Singapore time as YYYY-MM-DDTHH:mm, within a week of now.');
  return v as string;
}

const norm = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** One of the site's curated areas by name or slug, so common places need no lookup. */
export function knownArea(place: string): Place | null {
  const q = norm(place);
  const a = SEO_AREAS.find((x) => norm(x.name) === q || norm(x.slug) === q);
  return a ? { label: a.name, lat: a.lat, lng: a.lng } : null;
}

// ── Outputs ───────────────────────────────────────────────────────────────

const SITE = 'https://wheretopark.sg';

/**
 * A link that opens this carpark on the site. The destination is added only
 * when the user searched a named place: coordinates passed in directly may be
 * someone's own location, which does not belong in a URL.
 */
export function carparkUrl(id: string, dest?: Place): string {
  const p = new URLSearchParams({ cp: id });
  if (dest) {
    p.set('to', `${dest.lat.toFixed(5)},${dest.lng.toFixed(5)}`);
    p.set('dest', dest.label);
  }
  return `${SITE}/?${p}`;
}

function present(cp: NearbyCarpark, dest?: Place): Json {
  return {
    id: cp.id,
    name: cp.name,
    // The site's second line: an address for some sources, an area or carpark code for others.
    location: cp.subtitle || null,
    walk_minutes: cp.walkMin,
    distance_m: cp.distanceM,
    estimated_cost_sgd: cp.cost,
    free_lots: cp.lotsAvailable,
    total_lots: cp.lotsTotal,
    height_limit_m: cp.heightLimitM,
    ev_chargers_free: cp.evAvailable,
    ev_chargers_total: cp.evTotal,
    ev_providers: cp.evOperators,
    has_motorcycle_lots: cp.motorcycle,
    has_heavy_vehicle_lots: cp.heavy,
    rates_today: cp.rateLines,
    url: carparkUrl(cp.id, dest),
  };
}

const stayOf = (hours: number, start: string | undefined): Json => ({
  hours,
  start: start ? `${start} Singapore time` : 'now',
});

// ── Tools ─────────────────────────────────────────────────────────────────

type Tool = {
  name: string;
  title: string;
  description: string;
  inputSchema: Json;
  run: (args: Args, deps: PublicDeps) => Promise<unknown>;
};

const STAY_PROPS = {
  hours: {
    type: 'number',
    minimum: 0.5,
    maximum: 24,
    default: 2,
    description: 'How long the car will be parked, in hours (0.5 to 24).',
  },
  start: {
    type: 'string',
    description: 'Arrival time in Singapore time as YYYY-MM-DDTHH:mm, within a week of now. Leave out for now.',
  },
};

async function nearby(deps: PublicDeps, q: NearbyQuery) {
  try {
    return await deps.nearby(q);
  } catch {
    throw new ToolError('Carpark data is unavailable right now. Try again in a minute.');
  }
}

export const TOOLS: Tool[] = [
  {
    name: 'find_parking',
    title: 'Find parking near a place',
    description:
      "Carparks within about 600 m of a place in Singapore, ranked as on the site (the destination's own carpark " +
      'first when it has one, then cheapest), with the estimated cost for the ' +
      'stay, walking time, live free lots where published, height limit and EV chargers. Give either `place` ' +
      '(a name, address or postcode) or `lat` and `lng`. Prices are estimates: tell the user to check the ' +
      'signs at the carpark. Null means not known.',
    inputSchema: {
      type: 'object',
      properties: {
        place: { type: 'string', maxLength: 120, description: 'Destination name, address or 6-digit postcode in Singapore.' },
        lat: { type: 'number', description: 'Latitude, if you already have coordinates.' },
        lng: { type: 'number', description: 'Longitude, if you already have coordinates.' },
        ...STAY_PROPS,
        limit: { type: 'integer', minimum: 1, maximum: 10, default: 5, description: 'How many carparks to return.' },
      },
      additionalProperties: false,
    },
    run: async (args, deps) => {
      const nowMs = (deps.now ?? Date.now)();
      const hours = clampHours(args.hours);
      const start = parseStart(args.start, nowMs);
      const limit = clampLimit(args.limit);

      let point: { lat: number; lng: number };
      let named: Place | undefined;
      const lat = num(args.lat);
      const lng = num(args.lng);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        point = { lat, lng };
      } else {
        const place = typeof args.place === 'string' ? args.place.trim().slice(0, 120) : '';
        if (!place) throw new ToolError('Give a place name, or lat and lng.');
        let found: Place | null;
        try {
          found = knownArea(place) ?? (await deps.geocode(place));
        } catch {
          throw new ToolError('Place search is unavailable right now. Try again, or pass lat and lng.');
        }
        if (!found) throw new ToolError(`No place in Singapore found for "${place}". Try a fuller name or a postcode.`);
        named = found;
        point = found;
      }
      if (!inSingapore(point.lat, point.lng)) throw new ToolError('wheretopark.sg covers Singapore only.');

      const res = await nearby(deps, { lat: point.lat, lng: point.lng, hours, start, limit, label: named?.label });
      return {
        destination: named ? { name: named.label, address: named.address ?? null } : { name: null, address: null },
        stay: stayOf(hours, start),
        live_lots: res.live,
        price_note: PRICE_NOTE,
        count: res.carparks.length,
        carparks: res.carparks.map((cp) => present(cp, named)),
      };
    },
  },
  {
    name: 'get_carpark',
    title: 'Carpark details',
    description:
      "One carpark by its id (from find_parking): today's rates, the estimated cost for the stay, live free " +
      'lots where published, height limit and EV chargers. Prices are estimates: tell the user to check the ' +
      'signs at the carpark. Null means not known.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', maxLength: 80, description: 'Carpark id from find_parking, for example "hdb:acb".' },
        ...STAY_PROPS,
      },
      required: ['id'],
      additionalProperties: false,
    },
    run: async (args, deps) => {
      const nowMs = (deps.now ?? Date.now)();
      const hours = clampHours(args.hours);
      const start = parseStart(args.start, nowMs);
      const id = typeof args.id === 'string' ? args.id.trim().toLowerCase() : '';
      if (!/^[a-z0-9_]+:[a-z0-9_.-]{1,64}$/.test(id)) throw new ToolError('Give a carpark id from find_parking.');
      let point;
      try {
        point = await deps.carparkPoint(id);
      } catch {
        throw new ToolError('Carpark data is unavailable right now. Try again in a minute.');
      }
      if (!point) throw new ToolError(`No carpark with id "${id}".`);
      // The same ranked list, centred on the carpark itself, so the price and
      // live lots come from exactly the code the site uses.
      const res = await nearby(deps, { lat: point.lat, lng: point.lng, hours, start, limit: 60 });
      const cp = res.carparks.find((c) => c.id.toLowerCase() === id);
      if (!cp) throw new ToolError(`Details for "${id}" are unavailable right now.`);
      // Walk time and distance mean nothing without a destination.
      const details = present(cp);
      delete details.walk_minutes;
      delete details.distance_m;
      return { stay: stayOf(hours, start), live_lots: res.live, price_note: PRICE_NOTE, carpark: details };
    },
  },
];

// ── JSON-RPC ──────────────────────────────────────────────────────────────

type RpcResponse = { jsonrpc: '2.0'; id: string | number | null; result?: unknown; error?: { code: number; message: string } };

const ok = (id: string | number, result: unknown): RpcResponse => ({ jsonrpc: '2.0', id, result });
const fail = (id: string | number | null, code: number, message: string): RpcResponse => ({
  jsonrpc: '2.0',
  id,
  error: { code, message },
});

/**
 * Answers one JSON-RPC message. Returns null for a notification (or a stray
 * response), which the transport acknowledges with 202 and no body.
 */
export async function handleMessage(msg: unknown, deps: PublicDeps): Promise<RpcResponse | null> {
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return fail(null, -32600, 'Invalid request.');
  const { id, method, params } = msg as { id?: unknown; method?: unknown; params?: unknown };
  if (typeof method !== 'string') {
    return 'result' in msg || 'error' in msg ? null : fail(null, -32600, 'Invalid request.');
  }
  if (typeof id !== 'string' && typeof id !== 'number') return null; // notification
  const p = params && typeof params === 'object' ? (params as Json) : {};

  switch (method) {
    case 'initialize': {
      const asked = typeof p.protocolVersion === 'string' ? p.protocolVersion : '';
      return ok(id, {
        protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
        instructions: INSTRUCTIONS,
      });
    }
    case 'ping':
      return ok(id, {});
    case 'tools/list':
      return ok(id, {
        tools: TOOLS.map((t) => ({
          name: t.name,
          title: t.title,
          description: t.description,
          inputSchema: t.inputSchema,
          annotations: { title: t.title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
        })),
      });
    case 'tools/call': {
      const tool = TOOLS.find((t) => t.name === p.name);
      if (!tool) return fail(id, -32602, `Unknown tool: ${String(p.name).slice(0, 60)}`);
      const args = p.arguments && typeof p.arguments === 'object' ? (p.arguments as Args) : {};
      try {
        const data = await tool.run(args, deps);
        return ok(id, { content: [{ type: 'text', text: JSON.stringify(data) }] });
      } catch (e) {
        // Only our own messages reach the agent; anything else stays in the log.
        if (!(e instanceof ToolError)) console.error(`public mcp ${tool.name}:`, e);
        const message = e instanceof ToolError ? e.message : 'The lookup failed.';
        return ok(id, { content: [{ type: 'text', text: message }], isError: true });
      }
    }
    default:
      return fail(id, -32601, `Method not found: ${method.slice(0, 60)}`);
  }
}

// ── Rate limit ────────────────────────────────────────────────────────────

/**
 * A fixed-window counter per caller. It lives in one server instance's memory,
 * so it slows a single noisy client rather than enforcing a hard global limit;
 * a firewall rule on /mcp is the real backstop (docs/public-mcp.md).
 */
export function createRateLimiter(max: number, windowMs: number, now: () => number = Date.now) {
  const hits = new Map<string, { start: number; n: number }>();
  return (key: string): boolean => {
    const t = now();
    if (hits.size > 5000) for (const [k, v] of hits) if (t - v.start >= windowMs) hits.delete(k);
    const h = hits.get(key);
    if (!h || t - h.start >= windowMs) {
      hits.set(key, { start: t, n: 1 });
      return true;
    }
    h.n += 1;
    return h.n <= max;
  };
}

// ── HTTP transport (Streamable HTTP, stateless, JSON responses) ───────────

const MAX_BODY = 20_000;
const MAX_BATCH = 5;

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type, accept, mcp-protocol-version, mcp-session-id',
  'access-control-max-age': '86400',
};

const reply = (body: unknown, status = 200, extra?: Record<string, string>): Response =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...CORS, ...(extra || {}) },
  });

export async function handlePublicMcpRequest(
  req: Request,
  opts: { deps: PublicDeps | null; allow?: (key: string) => boolean },
): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  // No server-to-client stream and no sessions: POST is the whole transport.
  if (req.method !== 'POST') return reply(fail(null, -32000, 'Use POST.'), 405, { allow: 'POST, OPTIONS' });
  if (!opts.deps) return reply(fail(null, -32000, 'Server not configured.'), 500);

  let body: unknown;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY) return reply(fail(null, -32600, 'Request too large.'), 413);
    body = JSON.parse(text);
  } catch {
    return reply(fail(null, -32700, 'Parse error.'), 400);
  }

  const messages = Array.isArray(body) ? body : [body];
  if (messages.length === 0 || messages.length > MAX_BATCH) return reply(fail(null, -32600, 'Invalid request.'), 400);

  // Only tool calls do real work, so only they count against the limit.
  const calls = messages.filter((m) => m && typeof m === 'object' && (m as Json).method === 'tools/call').length;
  if (calls && opts.allow) {
    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
    for (let i = 0; i < calls; i++) {
      if (!opts.allow(ip))
        return reply(fail(null, -32000, 'Too many requests. Try again in a minute.'), 429, { 'retry-after': '60' });
    }
  }

  const deps = opts.deps;
  if (Array.isArray(body)) {
    const out = (await Promise.all(messages.map((m) => handleMessage(m, deps)))).filter(Boolean);
    return out.length ? reply(out) : reply(null, 202);
  }
  const res = await handleMessage(body, deps);
  return res ? reply(res) : reply(null, 202);
}
