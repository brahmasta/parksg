/**
 * Response for when the database can't be read. 503 with Retry-After tells
 * search engines to keep the page and come back; a 404, or a page with no
 * carparks on it, would tell them it is gone. Never cached, so the page is
 * back as soon as the database is.
 */
export function unavailable(): Response {
  return new Response(
    '<!doctype html><meta charset="utf-8"><title>Temporarily unavailable</title>' +
      '<p>Carpark data is unavailable right now. Please try again later. <a href="/">Go to wheretopark.sg →</a></p>',
    {
      status: 503,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
        'retry-after': '3600',
      },
    },
  );
}
