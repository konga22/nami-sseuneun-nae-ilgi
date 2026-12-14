// 책갈피 읽기(주인): 쪽지가 기울어 겹쳐 있다. P.S. 한 줄을 달아 [다이어리에 붙이기] 또는 [접어 버리기].
import { h, put, dateLabel, dowOf, ym, today, sleep } from '../util.js';
import { toast, errMsg } from '../ui.js';

export async function mount({ me, params, go, api, from }) {
  const bookId = params[0]; let list = await api.pending(bookId), idx = 0, busy = false;
  const stack = h('div', { class: 'stack' }), title = h('div', { class: 'bar__title' }), foot = h('div', { class: 'foot' });
  const ps = h('input', { type: 'text', maxlength: '30', placeholder: '추신 한 줄 (비워도 돼요)', 'aria-label': 'P.S. 한 줄' });

  const card = (s, cls) => {
    const c = h('div', { class: `slip ${cls}${s.locked ? ' lock' : ''}` });
    if (cls !== 'top') return c;
    c.append(h('div', { class: 'by' }, `${s.authorName} · ${dateLabel(s.date)}`, s.imagined ? h('span', { class: 'imag', text: '상상' }) : null));
    if (s.hasPhoto) c.append(h('div', { style: { position: 'relative' } }, h('img', { class: 'pic', src: s.thumb, alt: '' }), s.locked ? h('span', { class: 'secret-mark', text: '비밀!' }) : null));
    else if (s.locked) c.append(h('span', { class: 'secret-mark', style: { position: 'relative', alignSelf: 'center', top: 0, right: 0, margin: '12px 0' }, text: '비밀!' }));
    if (s.locked) c.append(h('div', { class: 'fakeln', style: { width: '90%' } }), h('div', { class: 'fakeln', style: { width: '60%' } }));
    else put(c, h('div', { class: 'ink', style: { WebkitLineClamp: 4 }, text: s.text || '(사진만 왔어요)' }), s.secretToName ? h('div', { class: 'by', text: `${s.secretToName}에게만 보이는 비밀 글` }) : null);
    c.append(h('label', { class: 'ps-in' }, h('span', { text: 'P.S.' }), ps));
    return c;
  };
  function paint() {
    if (!list.length) return go(`/book/${bookId}/${me.id}/${dowOf(today())}`, true);
    idx = idx % list.length; const order = list.map((_, i) => list[(idx + i) % list.length]);
    stack.replaceChildren(...order.slice(1, 3).reverse().map((s, i, a) => card(s, i === a.length - 1 ? 'back1' : 'back2')), card(order[0], 'top'));
    title.textContent = `책갈피 ${list.length}장`; ps.value = '';
    foot.replaceChildren(
      h('button', { class: 'big', text: '다이어리에 붙이기', onclick: () => paste(order[0]) }),
      h('div', { style: { display: 'flex', justifyContent: 'center', gap: '8px' } },
        h('button', { class: 'link', text: '접어 버리기', onclick: () => fold(order[0]) }),
        list.length > 1 ? h('button', { class: 'link', text: `다음 쪽지 보기 (${idx + 1}/${list.length})`, onclick: () => { idx++; paint(); } }) : null));
  }
  async function paste(s) {
    if (busy) return; busy = true;
    try { await api.paste(s.id, ps.value); sessionStorage.setItem('ilgi:pasted', s.id); go(`/book/${bookId}/${me.id}/${dowOf(s.date)}${s.date.slice(0, 7) === ym(today()) ? '' : `?m=${s.date.slice(0, 7)}`}`); }
    catch (e) { busy = false; toast(errMsg(e)); list = await api.pending(bookId); paint(); }
  }
  async function fold(s) {
    if (busy) return; busy = true;
    try { const top = stack.querySelector('.slip.top'); if (top && !matchMedia('(prefers-reduced-motion: reduce)').matches) { top.classList.add('folding'); await sleep(320); } await api.fold(s.id); list = list.filter((x) => x.id !== s.id); busy = false; toast('접어 두었어요. 쓴 사람에게는 알리지 않아요'); paint(); }
    catch (e) { busy = false; toast(errMsg(e)); }
  }
  let sx = 0; stack.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  stack.addEventListener('touchend', (e) => { if (list.length > 1 && Math.abs(e.changedTouches[0].clientX - sx) > 70) { idx++; paint(); } }, { passive: true });
  const el = h('div', { style: { display: 'contents' } },
    h('div', { class: 'bar' }, h('div', { class: 'bar__side' }), title, h('div', { class: 'bar__side bar__side--r' }, h('button', { class: 'xbtn', 'aria-label': '닫기', text: '×', onclick: () => go(from || `/book/${bookId}/${me.id}/${dowOf(today())}`) }))), stack, foot);
  const ret = { el, async poll() { if (busy || document.activeElement === ps) return; const n = await api.pending(bookId); if (n.map((x) => x.id).join() !== list.map((x) => x.id).join()) { list = n; paint(); } } };
  paint(); return ret;
}
