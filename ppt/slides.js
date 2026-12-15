// 남이 쓰는 내 일기 발표 자료(얍 발표 자료와 같은 틀). 장마다 tag = 기말 발표 평가지 문항 이름.
// 숫자 출처: 커밋 60개·버그 수정 12개는 git log(12/12~12/15), 시험 숫자는 docs/작업일지.md(12/13~12/14 배포본 서버 시험).
export const DEMO = { reset: [] };
export const SLIDES = [
  { cls: 'cover', html: `<div>
    <h1>남이 쓰는<br>내 일기</h1>
    <p class="sub">내 일기는 친구가 써 준다</p>
    <p class="lead">친구 무리가 서로의 하루를 대신 적어 주는 교환일기. 한 면에 그달의 같은 요일이 아래로 쌓인다.</p>
    <p class="by">김민상 · 2026년 12월</p></div>
    <div class="motif" aria-hidden="true"><div class="book"><b>우리 과 일기</b></div><span class="rib"></span><div class="slip"><i></i><p>발표 끝나고 떡볶이 2인분 혼자 먹음</p><em>P.S. 1인분이었다고</em></div></div>` },

  { tag: '사용자의 불편', html: `
    <h2>내 하루를 기억하는 건 같이 있던 친구인데,<br>그 기억이 남는 곳이 없다</h2>
    <p class="lead">같이 놀고 헤어진 날, 친구가 그 하루를 어떻게 기억하는지는 단톡방의 “ㅋㅋ 재밌었다” 한 줄로 끝난다. 혼자 쓰는 일기는 며칠이면 멈춘다.</p>
    <div class="rows">
      <div><span class="k">다이어리 앱</span><span class="v">나 혼자 쓴다. 매일 쓰기가 숙제가 되어 멈춘다</span></div>
      <div><span class="k">단톡방</span><span class="v">그날 이야기가 다음 날 대화에 묻힌다. 날짜로 다시 찾아보기 어렵다</span></div>
      <div><span class="k">롤링페이퍼</span><span class="v">생일 같은 날 한 번뿐. 평범한 하루는 남지 않는다</span></div>
    </div>` },

  { tag: '기존 방식 대비 효용', html: `
    <h2>같은 일을 남이 쓰는 내 일기로 하면</h2>
    <p class="lead">“오늘 같이 있던 친구의 하루를 남겨 주기”</p>
    <div class="rows">
      <div><span class="k">지금까지</span><span class="v">단톡방에 사진 몇 장과 “ㅋㅋ”. 친구의 하루는 친구가 알아서 적거나 안 적는다</span></div>
      <div><span class="k">여기서는</span><span class="v">친구 면의 오늘 칸에 사진 한 장과 두 줄. 친구에게 ‘책갈피’로 도착하고, 친구가 P.S.를 달아 자기 일기에 붙인다</span></div>
      <div><span class="k">남는 것</span><span class="v">한 면이 그달의 한 요일이라, 둘째 주 월요일을 쓸 때 첫째 주 월요일 글이 위에 보인다</span></div>
      <div><span class="k">다시 열 이유</span><span class="v">매일 ‘오늘의 짝’ 한 명을 추천한다. 그날 못 본 친구에게는 ‘상상 일기’로 쓴다. 아무도 안 써 준 날만 내가 연필로 한 줄</span></div>
    </div>` },

  { tag: '핵심 작업 완료', cls: 'demo', html: `<div>
    <h2>링크를 받은 친구가 내 일기를 써 주기까지</h2>
    <div class="flow"><span>링크 열기</span><i></i><span>먼저 쓰기</span><i></i><span>꽂아 두기</span><i></i><span>책갈피 도착</span><i></i><span>P.S. 달아 붙이기</span></div>
    <p class="lead">링크를 연 친구는 가입보다 쓰기가 먼저다. 다 쓰고 꽂을 때 이름과 숫자 4자리만 정한다. 오른쪽은 지금 돌아가는 실제 앱이고, ‘예시 다이어리 구경하기’로 책 3권을 둘러볼 수 있다.</p>
    <div class="qr"><span id="qr"></span><div><p class="url" data-url></p><p>설치 없이 바로</p></div></div>
    <p class="newtab"><a href="/" target="_blank" rel="noopener">새 탭에서 열기</a> · 사진 고르기가 슬라이드 안에서 막히면</p></div>
    <div class="live" id="live"><iframe title="남이 쓰는 내 일기 실제 앱" data-src="/"></iframe></div>` },

  { tag: '조건 변경', html: `
    <h2>같은 칸, 보는 사람 하나만 바꾸면</h2>
    <p class="lead">친구에게 쓸 때 ‘비밀’을 켜고 볼 사람 한 명을 고를 수 있다. 무리 전원이 같은 다이어리를 보지만 그 칸만은 다르게 보인다.</p>
    <div class="two">
      <div class="side on"><h3>비밀을 받은 사람</h3><p>사진, 두 줄, P.S.가 그대로 보인다. 쓴 사람도 자기 글로 본다.</p></div>
      <div class="side"><h3>무리의 다른 친구</h3><p>같은 칸이 흐리게 보이고 가운데에 손글씨 스티커 “비밀!”이 붙는다.</p><p>서버가 원문과 원본 사진을 아예 보내지 않는다. 시험에서 응답 전체에 원문 문장이 한 번도 없었다.</p></div>
    </div>` },

  { tag: '예외 상황 대응', html: `
    <h2>지난 날을 쓰려 하거나, 잘못 들어왔을 때</h2>
    <div class="rows">
      <div><span class="k">지나간 주의 빈 칸</span><span class="v">흐리게 “지나간 칸”으로 닫혀 쓸 수 없다. 주소로 억지로 열어도 서버가 거절한다</span></div>
      <div><span class="k">깨진 링크, 없는 요일</span><span class="v">“다이어리를 찾을 수 없어요.” 안내. 요일 번호가 이상한 주소는 열리지 않는다</span></div>
      <div><span class="k">지워진 글의 ‘누가 썼는지 보기’</span><span class="v">“사라진 글이에요”</span></div>
      <div><span class="k">숫자 4자리를 여러 번 틀림</span><span class="v">잠시 막는다. 브라우저 기록이 지워져도 이름과 4자리로 내 다이어리를 되찾는다</span></div>
      <div><span class="k">서버를 못 찾을 때</span><span class="v">이 기기에 저장하며 돌고 “서버를 못 찾아 이 기기에만 저장돼요” 알림을 띄운다</span></div>
    </div>` },

  { tag: 'AI 제안에 대한 판단', html: `
    <h2>AI 말을 그대로 쓰지 않았다</h2>
    <div class="rows">
      <div><span class="k">받아들임</span><span class="v">“오늘 누구에게 써 줄까”를 고르기 어렵다는 문제를 Gemini에 물어 받은 ‘오늘의 짝’(매일 한 명 추천, 건너뛰어도 벌칙 없음)과 못 만난 날의 ‘상상 일기’를 넣었다</span></div>
      <div><span class="k">고침</span><span class="v">Gemini가 만든 예시 데이터(사람 7, 다이어리 3, 글 50)는 비밀 글을 받는 사람이 앱 규칙과 어긋나서, 비밀은 쓴 사람과 지정한 한 사람만 보이게 고쳐 넣었다</span></div>
      <div><span class="k">버림</span><span class="v">Gemini 첫 기획의 도장 받기 중심 흐름은 일기답지 않다는 사용자 판단으로 빼고, 책갈피와 P.S. 다이어리로 갔다. 첫 기획에 있던 ‘할 일 3개’ 띠와 ‘찌르기’도 사용자 결정으로 뺐다</span></div>
    </div>` },

  { tag: 'Git으로 확인한 개선', html: `
    <h2>써 보다 찾은 문제, 커밋 하나로 고친 기록</h2>
    <div class="rows">
      <div><span class="k">문제</span><span class="v">지난주의 빈 칸에도 글과 연필 한 줄을 쓸 수 있었다. 나중에 몰아 쓰면 ‘그날 남이 본 나’라는 뜻이 사라진다</span></div>
      <div><span class="k">원인</span><span class="v">쓸 수 있는 날짜를 화면도 서버도 확인하지 않았다</span></div>
      <div><span class="k">커밋 027aaf9</span><span class="v">파일 5개, 71줄 추가 15줄 삭제. 화면은 이번 주 월요일보다 앞선 칸을 ‘지나간 칸’으로 닫고, 서버의 쓰기·연필 함수도 지난주 날짜를 거절한다</span></div>
    </div>
    <p class="note">12월 12일부터 나흘 동안 커밋 60개, 그중 버그 수정이 12개다. 이름이 숫자로 끝나면 “시험1가 읽고”처럼 조사가 틀리던 것도 서버 시험 중에 찾아 고쳤다.</p>` },

  { tag: '팀의 설계 결정', html: `
    <h2>왜 이렇게 만들었나</h2>
    <div class="rows">
      <div><span class="k">가입 대신 이름과 숫자 4자리</span><span class="v">링크로 온 친구가 바로 쓰게. 서버에는 숫자를 해시로만 두고, 정식 앱이 되면 제대로 된 로그인으로 바꾼다</span></div>
      <div><span class="k">한 권 = 무리 하나</span><span class="v">무리마다 다이어리 한 권, 홈은 책장. 그 안에서 사람마다 자기 일곱 면을 갖는다</span></div>
      <div><span class="k">한 면 = 그달의 한 요일</span><span class="v">같은 날짜를 해마다 쌓는 연용 일기를 달 버전으로. 사용자가 낸 아이디어다</span></div>
      <div><span class="k">비밀·익명은 서버가 거른다</span><span class="v">표를 직접 읽을 수 없고, 함수가 보는 사람에 맞춰서만 내려 준다. 익명 작성자는 5초 광고를 본 그 사람에게만 보인다</span></div>
      <div><span class="k">광고 자리에 형제 앱</span><span class="v">시제품의 가짜 광고는 실제 회사가 아니라 우리 ‘얍’ 홍보로 채웠다</span></div>
    </div>` },

  { tag: '실제 사용 사례', html: `
    <h2>배포한 주소에서 사람처럼 써 본 것</h2>
    <div class="rows">
      <div><span class="k">처음부터 끝까지</span><span class="v">시험 계정 셋으로 가입, 다이어리 만들기, 링크로 쓰기, 책갈피, P.S., 붙이기, 9:16 카드까지. 친구 글이 주인 화면에 책갈피로 뜨기까지 3.06초</span></div>
      <div><span class="k">큰 사진</span><span class="v">4000×3000 사진(5,122KB)이 원본 145KB와 조각 17KB로 줄어 저장됐다. 무료 저장 공간 500MB에 사진 글 약 3,000개</span></div>
      <div><span class="k">아무 데나 누르기</span><span class="v">150번 눌러 오류 0. 엉뚱한 주소 15개를 직접 열어 4건을 고쳤다</span></div>
      <div><span class="k">그래서 고친 것</span><span class="v">“배경이 너무 현실적, 빈 공간 크고 딱딱함”이라는 말에 실사 배경을 모두 빼고 흰 둥근 카드와 3D 책장으로 다시 만들었다</span></div>
    </div>
    <p class="note tiny">아직 바깥 사용자는 없다. ‘예시 다이어리’의 사람 7명·글 50개는 구경용 예시이고, 시험 계정은 시험 뒤 지웠다.</p>` },

  { tag: '외부 공개 판단', html: `
    <h2>오늘 처음 쓰는 사람에게 맡길 수 있는 것</h2>
    <div class="rows">
      <div><span class="k">맡길 수 있다</span><span class="v">이름과 4자리로 시작, 다이어리 만들기와 링크 초대, 쓰기·책갈피·P.S., 비밀 글, 익명 데이, 9:16 카드</span></div>
      <div><span class="k">아직 아니다</span><span class="v">알림(웹이라 카톡 공유로 대신한다), ‘연인끼리’ 다이어리(버튼만 있고 닫혀 있다), 진짜 로그인, 실제 휴대폰에서의 책장 끌기 손맛</span></div>
      <div><span class="k">다음 한 달</span><span class="v">3~5명 친구 무리 세 곳에 다이어리 한 권씩. 2주 동안 아무도 안 써 준 날이 얼마나 되는지 잰다</span></div>
    </div>` },

  { cls: 'cover end', html: `
    <h2>오늘 친구 하루를<br><span class="hl">두 줄</span> 대신 적어 주세요</h2>
    <p class="lead" data-url></p>
    <p class="by">감사합니다</p>` },
];
