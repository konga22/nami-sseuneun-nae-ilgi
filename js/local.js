// 이 기기 안에만 저장하는 쪽(시연 모드 ?demo=1, 서버가 없을 때). 서버 쪽(remote.js)과 같은 이름·모양의 함수를 낸다.
// 보이는 규칙(비밀 글 가리기, 익명 이름 가리기)은 서버가 하는 일과 같은 모양으로 여기서도 한 곳(view)에서 한다.
import { today, rid, parse, ym, datesOf, writable } from './util.js';
import { seedData } from './seed.js';
import { prepare } from './photos.js';
import { config } from './config.js';

const hash = (name, pin) => { let a = 0xdeadbeef, b = 0x41c6ce57; const s = `${name}:${pin}`; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
const err = (code, msg) => Object.assign(new Error(msg || code), { code });

export function createLocal({ demo }) {
  const KD = demo ? 'ilgi:v1:demo' : 'ilgi:v1:data', KS = demo ? 'ilgi:v1:demo:session' : 'ilgi:v1:session';
  const load = () => { try { return JSON.parse(localStorage.getItem(KD)); } catch { return null; } };
  let db = load();
  if (!db) { db = demo ? seedData(hash) : { users: [], books: [], slips: [], pencils: [], reveals: [], fails: {} }; save(); }
  function save() { try { localStorage.setItem(KD, JSON.stringify(db)); } catch { throw err('full', '이 기기의 저장 공간이 가득 찼어요. 사진을 줄여 주세요.'); } }
  const sync = () => { db = load() || db; };
  const sid = () => localStorage.getItem(KS);
  const me = () => { sync(); return db.users.find((u) => u.id === sid()) || null; };
  const need = () => { const u = me(); if (!u) throw err('auth', '다시 들어와 주세요.'); return u; };
  const name = (id) => db.users.find((u) => u.id === id)?.name || '알 수 없음';
  const book = (id) => { const b = db.books.find((x) => x.id === id); if (!b) throw err('nobook', '다이어리를 찾을 수 없어요.'); return b; };
  const member = (b, uid) => b.members.includes(uid);

  // 한 글을 보는 사람(v) 기준 모양으로 바꾼다. 가린 글은 원문·원본 사진을 아예 내보내지 않는다.
  function view(s, v) {
    const locked = s.secret && v !== s.authorId && v !== s.secretTo;
    const known = !s.anon || v === s.authorId || db.reveals.some((r) => r.slipId === s.id && r.userId === v);
    return {
      id: s.id, bookId: s.bookId, ownerId: s.ownerId, date: s.date, status: s.status, anon: s.anon, secret: s.secret,
      authorId: known ? s.authorId : null, authorName: known ? name(s.authorId) : '익명', mine: v === s.authorId,
      locked, fakeLen: locked ? s.text.length : 0, text: locked ? '' : s.text, ps: locked ? '' : s.ps,
      photo: locked ? '' : s.photo, thumb: locked ? s.blur : s.thumb, hasPhoto: !!(s.thumb || s.blur),
      secretToName: !locked && s.secret ? name(s.secretTo) : '', imagined: !!s.imagined, createdAt: s.createdAt,
    };
  }
  const bookView = (b, u) => ({
    id: b.id, name: b.name, anon: b.anon, code: b.code, createdBy: b.createdBy,
    members: b.members.map((id) => ({ id, name: name(id) })),
    anonDay: b.anonDays.some((d) => d.date === today()),
    anonDayLast: b.anonDays.at(-1)?.date || null,
    pending: u ? db.slips.filter((s) => s.bookId === b.id && s.ownerId === u.id && s.status === 'pending').length : 0,
  });

  return {
    kind: 'local', demo,
    async ping() { return true; },
    async session() { return me(); },
    async nameFree(n) { sync(); return !db.users.some((u) => u.name === n.trim()); },
    async signup(n, pin) {
      sync(); n = n.trim();
      if (!n || n.length > 8) throw err('name', '이름은 1~8자예요.');
      if (!/^\d{4}$/.test(pin)) throw err('pin', '숫자 4자리를 눌러 주세요.');
      if (db.users.some((u) => u.name === n)) throw err('taken', '이미 있는 이름이에요.');
      const u = { id: rid(), name: n, h: hash(n, pin) }; db.users.push(u); save(); localStorage.setItem(KS, u.id); return { id: u.id, name: u.name };
    },
    async login(n, pin) {
      sync(); n = n.trim(); const u = db.users.find((x) => x.name === n), f = (db.fails[n] ||= { n: 0, until: 0 });
      if (f.until > Date.now()) throw err('locked', `잠시 막혔어요. ${Math.ceil((f.until - Date.now()) / 60000)}분 뒤에 다시 해 주세요.`);
      if (!u || u.h !== hash(n, pin)) {
        f.n++; if (f.n >= config.pinMaxTries) { f.until = Date.now() + config.pinLockMin * 60000; f.n = 0; }
        save(); throw err('bad', '이름이나 숫자가 달라요.');
      }
      f.n = 0; save(); localStorage.setItem(KS, u.id); return { id: u.id, name: u.name };
    },
    async logout() { localStorage.removeItem(KS); },

    async listBooks() {
      const u = need(); const now = ym(today());
      return db.books.filter((b) => member(b, u.id)).map((b) => ({
        ...bookView(b, u), cells: db.slips.filter((s) => s.bookId === b.id && s.ownerId === u.id && s.status === 'pasted' && ym(s.date) === now).length
          + db.pencils.filter((p) => p.bookId === b.id && p.ownerId === u.id && ym(p.date) === now).length,
      }));
    },
    async createBook(n, anon) {
      const u = need(); n = n.trim(); if (!n || n.length > 12) throw err('name', '이름은 1~12자예요.');
      const b = { id: rid(), name: n, anon: !!anon, code: rid().slice(0, 8).toUpperCase(), createdBy: u.id, members: [u.id], anonDays: [], createdAt: Date.now() };
      db.books.push(b); save(); return bookView(b, u);
    },
    // 링크로 온 사람(아직 무리가 아님)에게 보여 줄 것: 무리 이름·사람들, 그 요일 면의 지난주 칸 최대 2개(비밀 글 제외, 익명이면 이름 가림)
    async peek(code, ownerId, date) {
      sync(); const b = db.books.find((x) => x.code === code); if (!b) throw err('nolink', '닫힌 링크예요.');
      let teaser = [];
      if (ownerId && date && b.members.includes(ownerId)) {
        const dow = (parse(date).getDay() + 6) % 7, before = datesOf(ym(date), dow).filter((d) => d < date).slice(-2);
        teaser = before.map((d) => { const s = db.slips.find((x) => x.bookId === b.id && x.ownerId === ownerId && x.date === d && x.status === 'pasted' && !x.secret); return s ? { date: d, text: s.text, thumb: s.thumb, ps: s.ps, authorName: s.anon ? '익명' : name(s.authorId) } : { date: d, text: '', thumb: '', ps: '', authorName: '' }; });
      }
      return { ...bookView(b, null), pending: 0, ownerName: ownerId ? name(ownerId) : '', teaser };
    },
    async join(code) {
      const u = need(); const b = db.books.find((x) => x.code === code); if (!b) throw err('nolink', '닫힌 링크예요.');
      if (!member(b, u.id)) { b.members.push(u.id); save(); } return bookView(b, u);
    },
    async getBook(id) { const u = need(); const b = book(id); if (!member(b, u.id)) throw err('notmember', '이 다이어리의 사람이 아니에요.'); return bookView(b, u); },

    async getPage(bookId, ownerId, month) {
      const u = need(); const b = book(bookId); if (!member(b, u.id)) throw err('notmember', '이 다이어리의 사람이 아니에요.');
      return {
        slips: db.slips.filter((s) => s.bookId === bookId && s.ownerId === ownerId && s.status === 'pasted' && ym(s.date) === month).sort((a, c) => a.createdAt - c.createdAt).map((s) => view(s, u.id)),
        pencils: db.pencils.filter((p) => p.bookId === bookId && p.ownerId === ownerId && ym(p.date) === month),
      };
    },
    async slip(id) { const u = need(); const s = db.slips.find((x) => x.id === id); if (!s || !member(book(s.bookId), u.id)) throw err('nofound', '사라진 글이에요.'); return view(s, u.id); },
    async submitSlip(p) {
      const u = need(); const b = book(p.bookId); if (!member(b, u.id)) throw err('notmember', '이 다이어리의 사람이 아니에요.');
      if (!b.members.includes(p.ownerId)) throw err('owner', '받는 사람을 찾을 수 없어요.');
      if (p.ownerId === u.id) throw err('self', '내 일기는 남이 써 줘요.');
      const text = (p.text || '').trim().slice(0, 80);
      if (!p.photo && text.length < 10) throw err('short', '사진이 없으면 10자 이상 써 주세요.');
      if (p.date > today()) throw err('future', '아직 오지 않은 날이에요.');
      if (!writable(p.date)) throw err('closed', '지난주 칸은 닫혔어요. 이번 주 칸에 써 주세요.');
      const anon = b.anon || b.anonDays.some((d) => d.date === today());
      const s = { id: rid(), bookId: p.bookId, ownerId: p.ownerId, authorId: u.id, date: p.date, text, photo: p.photo || '', thumb: p.thumb || '', blur: p.blur || '', secret: !!p.secret, secretTo: p.secret ? p.secretTo : null, anon, imagined: !!p.imagined, status: 'pending', ps: '', createdAt: Date.now() };
      db.slips.push(s); save(); return view(s, u.id);
    },
    async pending(bookId) { const u = need(); return db.slips.filter((s) => s.bookId === bookId && s.ownerId === u.id && s.status === 'pending').sort((a, c) => a.createdAt - c.createdAt).map((s) => view(s, u.id)); },
    async paste(id, ps) {
      const u = need(); const s = db.slips.find((x) => x.id === id && x.ownerId === u.id && x.status === 'pending'); if (!s) throw err('nofound', '이미 처리된 책갈피예요.');
      s.status = 'pasted'; s.ps = (ps || '').trim().slice(0, 30); save(); return view(s, u.id);
    },
    async fold(id) { const u = need(); const s = db.slips.find((x) => x.id === id && x.ownerId === u.id && x.status === 'pending'); if (!s) throw err('nofound', '이미 처리된 책갈피예요.'); s.status = 'folded'; save(); },
    async pencil(bookId, date, text) {
      const u = need(); text = (text || '').trim().slice(0, 40); if (!text) throw err('empty', '한 줄을 적어 주세요.');
      if (!writable(date)) throw err('closed', '지난주 칸은 닫혔어요.');
      db.pencils = db.pencils.filter((p) => !(p.bookId === bookId && p.ownerId === u.id && p.date === date));
      db.pencils.push({ id: rid(), bookId, ownerId: u.id, date, text }); save();
    },
    async anonDay(bookId) {
      const u = need(); const b = book(bookId); const t = today();
      if (b.anonDays.some((d) => d.date === t)) return bookView(b, u);
      const last = b.anonDays.at(-1); if (last && (parse(t) - parse(last.date)) / 864e5 < 7) throw err('week', '익명 데이는 일주일에 한 번이에요.');
      b.anonDays.push({ date: t, by: u.id }); save(); return bookView(b, u);
    },
    async newCode(bookId) { const u = need(); const b = book(bookId); b.code = rid().slice(0, 8).toUpperCase(); save(); return bookView(b, u); },
    async reveal(id) { const u = need(); const s = db.slips.find((x) => x.id === id); if (!s) throw err('nofound', '사라진 글이에요.'); if (!db.reveals.some((r) => r.slipId === id && r.userId === u.id)) { db.reveals.push({ slipId: id, userId: u.id }); save(); } return { name: name(s.authorId) }; },
    async pageVersion(bookId, ownerId, month) { const p = await this.getPage(bookId, ownerId, month); return JSON.stringify([p.slips.map((s) => [s.id, s.ps, s.locked, s.authorId]), p.pencils]); },
    async adStart() {},
    // 오늘의 짝: 평소엔 자기를 뺀 멤버를 (날짜 번호 + 내 자리)로 돌리고, 익명 다이어리·익명 데이엔 다이어리 코드·날짜·내 id를 섞은 해시로 돌린다(순번으로 작성자를 못 맞히게). 자기 짝만 돌려준다.
    async todayPair(bookId) {
      const u = need(); const b = book(bookId); if (!member(b, u.id)) throw err('notmember', '이 다이어리의 사람이 아니에요.');
      const t = today(), others = b.members.filter((id) => id !== u.id); let pick = null;
      if (others.length) {
        if (b.anon || b.anonDays.some((d) => d.date === t)) { let x = 7; for (const c of `${b.code}${t}${u.id}`) x = (Math.imul(x, 31) + c.charCodeAt(0)) | 0; pick = others[Math.abs(x) % others.length]; }
        else pick = others[(Math.floor(parse(t) / 864e5) + b.members.indexOf(u.id)) % others.length];
      }
      const todays = db.slips.filter((s) => s.bookId === bookId && s.date === t && s.status !== 'folded');
      return {
        pair: pick ? { id: pick, name: name(pick) } : null,
        done: !!pick && todays.some((s) => s.ownerId === pick && s.authorId === u.id),
        members: others.map((id) => ({ id, name: name(id), has: todays.some((s) => s.ownerId === id), mine: todays.some((s) => s.ownerId === id && s.authorId === u.id) })),
      };
    },
    prepare: (f) => prepare(f, 720),
  };
}
