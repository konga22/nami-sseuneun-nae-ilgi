// 화면 공통: 알림, 시트, 공유, 이름·비번 입력.
import { h, put, $, rid, sleep, reduced } from './util.js';
import { config } from './config.js';
import { api, flags } from './api.js';

const layer = () => $('#layer');
let toastT;
export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }
export const errMsg = (e) => (e && e.code ? e.message : '잠깐 문제가 생겼어요. 다시 해 주세요.');

// 앱 주소(공유 링크 앞부분). 시연 모드는 ?demo=1 을 붙여 같은 시연 데이터로 열리게 한다.
export function appBase() {
  const base = config.APP_URL ? config.APP_URL.replace(/\/$/, '') + '/' : location.origin + location.pathname.replace(/index\.html$/, '');
  return base + (flags.demo ? '?demo=1' : flags.local ? '?local=1' : '');
}
export const joinLink = (code, ownerId, date) => `${appBase()}#/join/${code}?to=${ownerId || ''}&d=${date || ''}`;
export const shortUrl = () => (config.APP_LABEL || location.host + location.pathname).replace(/\/$/, '');

// 공유 시트(카톡) → 안 되면 링크 복사
export async function share(text, url) {
  try {
    if (navigator.share) { await navigator.share({ text, url }); return true; }
  } catch (e) { if (e && e.name === 'AbortError') return false; }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); toast('링크를 복사했어요. 카톡에 붙여 넣어 주세요'); }
  catch { await showLink(url); }
  return true;
}

// 복사가 막힌 브라우저에서 링크를 보여 주고 직접 복사하게 한다
export function showLink(url) {
  return sheet((b, close) => {
    const inp = h('input', { type: 'text', value: url, readonly: true, 'aria-label': '링크', style: { width: '100%', fontSize: '14px' } });
    put(b, h('h2', { text: '이 링크를 보내 주세요' }), h('div', { class: 'field' }, inp), h('button', { class: 'big', text: '닫기', onclick: () => close(true) }));
    setTimeout(() => inp.select(), 280);
  });
}

export function closeLayer() { layer().replaceChildren(); }
// 아래에서 올라오는 시트. 닫으면 Promise가 값으로 풀린다.
export function sheet(build) {
  return new Promise((done) => {
    const close = (v) => { layer().replaceChildren(); done(v); };
    const body = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true' });
    build(body, close);
    layer().replaceChildren(h('div', { class: 'scrim', onclick: () => close(null) }), body);
    const f = body.querySelector('input,textarea'); if (f) setTimeout(() => f.focus(), 250);
  });
}
export function pick(title, items, note) {
  return sheet((b, close) => {
    put(b, h('h2', { text: title }), note ? h('p', { text: note }) : null, h('div', { class: 'opts' }, items.map((it) => h('button', { class: 'opt', onclick: () => close(it.value) }, it.label, it.sub ? h('small', { text: it.sub }) : null))));
  });
}

// 이름 → 숫자 4자리. mode: 'signup'(새로 정하기) | 'login'(전에 쓰던 이름으로). 결과: 사용자 또는 null(닫음)
export function askIdentity(mode = 'signup') {
  return new Promise((done) => {
    const root = h('div', { class: 'full' }); layer().replaceChildren(root);
    const finish = (u) => { layer().replaceChildren(); done(u); };
    let nm = '';
    const nameStep = () => {
      const inp = h('input', { type: 'text', maxlength: '8', placeholder: '이름', autocomplete: 'off', autocapitalize: 'off', enterkeyhint: 'next' });
      const hint = h('div', { class: 'hint' }), next = h('button', { class: 'big', disabled: true, text: '다음' });
      let tk = 0;
      inp.addEventListener('input', async () => {
        nm = inp.value.trim(); const my = ++tk; next.disabled = !nm; hint.className = 'hint';
        if (!nm) { hint.textContent = ''; return; }
        if (mode === 'signup') {
          hint.textContent = '';
          try { const ok = await api.nameFree(nm); if (my !== tk) return; if (!ok) { hint.textContent = '이미 있는 이름이에요'; hint.className = 'hint bad'; next.disabled = true; } else hint.textContent = '쓸 수 있는 이름이에요'; } catch { /* 확인은 다음 단계에서 다시 한다 */ }
        }
      });
      const go = () => { if (!next.disabled) pinStep(); };
      next.onclick = go; inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      root.replaceChildren(
        h('div', { class: 'bar' }, h('button', { class: 'bar__side', text: '닫기', onclick: () => finish(null) }), h('div'), h('div', { class: 'bar__side' })),
        h('div', { class: 'center' }, h('div', { class: 'lead' }, h('h1', { class: 'h1', text: mode === 'signup' ? '다이어리에 적힐 이름' : '전에 쓰던 이름' }), h('p', { text: mode === 'signup' ? '친구들이 보게 될 이름이에요. 8자까지.' : '처음에 정한 이름을 적어 주세요.' })), h('div', { class: 'field' }, inp), hint),
        h('div', { class: 'foot' }, next));
      setTimeout(() => inp.focus(), 100);
    };
    const pinStep = () => {
      let pin = '', busy = false;
      const dots = h('div', { class: 'dots' }, [0, 1, 2, 3].map(() => h('i'))), hint = h('div', { class: 'hint', style: { textAlign: 'center' } });
      const paint = () => [...dots.children].forEach((d, i) => d.classList.toggle('on', i < pin.length));
      const press = async (k) => {
        if (busy) return;
        if (k === '←') pin = pin.slice(0, -1); else if (pin.length < 4) pin += k;
        paint(); hint.textContent = ''; hint.className = 'hint';
        if (pin.length < 4) return;
        busy = true;
        try { const u = mode === 'signup' ? await api.signup(nm, pin) : await api.login(nm, pin); finish(u); }
        catch (e) {
          hint.textContent = errMsg(e); hint.className = 'hint bad'; pin = ''; busy = false; paint();
          if (e.code === 'taken' || e.code === 'name') return nameStep();
          dots.classList.remove('shake'); void dots.offsetWidth; dots.classList.add('shake');
        }
      };
      const pad = h('div', { class: 'pad' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '←'].map((k) => h('button', { 'aria-label': k === '←' ? '지우기' : k || null, text: k, onclick: () => k && press(k) })));
      root.replaceChildren(
        h('div', { class: 'bar' }, h('button', { class: 'bar__side', text: '이름 바꾸기', onclick: nameStep }), h('div'), h('div', { class: 'bar__side' })),
        h('div', { class: 'center' }, h('div', { class: 'lead' }, h('h1', { class: 'h1', text: mode === 'signup' ? `${nm}, 숫자 4자리를 정해요` : `${nm}, 숫자 4자리` }), h('p', { text: mode === 'signup' ? '다시 들어올 때 이름과 함께 써요.' : '5번 틀리면 5분 동안 막혀요.' })), dots, hint), pad);
    };
    nameStep();
  });
}
export { sleep, reduced, rid };

// 처음 안내: 핵심 흐름 3장. 건너뛸 수 있고, 한 번 보면(끝까지든 건너뛰든) 다시 안 뜬다. 계정 창에서 다시 볼 수 있다.
// 그림: 사진 0장. 앱 부품(책·쪽지·요일 카드)이 실제로 움직이는 작은 무대 3장(12/15 Gemini 014).
const TV = [
  () => '<div class="tv-shadow"></div><div class="tv-book"><i></i><s></s></div><div class="tv-slip">오늘 떡볶이 제일 먼저 집음<small>— 민수</small></div>',
  () => '<div class="tv-mark"><p>복도에서 교수님 마주치고 90도 인사하다 텀블러 떨어뜨린 거 나만 봄.</p><small>도현 · 12월 14일 월요일</small><div class="tv-ps">P.S. <span>배고프면 머리 안 돌아감</span></div></div>',
  () => '<div class="tv-week"><div class="tv-days"><b>월</b><b>화</b><b>수</b><b>목</b><b>금</b><b>토</b><b>일</b></div><div class="tv-c"><b>12.7</b>첫눈 온다고 창가에서 10분 멍</div><div class="tv-c"><b>12.14</b>조별과제 회의 혼자 일찍 옴</div><div class="tv-c"><b>12.21</b>종강 파티 사진 제일 많이 찍힘</div></div>',
];
const TOUR = [
  { tv: 0, t: '내 일기는 친구가 써 줘요', p: '오늘 있었던 일을 친구가 내 칸에 한두 줄 써서 보내요. 내가 쓰는 게 아니에요.' },
  { tv: 1, t: '책갈피로 오면 P.S.를 달아 붙여요', p: '친구 글은 먼저 책갈피로 와요. 읽고 P.S. 한 줄을 달아 붙이거나, 마음에 안 들면 접어 버려요. 쓴 사람은 몰라요.' },
  { tv: 2, t: '같은 요일이 한 면에 쌓여요', p: '매주 같은 요일 칸이 한 면에 모여요. 오늘의 짝이 알려 주는 친구에게 한두 줄 써 주면 그 친구 면이 채워져요.' },
];
export const tourSeen = () => { try { return !!localStorage.getItem('ilgi:v1:tour'); } catch { return true; } };
export function tour() {
  return new Promise((done) => {
    let i = 0;
    const root = h('div', { class: 'full tour', role: 'dialog', 'aria-modal': 'true', 'aria-label': '처음 안내' });
    layer().replaceChildren(root);
    const end = () => { try { localStorage.setItem('ilgi:v1:tour', '1'); } catch { /* 저장 막힘 */ } layer().replaceChildren(); done(); };
    const paint = () => {
      const s = TOUR[i], last = i === TOUR.length - 1;
      root.replaceChildren(); put(root,
        h('div', { class: 'tour__top' }, h('button', { class: 'link', text: last ? '' : '건너뛰기', onclick: end })),
        h('div', { class: 'tour__stage', 'aria-hidden': 'true', html: TV[s.tv]() }),
        h('div', { class: 'tour__body' }, h('h2', { text: s.t }), h('p', { text: s.p })),
        h('div', { class: 'tour__dots', 'aria-hidden': 'true' }, ...TOUR.map((_, k) => h('i', { class: k === i ? 'on' : '' }))),
        h('div', { class: 'foot' }, h('button', { class: 'big', text: last ? '시작하기' : '다음', onclick: () => { if (last) end(); else { i++; paint(); } } })));
    };
    paint();
  });
}

// 예시(구경) 계정이면 쓰기 단추 대신 보이는 안내. 눌러서 나가면 시작 화면에서 내 다이어리를 만든다.
export function sampleNote(go) {
  return h('div', { class: 'ro' }, h('p', { class: 'ro__note', text: '예시 다이어리는 구경만 돼요.' }),
    h('button', { class: 'big', text: '내 다이어리 시작하기', onclick: async () => { await api.logout(); go('/start', true); } }));
}
