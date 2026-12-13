// 사진: 시연용 가짜 사진(납작한 그림), 올리기 전 줄이기, 작은 그림·흐린 그림 만들기.
const SCENES = [
  ['#BFD6E3', '#8FB08C', '#F2C14E'], ['#F2D6B8', '#B5654A', '#FFF4DC'], ['#CFC7E0', '#6E7F9B', '#F7E8A8'],
  ['#E9D3C0', '#7C9A6B', '#D96B4F'], ['#C6DCD0', '#4F6F73', '#F4E3B1'], ['#EAD9B8', '#9C7B5C', '#FFFFFF'],
];
const svgUrl = (s) => 'data:image/svg+xml;utf8,' + encodeURIComponent(s);
// 시연 사진: 하늘, 언덕, 해(또는 컵) — 실제 사진처럼 4:5
export function fakePhoto(i) {
  const [sky, hill, sun] = SCENES[i % SCENES.length], k = i % 3;
  const body = k === 0 ? `<circle cx="150" cy="120" r="46" fill="${sun}"/><path d="M0 330 Q120 230 240 300 T400 270 V500 H0Z" fill="${hill}"/>`
    : k === 1 ? `<rect x="90" y="190" width="220" height="190" rx="14" fill="${hill}"/><rect x="120" y="230" width="60" height="60" fill="${sun}"/><rect x="220" y="230" width="60" height="60" fill="${sun}"/><rect x="0" y="380" width="400" height="120" fill="#6d5a4a" opacity=".55"/>`
    : `<ellipse cx="200" cy="360" rx="140" ry="36" fill="${hill}"/><path d="M130 220 h140 l-14 120 h-112z" fill="${sun}"/><path d="M270 240 q44 0 44 38 t-48 40" fill="none" stroke="${sun}" stroke-width="12"/>`;
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500"><rect width="400" height="500" fill="${sky}"/>${body}</svg>`);
}
export function fakeBlur(i) {
  const [sky, hill, sun] = SCENES[i % SCENES.length];
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="50" viewBox="0 0 40 50" preserveAspectRatio="none"><rect width="40" height="50" fill="${sky}"/><circle cx="14" cy="14" r="9" fill="${sun}"/><rect y="30" width="40" height="20" fill="${hill}"/></svg>`);
}

const load = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
function draw(im, maxSide, q) {
  const r = Math.min(1, maxSide / Math.max(im.naturalWidth, im.naturalHeight));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * r)); c.height = Math.max(1, Math.round(im.naturalHeight * r));
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', q);
}
// 파일 → { photo(긴 변 1080, 품질 0.8), thumb(긴 변 240), blur(긴 변 16, 서버에 올리는 흐린 그림) }
export async function prepare(file, side = 1080) {
  const url = URL.createObjectURL(file);
  try {
    const im = await load(url);
    return { photo: draw(im, side, 0.8), thumb: draw(im, 240, 0.7), blur: draw(im, 16, 0.5) };
  } finally { URL.revokeObjectURL(url); }
}
