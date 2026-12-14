// 작은 도구들: 요소 만들기, 날짜 계산.
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k.startsWith('aria-') && typeof v === 'boolean') { el.setAttribute(k, String(v)); continue; }   // aria-*는 true/false 글자로
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v;   // 고정 아이콘 SVG만(사용자 글은 text로)
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
}
export const put = (el, ...kids) => { el.append(...kids.flat().filter((k) => k != null && k !== false)); return el; };
export const $ = (s, r = document) => r.querySelector(s);

export const DOW = ['월', '화', '수', '목', '금', '토', '일'];     // 0=월 … 6=일
export const DOWL = ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일'];
const p2 = (n) => String(n).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const today = () => ymd(new Date());
export const ym = (s) => s.slice(0, 7);
export const dowOf = (s) => (parse(s).getDay() + 6) % 7;        // 월=0
export const monthNum = (s) => +s.slice(5, 7);
export const dayNum = (s) => +s.slice(8, 10);
export function addMonths(ymStr, n) { const [y, m] = ymStr.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}`; }
// 그 달에서 요일 dow(월=0)에 해당하는 날짜들(최대 5개). 칸 = 1~5주차.
export function datesOf(ymStr, dow) {
  const [y, m] = ymStr.split('-').map(Number); const out = [];
  for (let d = new Date(y, m - 1, 1); d.getMonth() === m - 1; d.setDate(d.getDate() + 1)) if ((d.getDay() + 6) % 7 === dow) out.push(ymd(d));
  return out;
}
export const dateLabel = (s) => `${monthNum(s)}월 ${dayNum(s)}일 ${DOWL[dowOf(s)]}`;
export const rid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// 받침 있으면 '이', 없으면 '가' (이름 뒤에 붙이는 말)
export const iga = (n) => { const t = (n || '').trim().slice(-1), c = t.charCodeAt(0); return (c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28) || '013678LMNRlmnr'.includes(t) ? '이' : '가'; };   // 숫자는 읽는 소리 기준(영·일·삼·육·칠·팔은 받침 있음)
// 이번 주(월~일) 월요일. 써 줄 수 있는 칸은 이번 주 월요일부터 오늘까지다(지난주 칸은 닫힘).
export const weekStart = (s = today()) => { const d = parse(s); d.setDate(d.getDate() - dowOf(s)); return ymd(d); };
export const writable = (date, now = today()) => date <= now && date >= weekStart(now);
