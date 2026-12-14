#!/usr/bin/env python3
"""예시 책에서 '예시 사용자가 쓰고 민상(실제 계정)이 받은 글'을 지수가 받은 글로 복사하는 SQL을 만든다(옮기기 아님).
실행: python3 tools/make_sample_copy.py → supabase/migrations/20261214170000_ilgi_sample_copy_to_jisu.sql + docs/예시복사_점검.sql
- 복사 대상: 원문(docs/예시데이터_제미나이원문.md)에서 받는 사람이 지수였던 글 중, DB에서 같은 책·쓴 사람·날짜·본문 앞 10자인 민상 면의 글.
- 복사하는 것: 본문·사진·날짜·쓴 사람·익명·상태·붙인 시각. 비밀 글의 받는 사람(secret_to)이 민상이면 지수로.
- 복사하지 않는 것: 민상 본인 데이터. P.S.는 DB 값이 아니라 원문의 지수 P.S.를 쓴다. 연필은 건드리지 않는다.
- 다시 돌려도 중복이 안 생긴다(같은 책·쓴 사람·날짜·본문의 지수 글이 있으면 건너뜀)."""
import pathlib
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'docs/예시데이터_제미나이원문.md').read_text(encoding='utf-8')
q = lambda x: "$q$" + x + "$q$"
vals = []
for line in src.splitlines():
    c = [x.strip() for x in line.strip().strip('|').split('|')]
    if len(c) == 11 and c[0].isdigit() and c[2] == '지수':
        body = '' if c[5].startswith('(본문 비움') else c[5]
        vals.append(f"({q(c[1])}, {q(c[3])}, date '{c[4][:10]}', {q(body[:10])}, {q('' if c[7] == '-' else c[7])})")
V = "(values\n    " + ",\n    ".join(vals) + "\n  ) as v(book, author, day, pre, ps)"
# 같은 조건에서 고른 원본(민상 면의 예시 글)
FROM = f"""from ilgi_slips s
  join ilgi_books b on b.id = s.book_id and b.is_sample
  join ilgi_users au on au.id = s.author_id and au.is_sample
  join {V}
    on v.book = b.name and v.author = au.name and v.day = s.day and left(s.body, 10) = v.pre
  cross join (select id from ilgi_users where name = $q$지수$q$ and is_sample) j
  cross join (select id from ilgi_users where name = $q$민상$q$ and not is_sample) m
  where s.owner_id = m.id
    and not exists (select 1 from ilgi_slips x where x.owner_id = j.id and x.book_id = s.book_id and x.author_id = s.author_id and x.day = s.day and x.body = s.body)"""
mig = f"""-- 예시 책의 '예시 사용자가 쓰고 민상이 받은 글'을 지수가 받은 글로 복사한다(옮기기 아님). 구경하기(지수 계정)에서 지수 면이 비지 않게.
-- 만든 것: tools/make_sample_copy.py. 다시 돌려도 중복 없음. 적용 전 세어 보기: docs/예시복사_점검.sql
-- 복사 안 함: 민상 본인 데이터(연필·민상이 단 P.S.). P.S.는 원문의 지수 P.S.를 쓴다.
insert into ilgi_slips (book_id, owner_id, author_id, day, body, photo, thumb, blur, secret, secret_to, anon, status, ps, created_at, pasted_at, imagined)
select s.book_id, j.id, s.author_id, s.day, s.body, s.photo, s.thumb, s.blur, s.secret,
       case when s.secret then j.id else s.secret_to end, s.anon, s.status, v.ps, s.created_at, s.pasted_at, s.imagined
{FROM};
"""
(root / 'supabase/migrations/20261214170000_ilgi_sample_copy_to_jisu.sql').write_text(mig, encoding='utf-8')
chk = f"""-- 복사될 행 수를 센다(적용 전). 다시 돌려도 중복이 안 생기니, 적용 뒤에는 total 이 0 이어야 한다.
select b.name as book, count(*) as rows_to_copy
{FROM}
group by b.name
union all select '합계(total)', count(*)
{FROM}
order by 1;
-- 원문에서 지수가 받던 글은 {len(vals)}개. 합계가 이보다 적으면 DB에서 못 찾은 글이 있는 것(원문 값과 DB 본문이 다른 경우).
"""
(root / 'docs/예시복사_점검.sql').write_text(chk, encoding='utf-8')
print(len(vals), '개 원문 글 → 복사 SQL 만듦')
