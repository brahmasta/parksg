/**
 * Vercel Edge SSR: /features, /faq, /contact and /search.
 *
 * Serves the built SPA shell with the page's own title, description and
 * heading injected, and on /faq every question plus FAQPage structured data.
 * Humans get the live React app, which replaces `#root` on mount.
 */

import { isInfoPage, renderInfoPage } from './_seo/render';
import { injectShell } from './_seo/shell';

export const config = { runtime: 'edge' };

export default async function handler(req: Request): Promise<Response> {
  const kind = new URL(req.url).searchParams.get('page');
  if (!isInfoPage(kind)) return new Response('Not found', { status: 404 });
  const page = renderInfoPage(kind);
  const injected = await injectShell(req, { head: page.head, body: page.body });
  return new Response(injected ?? page.html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400',
    },
  });
}
