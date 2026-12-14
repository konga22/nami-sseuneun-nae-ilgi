// 요일 면: 한 면 = 그달의 한 요일, 칸 = 1~5주차. 이 앱의 중심 화면.
import { h, put, iga, writable, DOW, today, datesOf, monthNum, dayNum, dowOf, ym, addMonths, reduced, sleep } from '../util.js';
import { config } from '../config.js';
import { sheet, pick, toast, share, joinLink, errMsg, sampleNote } from '../ui.js';
import { loadPair, whoSheet } from '../pair.js';

const seenKey = (id) => `ilgi:seen:${id}`;
const TILT = [-2.5, 1.8, -1.2, 2.2, -0.8];
const DUMMY = '오늘은 하루 종일 비가 와서 괜히 마음이 느긋했고 저녁엔 오랜만에 따뜻한 국물이 먹고 싶어졌다 ';

export async function mount({ me, params, q, go, api }) {
  const [bookId, ownerId] = params; let dow = +params[2]; const qm = q.get('m') || '', month = /^\d{4}-(0[1-9]|1[0-2])$/.test(qm) && qm <= ym(today()) ? qm : ym(today());   // 이상한 달·앞으로 올 달 주소는 이번 달로
  let book = await api.getBook(bookId);
  if (!book.members.some((m) => m.id === ownerId)) { toast('이 다이어리에 없는 사람이에요'); go('/', true); return { el: h('div') }; }
  let data = await api.getPage(bookId, ownerId, month), last = '', peopleOpen = false;
  let pairInfo = ownerId === me.id ? await loadPair(api, bookId) : null;   // 오늘의 짝(내 면에서만)
  const ownerName = () => book.members.find((m) => m.id === ownerId)?.name || '';
  document.getElementById('screen')?.classList.add('grid');
  const mine = ownerId === me.id, T = today(), nowMonth = month === ym(T);
  const pasted = sessionStorage.getItem('ilgi:pasted'); sessionStorage.removeItem('ilgi:pasted');
  let pastedPending = pasted;

  const barEl = h('div', { class: 'bar' }), selRow = h('div', { class: 'selrow' }), people = h('div', { class: 'people' }), days = h('div', { class: 'days', role: 'tablist' });
  const page = h('div', { class: 'page' }), banner = h('div'), foot = h('div', { class: 'foot' });
  const colophon = h('div', { class: 'colophon' });
  const root = h('div', { style: { display: 'contents' } }, barEl, selRow, people, banner, days, page, colophon, foot);

  const pencilSheet = (date) => sheet((b, close) => {
    const cur = data.pencils.find((p) => p.date === date);
    const inp = h('input', { type: 'text', maxlength: '40', placeholder: '오늘은 이랬다', value: cur?.text || '', style: { fontFamily: 'var(--f-hand)', fontSize: '24px', width: '100%' } });
    const ok = h('button', { class: 'big', text: '남기기', onclick: async () => { if (!inp.value.trim()) return inp.focus(); try { await api.pencil(bookId, date, inp.value); close(true); } catch (e) { toast(errMsg(e)); } } });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok.click(); });
    b.append(h('h2', { text: `${monthNum(date)}월 ${dayNum(date)}일, 연필로 한 줄` }), h('p', { text: '아무도 안 써 준 날은 내가 남겨요. 40자까지.' }), h('div', { class: 'field' }, inp), ok);
  }).then(async (v) => { if (v) { await refresh(true); toast('연필로 남겼어요'); } });

  const menu = () => sheet((b, close) => {
    const isAnon = book.anonDay;
    b.append(h('h2', { text: book.name }), h('p', { text: `${book.members.map((m) => m.name).join(', ')}${book.anon ? ' · 익명 다이어리' : ''}` }),
      h('div', { class: 'opts' },
        h('button', { class: 'opt', text: '초대 링크 보내기', onclick: async () => { close(); await share(`"${book.name}" 다이어리에 들어와서 내 일기를 써 줘!`, joinLink(book.code, me.id, T)); } }),
        h('button', { class: 'opt', onclick: async () => { try { book = await api.newCode(bookId); close(); toast('링크를 새로 만들었어요. 전 링크는 닫혔어요'); } catch (e) { toast(errMsg(e)); } } }, '링크 새로 만들기', h('small', { text: '퍼진 링크를 막아요' })),
        h('button', { class: 'opt', disabled: isAnon || book.anon, onclick: async () => { try { book = await api.anonDay(bookId); close(); await refresh(true); toast('오늘 하루, 써 준 글은 이름 없이 붙어요'); } catch (e) { toast(errMsg(e)); } } }, isAnon ? '오늘은 익명 데이예요' : '오늘 하루 익명 데이 켜기', h('small', { text: book.anon ? '이 다이어리는 늘 익명' : '일주일에 한 번' }))));
  });
  const months = () => pick('어느 달을 펼칠까요?', Array.from({ length: 6 }, (_, i) => { const m = addMonths(ym(T), -i); return { label: `${+m.slice(5)}월`, sub: i ? '' : '이번 달', value: m }; })).then((m) => { if (m) go(`/book/${bookId}/${ownerId}/${dow}${m === ym(T) ? '' : `?m=${m}`}`); });

  const barTitle = () => `${ownerName()}의 ${monthNum(month + '-01')}월 · ${DOW[dow]}요일`;
  // 위 두 줄(12/15 UX 회의): 1층 = ‹ 책장 · 책 이름(글자) · 카드 · ⋯(초대·링크·익명 데이), 2층 = 사람 바꾸기 ▾ · ‹ 달 ›. 숨은 동작 없음.
  const pageUrl = (who, m) => `/book/${bookId}/${who}/${dow}${m === ym(T) ? '' : `?m=${m}`}`;
  const oldest = addMonths(ym(T), -5);
  function paintBar() {
    barEl.replaceChildren(
      h('div', { class: 'bar__side' }, h('button', { class: 'backbtn', 'aria-label': '책장으로', text: '‹', onclick: () => go('/') })),
      h('div', { class: 'bar__title', style: book.name.length > 9 ? { fontSize: '16px' } : null, text: book.name }),
      h('div', { class: 'bar__side bar__side--r' }, h('button', { text: '카드', 'aria-label': '9:16 카드 만들기', onclick: () => go(`/card/day/${bookId}.${ownerId}.${dow}.${month}`) }), h('button', { class: 'morebtn', 'aria-label': '다이어리 메뉴', text: '⋯', onclick: menu })));
    selRow.replaceChildren(
      h('button', { class: 'whobtn', 'aria-expanded': peopleOpen, 'aria-label': '누구의 면을 볼지 고르기', onclick: () => { peopleOpen = !peopleOpen; paintPeople(); } }, `${ownerName()}${ownerId === me.id ? ' (나)' : ''}의 면`, h('i', { text: peopleOpen ? '▴' : '▾' })),
      h('div', { class: 'monthnav' },
        h('button', { 'aria-label': '지난달', text: '‹', disabled: month <= oldest, onclick: () => go(pageUrl(ownerId, addMonths(month, -1))) }),
        h('button', { class: 'mlabel', 'aria-label': '다른 달 고르기', text: `${monthNum(month + '-01')}월`, onclick: months }),
        h('button', { 'aria-label': '다음 달', text: '›', disabled: month >= ym(T), onclick: () => go(pageUrl(ownerId, addMonths(month, 1))) })));
  }
  function paintPeople() {
    people.style.display = peopleOpen ? '' : 'none';
    people.replaceChildren(...book.members.map((m) => h('button', { class: 'who', 'aria-current': m.id === ownerId, onclick: () => go(`/book/${bookId}/${m.id}/${dow}${month === ym(T) ? '' : `?m=${month}`}`) }, m.id === me.id ? `${m.name} (나)` : m.name, m.id === me.id && book.pending ? h('i', { 'aria-label': '책갈피 있음' }) : null)));
    paintBar();
  }
  function paintDays() {
    days.replaceChildren(...DOW.map((d, i) => h('button', { class: `day${i === dowOf(T) && nowMonth ? ' today' : ''}`, role: 'tab', 'aria-selected': i === dow, text: d, onclick: () => turn(i) })));
  }
  function turn(i) {
    if (i === dow || i < 0 || i > 6) return;
    const dir = i > dow ? 'turn-l' : 'turn-r'; dow = i;
    history.replaceState(null, '', `#/book/${bookId}/${ownerId}/${dow}${month === ym(T) ? '' : `?m=${month}`}`);
    paintBar(); paintDays(); paintPage(); page.classList.remove('turn-l', 'turn-r'); void page.offsetWidth; if (!reduced()) page.classList.add(dir); paintFoot();
  }
  // 칸 하나
  function cell(date, i) {
    if (!date) return h('div', { class: 'cell cell--none' });
    const slips = data.slips.filter((s) => s.date === date), s = slips[0], pen = data.pencils.find((p) => p.date === date), future = date > T, isToday = date === T;
    const tag = h('span', { class: 'tag' }, h('b', { text: `${monthNum(date)}.${dayNum(date)}` }), `${i + 1}주`);
    const main = h('div', { class: 'cell__main' });
    const c = h('button', { class: `cell${future ? ' cell--future' : ''}${s?.locked ? ' lock' : ''}${s && s.id === pastedPending ? ' pasting' : ''}`, 'aria-label': `${monthNum(date)}월 ${dayNum(date)}일` });
    c.append(tag, main);
    if (s) {
      const body = h('div', { class: 'cell__body' });
      const txt = h('div', { class: 'cell__txt' });
      if (s.locked) { txt.append(h('div', { class: 'ink', 'aria-hidden': 'true', text: DUMMY.repeat(3).slice(0, Math.max(20, Math.min(60, s.fakeLen || 30))) })); }
      else put(txt, h('div', { class: 'ink', text: s.text || '(사진만 붙었어요)' }), h('div', { class: 'by' }, `— ${s.authorName}`, s.imagined ? h('span', { class: 'imag', text: '상상' }) : null), s.ps ? h('div', { class: 'ps', text: s.ps }) : null);
      body.append(txt);
      if (s.hasPhoto) body.append(h('div', { class: 'photo', style: { '--tilt': `${TILT[i % 5]}deg` } }, h('img', { src: s.thumb, alt: '', loading: 'lazy' })));
      main.append(body);
      if (pen && !s.locked) main.append(h('div', { class: 'pen', text: pen.text, style: { marginTop: '2px' } }));
      if (s.locked) c.append(h('span', { class: 'secret-mark', text: '비밀!' }));
      else if (s.secret) main.prepend(h('span', { class: 'secret-note', text: `${s.secretToName}에게만` }));
      if (slips.length > 1) c.append(h('span', { class: 'more', text: `+${slips.length - 1}` }));
      if (s.id === pastedPending) c.append(h('i', { class: 'tape' }));
      c.onclick = async () => {
        if (s.locked) return;
        if (slips.length === 1) return go(`/slip/${s.id}`);
        const id = await pick(`${monthNum(date)}월 ${dayNum(date)}일의 글`, slips.map((x) => ({ label: `${x.authorName}${x.locked ? ' (비밀)' : ''}`, sub: x.locked ? '' : (x.text || '').slice(0, 14), value: x.id })));
        if (id) go(`/slip/${id}`);
      };
    } else if (pen) {
      main.append(h('div', { class: 'cell__body' }, h('div', { class: 'cell__txt' }, h('div', { class: 'pen', text: pen.text }))));
      if (writable(date)) c.onclick = () => (mine ? pencilSheet(date) : go(`/write/${bookId}/${ownerId}/${date}`)); else c.disabled = true;
    } else if (!future) {
      if (!writable(date)) { c.classList.add('cell--closed'); c.disabled = true; main.append(h('span', { class: 'closed', text: '지나간 칸' })); c.setAttribute('aria-label', `${monthNum(date)}월 ${dayNum(date)}일, 지난주라 닫힌 칸`); }
      else {
        if (isToday) tag.append(h('span', { class: 'cell__now', text: '오늘' }));
        main.append(h('span', { class: 'cell__hint', text: mine ? (isToday ? '친구가 써 주면 여기 붙어요 · 눌러서 연필로 한 줄' : '비어 있어요 · 눌러서 연필로 한 줄') : '눌러서 이 칸 써 주기' }));
        c.onclick = () => (mine ? pencilSheet(date) : go(`/write/${bookId}/${ownerId}/${date}`));
      }
    } else c.disabled = true;
    return c;
  }
  // 아직 안 온 칸은 한 줄로 접는다(월초에 빈 칸 4개가 화면을 차지하지 않게). 접힌 줄은 남은 칸 높이를 모두 쓰되 글자는 맨 위에 둔다.
  function paintPage() {
    const ds = datesOf(month, dow), first = ds.findIndex((d) => d && d > T);
    const cells = Array.from({ length: first < 0 ? 5 : first }, (_, i) => cell(ds[i], i));
    if (first >= 0) cells.push(h('div', { class: 'fold', style: { gridRow: `span ${5 - first}` }, text: `${monthNum(ds[first])}월 ${dayNum(ds[first])}일에 열려요` }));
    page.replaceChildren(...cells);
    const filled = data.slips.filter((s) => dowOf(s.date) === dow).length + data.pencils.filter((p) => dowOf(p.date) === dow).length;
    colophon.textContent = `${ownerName()}의 ${DOW[dow]}요일 · ${monthNum(month + '-01')}월호 · ${filled}칸 인쇄 · 교환일기문고`;
  }
  // 추신이 달린, 내가 쓴 글(아직 안 본 것)
  const ackSlip = () => (!mine ? data.slips.find((s) => s.mine && s.ps && !localStorage.getItem(seenKey(s.id))) : null);
  const mySay = () => share('오늘 내 일기 2줄만 써 줘! 나도 네 일기에 추신 달아 줄게.', joinLink(book.code, me.id, T));
  function paintFoot() {
    const a = ackSlip(), hour = new Date().getHours();
    banner.replaceChildren();
    if (me.sample) { foot.replaceChildren(sampleNote(go)); return; }
    if (a) banner.append(h('div', { class: 'banner' }, h('b', { text: `${ownerName()}${iga(ownerName())} 추신을 달았어요` }), ` — "${a.ps}"`));
    let btn, extra = null;
    const pair = mine && pairInfo?.pair, ask = () => whoSheet({ bookId, info: pairInfo, go });
    if (a) btn = h('button', { class: 'big', text: '그럼 내 일기도 써 줄래?', onclick: async () => { await mySay(); localStorage.setItem(seenKey(a.id), '1'); paintFoot(); } });
    else if (mine && book.pending) {
      btn = h('button', { class: 'big', text: `책갈피 ${book.pending}장 읽기`, onclick: () => go(`/marks/${bookId}`), style: { flex: '1.5' } });
      if (pair) btn = h('div', { class: 'foot__row' }, h('button', { class: 'big big--line', text: pairInfo.done ? '다른 친구도 써 주기' : `${pair.name} 써 주기`, onclick: ask }), btn);
    }
    else if (mine && hour >= config.pencilHour && !data.slips.some((s) => s.date === T) && !data.pencils.some((p) => p.date === T)) btn = h('button', { class: 'big', text: '연필로 한 줄 남기기', onclick: () => pencilSheet(T) });
    else if (pair) {
      btn = h('button', { class: 'big', text: pairInfo.done ? '다른 친구도 써 주기' : `오늘의 짝 · ${pair.name} 써 주기`, onclick: ask });
      extra = h('button', { class: 'link', text: '오늘 내 일기 부탁하기', onclick: mySay });
    }
    else if (mine) btn = h('button', { class: 'big', text: '오늘 일기 부탁하기', onclick: mySay });
    else btn = h('button', { class: 'big', text: `${ownerName()} 오늘 일기 써 주기`, onclick: () => go(`/write/${bookId}/${ownerId}/${T}`) });
    foot.replaceChildren(btn, ...(extra ? [extra] : []));
  }
  async function refresh(force) {
    const [b, v, pr] = await Promise.all([api.getBook(bookId), api.pageVersion ? api.pageVersion(bookId, ownerId, month) : null, mine ? loadPair(api, bookId) : null]);
    const k = JSON.stringify([b, v, pr]);
    if (!force && k === last) return;
    const d = await api.getPage(bookId, ownerId, month);
    last = k; book = b; data = d; pairInfo = pr; paintBar(); paintPage(); paintFoot(); paintPeople();
  }

  paintDays(); paintPeople(); paintPage(); paintFoot(); Promise.all([Promise.resolve(book), api.pageVersion ? api.pageVersion(bookId, ownerId, month) : null, Promise.resolve(pairInfo)]).then((x) => { last = JSON.stringify(x); }).catch(() => {});
  // 옆으로 밀면 책장 넘김
  let sx = 0, sy = 0;
  page.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  page.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 60 && Math.abs(dy) < 40) turn(dow + (dx < 0 ? 1 : -1)); }, { passive: true });
  return {
    el: root, poll: () => refresh(false),
    async after() {
      if (!pastedPending) return;
      const screen = document.getElementById('screen'), phone = document.getElementById('phone');
      if (!reduced()) { phone.classList.add('locked'); screen.classList.add('nudge'); navigator.vibrate?.(15); await sleep(480); phone.classList.remove('locked'); screen.classList.remove('nudge'); }
      pastedPending = null; paintPage();
    },
  };
}
