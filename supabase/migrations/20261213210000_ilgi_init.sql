-- 남이 쓰는 내 일기: 표·함수(RPC) 한 벌. 적용은 지휘 세션이 한다(앱 세션은 파일만 쓴다).
-- 한 프로젝트(chueok-apps)를 여러 앱이 나눠 쓰므로 모든 이름 앞에 ilgi_ 를 붙인다. 다른 앱의 표·함수는 건드리지 않는다.
-- 실행: Supabase 대시보드 SQL Editor에 통째로 붙여 넣고 Run. 다시 실행해도 되게 if not exists / or replace 를 썼다.
--
-- 로그인 방식(시제품용, 사용자 결정 12-11): Supabase Auth를 쓰지 않는다. 이름 + 숫자 4자리로 가입·로그인하고, 서버가 무작위 토큰을 내준다.
--   · 모든 표는 행 보안(RLS)을 켜고 정책을 하나도 주지 않는다 → 공개 키로는 표를 직접 읽고 쓸 수 없다.
--   · 앱은 아래 함수만 부른다(security definer). 함수가 "누가 부르나(토큰)"를 확인하고, 보이는 것만 내려 준다.
--   · 비밀 글 원문·원본 사진, 익명 글 작성자는 함수 안에서 걸러 내려 준다(화면에서만 가리는 게 아니다).
--   · 정식 앱이 되면 제대로 된 로그인(Supabase Auth 등)으로 바꾼다.
-- 사전 조건: 없음(익명 로그인 켜기도 필요 없다). pgcrypto(extensions 스키마)는 Supabase 기본으로 켜져 있다.

create extension if not exists pgcrypto with schema extensions;

-- ===== 표 =====
create table if not exists ilgi_users (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 8),
  pin_hash text not null,                                   -- bcrypt. 숫자 4자리는 평문으로 저장하지 않는다
  created_at timestamptz not null default now()
);
create unique index if not exists ilgi_users_name_key on ilgi_users (lower(name));

create table if not exists ilgi_sessions (
  token_hash text primary key,                              -- 토큰의 sha256. 토큰 자체는 저장하지 않는다
  user_id uuid not null references ilgi_users on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists ilgi_fails (                     -- 비번 틀린 횟수(5번 틀리면 5분 막기)
  name_key text primary key,
  n int not null default 0,
  locked_until timestamptz
);

create table if not exists ilgi_books (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 12),
  anon boolean not null default false,
  code text not null unique,                                -- 초대 링크 끝에 붙는 코드. [링크 새로 만들기]로 바꾸면 전 링크가 닫힌다
  created_by uuid not null references ilgi_users on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists ilgi_members (
  book_id uuid not null references ilgi_books on delete cascade,
  user_id uuid not null references ilgi_users on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (book_id, user_id)
);
create index if not exists ilgi_members_user on ilgi_members (user_id);

create table if not exists ilgi_anon_days (                 -- 오늘 하루 익명 데이(다이어리당 일주일에 한 번)
  book_id uuid not null references ilgi_books on delete cascade,
  day date not null,
  by_user uuid not null references ilgi_users on delete cascade,
  primary key (book_id, day)
);

create table if not exists ilgi_slips (                     -- 친구가 써 준 글(책갈피 → 붙임)
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references ilgi_books on delete cascade,
  owner_id uuid not null references ilgi_users on delete cascade,   -- 이 글이 붙는 면의 주인
  author_id uuid not null references ilgi_users on delete cascade,
  day date not null,
  body text not null default '' check (char_length(body) <= 80),
  photo text check (photo is null or char_length(photo) <= 700000),  -- 원본(줄인 JPEG data URL)
  thumb text check (thumb is null or char_length(thumb) <= 40000),
  blur text check (blur is null or char_length(blur) <= 4000),       -- 비밀 글을 못 보는 사람에게 내려 주는 흐린 그림
  secret boolean not null default false,
  secret_to uuid references ilgi_users on delete cascade,
  anon boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'pasted', 'folded')),
  ps text not null default '' check (char_length(ps) <= 30),
  created_at timestamptz not null default now(),
  pasted_at timestamptz,
  check (photo is not null or char_length(body) >= 10),               -- 사진이 없으면 10자 이상
  check ((secret and secret_to is not null) or (not secret))
);
create index if not exists ilgi_slips_page on ilgi_slips (book_id, owner_id, day);
create index if not exists ilgi_slips_pending on ilgi_slips (book_id, owner_id) where status = 'pending';

create table if not exists ilgi_pencils (                   -- 혼자 쓴 연필 한 줄
  book_id uuid not null references ilgi_books on delete cascade,
  owner_id uuid not null references ilgi_users on delete cascade,
  day date not null,
  body text not null check (char_length(body) between 1 and 40),
  primary key (book_id, owner_id, day)
);

create table if not exists ilgi_reveals (                   -- 광고를 보고 익명 작성자를 확인한 기록
  slip_id uuid not null references ilgi_slips on delete cascade,
  user_id uuid not null references ilgi_users on delete cascade,
  started_at timestamptz not null default now(),
  done boolean not null default false,
  primary key (slip_id, user_id)
);

alter table ilgi_users enable row level security;
alter table ilgi_sessions enable row level security;
alter table ilgi_fails enable row level security;
alter table ilgi_books enable row level security;
alter table ilgi_members enable row level security;
alter table ilgi_anon_days enable row level security;
alter table ilgi_slips enable row level security;
alter table ilgi_pencils enable row level security;
alter table ilgi_reveals enable row level security;
-- 정책은 일부러 하나도 만들지 않는다(= 공개 키로 표 직접 접근 전부 거절).
revoke all on ilgi_users, ilgi_sessions, ilgi_fails, ilgi_books, ilgi_members, ilgi_anon_days, ilgi_slips, ilgi_pencils, ilgi_reveals from anon, authenticated;

-- ===== 내부 도구(앱이 직접 부르지 않는다) =====
create or replace function ilgi_err(code text, msg text) returns void language plpgsql as $$
begin raise exception '%', code || '|' || msg using errcode = 'P0001'; end $$;       -- 앱은 "코드|문장"을 읽는다

create or replace function ilgi_today() returns date language sql stable as $$ select (now() at time zone 'Asia/Seoul')::date $$;

create or replace function ilgi_uid(p_token text) returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare u uuid;
begin
  select user_id into u from ilgi_sessions where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
  if u is null then perform ilgi_err('auth', '다시 들어와 주세요.'); end if;
  return u;
end $$;

create or replace function ilgi_need_member(p_uid uuid, p_book uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from ilgi_members where book_id = p_book and user_id = p_uid) then perform ilgi_err('notmember', '이 다이어리의 사람이 아니에요.'); end if;
end $$;

-- 글 하나를 보는 사람(v) 기준 JSON으로. 가린 글은 원문·원본 사진을 아예 내보내지 않는다.
create or replace function ilgi_slip_json(s ilgi_slips, v uuid, with_photo boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare locked boolean; known boolean;
begin
  locked := s.secret and v is distinct from s.author_id and v is distinct from s.secret_to;
  known := (not s.anon) or v = s.author_id or exists (select 1 from ilgi_reveals r where r.slip_id = s.id and r.user_id = v and r.done);
  return jsonb_build_object(
    'id', s.id, 'bookId', s.book_id, 'ownerId', s.owner_id, 'date', s.day, 'status', s.status, 'anon', s.anon, 'secret', s.secret,
    'authorId', case when known then s.author_id end,
    'authorName', case when known then (select name from ilgi_users where id = s.author_id) else '익명' end,
    'mine', v = s.author_id, 'locked', locked,
    'fakeLen', case when locked then char_length(s.body) else 0 end,
    'text', case when locked then '' else s.body end,
    'ps', case when locked then '' else s.ps end,
    'photo', case when locked or not with_photo then '' else coalesce(s.photo, '') end,
    'thumb', case when locked then coalesce(s.blur, '') else coalesce(s.thumb, '') end,
    'hasPhoto', (s.thumb is not null or s.blur is not null),
    'secretToName', case when not locked and s.secret then (select name from ilgi_users where id = s.secret_to) else '' end,
    'createdAt', (extract(epoch from s.created_at) * 1000)::bigint);
end $$;

create or replace function ilgi_book_json(b ilgi_books, v uuid) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  return jsonb_build_object(
    'id', b.id, 'name', b.name, 'anon', b.anon, 'code', b.code, 'createdBy', b.created_by,
    'members', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'name', u.name) order by m.joined_at) from ilgi_members m join ilgi_users u on u.id = m.user_id where m.book_id = b.id), '[]'::jsonb),
    'anonDay', exists (select 1 from ilgi_anon_days d where d.book_id = b.id and d.day = ilgi_today()),
    'anonDayLast', (select max(day) from ilgi_anon_days d where d.book_id = b.id),
    'pending', case when v is null then 0 else (select count(*) from ilgi_slips s where s.book_id = b.id and s.owner_id = v and s.status = 'pending') end);
end $$;

-- ===== 앱이 부르는 함수 =====
create or replace function ilgi_ping() returns boolean language sql stable as $$ select true $$;

create or replace function ilgi_name_free(p_name text) returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from ilgi_users where lower(name) = lower(trim(p_name))) $$;

create or replace function ilgi_new_session(p_uid uuid) returns text language plpgsql security definer set search_path = public, extensions as $$
declare t text := encode(gen_random_bytes(24), 'hex');
begin
  insert into ilgi_sessions (token_hash, user_id) values (encode(digest(t, 'sha256'), 'hex'), p_uid);
  return t;
end $$;

create or replace function ilgi_signup(p_name text, p_pin text) returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare n text := trim(coalesce(p_name, '')); u uuid;
begin
  if char_length(n) < 1 or char_length(n) > 8 then perform ilgi_err('name', '이름은 1~8자예요.'); end if;
  if p_pin !~ '^\d{4}$' then perform ilgi_err('pin', '숫자 4자리를 눌러 주세요.'); end if;
  if exists (select 1 from ilgi_users where lower(name) = lower(n)) then perform ilgi_err('taken', '이미 있는 이름이에요.'); end if;
  begin
    insert into ilgi_users (name, pin_hash) values (n, crypt(p_pin, gen_salt('bf'))) returning id into u;
  exception when unique_violation then perform ilgi_err('taken', '이미 있는 이름이에요.');
  end;
  return jsonb_build_object('token', ilgi_new_session(u), 'id', u, 'name', n);
end $$;

-- 틀린 횟수를 남겨야 해서 예외를 던지지 않고 {err} 를 돌려준다(예외를 던지면 기록이 같이 취소된다)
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
  return jsonb_build_object('token', ilgi_new_session(u.id), 'id', u.id, 'name', u.name);
end $$;

create or replace function ilgi_logout(p_token text) returns void language sql security definer set search_path = public, extensions as $$
  delete from ilgi_sessions where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex') $$;

create or replace function ilgi_me(p_token text) returns jsonb language sql stable security definer set search_path = public, extensions as $$
  select jsonb_build_object('id', u.id, 'name', u.name) from ilgi_sessions s join ilgi_users u on u.id = s.user_id
  where s.token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex') $$;

create or replace function ilgi_list_books(p_token text) returns jsonb language plpgsql security definer set search_path = public as $$
declare v uuid := ilgi_uid(p_token); m date := date_trunc('month', ilgi_today())::date;
begin
  return coalesce((select jsonb_agg(ilgi_book_json(b, v) || jsonb_build_object('cells',
      (select count(*) from ilgi_slips s where s.book_id = b.id and s.owner_id = v and s.status = 'pasted' and s.day >= m and s.day < m + interval '1 month')
      + (select count(*) from ilgi_pencils p where p.book_id = b.id and p.owner_id = v and p.day >= m and p.day < m + interval '1 month')) order by mm.joined_at)
    from ilgi_members mm join ilgi_books b on b.id = mm.book_id where mm.user_id = v), '[]'::jsonb);
end $$;

create or replace function ilgi_create_book(p_token text, p_name text, p_anon boolean) returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare v uuid := ilgi_uid(p_token); n text := trim(coalesce(p_name, '')); b ilgi_books;
begin
  if char_length(n) < 1 or char_length(n) > 12 then perform ilgi_err('name', '이름은 1~12자예요.'); end if;
  if (select count(*) from ilgi_books where created_by = v) >= 10 then perform ilgi_err('limit', '다이어리는 10권까지 만들 수 있어요.'); end if;
  insert into ilgi_books (name, anon, code, created_by) values (n, coalesce(p_anon, false), upper(encode(gen_random_bytes(5), 'hex')), v) returning * into b;
  insert into ilgi_members (book_id, user_id) values (b.id, v);
  return ilgi_book_json(b, v);
end $$;

-- 링크로 온 사람(아직 무리가 아님, 로그인 전)에게 보여 줄 것: 무리 이름·사람들, 그 요일 면의 지난주 칸 최대 2개(비밀 글 제외, 익명이면 이름 가림)
create or replace function ilgi_peek(p_code text, p_owner uuid, p_date date) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare b ilgi_books; teaser jsonb := '[]'::jsonb; mstart date; d date; s ilgi_slips; one jsonb;
begin
  select * into b from ilgi_books where code = upper(coalesce(p_code, ''));
  if b.id is null then perform ilgi_err('nolink', '닫힌 링크예요.'); end if;
  if p_owner is not null and p_date is not null and exists (select 1 from ilgi_members where book_id = b.id and user_id = p_owner) then
    mstart := date_trunc('month', p_date)::date;
    for d in select x::date from generate_series(p_date - 7 * 4, p_date - 7, interval '7 days') x where x::date >= mstart order by 1 desc limit 2 loop
      select * into s from ilgi_slips where book_id = b.id and owner_id = p_owner and day = d and status = 'pasted' and not secret order by created_at limit 1;
      one := jsonb_build_object('date', d, 'text', coalesce(s.body, ''), 'thumb', coalesce(s.thumb, ''), 'ps', coalesce(s.ps, ''),
        'authorName', case when s.id is null then '' when s.anon then '익명' else (select name from ilgi_users where id = s.author_id) end);
      teaser := jsonb_build_array(one) || teaser;
    end loop;
  end if;
  return ilgi_book_json(b, null) || jsonb_build_object('pending', 0, 'ownerName', coalesce((select name from ilgi_users where id = p_owner), ''), 'teaser', teaser);
end $$;

create or replace function ilgi_join(p_token text, p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare v uuid := ilgi_uid(p_token); b ilgi_books;
begin
  select * into b from ilgi_books where code = upper(coalesce(p_code, ''));
  if b.id is null then perform ilgi_err('nolink', '닫힌 링크예요.'); end if;
  if not exists (select 1 from ilgi_members where book_id = b.id and user_id = v) then
    if (select count(*) from ilgi_members where book_id = b.id) >= 12 then perform ilgi_err('full', '이 다이어리는 가득 찼어요.'); end if;
    insert into ilgi_members (book_id, user_id) values (b.id, v);
  end if;
  return ilgi_book_json(b, v);
end $$;

create or replace function ilgi_get_book(p_token text, p_book uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v uuid := ilgi_uid(p_token); b ilgi_books;
begin
  perform ilgi_need_member(v, p_book);
  select * into b from ilgi_books where id = p_book;
  return ilgi_book_json(b, v);
end $$;

-- 한 달 치 한 사람의 면. 앱은 3초마다 version만 물어 보고, 바뀌었을 때만 이 함수를 부른다(사진 조각이 실려서 무겁다)
create or replace function ilgi_page_version(p_token text, p_book uuid, p_owner uuid, p_month text) returns text language plpgsql stable security definer set search_path = public as $$
declare v uuid := ilgi_uid(p_token); m date := to_date(p_month || '-01', 'YYYY-MM-DD');
begin
  perform ilgi_need_member(v, p_book);
  return md5(coalesce((select string_agg(s.id::text || s.ps || s.status || (s.secret and v is distinct from s.author_id and v is distinct from s.secret_to)::text || (exists (select 1 from ilgi_reveals r where r.slip_id = s.id and r.user_id = v and r.done))::text, ',' order by s.created_at, s.id)
      from ilgi_slips s where s.book_id = p_book and s.owner_id = p_owner and s.status = 'pasted' and s.day >= m and s.day < m + interval '1 month'), '')
    || '|' || coalesce((select string_agg(p.day::text || p.body, ',' order by p.day) from ilgi_pencils p where p.book_id = p_book and p.owner_id = p_owner and p.day >= m and p.day < m + interval '1 month'), ''));
end $$;

create or replace function ilgi_get_page(p_token text, p_book uuid, p_owner uuid, p_month text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v uuid := ilgi_uid(p_token); m date := to_date(p_month || '-01', 'YYYY-MM-DD');
begin
  perform ilgi_need_member(v, p_book);
  return jsonb_build_object(
    'slips', coalesce((select jsonb_agg(ilgi_slip_json(s, v, false) order by s.created_at) from ilgi_slips s
        where s.book_id = p_book and s.owner_id = p_owner and s.status = 'pasted' and s.day >= m and s.day < m + interval '1 month'), '[]'::jsonb),
    'pencils', coalesce((select jsonb_agg(jsonb_build_object('id', p.owner_id::text || p.day::text, 'bookId', p.book_id, 'ownerId', p.owner_id, 'date', p.day, 'text', p.body)) from ilgi_pencils p
        where p.book_id = p_book and p.owner_id = p_owner and p.day >= m and p.day < m + interval '1 month'), '[]'::jsonb));
end $$;

create or replace function ilgi_get_slip(p_token text, p_slip uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v uuid := ilgi_uid(p_token); s ilgi_slips;
begin
  select * into s from ilgi_slips where id = p_slip;
  if s.id is null then perform ilgi_err('nofound', '사라진 글이에요.'); end if;
  perform ilgi_need_member(v, s.book_id);
  if s.status <> 'pasted' and v <> s.owner_id and v <> s.author_id then perform ilgi_err('nofound', '사라진 글이에요.'); end if;
  return ilgi_slip_json(s, v, true);
end $$;

create or replace function ilgi_submit(p_token text, p_book uuid, p_owner uuid, p_day date, p_text text, p_photo text, p_thumb text, p_blur text, p_secret boolean, p_secret_to uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v uuid := ilgi_uid(p_token); b ilgi_books; s ilgi_slips; t text := left(trim(coalesce(p_text, '')), 80); has_photo boolean := coalesce(p_photo, '') <> '';
begin
  perform ilgi_need_member(v, p_book);
  select * into b from ilgi_books where id = p_book;
  if not exists (select 1 from ilgi_members where book_id = p_book and user_id = p_owner) then perform ilgi_err('owner', '받는 사람을 찾을 수 없어요.'); end if;
  if p_owner = v then perform ilgi_err('self', '내 일기는 남이 써 줘요.'); end if;
  if not has_photo and char_length(t) < 10 then perform ilgi_err('short', '사진이 없으면 10자 이상 써 주세요.'); end if;
  if p_day > ilgi_today() then perform ilgi_err('future', '아직 오지 않은 날이에요.'); end if;
  if p_day < ilgi_today() - 62 then perform ilgi_err('old', '너무 오래된 날이에요.'); end if;
  if coalesce(p_secret, false) and (p_secret_to is null or not exists (select 1 from ilgi_members where book_id = p_book and user_id = p_secret_to)) then perform ilgi_err('secret', '볼 사람을 골라 주세요.'); end if;
  if (select count(*) from ilgi_slips where author_id = v and created_at > now() - interval '1 day') >= 60 then perform ilgi_err('limit', '오늘은 많이 썼어요. 내일 또 써 주세요.'); end if;
  insert into ilgi_slips (book_id, owner_id, author_id, day, body, photo, thumb, blur, secret, secret_to, anon)
  values (p_book, p_owner, v, p_day, t, nullif(p_photo, ''), nullif(p_thumb, ''), nullif(p_blur, ''), coalesce(p_secret, false), case when coalesce(p_secret, false) then p_secret_to end,
          b.anon or exists (select 1 from ilgi_anon_days where book_id = p_book and day = ilgi_today()))
  returning * into s;
  return ilgi_slip_json(s, v, false);
end $$;

create or replace function ilgi_pending(p_token text, p_book uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v uuid := ilgi_uid(p_token);
begin
  perform ilgi_need_member(v, p_book);
  return coalesce((select jsonb_agg(ilgi_slip_json(s, v, true) order by s.created_at) from ilgi_slips s where s.book_id = p_book and s.owner_id = v and s.status = 'pending'), '[]'::jsonb);
end $$;

create or replace function ilgi_paste(p_token text, p_slip uuid, p_ps text) returns jsonb language plpgsql security definer set search_path = public as $$
declare v uuid := ilgi_uid(p_token); s ilgi_slips;
begin
  update ilgi_slips set status = 'pasted', ps = left(trim(coalesce(p_ps, '')), 30), pasted_at = now() where id = p_slip and owner_id = v and status = 'pending' returning * into s;
  if s.id is null then perform ilgi_err('nofound', '이미 처리된 책갈피예요.'); end if;
  return ilgi_slip_json(s, v, false);
end $$;

create or replace function ilgi_fold(p_token text, p_slip uuid) returns void language plpgsql security definer set search_path = public as $$
declare v uuid := ilgi_uid(p_token); n int;
begin
  update ilgi_slips set status = 'folded' where id = p_slip and owner_id = v and status = 'pending';
  get diagnostics n = row_count;
  if n = 0 then perform ilgi_err('nofound', '이미 처리된 책갈피예요.'); end if;
end $$;

create or replace function ilgi_pencil(p_token text, p_book uuid, p_day date, p_text text) returns void language plpgsql security definer set search_path = public as $$
declare v uuid := ilgi_uid(p_token); t text := left(trim(coalesce(p_text, '')), 40);
begin
  perform ilgi_need_member(v, p_book);
  if t = '' then perform ilgi_err('empty', '한 줄을 적어 주세요.'); end if;
  if p_day > ilgi_today() then perform ilgi_err('future', '아직 오지 않은 날이에요.'); end if;
  insert into ilgi_pencils (book_id, owner_id, day, body) values (p_book, v, p_day, t)
  on conflict (book_id, owner_id, day) do update set body = excluded.body;
end $$;

create or replace function ilgi_anon_day(p_token text, p_book uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare v uuid := ilgi_uid(p_token); b ilgi_books; lastd date;
begin
  perform ilgi_need_member(v, p_book);
  select * into b from ilgi_books where id = p_book;
  if not exists (select 1 from ilgi_anon_days where book_id = p_book and day = ilgi_today()) then
    select max(day) into lastd from ilgi_anon_days where book_id = p_book;
    if lastd is not null and ilgi_today() - lastd < 7 then perform ilgi_err('week', '익명 데이는 일주일에 한 번이에요.'); end if;
    insert into ilgi_anon_days (book_id, day, by_user) values (p_book, ilgi_today(), v);   -- 켠 사람은 어디에도 내려 주지 않는다
  end if;
  return ilgi_book_json(b, v);
end $$;

create or replace function ilgi_new_code(p_token text, p_book uuid) returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare v uuid := ilgi_uid(p_token); b ilgi_books;
begin
  perform ilgi_need_member(v, p_book);
  update ilgi_books set code = upper(encode(gen_random_bytes(5), 'hex')) where id = p_book returning * into b;
  return ilgi_book_json(b, v);
end $$;

-- 익명 작성자 보기: 광고 시작(p_start=true) → 4초 넘게 지난 뒤 확인(p_start=false). 시작 기록이 없거나 너무 이르면 이름을 내려 주지 않는다.
create or replace function ilgi_reveal(p_token text, p_slip uuid, p_start boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare v uuid := ilgi_uid(p_token); s ilgi_slips; r ilgi_reveals;
begin
  select * into s from ilgi_slips where id = p_slip;
  if s.id is null then perform ilgi_err('nofound', '사라진 글이에요.'); end if;
  perform ilgi_need_member(v, s.book_id);
  select * into r from ilgi_reveals where slip_id = p_slip and user_id = v;
  if p_start then
    if r.slip_id is null then insert into ilgi_reveals (slip_id, user_id) values (p_slip, v); end if;
    return jsonb_build_object('ok', true);
  end if;
  if r.slip_id is null or (not r.done and r.started_at > now() - interval '4 seconds') then perform ilgi_err('ad', '광고를 끝까지 봐 주세요.'); end if;
  update ilgi_reveals set done = true where slip_id = p_slip and user_id = v;
  return jsonb_build_object('name', (select name from ilgi_users where id = s.author_id));
end $$;

-- 공개(anon) 키로는 아래 함수만 부를 수 있다. 내부 도구(ilgi_uid 등)는 부를 수 없게 막는다.
-- 주의: 같은 스키마의 다른 앱 함수(dongne_ 등)는 건드리지 않도록 ilgi_ 함수를 하나씩 적었다.
revoke execute on function
  ilgi_err(text, text), ilgi_today(), ilgi_uid(text), ilgi_need_member(uuid, uuid), ilgi_slip_json(ilgi_slips, uuid, boolean),
  ilgi_book_json(ilgi_books, uuid), ilgi_new_session(uuid)
from public, anon, authenticated;
revoke execute on function
  ilgi_ping(), ilgi_name_free(text), ilgi_signup(text, text), ilgi_login(text, text), ilgi_logout(text), ilgi_me(text),
  ilgi_list_books(text), ilgi_create_book(text, text, boolean), ilgi_peek(text, uuid, date), ilgi_join(text, text),
  ilgi_get_book(text, uuid), ilgi_page_version(text, uuid, uuid, text), ilgi_get_page(text, uuid, uuid, text), ilgi_get_slip(text, uuid),
  ilgi_submit(text, uuid, uuid, date, text, text, text, text, boolean, uuid), ilgi_pending(text, uuid), ilgi_paste(text, uuid, text),
  ilgi_fold(text, uuid), ilgi_pencil(text, uuid, date, text), ilgi_anon_day(text, uuid), ilgi_new_code(text, uuid), ilgi_reveal(text, uuid, boolean)
from public;
grant execute on function
  ilgi_ping(), ilgi_name_free(text), ilgi_signup(text, text), ilgi_login(text, text), ilgi_logout(text), ilgi_me(text),
  ilgi_list_books(text), ilgi_create_book(text, text, boolean), ilgi_peek(text, uuid, date), ilgi_join(text, text),
  ilgi_get_book(text, uuid), ilgi_page_version(text, uuid, uuid, text), ilgi_get_page(text, uuid, uuid, text), ilgi_get_slip(text, uuid),
  ilgi_submit(text, uuid, uuid, date, text, text, text, text, boolean, uuid), ilgi_pending(text, uuid), ilgi_paste(text, uuid, text),
  ilgi_fold(text, uuid), ilgi_pencil(text, uuid, date, text), ilgi_anon_day(text, uuid), ilgi_new_code(text, uuid), ilgi_reveal(text, uuid, boolean)
to anon, authenticated;
