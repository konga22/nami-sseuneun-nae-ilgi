#!/usr/bin/env python3
"""제미나이가 짠 예시 데이터(docs/예시데이터_제미나이원문.md)를 서버에 넣는 SQL로 바꾼다.
실행: python3 tools/make_sample_sql.py  → supabase/migrations/20261214120000_ilgi_sample_data.sql
사진은 앱의 가짜 사진 그림(SVG)으로 채운다. 진짜 사진이 생기면 이 파일의 photo_for()만 바꿔 다시 만든다."""
import re, sys, urllib.parse, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'docs/예시데이터_제미나이원문.md').read_text(encoding='utf-8')
sec3 = src[src.index('### 3.'):src.index('### 4.')]
sec4 = src[src.index('### 4.'):src.index('### 5.')]

SCENES = [('#BFD6E3', '#8FB08C', '#F2C14E'), ('#F2D6B8', '#B5654A', '#FFF4DC'), ('#CFC7E0', '#6E7F9B', '#F7E8A8'),
          ('#E9D3C0', '#7C9A6B', '#D96B4F'), ('#C6DCD0', '#4F6F73', '#F4E3B1'), ('#EAD9B8', '#9C7B5C', '#FFFFFF')]
url = lambda s: 'data:image/svg+xml;utf8,' + urllib.parse.quote(s, safe="/:;=,' ")
def photo_for(i):
    sky, hill, sun = SCENES[i % 6]; k = i % 3
    body = (f'<circle cx="150" cy="120" r="46" fill="{sun}"/><path d="M0 330 Q120 230 240 300 T400 270 V500 H0Z" fill="{hill}"/>' if k == 0 else
            f'<rect x="90" y="190" width="220" height="190" rx="14" fill="{hill}"/><rect x="120" y="230" width="60" height="60" fill="{sun}"/><rect x="220" y="230" width="60" height="60" fill="{sun}"/><rect x="0" y="380" width="400" height="120" fill="#6d5a4a" opacity=".55"/>' if k == 1 else
            f'<ellipse cx="200" cy="360" rx="140" ry="36" fill="{hill}"/><path d="M130 220 h140 l-14 120 h-112z" fill="{sun}"/><path d="M270 240 q44 0 44 38 t-48 40" fill="none" stroke="{sun}" stroke-width="12"/>')
    big = url(f'<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500"><rect width="400" height="500" fill="{sky}"/>{body}</svg>')
    blur = url(f'<svg xmlns="http://www.w3.org/2000/svg" width="40" height="50" viewBox="0 0 40 50" preserveAspectRatio="none"><rect width="40" height="50" fill="{sky}"/><circle cx="14" cy="14" r="9" fill="{sun}"/><rect y="30" width="40" height="20" fill="{hill}"/></svg>')
    return big, blur

q = lambda s: "$q$" + s + "$q$"
users = {}   # 이름 → 비번
for m in re.finditer(r'^\| (\S+) \| `(\d{4})` \|', src, re.M): users[m.group(1)] = m.group(2)
books = {'컴공 22 야식단': ('지수', False, 'SMPL-YASIK', ['지수', '민수', '서연', '도현']),
         '고딩 3반 살아있냐': ('하윤', False, 'SMPL-GODING', ['지수', '하윤', '태오']),
         '사진동아리 익명실': ('유진', True, 'SMPL-PHOTO', ['지수', '서연', '유진', '민수'])}
slips = []
for line in sec3.splitlines():
    c = [x.strip() for x in line.strip().strip('|').split('|')]
    if len(c) == 11 and c[0].isdigit():
        n, book, owner, author, day, body, secret, ps, state, photo, _ = c
        body = '' if body.startswith('(본문 비움') else body
        slips.append(dict(n=int(n), book=book, owner=owner, author=author, day=day[:10], body=body, secret=secret == 'Y', ps='' if ps == '-' else ps, state='pending' if state == '책갈피' else 'pasted', photo=photo == '있음'))
pencils = []
for line in sec4.splitlines():
    c = [x.strip() for x in line.strip().strip('|').split('|')]
    if len(c) == 5 and re.match(r'\d{4}-', c[2]): pencils.append((c[0], c[1], c[2][:10], c[3]))
assert len(slips) == 50 and len(pencils) == 5, (len(slips), len(pencils))
for s in slips:
    assert len(s['body']) <= 80 and len(s['ps']) <= 30 and (s['photo'] or len(s['body']) >= 10), s['n']
    assert s['author'] in books[s['book']][3] and s['owner'] in books[s['book']][3], s['n']
for p in pencils: assert len(p[3]) <= 40

o = []
w = o.append
w("""-- 예시 데이터(발표·시연용): 제미나이가 짠 사람 7명·다이어리 3권·글 50개·연필 5줄. 만든 것: tools/make_sample_sql.py (원문: docs/예시데이터_제미나이원문.md)
-- 모두 is_sample = true 로 표시된다. 먼저 20261214110000_ilgi_sample_flag.sql 을 적용한 뒤에 실행한다.
-- 시연 로그인: 이름 지수, 숫자 1214.
-- 한 번에 지우기:  delete from ilgi_users where is_sample;   (다이어리·멤버·글·연필·광고 기록이 같이 지워진다)
-- 다시 실행해도 되게, 예시 사용자가 이미 있으면 아무것도 하지 않는다. 같은 이름의 진짜 사용자가 있으면 멈추고 알려 준다.
do $seed$
declare u jsonb := '{}'::jsonb; b jsonb := '{}'::jsonb; new_id uuid; bk uuid;
begin
  if exists (select 1 from ilgi_users where is_sample) then raise notice '예시 데이터가 이미 있어요. 건너뜁니다.'; return; end if;
  if exists (select 1 from ilgi_users where name in (%s)) then raise exception '예시 사용자와 같은 이름의 사용자가 이미 있어요. 이름을 확인해 주세요.'; end if;
""" % ', '.join(f"'{n}'" for n in users))
for n, p in users.items():
    w(f"  insert into ilgi_users (name, pin_hash, is_sample) values ('{n}', extensions.crypt('{p}', extensions.gen_salt('bf')), true) returning ilgi_users.id into new_id; u := u || jsonb_build_object('{n}', new_id);")
for bn, (creator, anon, code, mem) in books.items():
    w(f"  insert into ilgi_books (name, anon, code, created_by, is_sample) values ('{bn}', {str(anon).lower()}, '{code}', (u->>'{creator}')::uuid, true) returning ilgi_books.id into bk; b := b || jsonb_build_object('{bn}', bk);")
    for m in mem: w(f"  insert into ilgi_members (book_id, user_id) values (bk, (u->>'{m}')::uuid);")
for s in slips:
    anon = books[s['book']][1]
    cols = "book_id, owner_id, author_id, day, body, secret, secret_to, anon, status, ps, created_at, pasted_at"
    ph = ''; pv = ''
    if s['photo']:
        big, blur = photo_for(s['n']); ph = ', photo, thumb, blur'; pv = f", {q(big)}, {q(big)}, {q(blur)}"
    w(f"  insert into ilgi_slips ({cols}{ph}) values ((b->>{q(s['book'])})::uuid, (u->>'{s['owner']}')::uuid, (u->>'{s['author']}')::uuid, date '{s['day']}', {q(s['body'])}, {str(s['secret']).lower()}, "
      f"{('(u->>' + repr(s['owner']) + ')::uuid') if s['secret'] else 'null'}, {str(anon).lower()}, '{s['state']}', {q(s['ps'])}, "
      f"timestamptz '{s['day']} 12:00+09' + interval '{s['n']} minutes', {('timestamptz ' + repr(s['day'] + ' 13:00+09') + ' + interval ' + repr(str(s['n']) + ' minutes')) if s['state'] == 'pasted' else 'null'}{pv});".replace('"', '"'))
for bn, owner, day, text in pencils:
    w(f"  insert into ilgi_pencils (book_id, owner_id, day, body) values ((b->>{q(bn)})::uuid, (u->>'{owner}')::uuid, date '{day}', {q(text)});")
w("  raise notice '예시 데이터를 넣었어요: 사용자 7, 다이어리 3, 글 50, 연필 5.';\nend $seed$;")
out = root / 'supabase/migrations/20261214120000_ilgi_sample_data.sql'
out.write_text('\n'.join(o) + '\n', encoding='utf-8')
print(out, out.stat().st_size, 'bytes', len(slips), 'slips', sum(s['secret'] for s in slips), 'secret', sum(s['state'] == 'pending' for s in slips), 'pending')
