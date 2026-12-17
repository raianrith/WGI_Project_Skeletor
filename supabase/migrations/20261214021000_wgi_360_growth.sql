create table if not exists public.wgi_360_growth_state (
  client_id text primary key,
  document jsonb not null,
  updated_at timestamptz not null default now(),
  constraint wgi_360_growth_state_client_id_check check (client_id in ('pq', 'apex', 'northline', 'viking'))
);

create table if not exists public.wgi_360_growth_template (
  id text primary key,
  criteria jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.wgi_360_growth_state enable row level security;
alter table public.wgi_360_growth_template enable row level security;

revoke all on table public.wgi_360_growth_state from public, anon, authenticated;
revoke all on table public.wgi_360_growth_template from public, anon, authenticated;

grant select, insert, update, delete on table public.wgi_360_growth_state to service_role;
grant select, insert, update, delete on table public.wgi_360_growth_template to service_role;
