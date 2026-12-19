# Public MCP server

`POST https://wheretopark.sg/mcp` is a [Model Context Protocol](https://modelcontextprotocol.io)
server that lets an AI assistant answer "where should I park near X?" with the
same carparks, estimated prices and live free lots the site shows.

It needs no sign-in and only reads. Everything it returns is already public on
the website. It is separate from the admin server (`/api/mcp`,
[admin-mcp.md](admin-mcp.md)), which needs a token and returns metrics.

## Tools

| Tool | What it returns | Arguments |
| --- | --- | --- |
| `find_parking` | Carparks within about 600 m of a place, ranked as on the site (the destination's own carpark first, then cheapest): estimated cost for the stay, walking time, live free lots, height limit, EV chargers, today's rates and a link | `place` (name, address or postcode) or `lat` + `lng`; `hours` (0.5 to 24, default 2); `start` (Singapore time `YYYY-MM-DDTHH:mm`, within a week); `limit` (1 to 10, default 5) |
| `get_carpark` | One carpark by id: the same fields, without walking time | `id` (from `find_parking`); `hours`; `start` |

Both call `GET /api/car/nearby`, the route behind CarPlay and Android Auto, so
prices and ranking are the site's own (`estCostForStay`, `selectResultsView`).

What the answers always carry:

- `price_note`: "Prices are estimates. Check the signs at the carpark." The
  server instructions and each tool description tell the assistant to repeat it.
- `null` for a cost or lot count that is not known. Nothing is filled in.
- A `url` that opens the carpark on wheretopark.sg. It includes the
  destination only when the user searched a named place. Coordinates passed in
  directly may be the user's own location, so they are never put in a link.

## Place search

`place` is matched against the curated areas (`src/lib/seoAreas.ts`) first.
Anything else goes through the site's own Google Places routes
(`/api/google-places-autocomplete`, then `/api/google-places-details` for the
first suggestion), tied together with one session token. That lookup is billed
by Google, the same as a search typed on the site.

## Limits

- 30 tool calls per caller per minute, then `429`. The counter lives in one
  server instance's memory, so it slows a single noisy client; it is not a hard
  global limit.
- The hard limit is a Vercel Firewall rule, "Rate limit /mcp" (Project →
  Firewall): 60 requests per IP per minute on `/mcp` and `/api/parking-mcp`,
  then `403` until the minute is over. It lives in the Vercel project, not in
  the code, so it has to be added again if the project is recreated. The rule
  names both paths because a rule on `/mcp` alone does not cover the direct
  address.
- Request body up to 20 kB, batches of up to 5 messages.

## Connecting an assistant

Any MCP client that supports Streamable HTTP works, with no headers or keys.

Claude Code:

```bash
claude mcp add --transport http wheretopark https://wheretopark.sg/mcp
```

Claude (claude.ai or desktop): Settings → Connectors → Add custom connector,
with the URL `https://wheretopark.sg/mcp`.

## Trying it by hand

```bash
curl -s https://wheretopark.sg/mcp -H 'content-type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"find_parking","arguments":{"place":"ION Orchard","hours":2}}}'
```

## Code

- `api/parking-mcp.ts`: the route. Wires the tools to the site's own routes.
- `api/_mcp/public.ts`: protocol, tools, rate limiter. No env or network, so
  `api/_mcp/public.test.ts` tests it with stubs.
- `vercel.json`: rewrites `/mcp` to `/api/parking-mcp`.
