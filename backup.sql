-- 개인 기록 자동 저장 (본인만 접근). supabase.sql 다음에 실행
create table backups (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  data jsonb not null check (pg_column_size(data) < 2000000),
  updated_at timestamptz not null default now()
);
alter table backups enable row level security;
create policy b_own on backups for all using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on backups from anon, authenticated;
grant select, insert, update, delete on backups to authenticated;
