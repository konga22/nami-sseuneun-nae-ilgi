-- 예시 사진 매핑이 실제 DB 행에 정확히 1행씩 맞는지 센다. 모든 줄의 rows 가 1(지수 복사 전) 또는 2(복사 뒤)여야 한다(0 또는 3 이상이면 고칠 것).
select * from (
  select 's01' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$컴공 22 야식단$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$민수$q$ and is_sample) and day = date '2026-12-07' and left(body, 10) = $q$기말 발표 PPT $q$
  union all
  select 's02' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$컴공 22 야식단$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$도현$q$ and is_sample) and day = date '2026-12-09' and left(body, 10) = $q$중도 3층에서 2시$q$
  union all
  select 's03' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$컴공 22 야식단$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$서연$q$ and is_sample) and day = date '2026-12-10' and left(body, 10) = $q$팀플 회의 끝내고 $q$
  union all
  select 's04' as file, count(*) as rows from ilgi_slips where book_id in (select id from ilgi_books where name = $q$컴공 22 야식단$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q$민수$q$ and is_sample) and day = date '2026-12-11' and left(body, 10) = $q$종강 전 마지막 불$q$
) t order by file;
