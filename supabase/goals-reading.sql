-- SelfApp: Year goals and Reading list. Run in Supabase > SQL Editor, after schema.sql.
-- Change the two names below in the SQL Editor only (the GitHub copy is public). Safe to run again.

create table if not exists public.people (
  id text primary key check (id ~ '^[a-z]+$'),
  name text not null,
  position integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.books (
  id uuid primary key,
  person_id text not null references public.people (id),
  title text not null check (char_length(title) between 1 and 300),
  author text not null default '' check (char_length(author) <= 300),
  cover text not null default '' check (char_length(cover) <= 40000),
  status text not null check (status in ('read', 'reading', 'bought', 'wishlist')),
  finished_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.books
  add column if not exists rating smallint check (rating between 1 and 5),
  add column if not exists opinion text not null default '' check (char_length(opinion) <= 200);

create table if not exists public.goals (
  id uuid primary key,
  person_id text not null references public.people (id),
  name text not null check (char_length(name) between 1 and 60),
  target numeric not null check (target > 0),
  unit text not null check (char_length(unit) between 1 and 20),
  starts_on date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.goal_entries (
  id uuid primary key,
  goal_id uuid not null references public.goals (id) on delete cascade,
  done_on date not null,
  amount numeric not null check (amount > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists goal_entries_goal on public.goal_entries (goal_id);

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- Same rules for every table: only the two household logins, and live updates.
do $$
declare t text;
begin
  foreach t in array array['people', 'books', 'goals', 'goal_entries'] loop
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

-- A short fingerprint per table, so phones only download what changed.
create or replace function public.family_versions() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'people', (select count(*) || ' ' || coalesce(max(updated_at)::text, '') from public.people),
    'books', (select count(*) || ' ' || coalesce(max(updated_at)::text, '') from public.books),
    'goals', (select count(*) || ' ' || coalesce(max(updated_at)::text, '') from public.goals),
    'goal_entries', (select count(*) || ' ' || coalesce(max(updated_at)::text, '') from public.goal_entries)
  );
$$;
revoke all on function public.family_versions() from public, anon;
grant execute on function public.family_versions() to authenticated;

insert into public.people (id, name, position) values
  ('one', 'Name 1', 1),
  ('two', 'Name 2', 2)
on conflict (id) do nothing;
