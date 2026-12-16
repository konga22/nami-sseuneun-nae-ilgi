// 일기 한 칸 크게 보기. 인스타처럼 사진 → 하트 줄 → 이름(또는 '익명으로 썼어요') + 글 순서.
import { h, dateLabel, today, iga, dowOf } from '../util.js';
import { share, joinLink } from '../ui.js';
import { isLiked, toggleLike } from '../likes.js';

export async function mount({ me, params, go, api, from }) {
  const s = await api.slip(params[0]), book = await api.getBook(s.bookId);
  const owner = s.ownerId === me.id ? '내 일기' : `${book.members.find((m) => m.id === s.ownerId)?.name || ''} 일기`;
  const anon = s.anon && !s.authorId && !s.mine;            // 아직 누가 썼는지 모르는 익명 글
  const just = sessionStorage.getItem('ilgi:revealed') === s.id; sessionStorage.removeItem('ilgi:revealed');

  const heart = h('button', { class: 'heart', 'aria-label': '좋아요', 'aria-pressed': String(isLiked(me.id, s.id)) });
  const paintHeart = () => { const on = isLiked(me.id, s.id); heart.setAttribute('aria-pressed', String(on)); heart.textContent = on ? '♥' : '♡'; };
  heart.onclick = () => { toggleLike(me.id, s.id); paintHeart(); heart.classList.remove('pop'); void heart.offsetWidth; heart.classList.add('pop'); };
  paintHeart();

  const who = anon
    ? h('div', { class: 'cap__who' }, h('b', { text: '익명' }), '으로 썼어요', h('button', { class: 'cap__reveal', text: '누가 썼지? · 광고 5초', onclick: () => go(`/ad/${s.id}`) }))
    : h('div', { class: `cap__who${just ? ' just' : ''}` }, h('b', { text: s.mine ? '내가' : s.authorName }), s.mine ? ' 썼어요' : `${iga(s.authorName)} 썼어요`,
        s.anon && !s.mine ? h('small', { text: '익명 글 · 이름은 나만 봐요' }) : null);

  const body = s.locked
    ? [h('div', { class: 'fakeln', style: { width: '95%' } }), h('div', { class: 'fakeln', style: { width: '70%' } })]
    : [h('div', { class: 'ink', text: s.text || '(사진만 붙었어요)' }),
       s.imagined ? h('div', { class: 'by' }, h('span', { class: 'imag', text: '상상' }), ' 못 본 날, 지어서 써 준 글') : null,
       s.ps ? h('div', { class: 'ps', text: s.ps }) : null,
       s.secretToName ? h('div', { class: 'by', style: { marginTop: '8px' }, text: `${s.secretToName}에게만 보이는 비밀 글` }) : null];

  const el = h('div', { style: { display: 'contents' } },
    h('div', { class: 'bar' }, h('div', { class: 'bar__side' }, h('button', { class: 'backbtn', 'aria-label': '뒤로', text: '‹', onclick: () => go(from || `/book/${s.bookId}/${s.ownerId}/${dowOf(s.date)}`) })),
      h('div', { class: 'bar__title', style: { fontSize: '17px' } }, owner, h('small', { text: dateLabel(s.date) })), h('div', { class: 'bar__side' })),
    s.hasPhoto ? h('div', { class: `big-photo${s.locked ? ' lock' : ''}` }, h('img', { class: 'pic', src: s.photo || s.thumb, alt: '' }), s.locked ? h('span', { class: 'secret-mark', text: '비밀!' }) : null) : null,
    h('div', { class: `said${s.locked ? ' lock' : ''}` },
      h('div', { class: 'igrow' }, s.locked ? null : heart, s.locked ? null : h('span', { class: 'igrow__hint', text: '♥ 누른 글은 책장 ‘좋아요’에 모여요' })),
      who, ...body),
    h('div', { class: 'foot' },
      h('button', { class: 'big', text: '9:16 카드로 저장', onclick: () => go(`/card/slip/${s.id}`) }),
      s.ownerId !== me.id ? h('div', { style: { display: 'flex', justifyContent: 'center' } }, h('button', { class: 'link', text: '그럼 내 일기도 써 줄래?', onclick: () => share('오늘 내 일기 2줄만 써 줘! 나도 네 일기에 추신 달아 줄게.', joinLink(book.code, me.id, today())) })) : null));
  return { el };
}
