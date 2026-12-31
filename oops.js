/* 0.99.96 오류 모으기. 게임이 돌다가 난 오류를 게임 서버(Supabase)의 log_err 로 보냄. 표와 함수는 server/errors.sql
   - 맨 먼저 읽는 파일. 다른 파일이 옛 브라우저에서 아예 읽히지 않는 오류도 잡으려고 옛 문법(var, function)으로만 씀
   - 보내는 것: 오류 글, 난 곳(파일:줄:칸), 호출 경로, 게임 버전, 보고 있던 화면, 기기 종류(예: ios17-safari)
   - 보내지 않는 것: 계정, 게임 기록, 주소 창의 주소. 로그인 정보 없이 공개용 키로만 보내므로 누가 보냈는지 남지 않음
   - netcfg.js 의 NETCFG 가 비어 있으면(Claude 안의 시험판) 아무것도 보내지 않음
   - 2027년 1월 7일부터 보냄(처리방침에 적은 날짜). 만든 사람의 시험 보고만 그 전에도 나감
   - 한 번 열었을 때 같은 오류는 한 번, 모두 다섯 번까지. 한 기기에서 하루 스무 번까지
   - 인터넷이 끊겨 난 오류, 브라우저 확장 프로그램이 낸 오류, 남의 주소에서 난 오류는 보내지 않음 */
var OOPS = (function () {
  'use strict';
  var seen = {}, left = 5, KEY = 'kaltoe-oops', DAY = 20, me = { at: '', ver: '' };
  var FROM = Date.UTC(2027, 0, 6, 15); /* 2027년 1월 7일 0시(한국 시간)부터 보냄: 처리방침을 고친 날(2026-12-31)에서 7일 뒤. 그 전에는 아무것도 보내지 않음 */
  try { var q = /[?&]v=([0-9.]+)/.exec(document.currentScript && document.currentScript.src || ''); if (q) me.ver = q[1]; } catch (e) {}
  var base = ''; try { base = location.href.replace(/[?#].*$/, '').replace(/[^\/]*$/, ''); } catch (e) {}
  var NOISE = /ResizeObserver loop|Failed to fetch|Load failed|NetworkError|network error|Network request failed|AbortError|operation was aborted|AuthRetryableFetchError|AuthSessionMissingError/i;
  var URL1 = /[a-z][a-z0-9+.-]*:\/\/[^\s)]*?([^\/\s)?#:]+\.(?:js|html))(?:\?[^\s):]*)?(?:#[^\s):]*)?/gi, URL2 = /[a-z][a-z0-9+.-]*:\/\/[^\s)]*/gi;
  /* 주소에서 파일 이름만 남김: 주소 창의 주소(로그인하고 돌아올 때 붙는 값이 있을 수 있음)가 실려 가지 않게 */
  function clean(s, n) { s = String(s == null ? '' : s).replace(URL1, '$1').replace(URL2, '(page)'); if (/JSON/.test(s) && s.length > 90) s = s.slice(0, 90); /* JSON 오류 글에는 읽던 내용이 섞이기도 함 */ return s.slice(0, n); }
  function on() { try { var c = typeof NETCFG !== 'undefined' && NETCFG; return c && c.url && c.key && !(window.claude && window.claude.use) ? c : null; } catch (e) { return null; } }
  function app() { try { return typeof NATIVE !== 'undefined' && NATIVE && NATIVE.on || window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform(); } catch (e) { return false; } }
  function env() {
    var u = '', m, os = 'other', br = 'other'; try { u = navigator.userAgent || ''; } catch (e) {}
    if ((m = /(?:iPhone|iPad|iPod).*? OS (\d+)/.exec(u))) os = 'ios' + m[1];
    else if ((m = /Android (\d+)/.exec(u))) os = 'android' + m[1];
    else if (/Macintosh/.test(u)) os = navigator.maxTouchPoints > 1 ? 'ipados' : 'mac';
    else if (/Windows/.test(u)) os = 'win';
    else if (/Linux|CrOS/.test(u)) os = 'linux';
    if (app()) br = 'app';
    else if (/KAKAOTALK/i.test(u)) br = 'kakao';
    else if (/NAVER\(/i.test(u)) br = 'naver';
    else if (/Instagram|FBAN|FBAV|Line\//.test(u)) br = 'inapp';
    else if (/SamsungBrowser/.test(u)) br = 'samsung';
    else if (/Edg(e|A|iOS)?\//.test(u)) br = 'edge';
    else if (/; wv\)/.test(u)) br = 'webview';
    else if (/FxiOS|Firefox/.test(u)) br = 'firefox';
    else if (/CriOS|Chrome/.test(u)) br = 'chrome';
    else if (/Safari/.test(u)) br = 'safari';
    return os + '-' + br;
  }
  function quota() { /* 오늘 이 기기에서 더 보내도 되는지. 저장소를 못 쓰면 한 번 열 때의 다섯 번만 따짐 */
    try { var d = new Date().toISOString().slice(0, 10), o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!o || o.d !== d) o = { d: d, n: 0 }; if (o.n >= DAY) return false; o.n++; localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} return true;
  }
  function post(c, o, done) {
    var url = c.url + '/rest/v1/rpc/log_err', body = JSON.stringify(o);
    try {
      if (window.fetch) { fetch(url, { method: 'POST', keepalive: true, headers: { apikey: c.key, 'Content-Type': 'application/json' }, body: body }).then(function (r) { if (done) done(r.status); }, function () { if (done) done(0); }); return; }
      var x = new XMLHttpRequest(); x.open('POST', url, true); x.setRequestHeader('apikey', c.key); x.setRequestHeader('Content-Type', 'application/json'); x.onloadend = function () { if (done) done(x.status); }; x.send(body);
    } catch (e) { if (done) done(0); }
  }
  function pack(msg, src, stk) { return { p_ver: me.ver || '0.0.0', p_msg: clean(msg, 300), p_src: clean(src, 80), p_stk: clean(stk, 1500), p_scr: /^[a-z0-9_.-]{1,24}$/.test(me.at) ? me.at : null, p_env: env() }; }
  function say(msg, src, stk) {
    try {
      if (!msg || left <= 0 || NOISE.test(msg)) return false;
      var o = pack(msg, src, stk), k = o.p_msg + '|' + o.p_src; if (seen[k]) return false; seen[k] = 1; left--;
      setTimeout(function () { try { var c = on(); if (c && Date.now() >= FROM && quota()) { o.p_ver = me.ver || o.p_ver; post(c, o); } } catch (e) {} }, 1500); /* netcfg.js 가 읽힌 뒤에 보냄 */
      return true;
    } catch (e) { return false; }
  }
  function mine(f, st) { /* 이 게임의 파일에서 난 오류만 */
    if (/^[a-z-]*extension:/i.test(f)) return false;
    return !!base && ((f || '').indexOf(base) === 0 || String(st || '').indexOf(base) >= 0);
  }
  function onErr(e) {
    try {
      var f = e.filename || '', er = e.error, st = er && er.stack || ''; if (!mine(f, st)) return;
      var msg = e.message || er && er.message || ''; if (er && er.name && msg.indexOf(er.name) !== 0 && !/^Uncaught /.test(msg)) msg = er.name + ': ' + msg;
      say(msg.replace(/^Uncaught /, ''), f ? f + ':' + (e.lineno || 0) + ':' + (e.colno || 0) : '', st);
    } catch (x) {}
  }
  function onRej(e) {
    try {
      var r = e.reason; if (!r || typeof r !== 'object' || r.code === 'net' || r.code === 'not_granted') return; /* 서버에 닿지 못한 것은 오류로 치지 않음 */
      var st = r.stack || ''; if (!mine('', st)) return;
      var m = /([^\/\s(@]+\.js)(?:\?[^\s):]*)?:(\d+):(\d+)/.exec(st);
      say((r.name || 'Error') + ': ' + (r.message || ''), m ? m[1] + ':' + m[2] + ':' + m[3] : '', st);
    } catch (x) {}
  }
  try { addEventListener('error', onErr); addEventListener('unhandledrejection', onRej); } catch (e) {}
  /* 만든 사람이 서버가 받는지 확인할 때 씀. done(상태): 204 받음, 404 서버에 받는 곳이 없음, 0 닿지 못함, -1 서버를 쓰지 않는 판 */
  me.test = function (done) { var c = on(); if (!c) return done(-1); post(c, pack('시험 보고: 오류가 아닙니다', 'oops.js:0:0', ''), done); };
  me.say = say; me.env = env; me.clean = clean;
  return me;
})();
