alter table public.wgi_360_budget_lines
  add column if not exists archived boolean not null default false;
