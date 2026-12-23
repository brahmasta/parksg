-- Migration: count result-card opens and directions, split navigation by how
--            people arrived, and report why searches failed
--
-- WHY
--
-- 1. The 19 Dec 2026 redesign (#59) opens a carpark inside the results list and
--    puts the directions links on the card. Those taps were stored only as
--    ui_click (`result_card`, `best_pick`, `navigate_google|apple|waze`), so the
--    funnel's last two steps missed them and navigation looked as if it fell.
--    funnel_event_name() reads those clicks as the steps they were. Nothing
--    stored is changed: past weeks are corrected when they are read, and app
--    installs still running 1.2.0 stay counted until they update.
--
--    The fixed client logs carpark_viewed / navigate_clicked itself and tags
--    these controls `result_card_open` / `card_navigate`, so one tap is never
--    counted twice. `best_pick` keeps its tag, which is safe because the funnel
--    counts devices, not taps. Two limits of the old clicks: closing a card was
--    logged the same as opening it, and opening one from a map pin was not
--    logged at all.
--
-- 2. The funnel only follows devices that searched first, so people who came
--    straight to a carpark page were left out of "navigated". `navigation` in
--    admin_traffic_analytics counts every navigating device once, by path.
--
-- 3. search_failed has carried `reason` and `query` since #39, but no report
--    returned them. admin_event_analytics now has `search_failures`.
--
-- Signatures are unchanged, so `create or replace` replaces rather than
-- overloads, and existing keys keep their shape. Otherwise the bodies are those
-- of 009 and 011.
--
-- Apply via the Supabase SQL editor, psql, or the MCP apply_migration.

begin;

-- The funnel step an event counts as; any other event keeps its own name.
create or replace function public.funnel_event_name(p_name text, p_props jsonb)
returns text
language sql
immutable
as $function$
  select case
    when p_name <> 'ui_click' then p_name
    when p_props->>'target' in ('navigate_google', 'navigate_apple', 'navigate_waze') then 'navigate_clicked'
    when p_props->>'target' in ('result_card', 'best_pick') then 'carpark_viewed'
    else p_name
  end;
$function$;

revoke all on function public.funnel_event_name(text, jsonb) from public, anon, authenticated;
grant execute on function public.funnel_event_name(text, jsonb) to service_role, postgres;

create or replace function public.admin_traffic_analytics(
  p_days integer default 30,
  p_exclude_emails text[] default '{}'::text[]
)
returns jsonb
language sql
stable security definer
set search_path to 'public'
as $function$
  with
  win as (select greatest(coalesce(p_days, 30), 1) as days),
  -- Everything is bucketed on Singapore calendar dates, not UTC.
  sg as (select (now() at time zone 'Asia/Singapore')::date as today),
  bounds as (
    select (select today from sg) - ((select days from win) - 1) as first_day,
           (select today from sg) as last_day
  ),
  cal as (
    select generate_series((select first_day from bounds),
                           (select last_day from bounds),
                           interval '1 day')::date as day
  ),
  -- Today is in-flight: it belongs in the chart but must not drag the mean down.
  cal_full as (select day from cal where day < (select today from sg)),
  n_full as (select greatest(count(*), 1) as n from cal_full),

  -- Admin exclusion (same contract as admin_analytics) ------------------------
  excl_users as (
    select id from public.profiles
    where array_length(p_exclude_emails, 1) is not null
      and lower(email) = any (select lower(e) from unnest(p_exclude_emails) e)
  ),
  excl_clients as (
    select distinct client_id from (
      select client_id from public.visits        where user_id in (select id from excl_users)
      union
      select client_id from public.search_events where user_id in (select id from excl_users)
      union
      select client_id from public.app_events    where user_id in (select id from excl_users)
    ) c where client_id is not null
  ),

  -- Calendar-bounded source sets, each carrying its SGT day -------------------
  v_all as (
    select v.*, (v.created_at at time zone 'Asia/Singapore')::date as sg_day
    from public.visits v
    where (v.created_at at time zone 'Asia/Singapore')::date
            between (select first_day from bounds) and (select last_day from bounds)
      and v.client_id is not null
      and v.client_id not in (select client_id from excl_clients)
      and (v.user_id is null or v.user_id not in (select id from excl_users))
  ),
  s_all as (
    select s.*, (s.created_at at time zone 'Asia/Singapore')::date as sg_day
    from public.search_events s
    where (s.created_at at time zone 'Asia/Singapore')::date
            between (select first_day from bounds) and (select last_day from bounds)
      and s.client_id is not null
      and s.client_id not in (select client_id from excl_clients)
  ),
  e_all as (
    select e.*, (e.created_at at time zone 'Asia/Singapore')::date as sg_day
    from public.app_events e
    where (e.created_at at time zone 'Asia/Singapore')::date
            between (select first_day from bounds) and (select last_day from bounds)
      and e.client_id is not null
      and e.client_id not in (select client_id from excl_clients)
      and (e.user_id is null or e.user_id not in (select id from excl_users))
  ),

  -- Signals -------------------------------------------------------------------
  searchers as (select distinct client_id from s_all),
  -- Only gestures. app_open / carpark_viewed / results_viewed are excluded
  -- outright because all three can fire without anyone touching anything, and
  -- `auto` drops the tagged ones belt-and-braces.
  actors as (
    select distinct client_id from e_all
    where name in (
      'ui_click', 'navigate_clicked', 'carpark_saved', 'destination_saved',
      'filter_applied', 'view_mode_changed', 'stay_planner_used',
      'checkin_submitted', 'inaccuracy_reported', 'carpark_add_started',
      'carpark_add_submitted', 'edit_suggested', 'sign_in_started',
      'sign_in_completed', 'install_accepted', 'search_submitted'
    )
    and coalesce(props->>'auto', '') <> 'true'
  ),
  client_facts as (
    select
      v.client_id,
      count(*)                                         as visits,
      bool_or(v.path is null or v.path = '/')          as ever_root,
      bool_or(v.user_id is not null)                   as signed_in,
      (array_agg(public.traffic_source_bucket(v.referrer) order by v.created_at))[1] as source,
      (array_agg(coalesce(v.device,'unknown') order by v.created_at))[1]             as device
    from v_all v group by v.client_id
  ),
  classified as (
    select
      cf.*,
      (cf.client_id in (select client_id from searchers)) as searched,
      (cf.client_id in (select client_id from actors))    as acted,
      case
        -- A positive signal that a person is present.
        when cf.ever_root
          or cf.visits > 1
          or cf.signed_in
          or cf.client_id in (select client_id from actors)
          then 'person'
        -- The crawler signature: arrived direct, straight to a deep page, once,
        -- did nothing.
        when cf.source = 'direct' and cf.visits = 1
          then 'automated'
        -- Mostly search-engine deep landings. Could be a person who read the
        -- rate and left happy; could be a bot. Never merged into either.
        else 'uncertain'
      end as class
    from client_facts cf
  ),
  people as (select * from classified where class = 'person'),
  bots   as (select * from classified where class = 'automated'),

  -- Per-day series, split by class -------------------------------------------
  day_people as (
    select c.day,
      count(distinct v.client_id) as dau,
      count(v.id)                 as visits
    from cal c
    left join v_all v on v.sg_day = c.day
                     and v.client_id in (select client_id from people)
    group by c.day
  ),
  day_bots as (
    select c.day,
      count(distinct v.client_id) as dau,
      count(v.id)                 as visits
    from cal c
    left join v_all v on v.sg_day = c.day
                     and v.client_id in (select client_id from bots)
    group by c.day
  ),
  day_searches as (
    select c.day, count(s.id) as searches
    from cal c
    left join s_all s on s.sg_day = c.day
                     and s.client_id in (select client_id from people)
    group by c.day
  ),

  -- Funnel, over the INSTRUMENTED cohort only ---------------------------------
  -- app_events began on a specific date; visits and search_events go back
  -- months. Measuring steps 1-2 against all history and steps 3-5 against
  -- app_events produced a "-341 dropped off" that described missing data, not
  -- abandonment. The denominator is now clients that actually emitted an
  -- app_open, so every step is measured over the same population.
  instr as (
    select client_id from e_all where name = 'app_open'
    group by client_id
  ),
  instr_people as (
    select i.client_id from instr i
    where i.client_id in (select client_id from people)
  ),
  fx as (
    select
      e.client_id,
      min(e.created_at) filter (where e.name = 'app_open')         as s1,
      min(e.created_at) filter (where e.name = 'search_submitted'
                                  and coalesce(e.props->>'auto','') <> 'true') as s2,
      min(e.created_at) filter (where e.name = 'results_viewed'
                                  and coalesce(e.props->>'auto','') <> 'true') as s3,
      min(e.created_at) filter (where public.funnel_event_name(e.name, e.props) = 'carpark_viewed'
                                  and coalesce(e.props->>'auto','') <> 'true') as s4,
      min(e.created_at) filter (where public.funnel_event_name(e.name, e.props) = 'navigate_clicked') as s5
    from e_all e
    where e.client_id in (select client_id from instr_people)
    group by e.client_id
  ),
  reach as (
    select
      count(*)                                                          as r1,
      count(*) filter (where s2 >= s1)                                  as r2,
      count(*) filter (where s2 >= s1 and s3 >= s2)                     as r3,
      count(*) filter (where s2 >= s1 and s3 >= s2 and s4 >= s3)        as r4,
      count(*) filter (where s2 >= s1 and s3 >= s2 and s4 >= s3
                         and s5 >= s4)                                  as r5,
      -- The SEO journey a strict funnel cannot see: landed on a carpark page
      -- and navigated, without ever searching.
      count(*) filter (where s2 is null and s4 is not null)             as direct_to_carpark,
      count(*) filter (where s2 is null and s5 is not null)             as direct_to_navigate
    from fx
  ),
  steps as (
    select * from (values
      (1, 'Opened the app'),
      (2, 'Searched a destination'),
      (3, 'Saw results'),
      (4, 'Opened a carpark'),
      (5, 'Used navigation')
    ) as t(step, label)
  ),
  funnel_rows as (
    select st.step, st.label,
      case st.step when 1 then r.r1 when 2 then r.r2 when 3 then r.r3
                   when 4 then r.r4 else r.r5 end as clients,
      r.r1 as top
    from steps st cross join reach r
  ),

  -- Every device that opened directions, not only those that finished the
  -- strict funnel above. Each device is counted once, by its FIRST navigation
  -- in the window, so the paths always add up to the total. The path is read
  -- from what the same visit (session) did before that tap:
  --   search        searched for a place
  --   carpark_page  landed on a carpark page from a link and did not search
  --   results_page  landed on a results list from a link (an area page)
  --   other         none of these, e.g. a saved carpark, or a visit that
  --                 began before the window
  navs as (
    select client_id, session_id, created_at, sg_day from e_all
    where public.funnel_event_name(name, props) = 'navigate_clicked'
  ),
  first_nav as (
    select distinct on (client_id) client_id, session_id, created_at
    from navs order by client_id, created_at
  ),
  nav_paths as (
    select
      n.client_id,
      case
        when bool_or(e.name = 'search_submitted') then 'search'
        when bool_or(e.name = 'carpark_viewed' and e.props->>'auto' = 'true') then 'carpark_page'
        when bool_or(e.name = 'results_viewed') then 'results_page'
        else 'other'
      end as path
    from first_nav n
    left join e_all e on e.client_id = n.client_id
                     and e.session_id = n.session_id
                     and e.created_at <= n.created_at
    group by n.client_id
  ),
  nav_path_rows as (
    select p.path, p.ord, count(np.client_id) as clients
    from (values ('search', 1), ('carpark_page', 2), ('results_page', 3), ('other', 4)) as p(path, ord)
    left join nav_paths np on np.path = p.path
    group by p.path, p.ord
  ),
  day_navs as (
    select c.day, count(distinct n.client_id) as clients
    from cal c
    left join navs n on n.sg_day = c.day
    group by c.day
  ),

  -- Sources --------------------------------------------------------------------
  sources as (
    select
      source,
      count(*)                                      as clients,
      sum(visits)                                   as visits,
      count(*) filter (where class = 'person')      as person,
      count(*) filter (where class = 'automated')   as automated,
      count(*) filter (where class = 'uncertain')   as uncertain,
      count(*) filter (where class = 'person' and searched) as searched,
      round(100.0 * count(*) filter (where class = 'person' and searched)
            / nullif(count(*) filter (where class = 'person'), 0), 1) as pct_person_searched
    from classified group by source
  ),

  -- 7-day return rate, people only ---------------------------------------------
  all_activity as (
    select client_id, created_at from public.visits
      where client_id is not null and client_id not in (select client_id from excl_clients)
    union all
    select client_id, created_at from public.app_events
      where client_id is not null and client_id not in (select client_id from excl_clients)
  ),
  first_ever as (
    select client_id, min(created_at) as t0 from all_activity group by client_id
  ),
  eligible as (
    select f.client_id, f.t0 from first_ever f, win
    where f.t0 <= now() - interval '7 days'
      and f.t0 >  now() - (win.days * interval '1 day')
      and f.client_id in (select client_id from people)
  ),
  returned as (
    select distinct e.client_id
    from eligible e
    join all_activity a
      on a.client_id = e.client_id
     and a.created_at >  e.t0 + interval '30 minutes'
     and a.created_at <= e.t0 + interval '7 days'
  )

  select jsonb_build_object(
    'window_days', (select days from win),
    'first_day', (select first_day from bounds),
    'last_day',  (select last_day from bounds),
    'complete_days', (select n from n_full),
    'instrumented_since', (select min(created_at)::date from e_all),

    -- Headline: per-day averages over complete days, people only.
    'people', jsonb_build_object(
      'clients',      (select count(*) from people),
      'engaged',      (select count(*) from people where searched or acted),
      'avg_dau',      (select round(avg(dau)::numeric, 1) from day_people
                        where day in (select day from cal_full)),
      'avg_visits',   (select round(avg(visits)::numeric, 1) from day_people
                        where day in (select day from cal_full)),
      'avg_searches', (select round(avg(searches)::numeric, 1) from day_searches
                        where day in (select day from cal_full)),
      'total_visits', (select coalesce(sum(visits), 0) from people),
      'total_searches', (select count(*) from s_all
                          where client_id in (select client_id from people))
    ),

    'bots', jsonb_build_object(
      'clients',    (select count(*) from bots),
      'avg_dau',    (select round(avg(dau)::numeric, 1) from day_bots
                      where day in (select day from cal_full)),
      'avg_visits', (select round(avg(visits)::numeric, 1) from day_bots
                      where day in (select day from cal_full)),
      'total_visits', (select coalesce(sum(visits), 0) from bots)
    ),

    'uncertain', jsonb_build_object(
      'clients',      (select count(*) from classified where class = 'uncertain'),
      'total_visits', (select coalesce(sum(visits), 0) from classified where class = 'uncertain')
    ),

    -- Raw, unclassified totals — kept so the split always reconciles.
    'totals', jsonb_build_object(
      'clients',    (select count(*) from classified),
      'page_loads', (select count(*) from v_all),
      'searches',   (select count(*) from s_all),
      'events',     (select count(*) from e_all)
    ),

    'series', jsonb_build_object(
      'people_dau',      (select coalesce(jsonb_agg(jsonb_build_object('day', day, 'value', dau)    order by day), '[]') from day_people),
      'people_visits',   (select coalesce(jsonb_agg(jsonb_build_object('day', day, 'value', visits) order by day), '[]') from day_people),
      'people_searches', (select coalesce(jsonb_agg(jsonb_build_object('day', day, 'value', searches) order by day), '[]') from day_searches),
      'bot_visits',      (select coalesce(jsonb_agg(jsonb_build_object('day', day, 'value', visits) order by day), '[]') from day_bots),
      'navigating_devices', (select coalesce(jsonb_agg(jsonb_build_object('day', day, 'value', clients) order by day), '[]') from day_navs)
    ),

    'sources', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'source', source, 'clients', clients, 'visits', visits,
        'person', person, 'automated', automated, 'uncertain', uncertain,
        'searched', searched, 'pct_person_searched', coalesce(pct_person_searched, 0)
      ) order by clients desc), '[]') from sources
    ),

    'funnel', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'step', step, 'label', label, 'clients', clients,
        'pct', case when top > 0 then round((clients::numeric / top) * 100, 1) else 0 end
      ) order by step), '[]') from funnel_rows
    ),
    -- What the funnel is measured over, so the UI can say so instead of
    -- implying that un-instrumented clients abandoned.
    'funnel_basis', jsonb_build_object(
      'cohort', (select count(*) from instr_people),
      'since',  (select min(created_at)::date from e_all),
      'direct_to_carpark',  (select direct_to_carpark from reach),
      'direct_to_navigate', (select direct_to_navigate from reach)
    ),

    -- All navigating devices, split by how the visit arrived. Sums to total.
    'navigation', jsonb_build_object(
      'total', (select count(*) from nav_paths),
      'by_path', (select jsonb_agg(jsonb_build_object('path', path, 'clients', clients) order by ord)
                    from nav_path_rows)
    ),

    'return_7d', jsonb_build_object(
      'eligible', (select count(*) from eligible),
      'returned', (select count(*) from returned),
      'pct', round(100.0 * (select count(*) from returned)
                   / nullif((select count(*) from eligible), 0), 1)
    ),

    'device', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'device', device, 'person', person, 'automated', automated, 'uncertain', uncertain
      ) order by person desc), '[]')
      from (
        select device,
               count(*) filter (where class = 'person')    as person,
               count(*) filter (where class = 'automated') as automated,
               count(*) filter (where class = 'uncertain') as uncertain
        from classified group by device
      ) d
    )
  );
$function$;

revoke all on function public.admin_traffic_analytics(integer, text[])
  from public, anon, authenticated;
grant execute on function public.admin_traffic_analytics(integer, text[])
  to service_role, postgres;

create or replace function public.admin_event_analytics(
  p_days integer default 30,
  p_exclude_emails text[] default '{}'::text[]
)
returns jsonb
language sql
stable security definer
set search_path to 'public'
as $function$
  with
  win as (select greatest(coalesce(p_days, 30), 1) as days),
  excl_users as (
    select id from public.profiles
    where array_length(p_exclude_emails, 1) is not null
      and lower(email) = any (select lower(e) from unnest(p_exclude_emails) e)
  ),
  excl_clients as (
    select distinct client_id from (
      select client_id from public.visits        where user_id in (select id from excl_users)
      union
      select client_id from public.search_events where user_id in (select id from excl_users)
      union
      select client_id from public.app_events    where user_id in (select id from excl_users)
    ) c where client_id is not null
  ),
  f_events as (
    select * from public.app_events e
    where (e.user_id   is null or e.user_id   not in (select id from excl_users))
      and (e.client_id is null or e.client_id not in (select client_id from excl_clients))
  ),
  f_visits as (
    select * from public.visits v
    where (v.user_id   is null or v.user_id   not in (select id from excl_users))
      and (v.client_id is null or v.client_id not in (select client_id from excl_clients))
  ),
  win_e as (
    select e.* from f_events e, win
    where e.created_at > now() - (win.days * interval '1 day')
  ),
  steps as (
    select
      client_id,
      min(created_at) filter (where name = 'app_open')         as s1,
      min(created_at) filter (where name = 'search_submitted') as s2,
      min(created_at) filter (where name = 'results_viewed')   as s3,
      min(created_at) filter (where public.funnel_event_name(name, props) = 'carpark_viewed')   as s4,
      min(created_at) filter (where public.funnel_event_name(name, props) = 'navigate_clicked') as s5
    from win_e
    where client_id is not null
    group by client_id
  ),
  reach as (
    select
      count(*) filter (where s1 is not null)                           as r1,
      count(*) filter (where s1 is not null and s2 >= s1)              as r2,
      count(*) filter (where s1 is not null and s2 >= s1
                         and s3 >= s2)                                 as r3,
      count(*) filter (where s1 is not null and s2 >= s1
                         and s3 >= s2 and s4 >= s3)                    as r4,
      count(*) filter (where s1 is not null and s2 >= s1
                         and s3 >= s2 and s4 >= s3 and s5 >= s4)       as r5
    from steps
  ),
  funnel as (
    select * from (
      values
        (1, 'app_open',         'Opened the app'),
        (2, 'search_submitted', 'Searched a destination'),
        (3, 'results_viewed',   'Saw results'),
        (4, 'carpark_viewed',   'Opened a carpark'),
        (5, 'navigate_clicked', 'Navigated there')
    ) as t(step, name, label)
  ),
  funnel_rows as (
    select
      f.step, f.name, f.label,
      case f.step when 1 then r.r1 when 2 then r.r2 when 3 then r.r3
                  when 4 then r.r4 else r.r5 end as clients,
      r.r1 as top
    from funnel f cross join reach r
  ),
  activity as (
    select client_id, created_at from f_visits where client_id is not null
    union all
    select client_id, created_at from f_events where client_id is not null
  ),
  first_seen as (
    select client_id, min(created_at) as t0 from activity group by client_id
  ),
  cohorts as (
    select client_id, date_trunc('week', t0)::date as cohort
    from first_seen
    where t0 >= date_trunc('week', now()) - interval '7 weeks'
  ),
  act_weeks as (
    select distinct client_id, date_trunc('week', created_at)::date as w from activity
  ),
  cohort_size as (
    select cohort, count(*) as size from cohorts group by cohort
  ),
  cohort_cells as (
    select
      c.cohort,
      ((a.w - c.cohort) / 7)::int as week_offset,
      count(distinct c.client_id) as users
    from cohorts c
    join act_weeks a on a.client_id = c.client_id and a.w >= c.cohort
    group by c.cohort, ((a.w - c.cohort) / 7)::int
  ),
  retention as (
    select
      cs.cohort,
      cs.size,
      coalesce(jsonb_agg(
        jsonb_build_object(
          'week_offset', cc.week_offset,
          'users', cc.users,
          'pct', round((cc.users::numeric / nullif(cs.size, 0)) * 100, 1)
        ) order by cc.week_offset
      ) filter (where cc.week_offset is not null), '[]'::jsonb) as weeks
    from cohort_size cs
    left join cohort_cells cc on cc.cohort = cs.cohort
    group by cs.cohort, cs.size
  ),
  top_events as (
    select name, count(*) as c, count(distinct client_id) as clients
    from win_e group by name order by count(*) desc limit 30
  ),
  by_day as (
    select d.day, count(e.id) as count
    from (
      select generate_series(
        (current_date - ((select days from win) - 1) * interval '1 day')::date,
        current_date, interval '1 day')::date as day
    ) d
    left join win_e e on e.created_at::date = d.day
    group by d.day order by d.day
  ),
  ui_clicks as (
    select
      props->>'target' as target,
      coalesce(props->>'screen', 'unknown') as screen,
      count(*) as c,
      count(distinct client_id) as clients,
      max(created_at) as last_seen
    from win_e
    where name = 'ui_click' and nullif(props->>'target', '') is not null
    group by 1, 2
    order by count(*) desc
    limit 200
  ),
  providers as (
    select coalesce(props->>'provider', substring(props->>'target' from '^navigate_(.*)$'), 'unknown') as provider,
           count(*) as c
    from win_e where public.funnel_event_name(name, props) = 'navigate_clicked'
    group by 1 order by count(*) desc limit 10
  ),
  failures as (
    select
      client_id, created_at,
      coalesce(nullif(props->>'reason', ''), 'unknown') as reason,
      nullif(trim(props->>'query'), '') as query
    from win_e where name = 'search_failed'
  ),
  failure_reasons as (
    select reason, count(*) as c, count(distinct client_id) as clients
    from failures group by reason
  ),
  -- Spelling variants are merged the way the top searches are (013).
  failure_queries as (
    select
      mode() within group (order by query) as query,
      reason, count(*) as c, count(distinct client_id) as clients, max(created_at) as last_seen
    from failures where query is not null
    group by public.search_key(query), reason
    order by count(*) desc, max(created_at) desc limit 50
  )
  select jsonb_build_object(
    'window_days', (select days from win),
    -- How long the dashboard has actually been watching. Without this, an
    -- unused feature and an unobserved one look identical.
    'tracking', jsonb_build_object(
      'first_event_at', (select min(created_at) from f_events),
      'first_click_at', (select min(created_at) from f_events where name = 'ui_click'),
      'ui_clicks',      (select count(*) from win_e where name = 'ui_click'),
      -- Age is computed here rather than in the browser: the server owns the
      -- clock, and Date.now() in a React render is impure (unstable across
      -- re-renders, and the compiler rejects it).
      'hours_tracked',  (select round(extract(epoch from (now() - min(created_at))) / 3600.0, 1)
                           from f_events where name = 'ui_click')
    ),
    'totals', jsonb_build_object(
      'events',   (select count(*) from win_e),
      'clients',  (select count(distinct client_id) from win_e where client_id is not null),
      'sessions', (select count(distinct session_id) from win_e where session_id is not null)
    ),
    'funnel', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'step', step, 'name', name, 'label', label, 'clients', clients,
        'pct_of_top', case when top > 0
                           then round((clients::numeric / top) * 100, 1)
                           else 0 end
      ) order by step), '[]') from funnel_rows
    ),
    'retention', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'cohort', cohort, 'size', size, 'weeks', weeks
      ) order by cohort desc), '[]') from retention
    ),
    'top_events', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', name, 'count', c, 'clients', clients
      ) order by c desc), '[]') from top_events
    ),
    'events_by_day', (
      select coalesce(jsonb_agg(jsonb_build_object('day', day, 'count', count) order by day), '[]')
      from by_day
    ),
    'ui_clicks', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'target', target, 'screen', screen, 'count', c,
        'clients', clients, 'last_seen', last_seen
      ) order by c desc), '[]') from ui_clicks
    ),
    'navigate_providers', (
      select coalesce(jsonb_agg(jsonb_build_object('provider', provider, 'count', c) order by c desc), '[]')
      from providers
    ),
    -- Searches that ended without a list (src/lib/searchFailure.ts), so a
    -- broken lookup can be told from a place that is not found.
    'search_failures', jsonb_build_object(
      'count',   (select count(*) from failures),
      'clients', (select count(distinct client_id) from failures),
      'by_reason', (select coalesce(jsonb_agg(jsonb_build_object(
        'reason', reason, 'count', c, 'clients', clients) order by c desc), '[]') from failure_reasons),
      'queries', (select coalesce(jsonb_agg(jsonb_build_object(
        'query', query, 'reason', reason, 'count', c, 'clients', clients, 'last_seen', last_seen
      ) order by c desc, last_seen desc), '[]') from failure_queries)
    )
  );
$function$;

revoke all on function public.admin_event_analytics(integer, text[])
  from public, anon, authenticated;
grant execute on function public.admin_event_analytics(integer, text[])
  to service_role, postgres;

commit;
