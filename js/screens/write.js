// 쓰기 화면: 남의 하루에 써 주기. 링크로 온 친구는 가입 없이 이 화면이 첫 화면이고, [꽂아 두기]를 누를 때 이름·비번을 정한다.
import { h, writable, datesOf, ym, dowOf, dateLabel, monthNum, dayNum, DOW, today } from '../util.js';
import { toast, askIdentity, errMsg } from '../ui.js';

export async function mount({ me, params, q, go, api, path, from }) {
  if (me && me.sample) { toast('예시 다이어리는 구경만 돼요'); go('/', true); return { el: h('div') }; }
  const viaLink = path.startsWith('/join/');
  let bookId, ownerId, date, book, teaser = [], code = null;
  if (viaLink) {
    code = params[0]; ownerId = q.get('to') || ''; date = q.get('d') || today(); if (!writable(date)) date = today();   // 지난주 칸은 닫혀 있어서 오늘 칸으로
    book = await api.peek(code, ownerId, date);
    if (!ownerId || !book.members.some((m) => m.id === ownerId)) { ownerId = book.createdBy; book = await api.peek(code, ownerId, date); }   // 받는 사람을 모르면 만든 사람
    bookId = book.id; teaser = book.teaser || [];
    if (me && ownerId === me.id && book.members.some((m) => m.id === me.id)) { go(`/book/${bookId}/${me.id}/${dowOf(today())}`, true); return { el: h('div') }; }
  } else {
    [bookId, ownerId, date] = params; book = await api.getBook(bookId);
    if (ownerId === me.id) { toast('내 일기는 남이 써 줘요'); go(`/book/${bookId}/${me.id}/${dowOf(today())}`, true); return { el: h('div') }; }
    if (!book.members.some((m) => m.id === ownerId)) { toast('이 다이어리에 없는 사람이에요'); go(`/book/${bookId}/${me.id}/${dowOf(today())}`, true); return { el: h('div') }; }
    if (!writable(date)) { toast('지난주 칸은 닫혔어요. 오늘 칸에 써 주세요'); date = today(); }
    const pg = await api.getPage(bookId, ownerId, ym(date)), dow = dowOf(date);
    teaser = datesOf(ym(date), dow).filter((d) => d < date).slice(-2).map((d) => { const s = pg.slips.find((x) => x.date === d); return { date: d, text: s && !s.locked ? s.text : '', locked: !!s?.locked, thumb: s?.thumb || '', ps: s?.ps || '', authorName: s?.authorName || '' }; });
  }
  const owner = book.members.find((m) => m.id === ownerId)?.name || book.ownerName || '친구';
  const f = { photo: '', thumb: '', blur: '', text: '', secret: false, to: ownerId, imagined: false }, busy = { v: false };
  const others = book.members.filter((m) => m.id !== me?.id);

  // 지난주 칸(시간여행의 핵심 장면)
  const past = h('div', { class: 'past' });
  const shown = teaser.filter((t) => t.date);
  if (shown.length) past.append(...shown.map((t) => h('div', { class: 'pcell' }, h('span', { class: 'tag' }, `${monthNum(t.date)}.${dayNum(t.date)}`, h('b', { text: DOW[dowOf(t.date)] })),
    t.text ? h('div', { class: 'ink', style: { WebkitLineClamp: '1' }, text: t.text }) : h('div', { class: 'pen', text: t.locked ? '비밀 글이에요' : '이날은 비어 있어요' }), t.ps ? h('div', { class: 'ps', text: t.ps }) : null)));
  else past.append(h('div', { class: 'none', text: `이번 달 첫 ${DOW[dowOf(date)]}요일이에요. 첫 칸을 채워 주세요` }));

  const pickBox = h('button', { class: 'pick', 'aria-label': '사진 고르기' });
  const file = h('input', { type: 'file', accept: 'image/*', style: { display: 'none' } });
  const paintPick = () => {
    if (f.thumb) return pickBox.replaceChildren(h('img', { src: f.thumb, alt: '고른 사진' }), h('span', { class: 'swap', text: '다른 사진' }));
    const d = h('div'); d.innerHTML = '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>'; d.append('오늘 같이 있던 사진 한 장');
    pickBox.replaceChildren(d);
  };
  pickBox.onclick = () => file.click();
  file.onchange = async () => {
    const x = file.files[0]; if (!x) return;
    pickBox.replaceChildren(h('div', { class: 'spin' }));
    try { Object.assign(f, await api.prepare(x)); } catch { toast('사진을 열 수 없어요. 다른 사진으로 해 주세요'); }
    paintPick(); refresh();
  };
  paintPick();

  const HINT = '오늘 얘가 제일 웃겼던 순간은?', IMAG = ['오늘 못 봤지만, 지금쯤 뭐 하고 있을 것 같아?', '오늘 얘가 100% 먹었을 것 같은 메뉴와 행적을 지어내 보기', '인스타 스토리나 카톡 말투 보고 오늘 하루 멋대로 추리하기'];
  const ta = h('textarea', { maxlength: '80', rows: '3', placeholder: HINT, 'aria-label': '일기 2~4줄' });
  const modeNote = h('div', { class: 'anon-line', text: '' });
  const mBtn = (label, v) => h('button', { class: 'kind', 'aria-pressed': String(f.imagined === v), text: label, onclick: () => { f.imagined = v; ta.placeholder = v ? IMAG[Math.floor(Math.random() * IMAG.length)] : HINT; refresh(); } });
  const modes = h('div', { class: 'modes' });
  const count = h('div', { class: 'count', text: '0/80' });
  const chips = h('div', { class: 'chips' });
  const sw = h('button', { class: 'sw', role: 'switch', 'aria-checked': 'false', 'aria-label': '비밀로 쓰기' });
  const swRow = h('div', { class: 'row sw-row' }, h('div', {}, '비밀로 쓰기', h('small', { text: '고른 사람에게만 보여요' })), sw);
  const send = h('button', { class: 'big', text: `${owner} 책갈피에 꽂아 두기`, disabled: true });
  const note = book.anon || book.anonDay ? h('div', { class: 'anon-line', text: '오늘은 이름 없이 붙어요' }) : null;

  function refresh() {
    const ok = !!f.photo || f.text.trim().length >= 10;
    send.disabled = !ok || busy.v; count.textContent = `${f.text.length}/80`;
    sw.setAttribute('aria-checked', f.secret);
    modes.replaceChildren(mBtn('오늘 같이 있었어', false), mBtn('오늘 못 봤어 · 상상 일기', true)); modeNote.textContent = f.imagined ? '붙이면 칸 구석에 [상상] 딱지가 붙어요. 주인이 P.S.로 반박할 거예요!' : ''; modeNote.style.display = f.imagined ? '' : 'none';
    chips.style.display = f.secret ? '' : 'none';
    chips.replaceChildren(...[...book.members.filter((m) => m.id !== me?.id)].map((m) => h('button', { class: 'chip', 'aria-pressed': f.to === m.id, text: `${m.name}에게만`, onclick: () => { f.to = m.id; refresh(); } })));
  }
  ta.addEventListener('input', () => { f.text = ta.value; refresh(); });
  ta.addEventListener('focus', () => pickBox.classList.add('pick--small')); ta.addEventListener('blur', () => pickBox.classList.remove('pick--small'));
  sw.onclick = () => { f.secret = !f.secret; if (f.secret && !others.some((m) => m.id === f.to)) f.to = ownerId; refresh(); };

  send.onclick = async () => {
    if (send.disabled) return;
    busy.v = true; refresh();
    try {
      let user = me || await api.session();
      if (!user) { user = await askIdentity('signup'); if (!user) { busy.v = false; refresh(); return; } }
      if (viaLink) book = await api.join(code);
      if (user.id === ownerId) { busy.v = false; toast('내 일기는 남이 써 줘요'); return go(`/book/${bookId}/${user.id}/${dowOf(today())}`); }
      await api.submitSlip({ bookId, ownerId, date, text: f.text, photo: f.photo, thumb: f.thumb, blur: f.blur, secret: f.secret, secretTo: f.secret ? (f.to === user.id ? ownerId : f.to) : null, imagined: f.imagined });
      go(`/done/${bookId}/${ownerId}`, true);
    } catch (e) { busy.v = false; refresh(); toast(errMsg(e)); }
  };

  const el = h('div', { style: { display: 'contents' } },
    h('div', { class: 'bar' }, h('div', { class: 'bar__side' }), h('div', { class: 'bar__title', style: { fontSize: '13px', color: 'var(--sub)', fontFamily: 'var(--f-sans)', fontWeight: 500 }, text: book.name }), h('div', { class: 'bar__side bar__side--r' }, viaLink && !me ? null : h('button', { class: 'xbtn', 'aria-label': '닫기', text: '×', onclick: () => go(from || (me && book.members.some((m) => m.id === me.id) ? `/book/${bookId}/${ownerId}/${dowOf(today())}` : '/')) }))),
    h('div', { class: 'wscroll' },
      h('div', { class: 'wcard' }, h('h1', { class: 'write-title', text: `${owner}의 ${dateLabel(date)}` }), modes, note, modeNote, pickBox, file,
        h('div', { class: 'say' }, ta, count), swRow, chips),
      past),
    h('div', { class: 'foot' }, send));
  refresh();
  return { el };
}
