-- 예시(is_sample) 계정은 구경만 된다. 예시 사용자로 들어온 세션이 쓰기 RPC(글 쓰기·붙이기·접기·연필·다이어리 만들기·들어가기·초대 링크 바꾸기·익명 데이·...)를 부르면 "예시 다이어리는 구경만 돼요." 오류.
-- 방법: ilgi_uid() 가 예시 사용자를 알아보면 그 요청(트랜잭션) 안에서만 ilgi.ro 표시를 켜고, 표 쪽 방아쇠가 쓰기를 막는다. 예시 데이터를 넣는 SQL(ilgi_uid를 안 거침)은 영향 없다.
-- 참고: PIN·이름 바꾸기, 탈퇴 함수는 이 앱에 아직 없다(생기면 같은 방식으로 방아쇠를 달 것). 광고 확인 기록(ilgi_reveals)은 구경용으로 남겨 둔다.
create or replace function ilgi_uid(p_token text) returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare u uuid;
begin
  select user_id into u from ilgi_sessions where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
  if u is null then perform ilgi_err('auth', '다시 들어와 주세요.'); end if;
  if exists (select 1 from ilgi_users where id = u and is_sample) then perform set_config('ilgi.ro', '1', true); end if;
  return u;
end $$;

create or replace function ilgi_ro_guard() returns trigger language plpgsql as $$
begin
  if current_setting('ilgi.ro', true) = '1' then perform ilgi_err('sample', '예시 다이어리는 구경만 돼요.'); end if;
  return coalesce(new, old);
end $$;

do $t$
declare t text;
begin
  foreach t in array array['ilgi_slips', 'ilgi_pencils', 'ilgi_books', 'ilgi_members', 'ilgi_anon_days'] loop
    execute format('drop trigger if exists ilgi_ro_guard on %I', t);
    execute format('create trigger ilgi_ro_guard before insert or update or delete on %I for each row execute function ilgi_ro_guard()', t);
  end loop;
end $t$;

-- 앱이 예시 계정인지 알도록 me·login 이 sample 표시를 같이 내린다.
create or replace function ilgi_me(p_token text) returns jsonb language sql stable security definer set search_path = public, extensions as $$
  select jsonb_build_object('id', u.id, 'name', u.name, 'sample', u.is_sample) from ilgi_sessions s join ilgi_users u on u.id = s.user_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex') $$;

create or replace function ilgi_login(p_name text, p_pin text) returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare k text := lower(trim(coalesce(p_name, ''))); f ilgi_fails; u ilgi_users;
begin
  insert into ilgi_fails (name_key) values (k) on conflict do nothing;
  select * into f from ilgi_fails where name_key = k for update;
  if f.locked_until is not null and f.locked_until > now() then
    return jsonb_build_object('err', 'locked', 'minutes', ceil(extract(epoch from (f.locked_until - now())) / 60));
  end if;
  select * into u from ilgi_users where lower(name) = k;
  if u.id is null or u.pin_hash <> crypt(coalesce(p_pin, ''), u.pin_hash) then
    update ilgi_fails set n = case when n + 1 >= 5 then 0 else n + 1 end, locked_until = case when n + 1 >= 5 then now() + interval '5 minutes' else null end where name_key = k;
    return jsonb_build_object('err', 'bad');
  end if;
  update ilgi_fails set n = 0, locked_until = null where name_key = k;
  return jsonb_build_object('token', ilgi_new_session(u.id), 'id', u.id, 'name', u.name, 'sample', u.is_sample);
end $$;
