// 저장 쪽을 고른다: 서버(remote.js)가 열려 있으면 서버, 아니면 이 기기 안(local.js).
// ?demo=1 → 가짜 데이터가 들어 있는 시연 모드(서버 없이). ?local=1 → 서버를 끄고 이 기기에만 저장.
import { config } from './config.js';
import { createLocal } from './local.js';

const q = new URLSearchParams(location.search);
export const flags = { demo: q.get('demo') === '1', local: q.get('local') === '1' };
export let api = null;
export let offline = false;      // 서버를 쓰려 했는데 못 찾아 이 기기 저장으로 내려온 경우

export async function initApi() {
  if (q.get('reset') === '1') { for (const k of Object.keys(localStorage)) if (k.startsWith('ilgi:v1:demo')) localStorage.removeItem(k); q.delete('reset'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); }
  const wantRemote = !!(config.supabaseUrl && config.supabasePublishableKey) && !flags.demo && !flags.local;
  if (wantRemote) {
    try {
      const { createRemote } = await import('./remote.js');
      const r = createRemote(config);
      if (await r.ping()) { api = r; return api; }
    } catch (e) { console.warn('서버 연결 실패', e); }
    offline = true;
  }
  api = createLocal({ demo: flags.demo });
  return api;
}
