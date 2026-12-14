#!/usr/bin/env python3
"""진짜 같은 사진(assets/photos/s01~s16.jpg, 긴 변 1024)을 예시 글에 붙이는 SQL을 만든다.
실행: python3 tools/make_photo_sample.py  → supabase/migrations/20261214180000_ilgi_sample_photos3.sql + docs/예시사진_점검.sql
- sips(맥 기본)로 작은 그림 sNN_t.jpg(긴 변 240)를 만들고, 흐린 그림(긴 변 16)은 data URL로 SQL에 넣는다.
- 사진 파일은 경로(assets/photos/sNN.jpg)만 DB에 적는다. 앱이 올라간 주소(원래 주소·미리보기 둘 다)에서 같이 뜬다.
- 사진이 없는 번호는 건너뛴다(있는 것만 붙인다). 정해 둔 16장 밖의 예시 글은 사진을 뗀다(본문이 10자 이상인 글만).
- 시연 모드(js/seed.js)도 같은 파일을 쓴다."""
import base64, subprocess, tempfile, pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent
ph = root / 'assets/photos'
# 파일 번호 → 예시 글 번호(docs/예시데이터_제미나이원문.md 의 번호). docs/그림요청.md 와 같은 표.
FILE_TO_N = {1: 1, 2: 3, 3: 5, 4: 7, 5: 8, 6: 10, 7: 15, 8: 17, 9: 21, 10: 31, 11: 33, 12: 34, 13: 44, 14: 37, 15: 45, 16: 47}
# 실제 DB 행은 받는 사람(owner)이 원문과 다를 수 있다(예: 지수 면 글이 민상 면으로 옮겨져 있음). 그래서 owner 는 조건에 안 쓰고
# 다이어리(예시 책) + 쓴 사람(예시 사용자) + 날짜 + 본문 앞 10자로 정확히 한 줄을 고른다.
import re
_src = (root / 'docs/예시데이터_제미나이원문.md').read_text(encoding='utf-8')
ROWS = {}
for _l in _src.splitlines():
    _c = [x.strip() for x in _l.strip().strip('|').split('|')]
    if len(_c) == 11 and _c[0].isdigit(): ROWS[int(_c[0])] = _c
MAP = {}
for _f, _n in FILE_TO_N.items():
    _c = ROWS[_n]; MAP[_f] = (_c[1], _c[3], _c[4][:10], '' if _c[5].startswith('(본문 비움') else _c[5][:10])
def sips(src, side, dst, q=None):
    cmd = ['sips', '-s', 'format', 'jpeg', '-Z', str(side)] + (['-s', 'formatOptions', str(q)] if q else []) + [str(src), '--out', str(dst)]
    subprocess.run(cmd, check=True, capture_output=True)
q = lambda x: "$q$" + x + "$q$"
out = ["-- 예시 글에 진짜 같은 사진을 붙인다(경로만 적는다). 만든 것: tools/make_photo_sample.py (앞선 140000·160000 은 이미 적용됨. 사진이 더 오면 이 파일 이름의 번호를 올려 새 마이그레이션으로 낸다).",
       "-- 각 update 는 1행(또는 지수 면에 복사된 뒤 2행)에 맞아야 한다. 아니면 오류를 내고 전체를 되돌린다. 적용 전 세어 보기: docs/예시사진_점검.sql",
       "do $p$ declare n int; begin"]
chk = ["-- 예시 사진 매핑이 실제 DB 행에 정확히 1행씩 맞는지 센다. 모든 줄의 rows 가 1(지수 복사 전) 또는 2(복사 뒤)여야 한다(0 또는 3 이상이면 고칠 것).",
       "select * from ("]
keep = []; parts = []
def where(bk, author, day, pre):
    return (f"book_id in (select id from ilgi_books where name = {q(bk)} and is_sample) and author_id = (select id from ilgi_users where name = {q(author)} and is_sample) "
            f"and day = date '{day}'" + (f" and left(body, 10) = {q(pre)}" if pre else ''))
for n, (bk, author, day, pre) in sorted(MAP.items()):
    f = ph / f's{n:02d}.jpg'
    if not f.exists(): print('없음', f.name, file=sys.stderr); continue
    t = ph / f's{n:02d}_t.jpg'; sips(f, 240, t, 70)
    with tempfile.TemporaryDirectory() as d:
        b = pathlib.Path(d) / 'b.jpg'; sips(f, 16, b, 40); blur = 'data:image/jpeg;base64,' + base64.b64encode(b.read_bytes()).decode()
    keep.append(n); w = where(bk, author, day, pre)
    out.append(f"  update ilgi_slips set photo = 'assets/photos/s{n:02d}.jpg', thumb = 'assets/photos/s{n:02d}_t.jpg', blur = {q(blur)} where {w};")
    out.append(f"  get diagnostics n = row_count; if n not in (1, 2) then raise exception 's{n:02d}: % rows matched (expected 1, or 2 after the copy to 지수)', n; end if;")
    parts.append(f"  select 's{n:02d}' as file, count(*) as rows from ilgi_slips where {w}")
out.append("end $p$;")
chk.append("\n  union all\n".join(parts) if parts else "  select 'none', 0")
chk.append(") t order by file;")
dst = root / 'supabase/migrations/20261214180000_ilgi_sample_photos3.sql'
dst.write_text('\n'.join(out) + '\n', encoding='utf-8')
(root / 'docs/예시사진_점검.sql').write_text('\n'.join(chk) + '\n', encoding='utf-8')
print(f'{len(keep)}장 붙임 →', dst.name, '/ 점검: docs/예시사진_점검.sql')
