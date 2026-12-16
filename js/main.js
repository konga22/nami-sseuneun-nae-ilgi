// 주소(#/…)에 따라 화면을 바꾸는 얇은 길잡이. 화면마다 mount(ctx)가 { el, poll?, dispose? }를 돌려준다.
import { h, $ } from './util.js';
import { initApi, api, offline } from './api.js';
import { toast, closeLayer, errMsg } from './ui.js';

const ROUTES = [
  [/^\/start$/, () => import('./screens/start.js'), false],
  [/^\/join\/([^/]+)$/, () => import('./screens/write.js'), false],
  [/^\/write\/([^/]+)\/([^/]+)\/([\d-]+)$/, () => import('./screens/write.js'), true],
  [/^\/done\/([^/]+)\/([^/]+)$/, () => import('./screens/done.js'), true],
  [/^\/book\/([^/]+)\/([^/]+)\/([0-6])$/, () => import('./screens/day.js'), true],
  [/^\/marks\/([^/]+)$/, () => import('./screens/marks.js'), true],
  [/^\/slip\/([^/]+)$/, () => import('./screens/slip.js'), true],
  [/^\/ad\/([^/]+)$/, () => import('./screens/ad.js'), true],
  [/^\/likes$/, () => import('./screens/likes.js'), true],
  [/^\/card\/(day|slip)\/(.+)$/, () => import('./screens/card.js'), true],
  [/^\/?$/, () => import('./screens/shelf.js'), true],
];
let cur = null, pollT = null, seq = 0;
// 뒤로·닫기 규칙(12/15 UX 회의): 브라우저 history.back 대신 '방금 있던 앱 안 화면'(from)으로. 없으면(링크로 바로 옴) 화면마다 정한 곳으로.
let hereFull = null, fromFull = null;

function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/', [path, qs] = raw.split('?');
  return { path, q: new URLSearchParams(qs || '') };
}
export const go = (p, replace) => { if (replace) location.replace('#' + p); else location.hash = p; };
export { api };

async function render() {
  const my = ++seq; closeLayer();
  if (cur?.dispose) cur.dispose(); cur = null; clearInterval(pollT);
  const screen = $('#screen'); screen.className = 'screen';
  screen.replaceChildren(h('div', { class: 'spin', role: 'progressbar', 'aria-label': '불러오는 중' }));
  const { path, q } = parseHash();
  const full = location.hash.replace(/^#/, '') || '/';
  if (full !== hereFull) { fromFull = hereFull; hereFull = full; }
  const from = fromFull && !/^\/(start|ad\/)/.test(fromFull) ? fromFull : null;
  const r = ROUTES.find(([re]) => re.test(path)) || ROUTES.at(-1);
  try {
    const me = await api.session();
    if (r[2] && !me) { sessionStorage.setItem('ilgi:return', location.hash); return go('/start', true); }
    const mod = await r[1]();
    const params = (path.match(r[0]) || []).slice(1).map((v) => { try { return decodeURIComponent(v); } catch { return v; } });   // 깨진 %가 든 링크도 '찾을 수 없음'으로
    const view = await mod.mount({ me, params, q, go, api, offline, path, from });
    if (my !== seq) { view?.dispose?.(); return; }
    cur = view; screen.replaceChildren(view.el);
    view.after?.();
    if (view.poll) pollT = setInterval(() => { if (!document.hidden) view.poll().catch(() => {}); }, 3000);
  } catch (e) {
    if (my !== seq) return;
    if (e && e.code === 'auth') { return go('/start', true); }
    screen.replaceChildren(h('div', { class: 'err' }, h('p', { text: errMsg(e) }), h('button', { class: 'big big--ink', style: { padding: '0 24px' }, text: '다시 해 보기', onclick: render }), h('button', { class: 'link', text: '책장으로', onclick: () => go('/') })));
    console.error(e);
  }
}

// PC에서 창이 낮으면 폰 틀을 줄여 한 번에 보이게 한다.
function fit() {
  const w = innerWidth, hh = innerHeight;
  document.documentElement.style.setProperty('--fit', w <= 520 ? 1 : Math.min(1, (hh - 48) / 844, (w - 48) / 390).toFixed(3));
}
addEventListener('resize', fit); fit();

(async () => {
  await initApi();
  addEventListener('hashchange', render);
  if (offline) setTimeout(() => toast('서버를 못 찾아 이 기기에만 저장돼요'), 600);
  render();
})();
