create table if not exists public.wgi_360_budget_lines (
  id uuid primary key,
  client_id text not null,
  name text not null,
  amount numeric(16, 2) not null,
  period_from date not null,
  period_to date not null,
  created_at timestamptz not null default now(),
  constraint wgi_360_budget_lines_client_id_check check (client_id in ('pq', 'apex', 'northline')),
  constraint wgi_360_budget_lines_name_check check (char_length(btrim(name)) between 1 and 80),
  constraint wgi_360_budget_lines_amount_check check (amount >= 0 and amount <= 1000000000000),
  constraint wgi_360_budget_lines_period_check check (period_from <= period_to)
);

create index if not exists wgi_360_budget_lines_client_id_idx
  on public.wgi_360_budget_lines (client_id);

create table if not exists public.wgi_360_budget_hidden (
  id bigint generated always as identity primary key,
  client_id text not null,
  name text not null,
  created_at timestamptz not null default now(),
  constraint wgi_360_budget_hidden_client_id_check check (client_id in ('pq', 'apex', 'northline')),
  constraint wgi_360_budget_hidden_name_check check (char_length(btrim(name)) between 1 and 80)
);

create unique index if not exists wgi_360_budget_hidden_client_name_idx
  on public.wgi_360_budget_hidden (client_id, lower(name));

alter table public.wgi_360_budget_lines enable row level security;
alter table public.wgi_360_budget_hidden enable row level security;

revoke all on table public.wgi_360_budget_lines from public, anon, authenticated;
revoke all on table public.wgi_360_budget_hidden from public, anon, authenticated;

grant select, insert, update, delete on table public.wgi_360_budget_lines to service_role;
grant select, insert, update, delete on table public.wgi_360_budget_hidden to service_role;
grant usage, select on sequence public.wgi_360_budget_hidden_id_seq to service_role;
