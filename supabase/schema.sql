-- SelfApp database. Run this in Supabase > SQL Editor AFTER creating your two users.
-- 1. Change the two emails below, in the SQL Editor only (the GitHub copy is public).
-- 2. Run. It is safe to run again.

create table if not exists public.household_members (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.household_members enable row level security;
revoke all on public.household_members from anon, authenticated;

insert into public.household_members (user_id)
select id from auth.users
where lower(email) in (
  lower('you@example.com'),
  lower('wife@example.com')
)
on conflict do nothing;

do $$
begin
  if (select count(*) from public.household_members) < 2 then
    raise exception 'Found fewer than two users. Create both under Authentication > Users, check the two emails in this script, then run it again.';
  end if;
end $$;

-- True only for the people listed above, so nobody else can read or change anything.
create or replace function public.is_household_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.household_members where user_id = auth.uid());
$$;
revoke all on function public.is_household_member() from public, anon;
grant execute on function public.is_household_member() to authenticated;

-- One row per product. state: needed = on the list, bought = in the basket, off = a usual item.
create table if not exists public.grocery_items (
  key text primary key check (char_length(key) between 1 and 80),
  name text not null check (char_length(name) between 1 and 80),
  quantity text not null default '' check (char_length(quantity) <= 20),
  note text not null default '' check (char_length(note) <= 200),
  state text not null default 'needed' check (state in ('needed', 'bought', 'off')),
  times_added integer not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.grocery_items enable row level security;
revoke all on public.grocery_items from anon;
grant select, insert, update, delete on public.grocery_items to authenticated;

drop policy if exists "household only" on public.grocery_items;
create policy "household only" on public.grocery_items for all to authenticated
  using ((select public.is_household_member()))
  with check ((select public.is_household_member()));

-- Applies a batch of changes from a phone, in order, all or nothing.
create or replace function public.grocery_apply(ops jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare op jsonb;
begin
  for op in select value from jsonb_array_elements(ops) loop
    case op->>'type'
      when 'add' then
        insert into public.grocery_items as g (key, name, quantity, note)
        values (op->>'key', op->>'name', coalesce(op->>'quantity', ''), coalesce(op->>'note', ''))
        on conflict (key) do update set
          name = excluded.name, quantity = excluded.quantity, note = excluded.note,
          state = 'needed', times_added = g.times_added + 1, updated_at = now();
      when 'set' then
        update public.grocery_items set
          name = coalesce(op->>'name', name),
          quantity = coalesce(op->>'quantity', quantity),
          note = coalesce(op->>'note', note),
          state = coalesce(op->>'state', state),
          updated_at = now()
        where key = op->>'key';
      when 'delete' then
        delete from public.grocery_items where key = op->>'key';
    end case;
  end loop;
end $$;
revoke all on function public.grocery_apply(jsonb) from public, anon;
grant execute on function public.grocery_apply(jsonb) to authenticated;

-- Live updates between the two phones.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'grocery_items'
  ) then
    alter publication supabase_realtime add table public.grocery_items;
  end if;
end $$;
