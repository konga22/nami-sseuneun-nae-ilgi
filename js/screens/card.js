// 9:16 공유 카드(1080x1920): 요일 한 면 또는 칸 하나. canvas로 직접 그린다. 비밀 칸은 흐린 그대로, 익명 칸은 이름 없이.
import { h, datesOf, monthNum, dayNum, DOW, DOWL, dateLabel } from '../util.js';
import { toast, shortUrl, appBase, showLink } from '../ui.js';

const W = 1080, H = 1920, INK = '#000', PENCIL = '#595959', ACC = '#FF5A1F', YEL = '#FFF200', GRAY = '#E5E5E5';
const UI = '"Galmuri11", sans-serif', HAND = '"Gaegu", cursive';
const PALETTE = ['#000000', '#7F7F7F', '#ED1C24', '#FF5A1F', '#FFF200', '#8CE966', '#70D6FF', '#FFFFFF'];
const img = (src) => new Promise((ok) => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
function wrap(c, text, maxW, maxLines) {
  const lines = []; let cur = '';
  for (const ch of [...text]) {
    if (c.measureText(cur + ch).width > maxW && cur) { lines.push(cur); cur = ch; if (lines.length === maxLines) return lines; } else cur += ch;
  }
  if (lines.length < maxLines && cur) lines.push(cur);
  return lines;
}
// 마우스로 그은 선: 20px마다 꺾고, 어긋남은 고정 값이라 늘 같은 모양
let seed = 7; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280 - .5) * 5;
function wob(c, x1, y1, x2, y2, w = 5) {
  c.strokeStyle = INK; c.lineWidth = w; c.lineCap = 'square'; c.beginPath(); c.moveTo(x1, y1);
  const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 20));
  for (let i = 1; i <= n; i++) c.lineTo(x1 + (x2 - x1) * i / n + (i < n ? rnd() : 0), y1 + (y2 - y1) * i / n + (i < n ? rnd() : 0));
  c.stroke();
}
function box(c, x, y, w, hh, fill, shadow = 8) {   // 검정 선 네모 + 흐림 없는 그림자
  if (shadow) { c.fillStyle = INK; c.fillRect(x + shadow, y + shadow, w, hh); }
  c.fillStyle = fill; c.fillRect(x, y, w, hh);
  wob(c, x, y, x + w, y, 6); wob(c, x + w, y, x + w, y + hh, 6); wob(c, x + w, y + hh, x, y + hh, 6); wob(c, x, y + hh, x, y, 6);
}
function cover(c, im, x, y, w, hh) {  // 사진을 칸에 꽉 채워(자르며) 그린다. 그림판 그림은 계단 그대로
  c.imageSmoothingEnabled = !(im.src || '').includes('paint-');
  const r = Math.max(w / im.width, hh / im.height), sw = w / r, sh = hh / r;
  c.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, hh);
}
function polaroid(c, im, x, y, w, hh, tilt) {
  c.save(); c.translate(x + w / 2, y + hh / 2); c.rotate(tilt * Math.PI / 180);
  box(c, -w / 2, -hh / 2, w, hh, '#fff', 8);
  const m = Math.round(w * .05), ih = hh - 2 * m - m * 2.2;
  if (im) cover(c, im, -w / 2 + m, -hh / 2 + m, w - 2 * m, ih);
  else { c.fillStyle = GRAY; c.fillRect(-w / 2 + m, -hh / 2 + m, w - 2 * m, ih); }
  c.restore();
}
function sticker(c, cx, cy, s = 1) {
  c.save(); c.translate(cx, cy); c.rotate(-6 * Math.PI / 180); c.scale(s, s);
  box(c, -96, -44, 192, 88, YEL, 6);
  c.fillStyle = INK; c.font = `700 54px ${HAND}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('비밀!', 0, 4); c.restore();
}
function imag(c, x, y) {   // [상상] 딱지
  c.save(); c.translate(x, y); c.rotate(-3 * Math.PI / 180); box(c, 0, 0, 84, 36, YEL, 4);
  c.fillStyle = INK; c.font = `700 22px ${UI}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('상상', 42, 19); c.restore(); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
}
function base(c, title, sub, file) {
  seed = 7;
  c.fillStyle = GRAY; c.fillRect(0, 0, W, H);
  // 그림판 창: 제목줄 + 흰 캔버스 + 아래 팔레트 칸
  c.fillStyle = '#fff'; c.fillRect(36, 120, W - 72, 1732);
  box(c, 36, 120, W - 72, 1732, 'rgba(0,0,0,0)', 0);
  c.fillStyle = INK; c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = `700 34px ${UI}`; c.fillText(`${file}.bmp - 그림판`, 60, 78);
  [0, 1, 2].forEach((i) => { const x = W - 60 - 56 * (3 - i) - 8 * (2 - i); c.fillStyle = '#fff'; c.fillRect(x, 50, 56, 56); box(c, x, 50, 56, 56, '#fff', 0); c.fillStyle = INK; c.font = `700 30px ${UI}`; c.textAlign = 'center'; c.fillText(['_', '□', 'X'][i], x + 28, 80); });
  PALETTE.forEach((col, i) => { c.fillStyle = col; c.fillRect(48 + i * 52, 1870, 44, 36); wob(c, 48 + i * 52, 1870, 92 + i * 52, 1870, 3); wob(c, 92 + i * 52, 1870, 92 + i * 52, 1906, 3); wob(c, 92 + i * 52, 1906, 48 + i * 52, 1906, 3); wob(c, 48 + i * 52, 1906, 48 + i * 52, 1870, 3); });
  c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillStyle = INK; c.font = `700 52px ${UI}`; c.fillText(title, 72, 330);
  c.textAlign = 'right'; c.font = `400 26px ${UI}`; c.fillStyle = PENCIL; c.fillText(sub, W - 72, 330); c.textAlign = 'left';
}
function footer(c, link) {
  c.fillStyle = INK; c.font = `700 34px ${UI}`; c.fillText('남이 쓰는 내 일기', 72, 1630);
  c.fillStyle = PENCIL; c.font = `400 26px ${UI}`; c.fillText(shortUrl(), 72, 1672);
  try {
    const q = qrcode(0, 'M'); q.addData(link); q.make();
    const n = q.getModuleCount(), px = Math.floor(120 / n), off = W - 72 - px * n;
    box(c, off - 12, 1562, px * n + 24, px * n + 24, '#fff', 6); c.fillStyle = INK;
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) c.fillRect(off + k * px, 1574 + r * px, px, px);
  } catch { /* QR이 안 돼도 카드는 나간다 */ }
}

async function dayCard(c, api, [bookId, ownerId, dowS, month]) {
  const dow = +dowS, [book, data] = await Promise.all([api.getBook(bookId), api.getPage(bookId, ownerId, month)]);
  const owner = book.members.find((m) => m.id === ownerId)?.name || '';
  base(c, `${monthNum(month + '-01')}월의 ${DOW[dow]}요일들`, `${book.name} · ${owner}`, `${monthNum(month + '-01')}월의_${DOW[dow]}요일들`);
  const ds = datesOf(month, dow);
  for (let i = 0; i < 5; i++) {
    const y = 360 + i * 240;
    wob(c, 72, y + 240, W - 72, y + 240, 4);
    const d = ds[i]; if (!d) continue;
    c.fillStyle = INK; c.font = `700 28px ${UI}`; c.textAlign = 'left'; c.fillText(`${monthNum(d)}.${dayNum(d)} ${DOW[dow]}`, 72, y + 46);
    const s = data.slips.find((x) => x.date === d), pen = data.pencils.find((x) => x.date === d);
    if (s) {
      const im = s.hasPhoto ? await img(s.thumb) : null, tw = im ? 700 : 900;
      if (im) polaroid(c, im, W - 72 - 160, y + 28, 160, 200, (i % 5) - 2);
      if (s.locked) {
        c.fillStyle = '#D9D9D9'; for (let k = 0; k < 2; k++) c.fillRect(72, y + 80 + k * 40, tw * (k ? .6 : .9), 18);
        sticker(c, 480, y + 120);
      } else {
        c.fillStyle = INK; c.font = `400 40px ${HAND}`; wrap(c, s.text, tw, 2).forEach((t, k) => c.fillText(t, 72, y + 92 + k * 46));
        c.fillStyle = PENCIL; c.font = `400 24px ${UI}`; c.fillText(`— ${s.authorName}`, 72, y + 200); if (s.imagined) imag(c, 72 + c.measureText(`— ${s.authorName}`).width + 16, y + 176);
        if (s.ps) { c.fillStyle = PENCIL; c.font = `400 38px ${HAND}`; c.fillText(`P.S. ${s.ps}`, 260, y + 204); }
      }
    } else if (pen) { c.fillStyle = PENCIL; c.font = `400 40px ${HAND}`; c.fillText(pen.text, 72, y + 110); }
  }
  footer(c, appBase());
  return `${book.name}-${monthNum(month + '-01')}월-${DOWL[dow]}`;
}
async function slipCard(c, api, [id]) {
  const s = await api.slip(id), book = await api.getBook(s.bookId), owner = book.members.find((m) => m.id === s.ownerId)?.name || '';
  base(c, `${owner}의 ${dateLabel(s.date)}`, book.name, `일기_${s.date}`);
  const im = s.hasPhoto ? await img(s.photo || s.thumb) : null, pw = 700, ph = 875;
  polaroid(c, im, (W - pw) / 2, 400, pw, ph, -1.2);
  if (s.locked) sticker(c, W / 2, 400 + ph / 2, 1.6);
  c.textAlign = 'left';
  if (s.locked) { c.fillStyle = '#D9D9D9'; c.fillRect(190, 1360, 700, 20); c.fillRect(190, 1405, 460, 20); }
  else {
    c.fillStyle = INK; c.font = `400 44px ${HAND}`; wrap(c, s.text, 700, 3).forEach((t, k) => c.fillText(t, 190, 1370 + k * 54));
    c.fillStyle = PENCIL; c.font = `400 26px ${UI}`; c.fillText(`— ${s.authorName}`, 190, 1520); if (s.imagined) imag(c, 190 + c.measureText(`— ${s.authorName}`).width + 16, 1494);
    if (s.ps) { c.fillStyle = PENCIL; c.font = `400 44px ${HAND}`; c.fillText(`P.S. ${s.ps}`, 380, 1524); }
  }
  footer(c, appBase());
  return `일기-${s.date}`;
}

export async function mount({ params, go, api }) {
  const kind = params[0], args = kind === 'day' ? params[1].split('.') : [params[1]];
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const view = h('div', { class: 'card-view' }, h('div', { class: 'spin' }));
  let name = '카드', blob = null;
  const save = h('button', { class: 'big', text: '이미지로 저장하기', disabled: true });
  const back = () => (history.length > 1 ? history.back() : go('/'));
  const copy = async () => { try { await navigator.clipboard.writeText(appBase()); toast('주소를 복사했어요'); } catch { showLink(appBase()); } };
  const el = h('div', { style: { display: 'contents' } },
    h('div', { class: 'bar' }, h('button', { class: 'bar__side', text: '닫기', onclick: back }), h('div', { class: 'bar__title', text: '9:16 카드' }), h('div', { class: 'bar__side' })),
    view, h('div', { class: 'foot' }, save, h('button', { class: 'link', text: '주소 복사 (스토리 링크 스티커용)', onclick: copy })));
  (async () => {
    try {
      await Promise.all(['700 52px Galmuri11', '400 26px Galmuri11', '700 54px Gaegu', '400 40px Gaegu'].map((f) => document.fonts.load(f, '가나다P.S.').catch(() => {})));
      name = await (kind === 'day' ? dayCard : slipCard)(cv.getContext('2d'), api, args);
      blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
      view.replaceChildren(cv); save.disabled = false;
    } catch (e) { view.replaceChildren(h('div', { class: 'err' }, h('p', { text: '카드를 만들지 못했어요.' }))); console.error(e); }
  })();
  save.onclick = async () => {
    if (!blob) return;
    const file = new File([blob], `${name}.png`, { type: 'image/png' });
    try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
    const a = h('a', { href: URL.createObjectURL(blob), download: `${name}.png` }); document.body.append(a); a.click(); a.remove(); toast('이미지를 받았어요');
  };
  return { el };
}
