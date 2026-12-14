-- 예시 책의 '예시 사용자가 쓰고 민상이 받은 글'을 지수가 받은 글로 복사한다(옮기기 아님). 구경하기(지수 계정)에서 지수 면이 비지 않게.
-- 만든 것: tools/make_sample_copy.py. 다시 돌려도 중복 없음. 적용 전 세어 보기: docs/예시복사_점검.sql
-- 복사 안 함: 민상 본인 데이터(연필·민상이 단 P.S.). P.S.는 원문의 지수 P.S.를 쓴다.
insert into ilgi_slips (book_id, owner_id, author_id, day, body, photo, thumb, blur, secret, secret_to, anon, status, ps, created_at, pasted_at, imagined)
select s.book_id, j.id, s.author_id, s.day, s.body, s.photo, s.thumb, s.blur, s.secret,
       case when s.secret then j.id else s.secret_to end, s.anon, s.status, v.ps, s.created_at, s.pasted_at, s.imagined
from ilgi_slips s
  join ilgi_books b on b.id = s.book_id and b.is_sample
  join ilgi_users au on au.id = s.author_id and au.is_sample
  join (values
    ($q$컴공 22 야식단$q$, $q$민수$q$, date '2026-12-07', $q$기말 발표 PPT $q$, $q$배고프면 머리 안 돌아감$q$),
    ($q$컴공 22 야식단$q$, $q$서연$q$, date '2026-12-01', $q$첫눈 조금 날린다고$q$, $q$올해 첫눈은 못 참지$q$),
    ($q$컴공 22 야식단$q$, $q$도현$q$, date '2026-12-09', $q$중도 3층에서 2시$q$, $q$귤이 달아서 집중 안 됐어$q$),
    ($q$컴공 22 야식단$q$, $q$민수$q$, date '2026-12-03', $q$오늘 소개팅 얘기 $q$, $q$조용히 해 애들 다 본다$q$),
    ($q$컴공 22 야식단$q$, $q$서연$q$, date '2026-12-10', $q$팀플 회의 끝내고 $q$, $q$$q$),
    ($q$컴공 22 야식단$q$, $q$도현$q$, date '2026-12-04', $q$충전기 빌려 달랬더$q$, $q$다음엔 네가 커피 사 와$q$),
    ($q$컴공 22 야식단$q$, $q$민수$q$, date '2026-12-11', $q$종강 전 마지막 불$q$, $q$시험기간 체력 바닥남$q$),
    ($q$컴공 22 야식단$q$, $q$서연$q$, date '2026-12-12', $q$비 오는데 우산 없$q$, $q$앞머리 다 망한 건 비밀$q$),
    ($q$컴공 22 야식단$q$, $q$민수$q$, date '2026-12-06', $q$일요일에 12시 전$q$, $q$사실 11시 52분이었음$q$),
    ($q$컴공 22 야식단$q$, $q$민수$q$, date '2026-12-14', $q$발표 당일 아침부터$q$, $q$$q$),
    ($q$컴공 22 야식단$q$, $q$서연$q$, date '2026-12-14', $q$강의실 앞에서 대본$q$, $q$$q$),
    ($q$컴공 22 야식단$q$, $q$도현$q$, date '2026-12-14', $q$아까 복도에서 교수$q$, $q$$q$),
    ($q$컴공 22 야식단$q$, $q$서연$q$, date '2026-11-02', $q$11월 첫 월요일부$q$, $q$결국 2시에 뻗었음$q$),
    ($q$컴공 22 야식단$q$, $q$민수$q$, date '2026-11-09', $q$학식 제육 나오는 $q$, $q$그래도 먹어서 다행$q$),
    ($q$컴공 22 야식단$q$, $q$도현$q$, date '2026-11-23', $q$버스 정류장에서 노$q$, $q$사진은 건졌으니 이득$q$),
    ($q$컴공 22 야식단$q$, $q$민수$q$, date '2026-11-30', $q$11월 마지막 날 $q$, $q$제발 잊어라 부탁이다$q$),
    ($q$컴공 22 야식단$q$, $q$도현$q$, date '2026-11-06', $q$과제 다 끝내고 다$q$, $q$마지막 판은 잘 나왔잖아$q$),
    ($q$컴공 22 야식단$q$, $q$서연$q$, date '2026-11-20', $q$새 운동화 신었다고$q$, $q$흰 신발은 목숨임$q$),
    ($q$컴공 22 야식단$q$, $q$민수$q$, date '2026-11-27', $q$금요일 4교시 휴강$q$, $q$빛의 속도 귀가$q$),
    ($q$컴공 22 야식단$q$, $q$민수$q$, date '2026-10-12', $q$중간고사 일주일 전$q$, $q$환경이 중요하거든$q$),
    ($q$컴공 22 야식단$q$, $q$서연$q$, date '2026-10-19', $q$중간고사 첫날 끝내$q$, $q$이 날 바람 딱 좋았지$q$),
    ($q$컴공 22 야식단$q$, $q$도현$q$, date '2026-10-26', $q$시험 끝나고 단톡방$q$, $q$밀린 잠 한 번에 갚음$q$),
    ($q$고딩 3반 살아있냐$q$, $q$하윤$q$, date '2026-12-07', $q$오랜만에 퇴근길 2$q$, $q$알아봐 준 게 신기하네$q$),
    ($q$고딩 3반 살아있냐$q$, $q$하윤$q$, date '2026-12-14', $q$오늘 발표 끝나면 $q$, $q$$q$),
    ($q$고딩 3반 살아있냐$q$, $q$태오$q$, date '2026-12-05', $q$코인노래방 2천 원$q$, $q$마지막 곡은 인정해 줘$q$),
    ($q$고딩 3반 살아있냐$q$, $q$하윤$q$, date '2026-12-12', $q$고등학생 때 좋아하$q$, $q$태오한테는 절대 비밀$q$),
    ($q$고딩 3반 살아있냐$q$, $q$태오$q$, date '2026-11-07', $q$고기 굽는 거 내가$q$, $q$마무리가 제일 중요함$q$),
    ($q$고딩 3반 살아있냐$q$, $q$하윤$q$, date '2026-11-21', $q$단풍 보러 가자더니$q$, $q$단풍은 창밖으로 봤잖아$q$),
    ($q$고딩 3반 살아있냐$q$, $q$태오$q$, date '2026-10-17', $q$모교 앞 분식집 아$q$, $q$떡볶이 단골의 위엄$q$),
    ($q$고딩 3반 살아있냐$q$, $q$하윤$q$, date '2026-10-31', $q$할로윈이라 사람 미$q$, $q$안 무섭고 따뜻했음$q$),
    ($q$사진동아리 익명실$q$, $q$유진$q$, date '2026-12-07', $q$출사 때 셔터 누르$q$, $q$누군지 딱 알겠는데?$q$),
    ($q$사진동아리 익명실$q$, $q$유진$q$, date '2026-12-14', $q$종강 전시회 네 사$q$, $q$$q$),
    ($q$사진동아리 익명실$q$, $q$민수$q$, date '2026-12-03', $q$동아리방 과자 통에$q$, $q$광고 보고 잡으러 간다$q$),
    ($q$사진동아리 익명실$q$, $q$서연$q$, date '2026-12-10', $q$암실 정리 혼자 남$q$, $q$익명이어도 따뜻하네$q$),
    ($q$사진동아리 익명실$q$, $q$유진$q$, date '2026-11-19', $q$해 질 무렵 옥상에$q$, $q$원본 보내 주세요 선배$q$),
    ($q$사진동아리 익명실$q$, $q$민수$q$, date '2026-11-26', $q$출사 가자더니 사진$q$, $q$겨울 출사는 호떡이 본체$q$)
  ) as v(book, author, day, pre, ps)
    on v.book = b.name and v.author = au.name and v.day = s.day and left(s.body, 10) = v.pre
  cross join (select id from ilgi_users where name = $q$지수$q$ and is_sample) j
  cross join (select id from ilgi_users where name = $q$민상$q$ and not is_sample) m
  where s.owner_id = m.id
    and not exists (select 1 from ilgi_slips x where x.owner_id = j.id and x.book_id = s.book_id and x.author_id = s.author_id and x.day = s.day and x.body = s.body);
