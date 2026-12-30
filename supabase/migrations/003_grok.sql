-- Work shared with Grok Bot: inFlow imports it runs for us, and PO PDFs it sends in.
create table public.import_jobs (
  id uuid primary key,
  order_key text not null,
  po text not null default '',
  customer text not null default '',
  filename text not null default 'import.csv',
  csv text not null,
  expected jsonb not null default '{}',
  status text not null default 'queued' check (status in ('queued','working','done','error')),
  so text not null default '',
  message text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- an order can only have one import running
create unique index import_jobs_one_active on public.import_jobs (order_key) where status in ('queued','working');

create table public.incoming_pos (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'PO.pdf',
  path text not null,
  status text not null default 'new' check (status in ('new','reading','review','done','dismissed')),
  note text not null default '',
  tries int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index incoming_pos_open on public.incoming_pos (created_at) where status in ('new','reading','review');

-- one-time upload links; only a fingerprint of the link is kept
create table public.upload_links (
  token_hash text primary key,
  name text not null default 'PO.pdf',
  expires_at timestamptz not null,
  used_at timestamptz
);

alter table public.import_jobs enable row level security;
alter table public.incoming_pos enable row level security;
alter table public.upload_links enable row level security;
create policy member_read on public.import_jobs for select to authenticated using ((select public.is_member()));
create policy member_read on public.incoming_pos for select to authenticated using ((select public.is_member()));
create policy member_edit on public.incoming_pos for update to authenticated using ((select public.is_member())) with check ((select public.is_member()));
