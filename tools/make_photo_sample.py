#!/usr/bin/env python3
"""진짜 같은 사진(assets/photos/s01~s16.jpg, 긴 변 1024)을 예시 글에 붙이는 SQL을 만든다.
실행: python3 tools/make_photo_sample.py  → supabase/migrations/20261214140000_ilgi_sample_photos.sql
- sips(맥 기본)로 작은 그림 sNN_t.jpg(긴 변 240)를 만들고, 흐린 그림(긴 변 16)은 data URL로 SQL에 넣는다.
- 사진 파일은 경로(assets/photos/sNN.jpg)만 DB에 적는다. 앱이 올라간 주소(원래 주소·미리보기 둘 다)에서 같이 뜬다.
- 사진이 없는 번호는 건너뛴다(있는 것만 붙인다). 정해 둔 16장 밖의 예시 글은 사진을 뗀다(본문이 10자 이상인 글만).
- 시연 모드(js/seed.js)도 같은 파일을 쓴다."""
import base64, subprocess, tempfile, pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent
ph = root / 'assets/photos'
# 파일 번호 → (다이어리, 주인, 쓴 사람, 날짜). docs/그림요청.md 와 같은 표.
MAP = {1: ('컴공 22 야식단', '지수', '민수', '2026-12-07'), 2: ('컴공 22 야식단', '지수', '도현', '2026-12-09'),
       3: ('컴공 22 야식단', '지수', '서연', '2026-12-10'), 4: ('컴공 22 야식단', '지수', '민수', '2026-12-11'),
       5: ('컴공 22 야식단', '지수', '서연', '2026-12-12'), 6: ('컴공 22 야식단', '지수', '민수', '2026-12-14'),
       7: ('컴공 22 야식단', '지수', '도현', '2026-11-23'), 8: ('컴공 22 야식단', '지수', '도현', '2026-11-06'),
       9: ('컴공 22 야식단', '지수', '서연', '2026-10-19'), 10: ('고딩 3반 살아있냐', '지수', '태오', '2026-12-05'),
       11: ('고딩 3반 살아있냐', '지수', '태오', '2026-11-07'), 12: ('고딩 3반 살아있냐', '지수', '하윤', '2026-11-21'),
       13: ('사진동아리 익명실', '지수', '서연', '2026-12-10'), 14: ('고딩 3반 살아있냐', '하윤', '지수', '2026-12-05'),
       15: ('사진동아리 익명실', '지수', '유진', '2026-11-19'), 16: ('사진동아리 익명실', '유진', '지수', '2026-12-07')}
def sips(src, side, dst, q=None):
    cmd = ['sips', '-s', 'format', 'jpeg', '-Z', str(side)] + (['-s', 'formatOptions', str(q)] if q else []) + [str(src), '--out', str(dst)]
    subprocess.run(cmd, check=True, capture_output=True)
out = ["-- 예시 글의 사진을 진짜 같은 사진으로 바꾼다(경로만 적는다). 만든 것: tools/make_photo_sample.py",
       "-- 안 쓰는 사진은 뗀다. 되돌리기: tools/make_sample_sql.py 가 만든 20261214120000 의 그림을 다시 넣어야 하니 지금은 '다시 실행하면 같은 결과'만 보장한다.",
       "do $p$ begin"]
keep = []
for n, (bk, owner, author, day) in sorted(MAP.items()):
    f = ph / f's{n:02d}.jpg'
    if not f.exists(): print('없음', f.name, file=sys.stderr); continue
    t = ph / f's{n:02d}_t.jpg'; sips(f, 240, t, 70)
    with tempfile.TemporaryDirectory() as d:
        b = pathlib.Path(d) / 'b.jpg'; sips(f, 16, b, 40); blur = 'data:image/jpeg;base64,' + base64.b64encode(b.read_bytes()).decode()
    keep.append((n, bk, owner, author, day))
    where = f"book_id = (select id from ilgi_books where name = $q${bk}$q$ and is_sample) and owner_id = (select id from ilgi_users where name = $q${owner}$q$ and is_sample) and author_id = (select id from ilgi_users where name = $q${author}$q$ and is_sample) and day = date '{day}'"
    out.append(f"  update ilgi_slips set photo = 'assets/photos/s{n:02d}.jpg', thumb = 'assets/photos/s{n:02d}_t.jpg', blur = $q${blur}$q$ where {where};")
# 나머지 예시 글은 사진을 뗀다(본문이 있는 글만. 사진만 올린 글은 그대로 둔다).
out.append("  update ilgi_slips set photo = null, thumb = null, blur = null where photo like 'data:image/svg+xml%' and char_length(body) >= 10 and book_id in (select id from ilgi_books where is_sample);")
out.append("end $p$;")
dst = root / 'supabase/migrations/20261214140000_ilgi_sample_photos.sql'
dst.write_text('\n'.join(out) + '\n', encoding='utf-8')
print(f'{len(keep)}장 붙임 →', dst.name)
