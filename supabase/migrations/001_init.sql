create extension if not exists pgcrypto with schema extensions;

create table public.app_users (user_id uuid primary key references auth.users(id) on delete cascade);
create table public.settings (key text primary key, value text not null);
create table public.login_attempts (id bigint generated always as identity primary key, ip text not null, at timestamptz not null default now());

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  customer text not null default '',
  po text not null default '',
  so text not null default '',
  status text check (status in ('Draft','Open','Done','Cancelled')),
  sent boolean not null default false,
  order_date date, ship_date date, inv_date date,
  dc text not null default '',
  delivery_method text not null default '',
  warehouse text not null default '',
  ship_to jsonb not null default '{}',
  lines jsonb not null default '[]',
  po_total numeric,
  notes text not null default '',
  steps text[] not null default '{}',
  source text not null default 'web',
  src jsonb, src_hash text,
  edited boolean not null default false,
  src_changed boolean not null default false,
  processed_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index orders_processed_idx on public.orders (processed_at desc);

create table public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  at timestamptz not null default now(),
  action text not null,
  detail text not null default ''
);
create index order_events_order_idx on public.order_events (order_id, at desc);

create table public.products (sku text primary key, data jsonb not null);
create table public.customers (name text primary key, data jsonb not null);
create table public.ship_tos (id bigint generated always as identity primary key, customer text not null, data jsonb not null);

create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.app_users u where u.user_id = (select auth.uid())) $$;
revoke all on function public.is_member() from public, anon;
grant execute on function public.is_member() to authenticated;

alter table public.app_users enable row level security;
alter table public.settings enable row level security;
alter table public.login_attempts enable row level security;
alter table public.orders enable row level security;
alter table public.order_events enable row level security;
alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.ship_tos enable row level security;

create policy member_read on public.orders for select to authenticated using ((select public.is_member()));
create policy member_add on public.orders for insert to authenticated with check ((select public.is_member()));
create policy member_edit on public.orders for update to authenticated using ((select public.is_member())) with check ((select public.is_member()));
create policy member_read on public.order_events for select to authenticated using ((select public.is_member()));
create policy member_read on public.products for select to authenticated using ((select public.is_member()));
create policy member_read on public.customers for select to authenticated using ((select public.is_member()));
create policy member_read on public.ship_tos for select to authenticated using ((select public.is_member()));

-- history of every change
create or replace function public.log_order_change() returns trigger
language plpgsql security definer set search_path = '' as
$$
declare who text := case when (select auth.uid()) is null then 'NakedOrders' else 'Web' end; changed text[] := '{}';
begin
  if tg_op = 'INSERT' then
    insert into public.order_events(order_id, action, detail) values (new.id, 'Created', who);
    return new;
  end if;
  if new.customer is distinct from old.customer then changed := changed || 'Customer'; end if;
  if new.po is distinct from old.po then changed := changed || 'PO #'; end if;
  if new.so is distinct from old.so then changed := changed || 'SO #'; end if;
  if new.status is distinct from old.status then changed := changed || 'Status'; end if;
  if new.order_date is distinct from old.order_date then changed := changed || 'Order Date'; end if;
  if new.ship_date is distinct from old.ship_date then changed := changed || 'Ship Date'; end if;
  if new.inv_date is distinct from old.inv_date then changed := changed || 'Invoice Date'; end if;
  if new.ship_to is distinct from old.ship_to then changed := changed || 'Ship To'; end if;
  if new.lines is distinct from old.lines then changed := changed || 'Lines'; end if;
  if new.dc is distinct from old.dc or new.delivery_method is distinct from old.delivery_method or new.warehouse is distinct from old.warehouse then changed := changed || 'Delivery'; end if;
  if new.notes is distinct from old.notes then changed := changed || 'Notes'; end if;
  if new.deleted_at is distinct from old.deleted_at then changed := changed || 'Deleted'; end if;
  if array_length(changed,1) is not null then
    insert into public.order_events(order_id, action, detail) values (new.id, 'Edited: ' || array_to_string(changed, ', '), who);
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger orders_history_ins after insert on public.orders for each row execute function public.log_order_change();
create trigger orders_history_upd before update on public.orders for each row execute function public.log_order_change();
revoke all on function public.log_order_change() from public, anon, authenticated;

-- passcode check with lockout (server only)
create or replace function public.check_passcode(p text, p_ip text) returns text
language plpgsql security definer set search_path = '' as
$$
declare h text;
begin
  delete from public.login_attempts where at < now() - interval '1 day';
  if (select count(*) from public.login_attempts where ip = p_ip and at > now() - interval '15 minutes') >= 5
     or (select count(*) from public.login_attempts where at > now() - interval '1 hour') >= 30 then
    return 'locked';
  end if;
  select value into h from public.settings where key = 'passcode_hash';
  if h is not null and extensions.crypt(p, h) = h then
    delete from public.login_attempts where ip = p_ip;
    return 'ok';
  end if;
  insert into public.login_attempts(ip) values (p_ip);
  return 'wrong';
end $$;
create or replace function public.check_sync(p text) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.settings where key = 'sync_hash' and extensions.crypt(p, value) = value) $$;
revoke all on function public.check_passcode(text,text) from public, anon, authenticated;
revoke all on function public.check_sync(text) from public, anon, authenticated;
grant execute on function public.check_passcode(text,text) to service_role;
grant execute on function public.check_sync(text) to service_role;
