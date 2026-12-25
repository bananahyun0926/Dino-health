create table profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null default '친구',
  code text not null unique default substr(replace(gen_random_uuid()::text,'-',''),1,10)
);
create table friendships (
  from_id uuid not null references profiles on delete cascade,
  to_id uuid not null references profiles on delete cascade,
  accepted boolean not null default false,
  primary key (from_id, to_id),
  check (from_id <> to_id)
);
create table daily_logs (
  user_id uuid not null default auth.uid() references profiles on delete cascade,
  day date not null,
  data jsonb not null check (pg_column_size(data) < 20000),
  primary key (user_id, day)
);
alter table profiles enable row level security;
alter table friendships enable row level security;
alter table daily_logs enable row level security;

create policy p_read on profiles for select using (
  id = auth.uid() or exists (select 1 from friendships f
    where (f.from_id = auth.uid() and f.to_id = profiles.id)
       or (f.to_id = auth.uid() and f.from_id = profiles.id)));
create policy f_read on friendships for select using (auth.uid() in (from_id, to_id));
create policy f_accept on friendships for update using (auth.uid() = to_id) with check (auth.uid() = to_id);
create policy f_delete on friendships for delete using (auth.uid() in (from_id, to_id));
revoke all on profiles, friendships, daily_logs from anon, authenticated;
grant select on profiles to authenticated;
grant select, delete on friendships to authenticated;
grant update (accepted) on friendships to authenticated;
grant select, insert, update, delete on daily_logs to authenticated;

create policy l_own on daily_logs for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy l_friend on daily_logs for select using (exists (select 1 from friendships f
  where f.accepted and ((f.from_id = auth.uid() and f.to_id = daily_logs.user_id)
                     or (f.to_id = auth.uid() and f.from_id = daily_logs.user_id))));

create function new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name) values (new.id,
    left(coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'full_name', '친구'), 16));
  return new;
end $$;
create trigger on_new_user after insert on auth.users for each row execute function new_user();

create function request_friend(friend_code text) returns text language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  if auth.uid() is null then return '로그인이 필요해요'; end if;
  select id into t from profiles where code = lower(trim(friend_code));
  if t is null or t = auth.uid() then return '코드를 다시 확인해 주세요'; end if;
  if exists (select 1 from friendships where (from_id = auth.uid() and to_id = t) or (from_id = t and to_id = auth.uid()))
    then return '이미 친구이거나 요청 중이에요'; end if;
  insert into friendships (from_id, to_id) values (auth.uid(), t);
  return '요청을 보냈어요';
end $$;
revoke execute on function request_friend(text) from public, anon;
grant execute on function request_friend(text) to authenticated;
