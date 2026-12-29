'use strict';
/* 0.99.23 저장: 두 벌을 번갈아 쓰고 글마다 검사값을 붙임. 깨진 벌은 건너뛰고 성한 벌과 예비본에서 되살림
   앱으로 쌀 때는 SAVE.io 셋만 기기 저장소로 바꾸면 됨 */
const SAVE = (() => {
  const K = { a: 'kaltoe-3a', b: 'kaltoe-3b', old: 'kaltoe-2', bad: 'kaltoe-broken', boot: 'kaltoe-boot', bk: i => 'kaltoe-bk-' + i };
  const io = { get: k => localStorage.getItem(k), set: (k, v) => localStorage.setItem(k, v), del: k => localStorage.removeItem(k) };
  const get = k => { try { return io.get(k); } catch { return null; } }, del = k => { try { io.del(k); } catch {} };
  // 검사값 53비트(cyrb53). 글자가 하나만 달라져도 값이 바뀜
  const hash = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
  const wrap = (body, at) => `KS1|${at}|${body.length}|${hash(body)}|${body}`;
  const open = raw => { const m = /^KS1\|(\d+)\|(\d+)\|([0-9a-z]+)\|/.exec(raw || ''); if (!m) return null; const body = raw.slice(m[0].length); return body.length === +m[2] && hash(body) === m[3] ? { at: +m[1], body } : null; };
  let next = 'a';
  // 자리가 모자라면 오래된 예비본, 옛 판 기록 차례로 비우고 다시 씀
  const put = (k, v) => { for (const cut of [null, K.bk(2), K.bk(1), K.bad, K.old]) { if (cut) del(cut); try { io.set(k, v); return io.get(k) === v; } catch {} } return false; };
  const write = (body, at) => { const k = next, ok = put(K[k], wrap(body, at)); if (ok) next = k === 'a' ? 'b' : 'a'; return ok; };
  // 새것부터. broken: 글은 있는데 읽지 못한 벌의 수
  const load = () => { const L = []; let broken = 0; for (const k of ['a', 'b']) { const raw = get(K[k]); if (raw == null) continue; const x = open(raw); let o = null; try { o = x && JSON.parse(x.body); } catch {} if (o?.C) L.push({ at: x.at, o, k }); else { broken++; del(K.bad); try { io.set(K.bad, raw.slice(0, 6e5)); } catch {} } }
    { const raw = get(K.old); if (raw != null) { let o = null; try { o = JSON.parse(raw); } catch {} if (o?.C) L.push({ at: +get(K.old + '-at') || 0, o, k: 'old' }); else if (raw !== 'null') broken++; } }
    L.sort((x, y) => y.at - x.at); const top = L.find(x => x.k !== 'old'); if (top) next = top.k === 'a' ? 'b' : 'a'; return { L, broken }; };
  /* 예비본 셋: 10분, 여섯 시간, 사흘. 앞 칸의 것을 뒤 칸으로 밀어 서로 다른 때가 남음 */
  const AGE = [6e5, 216e5, 2592e5];
  const bkRead = i => { try { const x = JSON.parse(get(K.bk(i)) || 'null'); return x && x.at && typeof x.z === 'string' && hash(x.z) === x.h ? x : null; } catch { return null; } };
  const bkDue = t => { const x = bkRead(0); return !x || t - x.at >= AGE[0]; };
  const bkPut = (z, at, sum) => { const s = JSON.stringify({ at, h: hash(z), z, sum }); for (const i of [2, 1]) { const a = bkRead(i), p = bkRead(i - 1); if (p && (!a || at - a.at >= AGE[i])) try { io.set(K.bk(i), JSON.stringify(p)); } catch {} } try { io.set(K.bk(0), s); return true; } catch { return false; } };
  const bks = () => [0, 1, 2].map(bkRead).filter(Boolean).filter((x, i, L) => L.findIndex(y => y.at === x.at) === i);
  const wipe = () => [K.a, K.b, K.old, K.old + '-at', K.bad, K.boot, K.bk(0), K.bk(1), K.bk(2)].forEach(del);
  // 연달아 열다가 멈춘 횟수. 잘 열리면 0으로
  const boot = n => { if (n === undefined) return +get(K.boot) || 0; try { n ? io.set(K.boot, String(n)) : io.del(K.boot); } catch {} };
  const newer = (a, b) => { const p = v => String(v || 0).split('.').map(Number), x = p(a), y = p(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
  return { K, io, hash, wrap, open, write, load, bkDue, bkPut, bks, wipe, boot, newer, AGE };
})();
if (typeof module !== 'undefined') module.exports = SAVE;
