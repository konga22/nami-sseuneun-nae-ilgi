// 책장(홈): 무리마다 다이어리 한 권. 12/15 큰 공사(Gemini 014): 한 화면(100dvh)에 위 막대 56 · 가운데 3D 무대(남는 높이 전부) · 카드 2장 · 엄지 버튼 줄.
import { h, today, ym, monthNum, dowOf, dateLabel } from '../util.js';
import { sheet, pick, toast, share, joinLink, errMsg, tour, tourSeen, sampleNote } from '../ui.js';
import { loadPair } from '../pair.js';
import { mountBookStage, COVERS } from '../bookstage.js';

export async function mount({ me, go, api }) {
  document.getElementById('screen')?.classList.add('shelfbg');
  let books = await api.listBooks(), last = '', pairs = [];
  const loadPairs = async () => me.sample ? [] : (await Promise.all(books.map(async (b) => [b, await loadPair(api, b.id)]))).filter(([, p]) => p && !p.done);   // 오늘 아직 안 써 준 짝이 있는 다이어리
  pairs = await loadPairs();
  const foot = h('div', { class: 'foot' }), desk = h('div', { class: 'desk' });
  // 무대 아래 카드 두 장: ① 오늘의 짝 한 줄(60px) ② 가장 최근 책갈피(76px). 없으면 같은 높이에 안내 한 줄.
  const paintDesk = async () => {
    const first = pairs[0], pb = books.find((b) => b.pending), cards = [];
    if (me.sample) { desk.replaceChildren(); return; }
    if (first) cards.push(h('button', { class: 'dcard dcard--pair', onclick: () => go(`/write/${first[0].id}/${first[1].pair.id}/${today()}`) },
      h('i', { class: 'av', text: first[1].pair.name.slice(0, 1) }), h('span', {}, h('b', { text: `오늘의 짝 · ${first[1].pair.name}` }), h('small', { text: `${first[0].name} · 아직 빈 칸이에요` })), h('em', { text: '쓰기' })));
    else if (books.length) cards.push(h('div', { class: 'dcard dcard--pair dcard--quiet' }, h('i', { class: 'av', text: '✓' }), h('span', {}, h('b', { text: '오늘의 짝은 다 써 줬어요' }), h('small', { text: '내일 또 새 짝이 나와요' }))));
    if (pb) { try { const l = await api.pending(pb.id), s = l[l.length - 1]; if (s) cards.push(h('button', { class: 'dcard dcard--slip', onclick: () => go(`/marks/${pb.id}`) },
      h('span', {}, h('b', { class: 'ink', text: s.locked ? '비밀 글이 도착했어요' : (s.text || '(사진만 왔어요)') }), h('small', { text: `${s.authorName} · ${dateLabel(s.date)} · ${pb.name}` })), h('em', { class: 'badge', text: `${pb.pending}` }))); } catch { /* 못 불러와도 책장은 보인다 */ } }
    else if (books.length) cards.push(h('div', { class: 'dcard dcard--slip dcard--quiet' }, h('span', {}, h('b', { text: '새 책갈피가 오면 여기 먼저 보여요' }), h('small', { text: '친구가 써 준 글은 책갈피로 도착해요' }))));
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

  // 지금 앞에 선 다이어리(무대가 돌면 바뀐다). 아래 제목·큰 버튼이 이 책을 따른다.
  let focus = 0;
  const title = h('div', { class: 'bs__title' }), stage = h('div', { class: 'bs', tabindex: '0', 'aria-label': '다이어리 무대. 옆으로 밀면 다른 다이어리' });
  const flat = h('div', { class: 'bs__flat' });
  const cur = () => books[focus] || null;
  const openCur = () => { const b = cur(); if (b) go(`/book/${b.id}/${me.id}/${dowOf(today())}`); else newBook(); };
  const paintTitle = () => {
    const b = cur();
    title.replaceChildren(...(b ? [h('b', { text: b.name }), h('span', { text: `${b.members?.length || 1}명 · ${monthNum(today())}월 ${b.cells}칸${b.pending ? ` · 책갈피 ${b.pending}장` : ''}` })]
      : books.length ? [h('b', { text: '새 다이어리' }), h('span', { text: '친구들과 같이 쓸 한 권 더' })] : [h('b', { text: '아직 다이어리가 없어요' }), h('span', { text: '친구들과 쓸 첫 권을 만들어 보세요' })]));
  };
  // WebGL이 없을 때: 같은 자리에 CSS 표지 한 권(옆으로 넘기기는 아래 점으로)
  const paintFlat = () => {
    const b = cur();
    flat.replaceChildren(b ? h('button', { class: 'bs__cover', style: { background: COVERS[focus % COVERS.length] }, onclick: openCur, 'aria-label': `${b.name} 열기` }, h('span', { text: b.name }), b.pending ? h('i', { text: b.pending }) : null)
      : h('button', { class: 'bs__cover bs__cover--new', onclick: newBook }, h('b', { text: '+' }), h('span', { text: '새 다이어리' })));
    if (books.length > 1) flat.append(h('div', { class: 'bs__dots' }, ...books.map((_, k) => h('button', { class: k === focus ? 'on' : '', 'aria-label': `${k + 1}번째 다이어리`, onclick: () => { focus = k; paintAll(); } }))));
  };
  const paint = () => {
    if (me.sample) { foot.replaceChildren(sampleNote(go)); return; }
    const b = cur();
    foot.replaceChildren(h('div', { class: 'thumbbar' },
      h('button', { class: 'big', text: b ? '이 다이어리 열기' : books.length ? '새 다이어리 만들기' : '첫 다이어리 만들기', onclick: openCur }),
      books.length ? h('button', { class: 'sq', 'aria-label': '오늘 내 일기 부탁하기(링크 보내기)', onclick: ask, html: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>' }) : null));
  };
  const paintAll = () => { paintTitle(); paint(); if (!s3d) paintFlat(); };
  let s3d = null, gone = false;
  const try3d = async () => {
    if (s3d) return;
    const r = await mountBookStage(stage, { books, sample: !!me.sample, month: monthNum(today()), start: focus,
      onOpen: (b) => go(`/book/${b.id}/${me.id}/${dowOf(today())}`), onNew: newBook, onFocus: (i) => { focus = i; paintTitle(); paint(); } });
    if (gone) { r?.dispose(); return; }
    if (r) { s3d = r; flat.remove(); }
  };
  stage.append(flat, title);
  const initial = (me.name || '나').trim().slice(0, 1);
  const el = h('div', { class: 'shelfv' },
    h('div', { class: 'topbar' }, h('h1', { text: '내 책장' }),
      h('div', { class: 'seg', role: 'tablist' }, h('button', { role: 'tab', 'aria-selected': 'true', text: '친구' }), h('button', { role: 'tab', 'aria-selected': 'false', text: '연인', onclick: () => toast('곧 열려요') })),
      h('button', { class: 'likesbtn', 'aria-label': '좋아요 누른 글 모아보기', onclick: () => go('/likes') }, h('i', { text: '♥' }), '좋아요'),
      h('button', { class: 'me', 'aria-label': '내 계정·사용법', text: initial, onclick: account })),
    stage, desk, foot);
  paintAll(); paintDesk();
  return {
    el, after() { try3d(); if (!tourSeen()) tour(); }, dispose() { gone = true; s3d?.dispose(); },
    async poll() { const n = await api.listBooks(); books = n; const pr = await loadPairs(), k = JSON.stringify([n, pr.map(([b, p]) => [b.id, p.pair.id])]); if (k !== last) { const first = !last; last = k; pairs = pr; if (focus > books.length) focus = books.length; paintAll(); paintDesk(); if (!first) { if (s3d) s3d.update(books); else try3d(); } } },
  };
}
