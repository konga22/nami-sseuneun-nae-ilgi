// 익명 글 작성자 보기: 누른 사람만 5초 광고(우리 형제 앱 '얍' 홍보)를 보고, 그 사람에게만 이름이 나온다. 다른 사람에게는 계속 '익명'.
import { h } from '../util.js';
import { toast, errMsg } from '../ui.js';

export async function mount({ params, go, api }) {
  const id = params[0]; let n = 5, t;
  await api.slip(id);                                      // 없는 글이면 여기서 '사라진 글이에요' 오류 화면으로
  api.adStart?.(id).catch(() => {});                       // 서버는 "보기 시작한 시각"을 이 사람 몫으로 남기고, 4초가 지나야 이름을 내려 준다
  const sec = h('div', { class: 'by', text: `${n}초 뒤에 닫을 수 있어요` });
  const close = h('button', { class: 'big', disabled: true, text: '5초 기다리는 중' });
  const stage = h('div', { class: 'ad' });
  const foot = h('div', { class: 'foot' }, close, h('button', { class: 'link', text: '그만 보기', onclick: () => go(`/slip/${id}`, true) }));
  stage.append(
    h('div', { class: 'by', text: '광고' }),
    h('div', { class: 'ad__box' }, h('img', { class: 'ad__map', src: 'assets/img/paint-yap-ad.png', alt: '', onerror() { this.remove(); } }), h('div', { class: 'ad__head' }, h('div', { class: 'ad__logo', text: '얍' }), h('div', { class: 'ad__line', text: '우리 동네 추억 썰을 지도에 꽂아요' })), h('div', { class: 'ad__url', text: '얍.kro.kr' })),
    sec);
  t = setInterval(() => {
    if (--n > 0) { sec.textContent = `${n}초 뒤에 닫을 수 있어요`; close.textContent = `${n}초 기다리는 중`; return; }
    clearInterval(t); sec.textContent = ''; close.disabled = false; close.textContent = '광고 닫고 이름 보기';
  }, 1000);
  close.onclick = async () => {
    if (close.disabled) return; close.disabled = true;
    try {
      const r = await api.reveal(id);
      stage.replaceChildren(h('div', { class: 'by', text: '이 글을 쓴 사람' }), h('div', { class: 'ad__who', text: r.name }), h('p', { text: '이름은 나만 볼 수 있어요.', style: { color: 'var(--sub)' } }));
      foot.replaceChildren(h('button', { class: 'big', text: '글로 돌아가기', onclick: () => go(`/slip/${id}`, true) }));
    } catch (e) { toast(errMsg(e)); close.disabled = false; }
  };
  return { el: h('div', { style: { display: 'contents' } }, h('div', { class: 'bar' }), stage, foot), dispose() { clearInterval(t); } };
}
