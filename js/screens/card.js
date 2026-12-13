// 9:16 공유 카드(1080x1920): 요일 한 면 또는 칸 하나. canvas로 직접 그린다. 비밀 칸은 흐린 그대로, 익명 칸은 이름 없이.
import { h, datesOf, monthNum, dayNum, DOW, DOWL, dateLabel } from '../util.js';
import { toast, shortUrl, appBase, showLink } from '../ui.js';

const W = 1080, H = 1920, PAPER = '#F6F2EA', INK = '#2B2622', PENCIL = '#746B63', ACC = '#E45735';
const img = (src) => new Promise((ok) => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
function wrap(c, text, maxW, maxLines) {
  const lines = []; let cur = '';
  for (const ch of [...text]) {
    if (c.measureText(cur + ch).width > maxW && cur) { lines.push(cur); cur = ch; if (lines.length === maxLines) return lines; } else cur += ch;
  }
  if (lines.length < maxLines && cur) lines.push(cur);
  return lines;
}
function cover(c, im, x, y, w, hh) {  // 사진을 칸에 꽉 채워(자르며) 그린다
  const r = Math.max(w / im.width, hh / im.height), sw = w / r, sh = hh / r;
  c.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, hh);
}
function polaroid(c, im, x, y, w, hh, tilt) {
  c.save(); c.translate(x + w / 2, y + hh / 2); c.rotate(tilt * Math.PI / 180);
  c.fillStyle = '#fff'; c.shadowColor = 'rgba(43,38,34,.28)'; c.shadowBlur = 10; c.shadowOffsetY = 3; c.fillRect(-w / 2, -hh / 2, w, hh); c.shadowColor = 'transparent';
  const m = Math.round(w * .05), ih = hh - 2 * m - m * 2.2;
  if (im) { c.imageSmoothingQuality = 'high'; cover(c, im, -w / 2 + m, -hh / 2 + m, w - 2 * m, ih); }
  else { c.fillStyle = '#ECE5D8'; c.fillRect(-w / 2 + m, -hh / 2 + m, w - 2 * m, ih); }
  c.restore();
}
function sticker(c, cx, cy, s = 1) {
  c.save(); c.translate(cx, cy); c.rotate(-8 * Math.PI / 180); c.scale(s, s);
  c.fillStyle = '#fff'; c.shadowColor = 'rgba(43,38,34,.3)'; c.shadowBlur = 6; c.shadowOffsetY = 3; c.fillRect(-96, -44, 192, 88); c.shadowColor = 'transparent';
  c.fillStyle = ACC; c.font = '700 60px "Nanum Pen Script", cursive'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('비밀!', 0, 4); c.restore();
}
function base(c, title, sub) {
  c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(43,38,34,.07)'; c.lineWidth = 2; c.beginPath();
  for (let x = 0; x <= W; x += 36) { c.moveTo(x, 0); c.lineTo(x, H); }
  for (let y = 0; y <= H; y += 36) { c.moveTo(0, y); c.lineTo(W, y); }
  c.stroke();
  c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillStyle = INK; c.font = '700 48px "Gowun Batang", serif'; c.fillText(title, 72, 330);
  c.textAlign = 'right'; c.font = '500 26px Pretendard, sans-serif'; c.fillStyle = PENCIL; c.fillText(sub, W - 72, 330); c.textAlign = 'left';
}
function footer(c, link) {
  c.fillStyle = INK; c.font = '700 34px "Gowun Batang", serif'; c.fillText('남이 쓰는 내 일기', 72, 1630);
  c.fillStyle = PENCIL; c.font = '500 26px Pretendard, sans-serif'; c.fillText(shortUrl(), 72, 1672);
  try {
    const q = qrcode(0, 'M'); q.addData(link); q.make();
    const n = q.getModuleCount(), px = Math.floor(120 / n), off = W - 72 - px * n;
    c.fillStyle = '#fff'; c.fillRect(off - 8, 1566, px * n + 16, px * n + 16); c.fillStyle = INK;
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) c.fillRect(off + k * px, 1574 + r * px, px, px);
  } catch { /* QR이 안 돼도 카드는 나간다 */ }
}

async function dayCard(c, api, [bookId, ownerId, dowS, month]) {
  const dow = +dowS, [book, data] = await Promise.all([api.getBook(bookId), api.getPage(bookId, ownerId, month)]);
  const owner = book.members.find((m) => m.id === ownerId)?.name || '';
  base(c, `${monthNum(month + '-01')}월의 ${DOW[dow]}요일들`, `${book.name} · ${owner}`);
  const ds = datesOf(month, dow);
  for (let i = 0; i < 5; i++) {
    const y = 360 + i * 240;
    c.strokeStyle = 'rgba(43,38,34,.2)'; c.lineWidth = 2; c.beginPath(); c.moveTo(72, y + 240); c.lineTo(W - 72, y + 240); c.stroke();
    const d = ds[i]; if (!d) continue;
    c.fillStyle = PENCIL; c.font = '600 26px Pretendard, sans-serif'; c.textAlign = 'left'; c.fillText(`${monthNum(d)}.${dayNum(d)} ${DOW[dow]}`, 72, y + 46);
    const s = data.slips.find((x) => x.date === d), pen = data.pencils.find((x) => x.date === d);
    if (s) {
      const im = s.hasPhoto ? await img(s.thumb) : null, tw = im ? 700 : 900;
      if (im) polaroid(c, im, W - 72 - 160, y + 28, 160, 200, (i % 5) - 2);
      if (s.locked) {
        c.fillStyle = 'rgba(43,38,34,.4)'; for (let k = 0; k < 2; k++) c.fillRect(72, y + 80 + k * 40, tw * (k ? .6 : .9), 16);
        sticker(c, 480, y + 120);
      } else {
        c.fillStyle = INK; c.font = '400 36px "Gowun Batang", serif'; wrap(c, s.text, tw, 2).forEach((t, k) => c.fillText(t, 72, y + 92 + k * 46));
        c.fillStyle = PENCIL; c.font = '500 24px Pretendard, sans-serif'; c.fillText(`— ${s.authorName}`, 72, y + 200);
        if (s.ps) { c.fillStyle = INK; c.font = '400 40px "Nanum Pen Script", cursive'; c.fillText(`P.S. ${s.ps}`, 222, y + 204); }
      }
    } else if (pen) { c.fillStyle = PENCIL; c.font = '400 40px "Nanum Pen Script", cursive'; c.fillText(pen.text, 72, y + 110); }
  }
  footer(c, appBase());
  return `${book.name}-${monthNum(month + '-01')}월-${DOWL[dow]}`;
}
async function slipCard(c, api, [id]) {
  const s = await api.slip(id), book = await api.getBook(s.bookId), owner = book.members.find((m) => m.id === s.ownerId)?.name || '';
  base(c, `${owner}의 ${dateLabel(s.date)}`, book.name);
  const im = s.hasPhoto ? await img(s.photo || s.thumb) : null, pw = 700, ph = 875;
  polaroid(c, im, (W - pw) / 2, 400, pw, ph, -1.2);
  if (s.locked) sticker(c, W / 2, 400 + ph / 2, 1.6);
  c.textAlign = 'left';
  if (s.locked) { c.fillStyle = 'rgba(43,38,34,.4)'; c.fillRect(190, 1360, 700, 18); c.fillRect(190, 1405, 460, 18); }
  else {
    c.fillStyle = INK; c.font = '400 40px "Gowun Batang", serif'; wrap(c, s.text, 700, 3).forEach((t, k) => c.fillText(t, 190, 1370 + k * 54));
    c.fillStyle = PENCIL; c.font = '500 26px Pretendard, sans-serif'; c.fillText(`— ${s.authorName}`, 190, 1540);
    if (s.ps) { c.fillStyle = INK; c.font = '400 48px "Nanum Pen Script", cursive'; c.fillText(`P.S. ${s.ps}`, 340, 1544); }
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
      await Promise.all(['700 48px "Gowun Batang"', '400 40px "Gowun Batang"', '700 60px "Nanum Pen Script"', '400 40px "Nanum Pen Script"', '500 26px Pretendard'].map((f) => document.fonts.load(f, '가나다P.S.').catch(() => {})));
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
