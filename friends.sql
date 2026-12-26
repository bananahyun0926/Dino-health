-- supabase.sql 다음에 한 번 실행: 프로필 사진·이름 저장
alter table profiles add column if not exists photo text check (length(photo) < 60000 and photo like 'data:image/jpeg;base64,%');
create policy p_update on profiles for update using (id = auth.uid()) with check (id = auth.uid());
grant update (name, photo) on profiles to authenticated;
