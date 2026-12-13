// 꽂았어요: 쓰고 나서 보는 화면.
import { h, today, iga } from '../util.js';
import { share, joinLink } from '../ui.js';

export async function mount({ params, go, api, me }) {
  const [bookId, ownerId] = params; const book = await api.getBook(bookId);
  const owner = book.members.find((m) => m.id === ownerId)?.name || '친구';
  return { el: h('div', { style: { display: 'contents' } },
    h('div', { class: 'center' }, h('div', { class: 'lead', style: { marginTop: '28%' } },
      h('img', { class: 'hero', src: 'assets/img/bookmark-tucked.jpg', alt: '', onerror() { this.replaceWith(h('div', { class: 'cover-mini', 'aria-hidden': 'true' }, h('i'), h('span', { text: owner }))); } }),
      h('h1', { class: 'h1', text: `${owner} 책갈피에 꽂았어요` }),
      h('p', { text: `${owner}${iga(owner)} 읽고 P.S.를 달면` }), h('p', { text: '다이어리에서 내 글에 붙어 보여요.' }))),
    h('div', { class: 'foot' },
      h('button', { class: 'big big--line', text: '내 책장 보기', onclick: () => go('/') }),
      h('button', { class: 'link', text: '나도 내 일기 부탁하기', onclick: () => share('오늘 내 일기 2줄만 써 줘!', joinLink(book.code, me.id, today())) }))) };
}
