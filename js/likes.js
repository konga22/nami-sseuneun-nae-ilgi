// 좋아요: 내가 하트를 누른 글 모음. 나만 보는 모음이라 이 기기에 사람별로 저장한다.
const key = (uid) => `ilgi.likes.v1:${uid}`;
export function likedIds(uid) { try { return JSON.parse(localStorage.getItem(key(uid)) || '[]'); } catch { return []; } }
export const isLiked = (uid, id) => likedIds(uid).includes(id);
export function toggleLike(uid, id) {
  const ids = likedIds(uid), on = !ids.includes(id);
  const next = on ? [id, ...ids] : ids.filter((x) => x !== id);
  localStorage.setItem(key(uid), JSON.stringify(next.slice(0, 300)));
  return on;
}
export function forget(uid, id) { localStorage.setItem(key(uid), JSON.stringify(likedIds(uid).filter((x) => x !== id))); }
