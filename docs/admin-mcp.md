# Admin MCP server

`POST https://wheretopark.sg/api/mcp` is a [Model Context Protocol](https://modelcontextprotocol.io)
server that gives an AI agent the same numbers as the `/admin` dashboard, so it
can review the metrics without a browser session.

It only reads. There is no tool that approves an edit, changes a feedback
status or writes a carpark; those stay in the dashboard.

## Tools

| Tool | What it returns | Arguments |
| --- | --- | --- |
| `get_usage_overview` | Daily active devices and searches, device split, referrers, registered accounts, top searches | `days` (1–90, default 30), `exclude_admin` (default true) |
| `get_traffic_audit` | Human vs automated visitors, traffic sources, daily series, 7-day return rate, and `navigation`: every device that opened directions, split by how it arrived | same |
| `get_event_funnel` | App-event funnel and feature usage, including the `/beta` 3D map, and `search_failures`: failed searches by reason and query | same |
| `get_data_health` | Rate freshness per source, latest ingest runs, and an `ok` / `review` / `stale` verdict each | none |
| `get_review_queue` | Counts of new inaccuracy reports, new app feedback and pending community edits | none |
| `list_feedback` | Recent feedback or inaccuracy reports, newest first | `kind` (`app` / `reports`), `status`, `limit` (max 100) |

`exclude_admin` passes `ADMIN_EMAILS` to the `admin_*` functions, the same as
the dashboard's "Exclude admin" toggle, and each result states whether it was
applied. `list_feedback` removes the sender's email, ids and user agent before
anything is returned.

## Setup

1. Generate a token: `openssl rand -hex 32`.
2. In Vercel → Project → Settings → Environment Variables, add
   `ADMIN_MCP_TOKEN` with that value (Production), then redeploy.
   `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `ADMIN_EMAILS` are already
   set for the dashboard and are reused.

Without the variable, or with a value under 32 characters, the endpoint
answers 503 and does nothing.

## Connecting an agent

Any MCP client that can send a header works. Keep the token in an environment
variable rather than in a committed file.

Claude Code:

```
claude mcp add --transport http wheretopark-admin https://wheretopark.sg/api/mcp \
  --header "Authorization: Bearer $WTP_ADMIN_MCP_TOKEN"
```

Or in a `.mcp.json` (the variable is expanded at start-up):

```json
{
  "mcpServers": {
    "wheretopark-admin": {
      "type": "http",
      "url": "https://wheretopark.sg/api/mcp",
      "headers": { "Authorization": "Bearer ${WTP_ADMIN_MCP_TOKEN}" }
    }
  }
}
```

Connector screens that only offer OAuth sign-in (no custom header) cannot
connect: this server has no OAuth flow.

Quick check from a terminal:

```
curl -s https://wheretopark.sg/api/mcp \
  -H "Authorization: Bearer $WTP_ADMIN_MCP_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

## Notes

- The token grants read access to all admin metrics. To revoke it, change or
  remove `ADMIN_MCP_TOKEN` and redeploy.
- Transport is stateless Streamable HTTP: one JSON response per POST, no
  sessions and no event stream (GET answers 405).
- Search labels and feedback messages are typed by the public. The server
  tells the agent to treat them as data, not instructions.
- Code: `api/mcp.ts` (route), `api/_admin/mcp.ts` (protocol, tools, auth),
  `api/_admin/mcp.test.ts`.
