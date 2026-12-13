// 익명 글 작성자 보기: 광고(시제품은 가짜 광고 5초) 뒤에 이름이 나온다.
import { h } from '../util.js';
import { toast, errMsg } from '../ui.js';

export async function mount({ params, go, api }) {
  const id = params[0]; let n = 5, done = false;
  api.adStart?.(id).catch(() => {});
  const sec = h('div', { class: 'by', text: `${n}초 뒤에 이름이 나와요` }), box = h('div', { class: 'ad' });
  const t = setInterval(async () => {
    if (--n > 0) { sec.textContent = `${n}초 뒤에 이름이 나와요`; return; }
    clearInterval(t); done = true;
    try { const r = await api.reveal(id); box.replaceChildren(h('div', { class: 'by', text: '이 글을 쓴 사람' }), h('div', { class: 'ad__who', text: r.name }), h('p', { text: '익명으로 붙은 글이었어요.', style: { color: 'var(--sub)' } })); foot.replaceChildren(h('button', { class: 'big', text: '글로 돌아가기', onclick: () => go(`/slip/${id}`, true) })); }
    catch (e) { toast(errMsg(e)); go(`/slip/${id}`, true); }
  }, 1000);
  const foot = h('div', { class: 'foot' }, h('button', { class: 'link', text: '그만 보기', onclick: () => go(`/slip/${id}`, true) }));
  box.append(h('div', { class: 'by', text: '광고 (시연용 가짜 광고예요)' }), h('div', { class: 'ad__box', text: '오늘도 수고한 나에게, 따뜻한 한 잔' }), sec);
  return { el: h('div', { style: { display: 'contents' } }, h('div', { class: 'bar' }), box, foot), dispose() { clearInterval(t); } };
}
