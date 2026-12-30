-- SelfApp: Weight. Run in Supabase > SQL Editor, after goals-reading.sql. Safe to run again.

-- One weight per person per day. The id is "person date", so adding a day twice replaces it.
create table if not exists public.weights (
  id text primary key,
  person_id text not null references public.people (id),
  measured_on date not null,
  kg numeric not null check (kg between 2 and 400),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (person_id, measured_on)
);

-- One goal per person. The id is the person.
create table if not exists public.weight_goals (
  id text primary key references public.people (id),
  kg numeric not null check (kg between 2 and 400),
  updated_at timestamptz not null default now()
);

-- Same rules as the other tables: only the two household logins, and live updates.
do $$
declare t text;
begin
  foreach t in array array['weights', 'weight_goals'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists "household only" on public.%I', t);
    execute format('create policy "household only" on public.%I for all to authenticated using ((select public.is_household_member())) with check ((select public.is_household_member()))', t);
    execute format('create or replace trigger touch before insert or update on public.%I for each row execute function public.touch_updated_at()', t);
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

create or replace function public.family_versions() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'people', (select count(*) || ' ' || coalesce(max(updated_at)::text, '') from public.people),
    'books', (select count(*) || ' ' || coalesce(max(updated_at)::text, '') from public.books),
    'goals', (select count(*) || ' ' || coalesce(max(updated_at)::text, '') from public.goals),
    'goal_entries', (select count(*) || ' ' || coalesce(max(updated_at)::text, '') from public.goal_entries),
    'weights', (select count(*) || ' ' || coalesce(max(updated_at)::text, '') from public.weights),
    'weight_goals', (select count(*) || ' ' || coalesce(max(updated_at)::text, '') from public.weight_goals)
  );
$$;
revoke all on function public.family_versions() from public, anon;
grant execute on function public.family_versions() to authenticated;
