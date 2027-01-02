-- SelfApp: Medicines. Run in Supabase > SQL Editor, after weight.sql. Safe to run again.

create table if not exists public.medicines (
  id uuid primary key,
  name text not null check (char_length(name) between 1 and 80),
  used_for text not null default '' check (char_length(used_for) <= 120),
  expires_on date not null,
  opened_on date,
  months_open integer check (months_open between 1 and 120),
  photo text not null default '' check (char_length(photo) <= 100000),
  -- The expiry date for which a new one was already put on the grocery list.
  requested_for date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Same rules as the other tables: only the two household logins, and live updates.
alter table public.medicines enable row level security;
revoke all on public.medicines from anon;
grant select, insert, update, delete on public.medicines to authenticated;
drop policy if exists "household only" on public.medicines;
create policy "household only" on public.medicines for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));
create or replace trigger touch before insert or update on public.medicines for each row execute function public.touch_updated_at();
do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'medicines') then
    alter publication supabase_realtime add table public.medicines;
  end if;
end $$;

create or replace function public.family_versions() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'people', (select count(*) || ' ' || coalesce(max(updated_at)::text, '') from public.people),
    'books', (select count(*) || ' ' || coalesce(max(updated_at)::text, '') from public.books),
    'goals', (select count(*) || ' ' || coalesce(max(updated_at)::text, '') from public.goals),
    'goal_entries', (select count(*) || ' ' || coalesce(max(updated_at)::text, '') from public.goal_entries),
    'weights', (select count(*) || ' ' || coalesce(max(updated_at)::text, '') from public.weights),
    'weight_goals', (select count(*) || ' ' || coalesce(max(updated_at)::text, '') from public.weight_goals),
    'medicines', (select count(*) || ' ' || coalesce(max(updated_at)::text, '') from public.medicines)
  );
$$;
revoke all on function public.family_versions() from public, anon;
grant execute on function public.family_versions() to authenticated;
