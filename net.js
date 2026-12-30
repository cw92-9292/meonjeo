'use strict';
/* 0.99.41 Apple 로그인: netcfg.js 의 apple 이 참일 때만 단추가 보임. 아이폰 앱은 다른 로그인이 있으면 Apple 로그인도 있어야 함 */
/* 0.99.39 앱(Capacitor)에서는 구글 화면을 바깥 브라우저로 열고 앱 주소(NATIVE.back)로 돌아온 code 를 세션으로 바꿈.
   계정 삭제(erase)는 server/schema.sql 의 delete_me 를 부름: 계정이 지워지면 그 사람의 saves 줄도 함께 지워짐 */
/* 0.99.29 게임 서버(Supabase)와 구글 로그인. Claude 밖에서 돌 때만 씀: 내 웹 주소, 앱.
   netcfg.js 의 NETCFG 가 비어 있으면 꺼져 있고, vendor/supabase.js 도 받지 않음.
   기록은 saves 표에 사람마다 네 줄(main, slot1~3). 표와 권한은 server/schema.sql
   ui.js 가 Claude 저장소를 쓰는 모양(collection.doc.set/delete, onSnapshot)을 그대로 흉내 내어
   새것을 따르는 규칙, 저장 칸, 지우기가 두 곳에서 똑같이 움직임 */
const NET = (() => {
  const cfg = typeof NETCFG !== 'undefined' && NETCFG || {};
  let cli = null, boot = null, ses = null, msg = '';
  const nat = () => typeof NATIVE !== 'undefined' && NATIVE && NATIVE.on ? NATIVE : null;
  const on = () => !!(cfg.url && cfg.key) && !window.claude?.use;
  const lib = () => new Promise((ok, no) => { if (window.supabase?.createClient) return ok(); const s = document.createElement('script'); s.src = 'vendor/supabase.js'; s.onload = () => ok(); s.onerror = () => no(new Error('lib')); document.head.append(s); });
  // 구글에서 돌아올 때 주소에 붙은 code 는 라이브러리가 세션으로 바꿈. 거절하고 돌아오면 까닭만 남기고 주소를 치움
  const tidy = () => { try { const u = new URL(location.href), e = u.searchParams.get('error_description') || u.searchParams.get('error'); if (e) msg = e; let ch = 0; for (const k of ['error', 'error_code', 'error_description', 'code']) if (u.searchParams.has(k)) { u.searchParams.delete(k); ch = 1; } if (ch) history.replaceState(null, '', u.pathname + (u.search || '') + u.hash); } catch {} };
  const start = () => boot ??= (async () => {
    await lib();
    cli = window.supabase.createClient(cfg.url, cfg.key, { auth: { flowType: 'pkce', detectSessionInUrl: !nat(), persistSession: true, autoRefreshToken: true } });
    const { data } = await cli.auth.getSession(); ses = data?.session || null; tidy();
    cli.auth.onAuthStateChange((ev, s) => { ses = s || null; });
    return ses;
  })().catch(e => { boot = null; throw e; });
  // ui.js 의 fail() 이 읽는 code: not_granted 면 그만두고, 그 밖에는 잠시 뒤 다시 함
  const err = (e, status) => { const x = new Error(e?.message || 'net'); x.code = status === 401 || status === 403 || e?.code === '42501' ? 'not_granted' : 'net'; return x; };
  const collection = () => {
    let cb = null, eb = null, stop = 0, seen = null, timer = 0, busy = 0;
    const read = async () => { const { data, error, status } = await cli.from('saves').select('slot,at,dev,z'); if (error) throw err(error, status); return data || []; };
    const tell = async () => { if (stop || !cb || busy) return; busy = 1; try { const rows = await read(), key = rows.map(r => `${r.slot}:${r.at}:${r.dev}`).sort().join(); if (key !== seen) { seen = key; cb({ metadata: { fromCache: false, hasPendingWrites: false }, docs: rows.map(r => ({ id: r.slot, data: () => ({ at: Number(r.at), dev: r.dev, z: r.z }) })) }); } } catch (e) { if (!stop) eb?.(e); } busy = 0; };
    const wake = () => { if (document.visibilityState === 'visible') tell(); };
    return {
      doc: slot => ({
        set: async o => { const { error, status } = await cli.from('saves').upsert({ user_id: ses.user.id, slot, at: o.at, dev: o.dev, z: o.z, updated_at: new Date().toISOString() }, { onConflict: 'user_id,slot' }); if (error) throw err(error, status); },
        delete: async () => { const { error, status } = await cli.from('saves').delete().eq('user_id', ses.user.id).eq('slot', slot); if (error) throw err(error, status); }
      }),
      // 처음 한 번 읽고, 화면으로 돌아올 때와 1분마다 다른 기기의 새 기록이 있는지 봄
      onSnapshot: (f, g) => { cb = f; eb = g; tell(); document.addEventListener('visibilitychange', wake); addEventListener('focus', wake); timer = setInterval(wake, 60000); return () => { stop = 1; clearInterval(timer); document.removeEventListener('visibilitychange', wake); removeEventListener('focus', wake); }; }
    };
  };
  const signIn = async (prov = 'google') => { await start(); const a = nat(); const { data, error } = await cli.auth.signInWithOAuth({ provider: prov === 'apple' ? 'apple' : 'google', options: a ? { redirectTo: a.back, skipBrowserRedirect: true } : { redirectTo: location.origin + location.pathname } }); if (error) throw error; if (a) { if (!data?.url) throw new Error('url'); await a.open(data.url); } };
  // 앱: 구글에서 앱 주소로 돌아오면 native.js 가 부름. 세션이 생기면 true
  const back = async url => { try { await start(); const code = new URL(url).searchParams.get('code'); if (!code) return false; const { error } = await cli.auth.exchangeCodeForSession(code); return !error; } catch { return false; } };
  const erase = async () => { await start(); const { error, status } = await cli.rpc('delete_me'); if (error) throw err(error, status); try { await cli.auth.signOut({ scope: 'local' }); } catch {} ses = null; };
  const signOut = async () => { await start(); try { await cli.auth.signOut({ scope: 'local' }); } finally { ses = null; } };
  return { on, start, collection, signIn, signOut, back, erase, get who() { return ses?.user?.email || ''; }, get apple() { return !!cfg.apple; }, get via() { return ses?.user?.app_metadata?.provider || ''; }, get id() { return ses?.user?.id || ''; }, take: () => { const m = msg; msg = ''; return m; } };
})();
