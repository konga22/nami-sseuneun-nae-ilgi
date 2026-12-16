// 좋아요 모아보기: 내가 ♥를 누른 글만 사진 격자로. 누르면 그 글로.
import { h, dateLabel } from '../util.js';
import { likedIds, forget } from '../likes.js';

export async function mount({ me, go, api, from }) {
  const ids = likedIds(me.id);
  const got = await Promise.all(ids.map((id) => api.slip(id).then((s) => s, () => { forget(me.id, id); return null; })));   // 지워진 글은 모음에서도 뺀다
  const list = got.filter(Boolean);
  const books = {};
  await Promise.all([...new Set(list.map((s) => s.bookId))].map((b) => api.getBook(b).then((x) => (books[b] = x), () => {})));
  const ownerOf = (s) => (s.ownerId === me.id ? '내 일기' : `${books[s.bookId]?.members.find((m) => m.id === s.ownerId)?.name || ''} 일기`);
  const tile = (s) => h('button', { class: 'lk', onclick: () => go(`/slip/${s.id}`) },
    s.hasPhoto ? h('img', { class: 'lk__pic', src: s.thumb, alt: '' }) : h('div', { class: 'lk__txt', text: s.text || '' }),
    h('div', { class: 'lk__cap' }, h('b', { text: ownerOf(s) }), h('span', { text: dateLabel(s.date) })),
    h('i', { class: 'lk__heart', text: '♥' }));
  const el = h('div', { style: { display: 'contents' } },
    h('div', { class: 'bar' }, h('div', { class: 'bar__side' }, h('button', { class: 'backbtn', 'aria-label': '뒤로', text: '‹', onclick: () => go(from || '/') })),
      h('div', { class: 'bar__title', text: `좋아요 ${list.length}` }), h('div', { class: 'bar__side' })),
    list.length
      ? h('div', { class: 'lkgrid' }, ...list.map(tile))
      : h('div', { class: 'lkempty' }, h('div', { class: 'lkempty__heart', text: '♡' }), h('p', { text: '아직 좋아요 누른 글이 없어요' }), h('small', { text: '친구가 써 준 글을 열고 사진 아래 ♡를 누르면 여기에 모여요' })));
  return { el };
}
