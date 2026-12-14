-- Daily counts of Precision Quincy HubSpot contacts who entered a lifecycle stage.
-- The day is the stage-entered timestamp in America/Chicago. No contact fields are stored.
-- Loaded from raw_pq_hubspot.contacts on December 13, 2026. The file runs 2025-06-19 through 2026-12-07.

create table if not exists public.wgi_360_lifecycle_days (
  stage text not null,
  day date not null,
  contacts integer not null
);

alter table public.wgi_360_lifecycle_days enable row level security;

revoke all on table public.wgi_360_lifecycle_days from public, anon, authenticated;
grant select on table public.wgi_360_lifecycle_days to service_role;
