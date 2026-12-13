// 오늘의 짝과 [누구에게 써 줄까?] 바텀시트. day.js(내 면 하단 버튼)와 shelf.js(책장 위 띠)가 같이 쓴다.
import { h, today } from './util.js';
import { sheet } from './ui.js';

// 서버에 아직 함수가 없거나 다이어리에 나밖에 없으면 null
export async function loadPair(api, bookId) {
  try { const p = await api.todayPair?.(bookId); return p && p.pair ? p : null; } catch (e) { if (e.code === 'auth') throw e; return null; }
}
const stateText = (m, isPair) => (m.mine ? '오늘 써 줬어요' : m.has ? '누군가 써 둠' : isPair ? '오늘 아직 빈 칸이에요' : '텅 빔');

// 고르면 그 사람 쓰기 화면으로. 건너뛰어도 흔적은 남기지 않는다.
export function whoSheet({ bookId, info, go }) {
  const to = (id) => go(`/write/${bookId}/${id}/${today()}`);
  const pairM = info.members.find((m) => m.id === info.pair.id) || { ...info.pair, has: false, mine: info.done };
  return sheet((b, close) => {
    b.append(
      h('h2', { text: '오늘 누구 일기를 써 줄까?' }),
      h('button', { class: 'pair-card', onclick: () => { close(); to(pairM.id); } },
        h('small', { text: '오늘의 짝' }), h('b', { text: pairM.name }), h('span', { text: stateText(pairM, true) })),
      info.members.length > 1 ? h('div', { class: 'chips who-chips' }, ...info.members.filter((m) => m.id !== pairM.id).map((m) => h('button', { class: 'chip', onclick: () => { close(); to(m.id); } },
        m.has || m.mine ? null : h('i', { class: 'dot', 'aria-hidden': 'true' }), `${m.name}`, h('small', { text: stateText(m, false) })))) : null,
      h('button', { class: 'link', text: '오늘은 그냥 넘어가기', onclick: () => close() }));
  });
}
