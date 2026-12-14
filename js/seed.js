// 시연용 가짜 데이터(?demo=1): 무리 2개, 사람 4명, 잉크 날·연필 날·비밀 칸·익명 칸·책갈피가 섞인 한 달 반.
import { today, parse, ymd, datesOf, addMonths, ym, rid } from './util.js';
import { fakePhoto, fakeThumb, fakeBlur } from './photos.js';

const TEXT = [
  '점심에 먹은 떡볶이가 너무 매워서 우는 줄 알았다. 그래도 끝까지 다 먹음.',
  '과제하러 도서관 갔다가 둘 다 졸았다. 얘는 내 어깨에 기대서 코까지 골았다.',
  '비 오는데 우산 하나로 버스 정류장까지 뛰었다. 한쪽 어깨는 포기했다.',
  '오늘 처음으로 카페 사장님이 이름을 기억해 줬다. 단골 인증 완료.',
  '시험 끝나고 치킨. 맥주 한 잔에 얼굴이 토마토가 됐다.',
  '말없이 같이 걷기만 했는데 이상하게 좋았던 저녁. 노을이 예뻤다.',
  '약속에 20분 늦어 놓고 커피로 퉁치려 했다. 퉁쳐졌다.',
  '새로 산 신발 자랑하다가 물웅덩이를 밟았다. 표정이 아직도 기억난다.',
  '오늘의 명언: "나 이번엔 진짜 일찍 잘 거야." 새벽 세 시에 카톡 옴.',
  '같이 찍은 인생네컷, 내 눈 감김. 그래도 제일 웃기게 나온 건 이거.',
  '엘리베이터 고장 나서 5층까지 걸어 올라갔다. 올라와서 한참 말을 못 했다.',
  '조별과제 회의가 수다로 끝났다. 결론: 다음 주에 한다.',
];
const PS = ['침은 흘린 적 없음', '다음엔 내가 산다', '사진 왜 이렇게 나왔냐ㅋㅋ', '고마워, 기억해 줘서', '이건 인정', '팩폭 감사합니다', '그날 진짜 웃겼지', '내 흑역사 저장 완료'];
const PEN = ['혼자 카페 가서 책 반 권 읽음', '비 와서 하루 종일 이불 속', '오늘은 아무도 못 만났다', '운동 갔다가 허리 나갈 뻔', '빨래 돌리고 멍때림', '라면 끓여 먹고 일찍 잠'];

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const DEMO_PINS = { 지수: '1234', 민수: '1111', 하윤: '2222', 준호: '3333' };

export function seedData(hash) {
  const R = rng(20261213), now = today();
  const U = {}; for (const [name, pin] of Object.entries(DEMO_PINS)) U[name] = { id: 'u-' + name, name, h: hash(name, pin) };
  const books = [
    { id: 'b-friends', name: '과 동기들', anon: false, code: 'DONGKI', createdBy: U.지수.id, members: [U.지수, U.민수, U.하윤, U.준호].map((u) => u.id), anonDays: [], createdAt: Date.now() - 4e9 },
    { id: 'b-hs', name: '고딩 절친', anon: true, code: 'JEOLCHIN', createdBy: U.하윤.id, members: [U.지수, U.하윤, U.준호].map((u) => u.id), anonDays: [], createdAt: Date.now() - 3e9 },
  ];
  const slips = [], pencils = []; let pi = 0;
  const thisM = ym(now), lastM = addMonths(thisM, -1);
  for (const b of books) for (const owner of b.members) {
    const others = b.members.filter((m) => m !== owner);
    for (const m of [lastM, thisM]) for (let dow = 0; dow < 7; dow++) for (const d of datesOf(m, dow)) {
      if (d >= now) continue;
      const r = R();
      if (r < 0.5) {
        const a = others[Math.floor(R() * others.length)], withPhoto = R() < 0.7, k = pi++;
        slips.push({ id: rid(), bookId: b.id, ownerId: owner, authorId: a, date: d, text: TEXT[k % TEXT.length], photo: withPhoto ? fakePhoto(k) : '', thumb: withPhoto ? fakeThumb(k) : '', blur: withPhoto ? fakeBlur(k) : '', secret: false, secretTo: null, anon: b.anon, status: 'pasted', ps: R() < 0.7 ? PS[k % PS.length] : '', createdAt: parse(d).getTime() + 7e7 });
      } else if (r < 0.62) pencils.push({ id: rid(), bookId: b.id, ownerId: owner, date: d, text: PEN[Math.floor(R() * PEN.length)] });
    }
  }
  const past = (n) => { const d = parse(now); d.setDate(d.getDate() - n); return ymd(d); };
  const ph = (k) => ({ photo: fakePhoto(k), thumb: fakeThumb(k), blur: fakeBlur(k) });
  const drop = (b, o, d) => { for (const arr of [slips, pencils]) for (let i = arr.length - 1; i >= 0; i--) if (arr[i].bookId === b && arr[i].ownerId === o && arr[i].date === d) arr.splice(i, 1); };
  // 비밀 칸: 하윤 면(민수가 준호에게만), 지수 면(하윤이 지수에게만)
  drop('b-friends', U.하윤.id, past(1)); drop('b-friends', U.지수.id, past(2));
  slips.push({ id: rid(), bookId: 'b-friends', ownerId: U.하윤.id, authorId: U.민수.id, date: past(1), text: '아무한테도 말하지 마. 어제 그 애가 먼저 연락했다고 하더라.', ...ph(2), secret: true, secretTo: U.준호.id, anon: false, status: 'pasted', ps: '입 무겁다', createdAt: Date.now() - 8e7 });
  slips.push({ id: rid(), bookId: 'b-friends', ownerId: U.지수.id, authorId: U.하윤.id, date: past(2), text: '네 생일 선물 뭐 살지 정했다. 힌트: 먹는 거 아님.', ...ph(4), secret: true, secretTo: U.지수.id, anon: false, status: 'pasted', ps: '기대할게', createdAt: Date.now() - 1.6e8 });
  // 상상 일기 한 장: 못 본 날 지어서 써 준 글(주인이 P.S.로 반박)
  drop('b-friends', U.지수.id, past(3));
  slips.push({ id: rid(), bookId: 'b-friends', ownerId: U.지수.id, authorId: U.준호.id, date: past(3), text: '오늘 못 봤지만 분명 점심으로 라면 끓여 먹고 낮잠 잤을 듯.', photo: '', thumb: '', blur: '', secret: false, secretTo: null, anon: false, imagined: true, status: 'pasted', ps: '나 그때 과제했거든!', createdAt: parse(past(3)).getTime() + 7e7 });
  // 책갈피(주인이 아직 안 읽은 글): 오늘 칸은 비워 둔다
  drop('b-friends', U.지수.id, past(1));
  slips.push({ id: rid(), bookId: 'b-friends', ownerId: U.지수.id, authorId: U.민수.id, date: now, text: '오늘 발표 준비하는 모습이 꽤 멋있었다. 긴장은 좀 풀자.', ...ph(0), secret: false, secretTo: null, anon: false, status: 'pending', ps: '', createdAt: Date.now() - 6e5 });
  slips.push({ id: rid(), bookId: 'b-friends', ownerId: U.지수.id, authorId: U.하윤.id, date: past(1), text: '어제 새벽까지 통화한 건 비밀로 해 줄게. 졸려도 웃던 얼굴이 기억남.', photo: '', thumb: '', blur: '', secret: false, secretTo: null, anon: false, status: 'pending', ps: '', createdAt: Date.now() - 3e6 });
  slips.push({ id: rid(), bookId: 'b-hs', ownerId: U.지수.id, authorId: U.준호.id, date: now, text: '오늘 급식 메뉴 얘기하다가 한 시간이 지났다. 우리 아직 고딩 같다.', ...ph(5), secret: false, secretTo: null, anon: true, status: 'pending', ps: '', createdAt: Date.now() - 9e5 });
  return { users: Object.values(U), books, slips, pencils, reveals: [], fails: {} };
}
