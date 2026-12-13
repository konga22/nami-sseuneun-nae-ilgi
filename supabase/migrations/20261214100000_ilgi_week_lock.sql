-- 지난주(이미 닫힌 주) 칸에는 더 이상 쓸 수 없게 한다(2026-12-14 사용자 요청: "저번주에 못 쓴 건 쓸 수 있던데 그거 버그").
-- 써 줄 수 있는 날 = 이번 주 월요일(한국 시간)부터 오늘까지. 친구 글(ilgi_submit)과 주인의 연필 한 줄(ilgi_pencil) 둘 다.
-- 이미 들어간 글은 그대로 두고, 앞으로 넣는 것만 막는다. 다시 실행해도 되게 or replace 를 썼다.
-- 적용은 지휘 세션이 한다. 앞 마이그레이션(20261213210000_ilgi_init.sql)이 먼저 적용되어 있어야 한다.

create or replace function ilgi_week_start() returns date language sql stable as $$
  select ilgi_today() - (extract(isodow from ilgi_today())::int - 1) $$;
revoke execute on function ilgi_week_start() from public, anon, authenticated;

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
  if p_day < ilgi_week_start() then perform ilgi_err('closed', '지난주 칸은 닫혔어요. 이번 주 칸에 써 주세요.'); end if;
  if coalesce(p_secret, false) and (p_secret_to is null or not exists (select 1 from ilgi_members where book_id = p_book and user_id = p_secret_to)) then perform ilgi_err('secret', '볼 사람을 골라 주세요.'); end if;
  if (select count(*) from ilgi_slips where author_id = v and created_at > now() - interval '1 day') >= 60 then perform ilgi_err('limit', '오늘은 많이 썼어요. 내일 또 써 주세요.'); end if;
  insert into ilgi_slips (book_id, owner_id, author_id, day, body, photo, thumb, blur, secret, secret_to, anon)
  values (p_book, p_owner, v, p_day, t, nullif(p_photo, ''), nullif(p_thumb, ''), nullif(p_blur, ''), coalesce(p_secret, false), case when coalesce(p_secret, false) then p_secret_to end,
          b.anon or exists (select 1 from ilgi_anon_days where book_id = p_book and day = ilgi_today()))
  returning * into s;
  return ilgi_slip_json(s, v, false);
end $$;

create or replace function ilgi_pencil(p_token text, p_book uuid, p_day date, p_text text) returns void language plpgsql security definer set search_path = public as $$
declare v uuid := ilgi_uid(p_token); t text := left(trim(coalesce(p_text, '')), 40);
begin
  perform ilgi_need_member(v, p_book);
  if t = '' then perform ilgi_err('empty', '한 줄을 적어 주세요.'); end if;
  if p_day > ilgi_today() then perform ilgi_err('future', '아직 오지 않은 날이에요.'); end if;
  if p_day < ilgi_week_start() then perform ilgi_err('closed', '지난주 칸은 닫혔어요.'); end if;
  insert into ilgi_pencils (book_id, owner_id, day, body) values (p_book, v, p_day, t)
  on conflict (book_id, owner_id, day) do update set body = excluded.body;
end $$;

-- create or replace 는 권한을 그대로 두지만, 혹시 몰라 다시 적어 둔다.
revoke execute on function ilgi_submit(text, uuid, uuid, date, text, text, text, text, boolean, uuid), ilgi_pencil(text, uuid, date, text) from public;
grant execute on function ilgi_submit(text, uuid, uuid, date, text, text, text, text, boolean, uuid), ilgi_pencil(text, uuid, date, text) to anon, authenticated;
