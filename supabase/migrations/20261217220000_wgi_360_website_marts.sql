-- Client registry, Website marts, and the refresh that rebuilds them from each client's raw Airbyte schemas.

create table if not exists public.wgi_360_clients (
  id text primary key,
  name text not null,
  status text not null default 'onboarding',
  site_hosts text[] not null default '{}',
  spam_hosts text[] not null default '{}',
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint wgi_360_clients_id_check check (id ~ '^[a-z][a-z0-9_]{1,30}$'),
  constraint wgi_360_clients_status_check check (status in ('onboarding', 'pilot', 'live', 'paused'))
);

create table if not exists public.wgi_360_client_sources (
  client_id text not null references public.wgi_360_clients (id) on delete cascade,
  source text not null,
  raw_schema text not null,
  connection_key text,
  primary key (client_id, source),
  constraint wgi_360_client_sources_schema_check check (raw_schema ~ '^raw_[a-z0-9_]+$')
);

create table if not exists public.wgi_360_web_traffic (
  client_id text not null references public.wgi_360_clients (id) on delete cascade,
  day date not null,
  channel text not null,
  sessions bigint not null,
  engaged bigint not null,
  primary key (client_id, day, channel),
  constraint wgi_360_web_traffic_channel_check check (channel in ('organic', 'paid', 'ai', 'referral', 'direct'))
);

create table if not exists public.wgi_360_web_views (
  client_id text not null references public.wgi_360_clients (id) on delete cascade,
  day date not null,
  site_views bigint not null,
  spam_views bigint not null,
  primary key (client_id, day)
);

create table if not exists public.wgi_360_web_events (
  client_id text not null references public.wgi_360_clients (id) on delete cascade,
  day date not null,
  forms bigint not null,
  phone bigint not null,
  downloads bigint not null,
  primary key (client_id, day)
);

create table if not exists public.wgi_360_web_page_views (
  client_id text not null references public.wgi_360_clients (id) on delete cascade,
  day date not null,
  path text not null,
  views bigint not null,
  primary key (client_id, day, path)
);

create table if not exists public.wgi_360_web_page_search (
  client_id text not null references public.wgi_360_clients (id) on delete cascade,
  day date not null,
  path text not null,
  clicks bigint not null,
  impressions bigint not null,
  primary key (client_id, day, path)
);

create table if not exists public.wgi_360_web_crawl_pages (
  id bigint generated always as identity primary key,
  client_id text not null references public.wgi_360_clients (id) on delete cascade,
  path text not null,
  kind text not null,
  status_code integer,
  response_seconds numeric,
  has_meta boolean,
  title text,
  h1 integer,
  words integer,
  inlinks integer,
  kb integer,
  constraint wgi_360_web_crawl_pages_kind_check check (kind in ('html', 'image'))
);
create index if not exists wgi_360_web_crawl_pages_client_idx on public.wgi_360_web_crawl_pages (client_id, kind);

create table if not exists public.wgi_360_web_crawls (
  client_id text primary key references public.wgi_360_clients (id) on delete cascade,
  crawled_on date,
  row_count integer,
  redirects integer not null,
  broken integer not null
);

create table if not exists public.wgi_360_refresh_log (
  client_id text not null references public.wgi_360_clients (id) on delete cascade,
  mart text not null,
  refreshed_at timestamptz not null,
  loaded_at timestamptz,
  row_counts jsonb not null default '{}'::jsonb,
  primary key (client_id, mart)
);

do $$
declare
  name text;
begin
  foreach name in array array[
    'wgi_360_clients', 'wgi_360_client_sources', 'wgi_360_web_traffic', 'wgi_360_web_views', 'wgi_360_web_events',
    'wgi_360_web_page_views', 'wgi_360_web_page_search', 'wgi_360_web_crawl_pages', 'wgi_360_web_crawls', 'wgi_360_refresh_log'
  ] loop
    execute format('alter table public.%I enable row level security', name);
    execute format('revoke all on table public.%I from public, anon, authenticated', name);
    execute format('grant select on table public.%I to service_role', name);
  end loop;
end $$;
grant insert, update, delete on table public.wgi_360_clients, public.wgi_360_client_sources to service_role;

insert into public.wgi_360_clients (id, name, status, site_hosts, spam_hosts, settings) values (
  'pq', 'Precision Quincy', 'pilot',
  array['precisionquincy.com', 'pqovens.com'],
  array['infratrol.com'],
  '{"website": {"title_suffixes": ["Precision Quincy", "PQ Ovens"], "spam_from": "2026-10-29", "domain_move": "2026-10-29"}}'::jsonb
) on conflict (id) do nothing;

insert into public.wgi_360_client_sources (client_id, source, raw_schema, connection_key) values
  ('pq', 'ga4', 'raw_pq_ga4', 'pq-ga4'),
  ('pq', 'gsc', 'raw_pq_gsc', 'pq-gsc'),
  ('pq', 'google_ads', 'raw_pq_google_ads', 'pq-google-ads'),
  ('pq', 'bing_ads', 'raw_pq_bing_ads', 'pq-bing-ads'),
  ('pq', 'hubspot', 'raw_pq_hubspot', 'pq-hubspot'),
  ('pq', 'hubspot_reporting', 'raw_pq_hubspot_reporting', 'pq-reporting'),
  ('pq', 'gtm', 'raw_pq_gtm', 'pq-gtm'),
  ('pq', 'linkedin_ads', 'raw_pq_linkedin_ads', 'pq-linkedin-ads'),
  ('pq', 'linkedin_pages', 'raw_pq_linkedin_pages', 'pq-linkedin-pages'),
  ('pq', 'linkedin_organic', 'raw_pq_linkedin_organic', null),
  ('pq', 'bing_webmaster', 'raw_pq_bing_webmaster_tools', null),
  ('pq', 'semrush', 'raw_pq_semrush', null),
  ('pq', 'screaming_frog', 'raw_pq_screaming_frog', null)
on conflict (client_id, source) do nothing;

-- Transform functions live outside the Data API.
create schema if not exists wgi_360;
revoke all on schema wgi_360 from public, anon, authenticated;

create or replace function wgi_360.day(value text) returns date
language sql immutable set search_path = '' as $$
  select case when value ~ '^\d{8}$' then to_date(value, 'YYYYMMDD') else value::date end
$$;

create or replace function wgi_360.page_path(url text) returns text
language sql immutable set search_path = '' as $$
  select coalesce(nullif(lower(rtrim(split_part(split_part(regexp_replace(coalesce(url, ''), '^https?://[^/]+', ''), '#', 1), '?', 1), '/')), ''), '/')
$$;

create or replace function wgi_360.channel(source text, medium text) returns text
language sql immutable set search_path = '' as $$
  select case
    when source ilike '%chatgpt%' or source ilike '%perplexity%' or source ilike '%gemini%' or source ilike '%copilot%' or source ilike '%claude%' then 'ai'
    when medium in ('cpc', 'ppc', 'paid') then 'paid'
    when medium = 'organic' then 'organic'
    when source = '(direct)' then 'direct'
    else 'referral'
  end
$$;

create or replace function wgi_360.site_host(host text, hosts text[]) returns boolean
language sql immutable set search_path = '' as $$
  select exists (select 1 from unnest(hosts) as item where host like '%' || item)
$$;

create or replace function wgi_360.spam_host(host text, hosts text[]) returns boolean
language sql immutable set search_path = '' as $$
  select exists (select 1 from unnest(hosts) as item where host like '%' || item || '%')
$$;

create or replace function wgi_360.raw_schema(p_client text, p_source text, p_table text) returns text
language sql stable set search_path = '' as $$
  select raw_schema from public.wgi_360_client_sources
  where client_id = p_client and source = p_source and to_regclass(format('%I.%I', raw_schema, p_table)) is not null
$$;

create or replace function wgi_360.website_loaded_at(p_client text) returns timestamptz
language plpgsql stable set search_path = '' as $$
declare
  ga4 text := wgi_360.raw_schema(p_client, 'ga4', 'pages');
  gsc text := wgi_360.raw_schema(p_client, 'gsc', 'search_analytics_by_page');
  crawl text := wgi_360.raw_schema(p_client, 'screaming_frog', 'crawl_runs');
  latest timestamptz;
  part timestamptz;
begin
  if ga4 is not null then
    execute format(
      'select greatest((select max(_airbyte_extracted_at) from %1$I.pages), (select max(_airbyte_extracted_at) from %1$I.events_report), (select max(_airbyte_extracted_at) from %1$I.traffic_acquisition_session_source_medium_report))',
      ga4
    ) into part;
    latest := greatest(latest, part);
  end if;
  if gsc is not null then
    execute format('select max(_airbyte_extracted_at) from %I.search_analytics_by_page', gsc) into part;
    latest := greatest(latest, part);
  end if;
  if crawl is not null then
    execute format('select max(imported_at) from %I.crawl_runs', crawl) into part;
    latest := greatest(latest, part);
  end if;
  return latest;
end $$;

create or replace function wgi_360.refresh_website(p_client text) returns jsonb
language plpgsql set search_path = '' as $$
declare
  client public.wgi_360_clients%rowtype;
  ga4 text := wgi_360.raw_schema(p_client, 'ga4', 'pages');
  gsc text := wgi_360.raw_schema(p_client, 'gsc', 'search_analytics_by_page');
  crawl text := wgi_360.raw_schema(p_client, 'screaming_frog', 'pages');
  counts jsonb := '{}'::jsonb;
  touched bigint;
begin
  select * into client from public.wgi_360_clients where id = p_client;
  if not found then
    raise exception 'Unknown client %', p_client;
  end if;

  delete from public.wgi_360_web_traffic where client_id = p_client;
  delete from public.wgi_360_web_views where client_id = p_client;
  delete from public.wgi_360_web_events where client_id = p_client;
  delete from public.wgi_360_web_page_views where client_id = p_client;
  delete from public.wgi_360_web_page_search where client_id = p_client;
  delete from public.wgi_360_web_crawl_pages where client_id = p_client;
  delete from public.wgi_360_web_crawls where client_id = p_client;

  if ga4 is not null then
    execute format($sql$
      insert into public.wgi_360_web_traffic (client_id, day, channel, sessions, engaged)
      select $1, wgi_360.day(date), wgi_360.channel("sessionSource", "sessionMedium"), sum(sessions), sum("engagedSessions")
      from %I.traffic_acquisition_session_source_medium_report
      group by 2, 3
    $sql$, ga4) using p_client;
    get diagnostics touched = row_count;
    counts := counts || jsonb_build_object('traffic', touched);

    execute format($sql$
      insert into public.wgi_360_web_views (client_id, day, site_views, spam_views)
      select $1, wgi_360.day(date),
        coalesce(sum("screenPageViews") filter (where wgi_360.site_host("hostName", $2)), 0),
        coalesce(sum("screenPageViews") filter (where wgi_360.spam_host("hostName", $3)), 0)
      from %I.pages
      group by 2
    $sql$, ga4) using p_client, client.site_hosts, client.spam_hosts;
    get diagnostics touched = row_count;
    counts := counts || jsonb_build_object('views', touched);

    execute format($sql$
      insert into public.wgi_360_web_events (client_id, day, forms, phone, downloads)
      select $1, wgi_360.day(date),
        coalesce(sum("eventCount") filter (where "eventName" = 'hubspot_form_submission'), 0),
        coalesce(sum("eventCount") filter (where "eventName" = 'phone_number_click'), 0),
        coalesce(sum("eventCount") filter (where "eventName" = 'file_download'), 0)
      from %I.events_report
      group by 2
    $sql$, ga4) using p_client;
    get diagnostics touched = row_count;
    counts := counts || jsonb_build_object('events', touched);

    execute format($sql$
      insert into public.wgi_360_web_page_views (client_id, day, path, views)
      select $1, wgi_360.day(date), wgi_360.page_path("pagePathPlusQueryString"), sum("screenPageViews")
      from %I.pages
      where wgi_360.site_host("hostName", $2)
      group by 2, 3
    $sql$, ga4) using p_client, client.site_hosts;
    get diagnostics touched = row_count;
    counts := counts || jsonb_build_object('page_views', touched);
  end if;

  if gsc is not null then
    execute format($sql$
      insert into public.wgi_360_web_page_search (client_id, day, path, clicks, impressions)
      select $1, date, wgi_360.page_path(page), sum(clicks), sum(impressions)
      from %I.search_analytics_by_page
      where search_type = 'web'
      group by 2, 3
      having sum(clicks) > 0 or sum(impressions) > 0
    $sql$, gsc) using p_client;
    get diagnostics touched = row_count;
    counts := counts || jsonb_build_object('page_search', touched);
  end if;

  if crawl is not null then
    execute format($sql$
      insert into public.wgi_360_web_crawl_pages (client_id, path, kind, status_code, response_seconds, has_meta, title, h1, words, inlinks)
      select $1, wgi_360.page_path(address), 'html', status_code, response_time_seconds,
        btrim(coalesce(raw_data->>'Meta Description 1', '')) <> '',
        coalesce(raw_data->>'Title 1', ''),
        (case when coalesce(raw_data->>'H1-1', '') <> '' then 1 else 0 end) + (case when coalesce(raw_data->>'H1-2', '') <> '' then 1 else 0 end),
        coalesce((raw_data->>'Word Count')::int, 0),
        coalesce((raw_data->>'Unique Inlinks')::int, 0)
      from %I.pages
      where content_type like 'text/html%%'
    $sql$, crawl) using p_client;
    get diagnostics touched = row_count;
    counts := counts || jsonb_build_object('crawl_pages', touched);

    execute format($sql$
      insert into public.wgi_360_web_crawl_pages (client_id, path, kind, kb)
      select $1, wgi_360.page_path(address), 'image', round((raw_data->>'Size (bytes)')::bigint / 1024.0)
      from %I.pages
      where content_type like 'image/%%' and (raw_data->>'Size (bytes)')::bigint > 300000
    $sql$, crawl) using p_client;

    execute format($sql$
      insert into public.wgi_360_web_crawls (client_id, crawled_on, row_count, redirects, broken)
      select $1,
        (select min(crawl_timestamp_min)::date from %1$I.crawl_runs),
        (select max(row_count) from %1$I.crawl_runs),
        (select count(*) from %1$I.pages where status_code between 300 and 399),
        (select count(*) from %1$I.pages where status_code >= 400 or status_code = 0)
    $sql$, crawl) using p_client;
  end if;

  insert into public.wgi_360_refresh_log (client_id, mart, refreshed_at, loaded_at, row_counts)
  values (p_client, 'website', now(), wgi_360.website_loaded_at(p_client), counts)
  on conflict (client_id, mart) do update
    set refreshed_at = excluded.refreshed_at, loaded_at = excluded.loaded_at, row_counts = excluded.row_counts;
  return counts;
end $$;

-- Rebuilds only the clients whose raw data changed since their last refresh.
create or replace function wgi_360.refresh_due() returns text[]
language plpgsql set search_path = '' as $$
declare
  client record;
  loaded timestamptz;
  seen timestamptz;
  done text[] := '{}';
begin
  for client in select id from public.wgi_360_clients where status <> 'paused' order by id loop
    loaded := wgi_360.website_loaded_at(client.id);
    select loaded_at into seen from public.wgi_360_refresh_log where client_id = client.id and mart = 'website';
    if loaded is not null and (seen is null or loaded > seen) then
      perform wgi_360.refresh_website(client.id);
      done := done || client.id;
    end if;
  end loop;
  return done;
end $$;

revoke all on all functions in schema wgi_360 from public, anon, authenticated;

create extension if not exists pg_cron;
select cron.schedule('wgi-360-refresh-marts', '*/15 * * * *', 'select wgi_360.refresh_due()');
