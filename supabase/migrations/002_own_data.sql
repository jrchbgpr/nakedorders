-- The web app's own copy of everything NakedOrders reads and writes.
create table public.sheet_rows (
  book text not null,            -- db (Order DB), legend (log, trackers, settings, outbox), dws
  tab text not null,
  row_no int not null check (row_no > 0),   -- 1 = header row
  cells jsonb not null default '[]',
  updated_at timestamptz not null default now(),
  primary key (book, tab, row_no)
);
create table public.docs (       -- NakedOrders' saved records: settings, work in progress, saved PDFs
  path text primary key,
  collection text not null,
  data jsonb not null default '{}',
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);
create index docs_collection_idx on public.docs (collection);
create table public.secrets (key text primary key, value text not null);   -- server only

alter table public.sheet_rows enable row level security;
alter table public.docs enable row level security;
alter table public.secrets enable row level security;
create policy member_all on public.sheet_rows for all to authenticated using ((select public.is_member())) with check ((select public.is_member()));
create policy member_all on public.docs for all to authenticated using ((select public.is_member())) with check ((select public.is_member()));

-- add rows after the last one without two devices taking the same row number
create or replace function public.sheet_append(p_book text, p_tab text, p_rows jsonb) returns int
language plpgsql security invoker set search_path = '' as
$$
declare first_row int;
begin
  perform pg_advisory_xact_lock(hashtext(p_book || '/' || p_tab));
  select coalesce(max(row_no), 0) + 1 into first_row from public.sheet_rows where book = p_book and tab = p_tab;
  insert into public.sheet_rows (book, tab, row_no, cells)
  select p_book, p_tab, first_row + (x.ord - 1)::int, x.val from jsonb_array_elements(p_rows) with ordinality as x(val, ord);
  return first_row;
end
$$;
revoke all on function public.sheet_append(text, text, jsonb) from public, anon;
grant execute on function public.sheet_append(text, text, jsonb) to authenticated, service_role;

create or replace function public.touch_doc() returns trigger language plpgsql set search_path = '' as
$$ begin new.updated_at := now(); if tg_op = 'UPDATE' then new.version := old.version + 1; end if; return new; end $$;
create trigger docs_touch before insert or update on public.docs for each row execute function public.touch_doc();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pdfs', 'pdfs', false, 10485760, array['application/pdf']) on conflict (id) do nothing;
create policy pdfs_members on storage.objects for all to authenticated
  using (bucket_id = 'pdfs' and (select public.is_member())) with check (bucket_id = 'pdfs' and (select public.is_member()));
