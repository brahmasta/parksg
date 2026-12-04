/**
 * POST /api/mcp — admin MCP server (Model Context Protocol, Streamable HTTP).
 *
 * Lets an AI agent review the same metrics as the /admin dashboard. Read-only.
 * The agent sends `Authorization: Bearer <ADMIN_MCP_TOKEN>`; the dashboard's
 * Google sign-in is not used here because an agent cannot hold a one-hour
 * browser token. Unset or short ADMIN_MCP_TOKEN = the endpoint is off (503).
 *
 * Protocol, tools and auth live in _admin/mcp.ts. Setup: docs/admin-mcp.md.
 */
import { ADMIN_EMAILS } from './_admin/auth';
import { SB_URL, sbHeaders, hasServiceConfig } from './_admin/db';
import { handleMcpRequest } from './_admin/mcp';

export const config = { runtime: 'edge' };

export default function handler(req: Request): Promise<Response> {
  return handleMcpRequest(req, {
    token: process.env.ADMIN_MCP_TOKEN || '',
    deps: hasServiceConfig() ? { sbUrl: SB_URL, sbHeaders, adminEmails: ADMIN_EMAILS } : null,
  });
}
