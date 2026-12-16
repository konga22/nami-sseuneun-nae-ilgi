// 남이 쓰는 내 일기 발표 자료(얍 발표 자료와 같은 틀). 평가지 문항은 제목으로 드러내지 않고 이야기 흐름에 녹였다.
// covers = 그 장이 답하는 기말 발표 평가지 문항(화면에는 안 보인다. 빠진 문항 점검용).
// 숫자 출처: 커밋 60개·버그 수정 12개는 git log(12/12~12/15), 시험 숫자는 docs/작업일지.md(12/13~12/14 배포본 서버 시험).
export const DEMO = { reset: [] };
export const SLIDES = [
  { cls: 'cover', html: `<div>
    <h1>남이 쓰는<br>내 일기</h1>
    <p class="sub">내 일기는 친구가 써 준다</p>
    <p class="lead">친구 무리가 서로의 하루를 대신 적어 주는 교환일기. 한 면에 그달의 같은 요일이 아래로 쌓인다.</p>
    <p class="by">김민상 · 2026년 12월</p></div>
    <div class="motif" aria-hidden="true"><div class="book"><b>우리 과 일기</b></div><span class="rib"></span><div class="slip"><i></i><p>발표 끝나고 떡볶이 2인분 혼자 먹음</p><em>P.S. 1인분이었다고</em></div></div>` },

  { covers: ['사용자의 불편'], html: `
    <h2>내 하루를 기억하는 건 같이 있던 친구인데,<br>그 기억은 어디에도 남지 않는다</h2>
    <p class="lead">토요일에 셋이 떡볶이를 먹고 헤어진다. 단톡방에는 “ㅋㅋ 재밌었다” 한 줄. 그날 친구 눈에 내가 어땠는지는 거기서 끝나고, 혼자 쓰던 일기는 며칠 전에 멈췄다.</p>
    <div class="rows">
      <div><span class="k">다이어리 앱</span><span class="v">나 혼자 쓴다. 매일 쓰기가 숙제가 되어 멈춘다</span></div>
      <div><span class="k">단톡방</span><span class="v">그날 이야기가 다음 날 대화에 묻힌다. 날짜로 다시 찾아보기 어렵다</span></div>
      <div><span class="k">롤링페이퍼</span><span class="v">생일 같은 날 한 번뿐. 평범한 하루는 남지 않는다</span></div>
    </div>` },

  { covers: ['기존 방식 대비 효용'], cls: 'cmp cmp1', html: `
    <div class="cm-l"><h2>같은 떡볶이 날이,<br>친구가 써 준 한 칸으로 남는다</h2><div class="cm-t"><div class="side"><h3>단톡방에서는</h3><p>사진 몇 장과 “ㅋㅋ”. 친구의 하루는 친구가 알아서 적거나 안 적는다.</p></div><div class="side on"><h3>남이 쓰는 내 일기에서는</h3><p>친구 면의 오늘 칸에 사진 한 장과 두 줄. 친구에게 ‘책갈피’로 도착하고, 친구가 P.S.를 달아 자기 일기에 붙인다.</p><p>한 면이 그달의 한 요일이라, 둘째 주 월요일을 쓸 때 첫째 주 월요일 글이 위에 보인다.</p></div></div><p class="note">다시 열 이유도 여기서 생긴다. 매일 ‘오늘의 짝’ 한 명을 추천하고, 그날 못 본 친구에게는 ‘상상 일기’로 쓴다. 아무도 안 써 준 날만 내가 연필로 한 줄.</p></div>
    <div class="cm-r"><figure class="on"><img src="img/rev-ilgi-slip.jpg" alt=""><figcaption>남이 쓰는 내 일기에서는</figcaption></figure></div>` },

  { covers: ['핵심 작업 완료', '조건 변경', '예외 상황 대응'], cls: 'demo', html: `<div>
    <h2>지금 이 앱으로<br>해 보겠습니다</h2>
    <p class="lead">링크를 받은 친구는 가입보다 쓰기가 먼저다. 먼저 쓰고, 꽂아 둘 때 이름과 숫자 4자리만 정한다.</p>
    <div class="rows">
      <div><span class="k">예시 다이어리</span><span class="v">책장에서 책 하나를 연다. 한 면에 그달의 같은 요일이 아래로 쌓여 있다</span></div>
      <div><span class="k">비밀 칸</span><span class="v">다른 사람에게 간 비밀 칸은 흐리게, 가운데에 손글씨 “비밀!”</span></div>
      <div><span class="k">지난주 칸</span><span class="v">내 다이어리에서 지난주 빈 칸을 누르면 ‘지나간 칸’으로 닫혀 쓸 수 없다</span></div>
    </div>
    <div class="qr"><span id="qr"></span><div><p class="url" data-url></p><p>설치 없이 바로</p></div></div>
    <p class="newtab"><a href="/" target="_blank" rel="noopener">새 탭에서 열기</a> · 사진 고르기가 슬라이드 안에서 막히면</p></div>
    <div class="live" id="live"><iframe title="남이 쓰는 내 일기 실제 앱" data-src="/"></iframe></div>` },

  { covers: ['조건 변경'], cls: 'cmp cmp2', html: `
    <div class="cm-l"><h2>같은 칸인데,<br>누가 보느냐에 따라 다르게 보인다</h2><p class="lead">친구에게 쓸 때 ‘비밀’을 켜고 볼 사람 한 명을 고를 수 있다. 무리 전원이 같은 다이어리를 보지만 그 칸만은 달라진다.</p><div class="cm-t"><div class="side on"><h3>비밀을 받은 사람</h3><p>사진, 두 줄, P.S.가 그대로 보인다. 쓴 사람도 자기 글로 본다.</p></div><div class="side"><h3>무리의 다른 친구</h3><p>같은 칸이 흐리게 보이고 가운데에 손글씨 스티커 “비밀!”이 붙는다. 서버가 원문과 원본 사진을 아예 보내지 않는다. 시험에서 응답 전체에 원문 문장이 한 번도 없었다.</p></div></div></div>
    <div class="cm-r"><figure class="on"><img src="img/cmp-ilgi-secret-to.jpg" alt=""><figcaption>비밀을 받은 사람</figcaption></figure><figure><img src="img/cmp-ilgi-secret-other.jpg" alt=""><figcaption>무리의 다른 친구</figcaption></figure></div>` },

  { covers: ['예외 상황 대응'], html: `
    <h2>잘못 들어오거나 서버가 없어도<br>쓴 글은 잃지 않는다</h2>
    <div class="rows">
      <div><span class="k">깨진 링크, 없는 요일</span><span class="v">“다이어리를 찾을 수 없어요.” 안내. 요일 번호가 이상한 주소는 열리지 않는다</span></div>
      <div><span class="k">지난주 칸을 주소로 억지로</span><span class="v">화면에서 닫힌 칸은 주소로 열어도 서버가 거절한다</span></div>
      <div><span class="k">숫자 4자리를 여러 번 틀림</span><span class="v">잠시 막는다. 브라우저 기록이 지워져도 이름과 4자리로 내 다이어리를 되찾는다</span></div>
      <div><span class="k">서버를 못 찾을 때</span><span class="v">이 기기에 저장하며 돌고 “서버를 못 찾아 이 기기에만 저장돼요” 알림을 띄운다</span></div>
      <div><span class="k">지워진 글</span><span class="v">‘누가 썼는지 보기’를 누르면 “사라진 글이에요”</span></div>
    </div>` },

  { covers: ['팀의 설계 결정'], html: `
    <h2>한 권은 무리 하나,<br>한 면은 그달의 한 요일</h2>
    <div class="rows">
      <div><span class="k">가입 대신 이름과 4자리</span><span class="v">링크로 온 친구가 바로 쓰게. 서버에는 숫자를 해시로만 두고, 정식 앱이 되면 제대로 된 로그인으로 바꾼다</span></div>
      <div><span class="k">한 권 = 무리 하나</span><span class="v">무리마다 다이어리 한 권, 홈은 책장. 그 안에서 사람마다 자기 일곱 면을 갖는다</span></div>
      <div><span class="k">한 면 = 그달의 한 요일</span><span class="v">같은 날짜를 해마다 쌓는 연용 일기를 달 버전으로. 사용자가 낸 아이디어다</span></div>
      <div><span class="k">비밀·익명은 서버가</span><span class="v">표를 직접 읽을 수 없고, 함수가 보는 사람에 맞춰서만 내려 준다</span></div>
      <div><span class="k">AI가 좋아져도</span><span class="v">AI는 내 하루를 요약해 줄 수 있다. 하지만 친구 눈에 비친 내 하루는 그 친구만 쓸 수 있다</span></div>
    </div>` },

  { covers: ['AI 제안에 대한 판단'], html: `
    <h2>AI가 만든 예시 데이터를<br>그대로 넣지 않았다</h2>
    <div class="rows">
      <div><span class="k">AI가 만든 것</span><span class="v">구경용 예시 다이어리 데이터. 사람 7명, 다이어리 3권, 글 50개를 Gemini가 만들었다</span></div>
      <div><span class="k">걸린 것</span><span class="v">비밀 글을 받는 사람이 앱 규칙과 어긋나 있었다. 그대로 넣으면 예시가 앱이 막는 장면을 보여 주게 된다</span></div>
      <div><span class="k">고친 것</span><span class="v">비밀은 쓴 사람과 지정한 한 사람만 보이게 고쳐 넣었다</span></div>
    </div>
    <p class="note">기획 제안도 같은 식으로 걸렀다. “오늘 누구에게 써 줄까”가 어렵다는 문제에 Gemini가 낸 ‘오늘의 짝’과 ‘상상 일기’는 넣었고, 첫 기획의 도장 받기 중심 흐름은 일기답지 않아 뺐다.</p>` },

  { covers: ['Git으로 확인한 개선'], html: `
    <h2>써 보다 보니,<br>지난주 칸에 몰아 쓸 수 있었다</h2>
    <div class="rows">
      <div><span class="k">본 것</span><span class="v">지난주의 빈 칸에도 글과 연필 한 줄을 쓸 수 있었다. 나중에 몰아 쓰면 ‘그날 남이 본 나’라는 뜻이 사라진다</span></div>
      <div><span class="k">원인</span><span class="v">쓸 수 있는 날짜를 화면도 서버도 확인하지 않았다</span></div>
      <div><span class="k">커밋 027aaf9</span><span class="v">파일 5개, 71줄 추가, 15줄 삭제. 화면은 이번 주 월요일보다 앞선 칸을 ‘지나간 칸’으로 닫고, 서버의 쓰기·연필 함수도 지난주 날짜를 거절한다</span></div>
    </div>
    <p class="note">방금 시연에서 닫혀 있던 그 칸이다. 12월 12일부터 나흘 동안 커밋 60개, 그중 버그 수정이 12개다.</p>` },

  { covers: ['실제 사용 사례'], html: `
    <h2>친구 무리에게 건네기 전에,<br>시험 계정 셋으로 끝까지 써 봤다</h2>
    <div class="rows">
      <div><span class="k">처음부터 끝까지</span><span class="v">가입, 다이어리 만들기, 링크로 쓰기, 책갈피, P.S., 붙이기, 이미지 저장까지. 친구 글이 주인 화면에 책갈피로 뜨기까지 3.06초</span></div>
      <div><span class="k">큰 사진</span><span class="v">4000×3000 사진(5,122KB)이 원본 145KB와 조각 17KB로 줄어 저장됐다. 무료 저장 공간 500MB에 사진 글 약 3,000개</span></div>
      <div><span class="k">아무 데나 누르기</span><span class="v">150번 눌러 오류 0. 엉뚱한 주소 15개를 직접 열어 4건을 고쳤다</span></div>
      <div><span class="k">들은 말로 고친 것</span><span class="v">“배경이 너무 현실적, 빈 공간 크고 딱딱함”이라는 말에 실사 배경을 모두 빼고 흰 둥근 카드와 3D 책장으로 다시 만들었다</span></div>
    </div>
    <p class="note">‘예시 다이어리’의 사람 7명·글 50개는 구경용 예시이고, 시험 계정은 시험 뒤 지웠다. 바깥 사용자는 아직 없다.</p>` },

  { covers: ['수익 모델'], cls: 'rev', html: `
    <div class="rv-l"><h2>쓰고 읽기는 공짜,<br>‘누가 썼는지’에 광고 5초</h2><div class="nums"><div><b>5초</b><span>광고 보면 이름 공개</span></div><div><b>주 9.99달러</b><span>NGL 힌트 구독(2022)</span></div><div><b>다음: 책</b><span>다이어리를 실물 책으로</span></div></div></div>
    <div class="rv-r"><figure><img src="img/rev-ilgi-slip.jpg" alt=""><figcaption>익명 글</figcaption></figure><figure><img src="img/rev-ilgi-ad.jpg" alt=""><figcaption>광고 5초</figcaption></figure><figure><img src="img/rev-ilgi-reveal.jpg" alt=""><figcaption>그 자리에 이름</figcaption></figure></div>` },

  { covers: ['외부 공개 판단'], html: `
    <h2>링크만 받은 친구도<br>여기까지는 혼자 쓸 수 있다</h2>
    <div class="two">
      <div class="side on"><h3>링크만으로 되는 것</h3><p>이름과 4자리로 시작, 다이어리 만들기와 링크 초대, 쓰기·책갈피·P.S., 비밀 글, 익명 데이, 이미지 저장</p></div>
      <div class="side"><h3>아직 안 되는 것</h3><p>알림(웹이라 카톡 공유로 대신한다), ‘연인끼리’ 다이어리(버튼만 있고 닫혀 있다), 진짜 로그인, 실제 휴대폰에서의 책장 끌기 손맛</p></div>
    </div>
    <p class="note">다음 한 달: 3~5명 친구 무리 세 곳에 다이어리 한 권씩. 2주 동안 아무도 안 써 준 날이 얼마나 되는지 잰다.</p>` },

  { cls: 'cover end', html: `
    <h2>오늘 친구 하루를<br><span class="hl">두 줄</span> 대신 적어 주세요</h2>
    <p class="lead" data-url></p>
    <p class="by">감사합니다</p>` },
  { cls: 'refs', html: `
    <h2>참고와 출처</h2>
    <div class="rows">
      <div><span class="k">11쪽</span><span class="v">화면은 지금 배포된 앱(시연 계정). 출처: TechCrunch 2022.7.11·2022.8.4(NGL 힌트 구독과 가짜 메시지 논란). 우리는 진짜 이름만 보여 준다. 먼저 잴 숫자: 익명 글 중 ‘누가 썼는지 보기’를 누른 비율과 광고를 끝까지 본 비율.</span></div>
    </div>` },
];
