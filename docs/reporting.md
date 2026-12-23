# Reporting without the owner's own activity

The weekly product brief and any ad-hoc usage query should read the `reporting`
schema, not `public`:

| Instead of | Read |
| --- | --- |
| `public.search_events` | `reporting.search_events` |
| `public.app_events` | `reporting.app_events` |
| `public.visits` | `reporting.visits` |
| `public.saved_carparks` | `reporting.saved_carparks` |

Each view has the same columns as its table, minus rows from internal accounts
and their devices. Everything else (`carparks`, `rate_rows`, `ingest_runs`,
user reports) is read from `public` as before.

## Counting carpark opens and navigation

Between 19 December 2026 and the fix in migration 021, opening a result card and
tapping its directions were stored only as `ui_click`. Apps on 1.2.0 keep doing
so until they update. Do not filter on `name` for those two steps; use the
function that reads the old clicks as the steps they were:

```sql
select count(distinct client_id)
from reporting.app_events
where public.funnel_event_name(name, props) = 'navigate_clicked'
  and created_at > now() - interval '7 days';
```

It works for counting devices. For counting taps on `carpark_viewed` it is only
approximate, because the old clicks did not tell opening a card from closing it.

## Who is internal

Two tables, filled by hand in the Supabase SQL editor. They are deliberately
not seeded by a migration, so no email or device id is committed here.

```sql
-- an account: its user id and every device it has signed in on are left out
insert into reporting.internal_accounts (email, note) values ('owner@example.com', 'owner');

-- a device that never signed in (client_id from search_events / app_events)
insert into reporting.internal_devices (client_id, note) values ('<client_id>', 'test phone');
```

Emails are stored lower-case. A device joins the excluded set the first time
the account signs in on it, and its earlier signed-out activity goes with it.
A device that has never been signed in is only excluded once it is added to
`internal_devices`.

## Access

The schema is not exposed through PostgREST and the `anon` / `authenticated`
roles have no rights on it, so it cannot be read with the public anon key. Use
the service role or the SQL editor. See `db/migrations/020_reporting_excludes_internal.sql`.

The admin dashboard's "Exclude admin" toggle is separate: it passes
`ADMIN_EMAILS` to the `admin_*` functions and does not use these tables.
