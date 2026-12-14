// 서버(Supabase) 쪽. 라이브러리 없이 fetch로 함수(RPC)만 부른다. 공개(publishable) 키만 쓰고 비밀 키는 쓰지 않는다.
// 표는 직접 읽고 쓸 수 없고(행 보안으로 막힘), supabase/migrations/20261213210000_ilgi_init.sql 의 ilgi_* 함수만 부른다.
// local.js 와 같은 이름·모양의 함수를 낸다.
import { prepare } from './photos.js';

const TK = 'ilgi:v1:token';
const err = (code, msg) => Object.assign(new Error(msg || code), { code });

export function createRemote(config) {
  const base = config.supabaseUrl.replace(/\/$/, '') + '/rest/v1/rpc/', key = config.supabasePublishableKey;
  let meCache = null, meAt = 0;
  const tok = () => localStorage.getItem(TK);

  async function rpc(name, args = {}, { auth = true } = {}) {
    const body = auth ? { p_token: tok(), ...args } : args;
    let r;
    try {
      r = await fetch(base + name, { method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined });
    } catch { throw err('net', '인터넷 연결을 확인해 주세요.'); }
    const text = await r.text();
    if (!r.ok) {
      let m = ''; try { m = JSON.parse(text).message || ''; } catch { /* 본문이 JSON이 아님 */ }
      const i = m.indexOf('|');
      if (i > 0) { const code = m.slice(0, i); if (code === 'auth') { localStorage.removeItem(TK); meCache = null; } throw err(code, m.slice(i + 1)); }
      if (r.status === 400) throw err('nofound', '찾을 수 없는 주소예요.');   // 엉뚱한 id(uuid 아님) 등 잘못된 요청
      throw err('server', '서버가 잠깐 말을 안 들어요. 다시 해 주세요.');
    }
    return text ? JSON.parse(text) : null;
  }

  return {
    kind: 'remote', demo: false,
    async ping() { try { return (await rpc('ilgi_ping', {}, { auth: false })) === true; } catch { return false; } },
    async session() {
      if (!tok()) return null;
      if (meCache && Date.now() - meAt < 30000) return meCache;
      try { meCache = await rpc('ilgi_me'); } catch (e) { if (e.code === 'net') { if (meCache) return meCache; throw e; } meCache = null; }
      meAt = Date.now(); if (!meCache) localStorage.removeItem(TK); return meCache;
    },
    nameFree: (n) => rpc('ilgi_name_free', { p_name: n }, { auth: false }),
    async signup(n, pin) { const r = await rpc('ilgi_signup', { p_name: n, p_pin: pin }, { auth: false }); localStorage.setItem(TK, r.token); meCache = { id: r.id, name: r.name }; meAt = Date.now(); return meCache; },
    async login(n, pin) {
      const r = await rpc('ilgi_login', { p_name: n, p_pin: pin }, { auth: false });
      if (r.err === 'locked') throw err('locked', `잠시 막혔어요. ${r.minutes || 5}분 뒤에 다시 해 주세요.`);
      if (r.err) throw err('bad', '이름이나 숫자가 달라요.');
      localStorage.setItem(TK, r.token); meCache = { id: r.id, name: r.name, sample: !!r.sample }; meAt = Date.now(); return meCache;
    },
    async logout() { try { await rpc('ilgi_logout'); } catch { /* 이미 끊김 */ } localStorage.removeItem(TK); meCache = null; },

    listBooks: () => rpc('ilgi_list_books'),
    createBook: (n, anon) => rpc('ilgi_create_book', { p_name: n, p_anon: !!anon }),
    peek: (code, ownerId, date) => rpc('ilgi_peek', { p_code: code, p_owner: ownerId || null, p_date: date || null }, { auth: false }),
    join: (code) => rpc('ilgi_join', { p_code: code }),
    getBook: (id) => rpc('ilgi_get_book', { p_book: id }),
    getPage: (b, o, m) => rpc('ilgi_get_page', { p_book: b, p_owner: o, p_month: m }),
    pageVersion: (b, o, m) => rpc('ilgi_page_version', { p_book: b, p_owner: o, p_month: m }),
    slip: (id) => rpc('ilgi_get_slip', { p_slip: id }),
    submitSlip: (p) => rpc('ilgi_submit', { p_book: p.bookId, p_owner: p.ownerId, p_day: p.date, p_text: p.text || '', p_photo: p.photo || '', p_thumb: p.thumb || '', p_blur: p.blur || '', p_secret: !!p.secret, p_secret_to: p.secret ? p.secretTo : null, ...(p.imagined ? { p_imagined: true } : {}) }),   // 상상 일기일 때만 보낸다(서버에 새 칸 마이그레이션이 적용되기 전에도 옛 글쓰기는 되게)
    todayPair: async (b) => { try { return await rpc('ilgi_today_pair', { p_book: b }); } catch (e) { if (e.code === 'auth' || e.code === 'net') throw e; return null; } },   // 서버에 아직 함수가 없으면 null → 화면은 오늘의 짝 없이 옛 모양
    pending: (b) => rpc('ilgi_pending', { p_book: b }),
    paste: (id, ps) => rpc('ilgi_paste', { p_slip: id, p_ps: ps || '' }),
    fold: (id) => rpc('ilgi_fold', { p_slip: id }),
    pencil: (b, date, text) => rpc('ilgi_pencil', { p_book: b, p_day: date, p_text: text }),
    anonDay: (b) => rpc('ilgi_anon_day', { p_book: b }),
    newCode: (b) => rpc('ilgi_new_code', { p_book: b }),
    adStart: (id) => rpc('ilgi_reveal', { p_slip: id, p_start: true }),
    reveal: (id) => rpc('ilgi_reveal', { p_slip: id, p_start: false }),
    prepare: (f) => prepare(f, 900),
  };
}
