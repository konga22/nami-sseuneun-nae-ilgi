// 책장(홈): 무리마다 다이어리 한 권. 누를 것은 책과 아래 큰 버튼 하나.
import { h, today, ym, monthNum, dowOf, dateLabel } from '../util.js';
import { sheet, pick, toast, share, joinLink, errMsg, tour, tourSeen, sampleNote } from '../ui.js';
import { loadPair } from '../pair.js';
import { mountShelf3D } from '../shelf3d.js';

export async function mount({ me, go, api }) {
  document.getElementById('screen')?.classList.add('shelfbg');
  let books = await api.listBooks(), last = '', pairs = [];
  const loadPairs = async () => me.sample ? [] : (await Promise.all(books.map(async (b) => [b, await loadPair(api, b.id)]))).filter(([, p]) => p && !p.done);   // 오늘 아직 안 써 준 짝이 있는 다이어리
  pairs = await loadPairs();
  const band = h('div', { style: { display: 'contents' } });
  const paintBand = () => { const first = pairs[0]; band.replaceChildren(...(first ? [h('button', { class: 'pairband', onclick: () => go(`/write/${first[0].id}/${first[1].pair.id}/${today()}`) }, h('span', { text: `오늘의 짝: ${first[0].name} · ${first[1].pair.name}` }), h('b', { text: '써 주기' }))] : [])); };
  const grid = h('div', { class: 'shelf' }), foot = h('div', { class: 'foot' }), desk = h('div', { class: 'desk' });
  // 선반 아래 책상: 오늘의 짝 카드와 가장 최근 책갈피 한 장
  const paintDesk = async () => {
    const first = pairs[0], pb = books.find((b) => b.pending), cards = [];
    if (first) cards.push(h('button', { class: 'deskcard deskcard--pair', onclick: () => go(`/write/${first[0].id}/${first[1].pair.id}/${today()}`) },
      h('b', { text: `오늘은 ${first[1].pair.name}에게` }), h('span', { text: `${first[0].name} · 아직 빈 칸이에요` }), h('em', { text: '써 주기' })));
    if (pb) { try { const l = await api.pending(pb.id), s = l[l.length - 1]; if (s) cards.push(h('button', { class: 'deskcard deskcard--slip', onclick: () => go(`/marks/${pb.id}`) },
      h('div', { class: 'ink', text: s.locked ? '비밀 글이 도착했어요' : (s.text || '(사진만 왔어요)') }), h('span', { text: `${s.authorName} · ${dateLabel(s.date)}` }), h('em', { text: `책갈피 ${pb.pending}장 읽기` }))); } catch { /* 못 불러와도 책장은 보인다 */ } }
    desk.replaceChildren(...cards);
  };
  const ownBook = books.find((b) => b.createdBy === me.id);

  const newBook = async () => {
    const r = await sheet((b, close) => {
      let anon = false;
      const inp = h('input', { type: 'text', maxlength: '12', placeholder: '무리 이름 (예: 과 동기들)', enterkeyhint: 'done' });
      const sw = h('button', { class: 'sw', role: 'switch', 'aria-checked': 'false', 'aria-label': '익명으로 쓰기', onclick: () => { anon = !anon; sw.setAttribute('aria-checked', anon); } });
      const ok = h('button', { class: 'big', text: '만들고 초대 링크 보내기', onclick: async () => {
        if (!inp.value.trim()) { inp.focus(); return; }
        ok.disabled = true;
        try { close(await api.createBook(inp.value, anon)); } catch (e) { ok.disabled = false; toast(errMsg(e)); }
      } });
      b.append(h('h2', { text: '새 다이어리' }), h('div', { class: 'field' }, inp),
        h('div', { class: 'row' }, h('div', {}, '익명으로 쓰기', h('small', { text: '켜면 이 다이어리의 글은 이름 없이 붙어요' })), sw), ok);
    });
    if (!r) return;
    await share(`"${r.name}" 다이어리에 들어와서 내 일기를 써 줘!`, joinLink(r.code, me.id, today()));
    go(`/book/${r.id}/${me.id}/${dowOf(today())}`);
  };
  const ask = async () => {
    const b = ownBook || books[0]; if (!b) return;
    await share('오늘 내 일기 2줄만 써 줘!', joinLink(b.code, me.id, today()));
  };
  const account = () => pick(`${me.name}`, [{ label: '처음 안내 다시 보기', sub: '일기가 오가는 흐름 3장', value: 'tour' }, { label: '이 기기에서 나가기', sub: '다시 들어올 땐 이름 + 숫자 4자리', value: 'out' }]).then(async (v) => { if (v === 'out') { await api.logout(); go('/start'); } else if (v === 'tour') tour(); });

  const paint = () => {
    grid.replaceChildren(...(books.length ? books.map((b, i) => h('button', { class: `book book--${i % 3}`, 'aria-label': `${b.name} 다이어리 열기`, onclick: () => go(`/book/${b.id}/${me.id}/${dowOf(today())}`) },   // 책은 늘 요일 면으로(책갈피는 그 안 큰 버튼·책장 아래 쪽지로)
      b.pending ? h('span', { class: 'ribbon', text: b.pending, 'aria-label': `책갈피 ${b.pending}장` }) : null,
      h('span', { class: 'book__label', text: b.name }), h('span', { class: 'book__meta', text: `${monthNum(today())}월 · ${b.cells}칸` })))
      : [h('div', { class: 'empty' }, h('div', { class: 'cover-mini', 'aria-hidden': 'true' }, h('span', { text: '비어 있어요' })), h('p', { text: '아직 꽂힌 다이어리가 없어요.' }), h('p', { text: '친구들과 쓸 첫 권을 만들어 보세요.' }))]));
    if (books.length && !me.sample) grid.append(h('button', { class: 'slot', onclick: newBook, 'aria-label': '새 다이어리 만들기' }, h('b', { text: '+' }), '새 다이어리'));
    if (me.sample) { foot.replaceChildren(sampleNote(go)); return; }
    foot.replaceChildren(books.length && !ownBook
      ? h('button', { class: 'big big--line', text: '나도 내 일기 부탁하기', onclick: ask })
      : books.length ? h('button', { class: 'big big--line', text: '오늘 내 일기 부탁하기', onclick: ask }) : h('button', { class: 'big', text: '새 다이어리 만들기', onclick: newBook }));
  };
  paint(); paintBand(); paintDesk();
  // 3D 책장(사진 선반 + 각진 책). 책이 없거나 WebGL이 없으면 위 CSS 책장 그대로.
  const stage3d = h('div', { class: 's3d' });
  let s3d = null, gone = false;
  const try3d = async () => {
    if (!books.length || s3d) return;
    grid.before(stage3d);
    stage3d.style.height = `${Math.round(Math.min(400, Math.max(290, (document.getElementById('screen')?.clientHeight || 800) * .45)))}px`;
    const r = await mountShelf3D(stage3d, { books, sample: !!me.sample, month: monthNum(today()), onOpen: (b) => go(`/book/${b.id}/${me.id}/${dowOf(today())}`), onNew: newBook });
    if (gone) { r?.dispose(); return; }
    if (r) { s3d = r; grid.style.display = 'none'; } else stage3d.remove();
  };
  const el = h('div', { style: { display: 'contents' } },
    h('div', { class: 'bar' }, h('div', { class: 'bar__side' }), h('h1', { class: 'bar__title', text: '내 책장' }), h('div', { class: 'bar__side bar__side--r' }, h('button', { text: me.name, 'aria-label': '내 계정', onclick: account }))), band,
    h('div', { class: 'kinds' }, h('button', { class: 'kind', 'aria-pressed': 'true', text: '친구끼리' }), h('button', { class: 'kind', 'aria-disabled': 'true', text: '연인끼리', onclick: () => toast('곧 열려요') })),
    h('div', { class: 'shelfscroll' }, grid, desk), foot);
  el.querySelector('.kind[aria-disabled]').style.opacity = '.4';
  return {
    el, after() { try3d(); if (!tourSeen()) tour(); }, dispose() { gone = true; s3d?.dispose(); },
    async poll() { const n = await api.listBooks(); books = n; const pr = await loadPairs(), k = JSON.stringify([n, pr.map(([b, p]) => [b.id, p.pair.id])]); if (k !== last) { const first = !last; last = k; pairs = pr; paint(); paintBand(); paintDesk(); if (!first) { if (s3d) s3d.update(books); else try3d(); } } },
  };
}
