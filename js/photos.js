// 사진: 시연용 가짜 사진(납작한 그림), 올리기 전 줄이기, 작은 그림·흐린 그림 만들기.
const SCENES = [
  ['#BFD6E3', '#8FB08C', '#F2C14E'], ['#F2D6B8', '#B5654A', '#FFF4DC'], ['#CFC7E0', '#6E7F9B', '#F7E8A8'],
  ['#E9D3C0', '#7C9A6B', '#D96B4F'], ['#C6DCD0', '#4F6F73', '#F4E3B1'], ['#EAD9B8', '#9C7B5C', '#FFFFFF'],
];
const svgUrl = (s) => 'data:image/svg+xml;utf8,' + encodeURIComponent(s);
// 시연 사진: 그림판으로 그린 그림 8장(assets/img/paint-demo-01~08.png)
// redesign: 진짜 같은 사진 16장(assets/photos/s01~s16, 작은 그림은 _t)을 돌려 쓴다.
const pn = (i) => String(i % 16 + 1).padStart(2, '0');
export function fakePhoto(i) { return `assets/photos/s${pn(i)}.jpg`; }
export function fakeThumb(i) { return `assets/photos/s${pn(i)}_t.jpg`; }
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
