-- 오늘의 짝(누구에게 써 줄까)과 상상 일기(그날 못 본 친구에게 지어서 쓰기). 사용자 결정 12-14.
-- 1) ilgi_slips 에 imagined 칸을 더한다(상상 일기면 true, 칸·책갈피·9:16 카드에 [상상] 딱지).
-- 2) ilgi_slip_json 이 imagined 를 내려 준다.
-- 3) ilgi_submit 에 p_imagined(기본 false)를 더한다. 인자가 늘어 옛 함수와 이름이 겹치므로 옛 것을 먼저 지운다.
-- 4) ilgi_today_pair(토큰, 다이어리): 오늘 이 사람의 짝 한 명 + 멤버별 오늘 상태. 자기 짝만 내려 준다.
--    · 평소: 자기를 뺀 멤버를 가입 순으로 세워 (날짜 번호 + 내 자리) % 사람 수 번째 사람이 짝(느슨한 순환).
--    · 익명 다이어리·익명 데이: 다이어리 비밀 코드 + 날짜 + 내 id 를 섞은 해시로 무작위 순환 → 순번으로 작성자를 맞힐 수 없다.
-- 앞 마이그레이션(20261213210000, 20261214100000)이 먼저 적용되어 있어야 한다. 적용은 지휘 세션이 한다. 다시 실행해도 되게 만들었다.

alter table ilgi_slips add column if not exists imagined boolean not null default false;

create or replace function ilgi_slip_json(s ilgi_slips, v uuid, with_photo boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare locked boolean; known boolean;
begin
  locked := s.secret and v is distinct from s.author_id and v is distinct from s.secret_to;
  known := (not s.anon) or v = s.author_id or exists (select 1 from ilgi_reveals r where r.slip_id = s.id and r.user_id = v and r.done);
  return jsonb_build_object(
    'id', s.id, 'bookId', s.book_id, 'ownerId', s.owner_id, 'date', s.day, 'status', s.status, 'anon', s.anon, 'secret', s.secret, 'imagined', s.imagined,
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


drop function if exists ilgi_submit(text, uuid, uuid, date, text, text, text, text, boolean, uuid);
create or replace function ilgi_submit(p_token text, p_book uuid, p_owner uuid, p_day date, p_text text, p_photo text, p_thumb text, p_blur text, p_secret boolean, p_secret_to uuid, p_imagined boolean default false)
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
  insert into ilgi_slips (book_id, owner_id, author_id, day, body, photo, thumb, blur, secret, secret_to, anon, imagined)
  values (p_book, p_owner, v, p_day, t, nullif(p_photo, ''), nullif(p_thumb, ''), nullif(p_blur, ''), coalesce(p_secret, false), case when coalesce(p_secret, false) then p_secret_to end,
          b.anon or exists (select 1 from ilgi_anon_days where book_id = p_book and day = ilgi_today()), coalesce(p_imagined, false))
  returning * into s;
  return ilgi_slip_json(s, v, false);
end $$;
revoke execute on function ilgi_submit(text, uuid, uuid, date, text, text, text, text, boolean, uuid, boolean) from public;
grant execute on function ilgi_submit(text, uuid, uuid, date, text, text, text, text, boolean, uuid, boolean) to anon, authenticated;

create or replace function ilgi_today_pair(p_token text, p_book uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v uuid := ilgi_uid(p_token); b ilgi_books; ids uuid[]; n int; pick uuid; rnk int; t date := ilgi_today(); anon_now boolean;
begin
  perform ilgi_need_member(v, p_book);
  select * into b from ilgi_books where id = p_book;
  select array_agg(user_id order by joined_at, user_id) into ids from ilgi_members where book_id = p_book and user_id <> v;
  n := coalesce(array_length(ids, 1), 0);
  if n > 0 then
    anon_now := b.anon or exists (select 1 from ilgi_anon_days where book_id = p_book and day = t);
    if anon_now then
      pick := ids[1 + (abs(hashtext(b.code || t::text || v::text)::bigint) % n)::int];
    else
      select count(*) into rnk from ilgi_members m where m.book_id = p_book and m.user_id <> v and (m.joined_at, m.user_id) < (select joined_at, user_id from ilgi_members where book_id = p_book and user_id = v);
      pick := ids[1 + ((t - date '2026-01-01') + rnk) % n];
    end if;
  end if;
  return jsonb_build_object(
    'pair', case when pick is null then null else jsonb_build_object('id', pick, 'name', (select name from ilgi_users where id = pick)) end,
    'done', pick is not null and exists (select 1 from ilgi_slips where book_id = p_book and owner_id = pick and author_id = v and day = t),
    'members', coalesce((select jsonb_agg(jsonb_build_object(
        'id', u.id, 'name', u.name,
        'has', exists (select 1 from ilgi_slips s where s.book_id = p_book and s.owner_id = u.id and s.day = t and s.status <> 'folded'),
        'mine', exists (select 1 from ilgi_slips s where s.book_id = p_book and s.owner_id = u.id and s.author_id = v and s.day = t)) order by m.joined_at, u.id)
      from ilgi_members m join ilgi_users u on u.id = m.user_id where m.book_id = p_book and m.user_id <> v), '[]'::jsonb));
end $$;
revoke execute on function ilgi_today_pair(text, uuid) from public;
grant execute on function ilgi_today_pair(text, uuid) to anon, authenticated;
