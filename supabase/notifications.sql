-- SelfApp: notifications on the locked iPhone. Run in Supabase > SQL Editor, after medicines.sql
-- and after creating the "notify" function. Change YOUR-PROJECT near the end. Safe to run again.

-- The phones that asked for notifications. Each person only sees their own.
create table if not exists public.push_subscriptions (
  endpoint text primary key check (endpoint like 'https://%' and char_length(endpoint) <= 1000),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  language text not null default 'en' check (language in ('en', 'pt')),
  updated_at timestamptz not null default now()
);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated, service_role;
drop policy if exists "own phones only" on public.push_subscriptions;
create policy "own phones only" on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_household_member()))
  with check (user_id = (select auth.uid()) and (select public.is_household_member()));
create or replace trigger touch before insert or update on public.push_subscriptions for each row execute function public.touch_updated_at();

-- The key pair that signs the notifications, made by the function on first use. Only the function can read it.
create table if not exists public.push_keys (
  id integer primary key default 1 check (id = 1),
  public_key text not null,
  private_key text not null
);
alter table public.push_keys enable row level security;
revoke all on public.push_keys from anon, authenticated;
grant select, insert on public.push_keys to service_role;

-- What was already sent, so each message comes once.
create table if not exists public.push_sent (
  medicine_id uuid references public.medicines (id) on delete cascade,
  expiry date,
  stage text check (stage in ('soon', 'expired')),
  primary key (medicine_id, expiry, stage)
);
alter table public.push_sent enable row level security;
revoke all on public.push_sent from anon, authenticated;
grant select, insert, delete on public.push_sent to service_role;

-- Puts medicines that expire within a month on the grocery list, and returns the messages not sent before.
-- Same rules as medicines.js.
create or replace function public.due_notices(day date default current_date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  medicine record;
  other date;
  portuguese boolean := coalesce((select language = 'pt' from public.push_subscriptions order by updated_at desc limit 1), false);
  due jsonb := '[]';
begin
  for medicine in
    select m.id, m.name, m.requested_for, e.expiry, case when e.expiry < day then 'expired' else 'soon' end as stage
    from public.medicines m
    cross join lateral (select least(m.expires_on, (m.opened_on + make_interval(months => m.months_open))::date) as expiry) e
    where (e.expiry - interval '1 month')::date <= day
    order by e.expiry, m.name
  loop
    if medicine.requested_for is distinct from medicine.expiry then
      select max(e.expiry) into other
      from public.medicines m
      cross join lateral (select least(m.expires_on, (m.opened_on + make_interval(months => m.months_open))::date) as expiry) e
      where m.id <> medicine.id and lower(m.name) = lower(medicine.name) and (e.expiry - interval '1 month')::date > day;
      insert into public.grocery_items as g (key, name, note)
      values (lower(medicine.name), medicine.name, case when portuguese
        then 'Medicamento, o de casa acaba o prazo em ' || to_char(medicine.expiry, 'MM/YYYY') || coalesce(', há outra embalagem até ' || to_char(other, 'MM/YYYY'), '')
        else 'Medicine, the one at home expires ' || to_char(medicine.expiry, 'MM/YYYY') || coalesce(', another pack is good until ' || to_char(other, 'MM/YYYY'), '') end)
      on conflict (key) do update set note = excluded.note, state = 'needed', times_added = g.times_added + 1, updated_at = now()
      where g.state = 'off';
      update public.medicines set requested_for = medicine.expiry where id = medicine.id;
    end if;
    -- Without a phone to send to, the message waits.
    if exists (select 1 from public.push_subscriptions) then
      insert into public.push_sent values (medicine.id, medicine.expiry, medicine.stage) on conflict do nothing;
      if found then
        due := due || jsonb_build_object('id', medicine.id, 'name', medicine.name, 'expiry', medicine.expiry, 'stage', medicine.stage);
      end if;
    end if;
  end loop;
  return due;
end $$;
revoke all on function public.due_notices(date) from public, anon, authenticated;
grant execute on function public.due_notices(date) to service_role;

-- Every day at 9:07 UTC.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('selfapp-notify', '7 9 * * *', $$
  select net.http_post(url := 'https://YOUR-PROJECT.supabase.co/functions/v1/notify', body := '{"action":"daily"}'::jsonb);
$$);
