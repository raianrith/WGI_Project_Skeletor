-- Budget and growth rows belong to a client in the registry, so onboarding a
-- client is one insert into wgi_360_clients rather than a new check constraint.

delete from public.wgi_360_growth_state
where client_id not in (select id from public.wgi_360_clients);

delete from public.wgi_360_budget_lines
where client_id not in (select id from public.wgi_360_clients);

delete from public.wgi_360_budget_hidden
where client_id not in (select id from public.wgi_360_clients);

alter table public.wgi_360_growth_state
  drop constraint if exists wgi_360_growth_state_client_id_check,
  add constraint wgi_360_growth_state_client_id_fkey
    foreign key (client_id) references public.wgi_360_clients (id);

alter table public.wgi_360_budget_lines
  drop constraint if exists wgi_360_budget_lines_client_id_check,
  add constraint wgi_360_budget_lines_client_id_fkey
    foreign key (client_id) references public.wgi_360_clients (id);

alter table public.wgi_360_budget_hidden
  drop constraint if exists wgi_360_budget_hidden_client_id_check,
  add constraint wgi_360_budget_hidden_client_id_fkey
    foreign key (client_id) references public.wgi_360_clients (id);

create index if not exists wgi_360_budget_lines_client_id_idx
  on public.wgi_360_budget_lines (client_id);

create index if not exists wgi_360_budget_hidden_client_id_idx
  on public.wgi_360_budget_hidden (client_id);
