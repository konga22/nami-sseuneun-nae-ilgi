// 일기 한 칸 크게 보기.
import { h, dateLabel, today, iga, dowOf } from '../util.js';
import { share, joinLink } from '../ui.js';

export async function mount({ me, params, go, api, from }) {
  const s = await api.slip(params[0]), book = await api.getBook(s.bookId);
  const owner = book.members.find((m) => m.id === s.ownerId)?.name || '';
  const el = h('div', { style: { display: 'contents' } },
    h('div', { class: 'bar' }, h('div', { class: 'bar__side' }, h('button', { class: 'backbtn', 'aria-label': '뒤로', text: '‹', onclick: () => go(from || `/book/${s.bookId}/${s.ownerId}/${dowOf(s.date)}`) })),
      h('div', { class: 'bar__title', style: { fontSize: '17px' } }, `${owner}의 ${dateLabel(s.date)}`, h('small', { text: s.anon && !s.authorId ? '익명이 썼어요' : `${s.authorName}${iga(s.authorName)} 썼어요` })), h('div', { class: 'bar__side' })),
    s.hasPhoto ? h('div', { class: `big-photo${s.locked ? ' lock' : ''}` }, h('img', { class: 'pic', src: s.photo || s.thumb, alt: '' }), s.locked ? h('span', { class: 'secret-mark', text: '비밀!' }) : null) : null,
    h('div', { class: `said${s.locked ? ' lock' : ''}` },
      s.locked ? [h('div', { class: 'fakeln', style: { width: '95%' } }), h('div', { class: 'fakeln', style: { width: '70%' } })] : [h('div', { class: 'ink', text: s.text || '(사진만 붙었어요)' }), s.imagined ? h('div', { class: 'by' }, h('span', { class: 'imag', text: '상상' }), ' 못 본 날, 지어서 써 준 글') : null, s.ps ? h('div', { class: 'ps', text: s.ps }) : null, s.secretToName ? h('div', { class: 'by', style: { marginTop: '8px' }, text: `${s.secretToName}에게만 보이는 비밀 글` }) : null]),
    h('div', { class: 'foot' },
      h('button', { class: 'big', text: '9:16 카드로 저장', onclick: () => go(`/card/slip/${s.id}`) }),
      h('div', { style: { display: 'flex', justifyContent: 'center', flexWrap: 'wrap' } },
        s.ownerId !== me.id ? h('button', { class: 'link', text: '그럼 내 일기도 써 줄래?', onclick: () => share('오늘 내 일기 2줄만 써 줘! 나도 네 일기에 추신 달아 줄게.', joinLink(book.code, me.id, today())) }) : null,
        s.anon && !s.authorId && !s.mine ? h('button', { class: 'link', text: '누가 썼는지 보기', onclick: () => go(`/ad/${s.id}`) }) : null)));
  return { el };
}
