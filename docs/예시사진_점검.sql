-- 예시 사진 매핑이 실제 DB 행에 정확히 1행씩 맞는지 센다. 모든 줄의 rows 가 1(지수 복사 전) 또는 2(복사 뒤)여야 한다(0 또는 3 이상이면 고칠 것).
select * from (
  select 's01' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$컴공 22 야식단$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$민수$q$ and is_sample) and day = date '2026-12-07' and left(body, 10) = $q$기말 발표 PPT $q$
  union all
  select 's02' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$컴공 22 야식단$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$도현$q$ and is_sample) and day = date '2026-12-09' and left(body, 10) = $q$중도 3층에서 2시$q$
  union all
  select 's03' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$컴공 22 야식단$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$서연$q$ and is_sample) and day = date '2026-12-10' and left(body, 10) = $q$팀플 회의 끝내고 $q$
  union all
  select 's04' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$컴공 22 야식단$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$민수$q$ and is_sample) and day = date '2026-12-11' and left(body, 10) = $q$종강 전 마지막 불$q$
  union all
  select 's05' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$컴공 22 야식단$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$서연$q$ and is_sample) and day = date '2026-12-12' and left(body, 10) = $q$비 오는데 우산 없$q$
  union all
  select 's06' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$컴공 22 야식단$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$민수$q$ and is_sample) and day = date '2026-12-14' and left(body, 10) = $q$발표 당일 아침부터$q$
  union all
  select 's07' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$컴공 22 야식단$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$도현$q$ and is_sample) and day = date '2026-11-23' and left(body, 10) = $q$버스 정류장에서 노$q$
  union all
  select 's08' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$컴공 22 야식단$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$도현$q$ and is_sample) and day = date '2026-11-06' and left(body, 10) = $q$과제 다 끝내고 다$q$
  union all
  select 's09' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$컴공 22 야식단$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$서연$q$ and is_sample) and day = date '2026-10-19' and left(body, 10) = $q$중간고사 첫날 끝내$q$
  union all
  select 's10' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$고딩 3반 살아있냐$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$태오$q$ and is_sample) and day = date '2026-12-05' and left(body, 10) = $q$코인노래방 2천 원$q$
  union all
  select 's11' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$고딩 3반 살아있냐$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$태오$q$ and is_sample) and day = date '2026-11-07' and left(body, 10) = $q$고기 굽는 거 내가$q$
  union all
  select 's12' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$고딩 3반 살아있냐$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$하윤$q$ and is_sample) and day = date '2026-11-21' and left(body, 10) = $q$단풍 보러 가자더니$q$
  union all
  select 's13' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$사진동아리 익명실$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$서연$q$ and is_sample) and day = date '2026-12-10' and left(body, 10) = $q$암실 정리 혼자 남$q$
  union all
  select 's14' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$고딩 3반 살아있냐$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$지수$q$ and is_sample) and day = date '2026-12-05' and left(body, 10) = $q$붕어빵 한 봉지 사$q$
  union all
  select 's15' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$사진동아리 익명실$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$유진$q$ and is_sample) and day = date '2026-11-19' and left(body, 10) = $q$해 질 무렵 옥상에$q$
  union all
  select 's16' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$사진동아리 익명실$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$지수$q$ and is_sample) and day = date '2026-12-07'
) t order by file;
