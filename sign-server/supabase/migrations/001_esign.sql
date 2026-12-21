-- جدول واحد مغلق تمامًا: لا يصل إليه إلا الخادم
create table if not exists public.esign_kv (key text primary key, val jsonb not null, created_at timestamptz not null default now());
create index if not exists esign_kv_prefix on public.esign_kv (key text_pattern_ops);
alter table public.esign_kv enable row level security;
revoke all on public.esign_kv from anon, authenticated;
insert into storage.buckets (id, name, public, file_size_limit) values ('esign', 'esign', false, 26214400) on conflict (id) do nothing;
