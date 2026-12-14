// 처음 연 사람: 이름 → 숫자 4자리 → 책장. 전에 쓰던 이름으로 다시 들어오기.
import { h } from '../util.js';
import { askIdentity, toast } from '../ui.js';
import { flags } from '../api.js';

export async function mount({ go, api, offline }) {
  const back = () => { const r = sessionStorage.getItem('ilgi:return'); sessionStorage.removeItem('ilgi:return'); go(r ? r.replace(/^#/, '') : '/', true); };
  if (await api.session()) { back(); return { el: h('div') }; }
  const begin = async (mode) => { const u = await askIdentity(mode); if (u) back(); };
  const demo = flags.demo ? h('button', { class: 'link', text: '시연 계정(지수)으로 들어가기', onclick: async () => { await api.login('지수', '1234'); back(); } }) : null;
  // 서버 모드: 예시 다이어리(목데이터) 구경. 예시 계정(지수)으로 들어가 책 3권을 둘러본다. 지우려면 계정 창에서 나가기.
  const peek = !flags.demo && !offline ? h('button', { class: 'link', text: '예시 다이어리 구경하기', onclick: async (e) => {
    const b = e.currentTarget; b.disabled = true; b.textContent = '여는 중…';
    try { await api.login('지수', '1214'); back(); } catch (x) { b.disabled = false; b.textContent = '예시 다이어리 구경하기'; toast(x && x.message || '예시를 못 열었어요. 잠시 뒤 다시 해 주세요.'); }
  } }) : null;
  const el = h('div', { style: { display: 'contents' } },
    h('div', { class: 'center' },
      h('div', { class: 'hero-wrap' },
        h('img', { class: 'hero', src: 'assets/img/paint-hero.png', alt: '', onerror() { this.replaceWith(h('div', { class: 'cover-mini', 'aria-hidden': 'true' }, h('i'), h('span', { text: '남이 쓰는 내 일기' }))); } })),
      h('div', { class: 'lead lead--end' },
        h('h1', { class: 'h1', text: '남이 쓰는 내 일기' }),
        h('p', { text: '내 하루를 친구가 대신 써 줘요.' }),
        h('p', { text: '나는 맨 아래 한 줄, P.S.만 달아요.' }),
        offline ? h('p', { text: '서버를 못 찾아 이 기기에서만 저장돼요.', style: { color: 'var(--accent-down)', fontSize: '13px' } }) : null)),
    h('div', { class: 'foot' }, h('button', { class: 'big', text: '시작하기', onclick: () => begin('signup') }), h('button', { class: 'link', text: '전에 쓰던 이름으로 들어가기', onclick: () => begin('login') }), peek, demo));
  return { el };
}
