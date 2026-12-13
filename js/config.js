// 바꾸기 쉬운 값 모음. Supabase 주소와 공개(publishable) 키는 config.local.js(저장소에 안 올림)에서 덮어쓴다. 비밀 키는 어디에도 넣지 않는다.
export const config = {
  supabaseUrl: 'https://hhjdqzytkleifbippjno.supabase.co',
  supabasePublishableKey: 'sb_publishable_ld4dC3EzAvQEzY_TVEnXGw_gkfLjIly',  // 공개 키라 저장소에 둬도 된다
  APP_URL: 'https://nami-sseuneun-nae-ilgi.pages.dev',            // 공개 주소가 정해지면 채운다. 비어 있으면 지금 열린 주소를 쓴다.
  APP_LABEL: '',
  pinMaxTries: 5,         // 틀린 비번 몇 번에 잠시 막나(첫 값)
  pinLockMin: 5,
  pencilHour: 21,         // 저녁 몇 시부터 [연필로 한 줄 남기기]가 뜨나(첫 값)
};
// 이 기기에서만 쓰는 덮어쓰기(저장소에 안 올림). 배포본에는 없어서 localhost일 때만 찾는다(없는 파일을 찾으면 콘솔에 오류가 뜬다)
if (['localhost', '127.0.0.1'].includes(location.hostname)) { try { const m = await import('./config.local.js'); Object.assign(config, m.default || {}); } catch { /* 없으면 기본값 */ } }
