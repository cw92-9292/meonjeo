/* 0.99.2 소리: 배경 음악과 효과음. 소리 파일 없이 그 자리에서 만들어 냄. 가락은 이 게임에 쓰려고 새로 지은 것 */
const AUDIO = (() => {
  let ac = null, bus = null, fx = null, nz = null, sil = null, gest = 0, cur = null, timer = 0, step = 0, at = 0, T = null;
  const A = { pick: () => null, on: () => false, vol: .7, fv: 1, n: 0 };
  const ctx = () => { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); bus = ac.createGain(); bus.gain.value = A.vol; bus.connect(ac.destination); fx = ac.createGain(); fx.gain.value = A.fv; fx.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); return ac; };
  /* 휴대폰에서 소리 길 열기. 손이 닿은 바로 그 순간에만 열 수 있어서 누를 때마다 다시 두드림.
     아이폰은 무음 스위치가 켜져 있으면 웹 소리가 통째로 꺼지므로, 재생 모드로 바꿔 달라고 청하고 소리 없는 음원을 틀어 둠 */
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const silent = () => { const n = 2000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, s) => [...s].forEach((c, i) => b[o + i] = c.charCodeAt(0)); w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44); let s = ''; b.forEach(c => s += String.fromCharCode(c)); return 'data:audio/wav;base64,' + btoa(s); };
  const wake = () => { if (!A.on()) { try { sil?.pause(); } catch {} return; }
    try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch {}
    try { if (IOS) { if (!sil) { sil = new Audio(silent()); sil.loop = true; sil.setAttribute('playsinline', ''); } if (sil.paused) sil.play().catch(() => {}); } } catch {}
    try { ctx(); if (ac.state !== 'running') ac.resume(); const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0); } catch {} };
  const hz = n => { const m = /^([A-G])([#b]?)(\d)$/.exec(n), s = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); return 440 * 2 ** ((s - 9 + (m[3] - 4) * 12) / 12); };
  const semi = (f, n) => f * 2 ** (n / 12);
  // 음 하나: 파형, 높이, 시작, 길이, 크기, 나갈 곳. to 가 있으면 그 높이까지 미끄러짐
  const tone = (ty, f, t, d, g, out, to) => { const o = ac.createOscillator(), a = ac.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a).connect(out || fx); o.start(t); o.stop(t + d + .03); A.n++; };
  // 바람 소리: hp 가 양수면 그 위만, 음수면 그 아래만
  const noise = (t, d, g, hp, out) => { nz ??= (() => { const b = ac.createBuffer(1, Math.floor(ac.sampleRate * .5), ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; return b; })(); const s = ac.createBufferSource(), a = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = nz; f.type = hp > 0 ? 'highpass' : 'lowpass'; f.frequency.value = Math.abs(hp); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f).connect(a).connect(out || fx); s.start(t); s.stop(t + d + .03); A.n++; };

  /* 효과음 */
  const SFX = {
    msg: t => { tone('sine', 1319, t, .12, .06); tone('sine', 1760, t + .09, .24, .06); },                       // 새 메시지
    send: t => { tone('square', 520, t, .09, .032, null, 980); noise(t, .05, .018, 3000); },                      // 답장 보냄
    down: t => { tone('square', 420, t, .16, .032, null, 210); },                                                  // 평판이 깎이는 답
    pop: t => { for (let i = 0; i < 3; i++) { tone('triangle', 988, t + i * .16, .07, .07); tone('triangle', 784, t + i * .16 + .08, .07, .07); } }, // 깜짝 창
    bad: t => { tone('sawtooth', 150, t, .22, .04, null, 95); },                                                   // 답을 놓침
    bust: t => { tone('sawtooth', 220, t, .12, .05, null, 110); tone('sawtooth', 110, t + .12, .32, .055, null, 70); noise(t, .12, .03, -900); }, // 딴짓 들킴
    bell: t => { for (const [k, dt] of [[0, 0], [-4, .45]]) for (const [m, g] of [[1, .07], [2, .03], [3.01, .015]]) tone('sine', semi(880, k) * m, t + dt, 1.3, g); }, // 여섯 시 종
    stamp: t => { tone('sine', 150, t, .12, .12, null, 60); noise(t, .06, .05, -1400); tone('square', 1175, t + .1, .06, .03); tone('square', 1568, t + .17, .1, .03); }, // 출근 찍기
    coin: t => { tone('square', 988, t, .07, .04); tone('square', 1319, t + .07, .28, .04); },                     // 돈이 들어옴
    ach: t => { [523, 659, 784, 1047].forEach((f, i) => tone('square', f, t + i * .08, .12, .032)); tone('triangle', 1047, t + .32, .4, .05); }, // 업적
    paper: t => { noise(t, .09, .035, 2500); noise(t + .11, .12, .03, 1800); },                                    // 종이 넘김
    up: t => { [392, 523, 659, 784, 1047].forEach((f, i) => tone('square', f, t + i * .09, .14, .036)); tone('square', 1319, t + .45, .5, .036); }, // 승진·승급
    home: t => { [659, 784, 988].forEach((f, i) => tone('triangle', f, t + i * .1, .2, .05)); },                   // 칼퇴
    late: t => { tone('triangle', 392, t, .25, .05); tone('triangle', 330, t + .22, .45, .05); },                  // 늦은 퇴근
    tick: t => { noise(t, .02, .02, 4000); } };
  A.sfx = n => { if (!SFX[n]) return; try { ctx(); SFX[n](ac.currentTime + .01); } catch {} };

  /* 배경 음악: 여덟 마디 가락. 한 칸이 8분음표, '-' 는 이어 붙임, '.' 은 쉼. rest 가 있으면 가락 없이 한 번 더 돌고 처음으로 */
  const CH = n => { const m = /^([A-G][#b]?)(m?)$/.exec(n), r = hz(m[1] + '3'); return [r, semi(r, m[2] ? 3 : 4), semi(r, 7)]; };
  const SONG = {
    // 처음 화면과 출근길: 느긋한 아침
    home: { bpm: 92, ch: 'F Dm Bb C F Dm Gm C', arp: 2, rest: 1, lg: .022, lead: `
      A4 - C5 - F5 - - .   D5 - F5 - A5 - - .   Bb4 - D5 - F5 - D5 .   E5 - C5 - G4 - - .
      A4 C5 F5 - A5 - F5 . D5 F5 A5 - F5 - D5 . G4 Bb4 D5 - G5 - D5 .  C5 - E5 - G5 - - .` },
    // 일하는 낮: 가볍게 걷는 박자
    work: { bpm: 108, ch: 'C Am F G C Am Dm G', kick: 1, hat: 1, rest: 1, lg: .02, lead: `
      E5 . G5 . E5 . C5 .  A4 . C5 . E5 - . .  F5 . A5 . F5 . C5 .  D5 . G5 . B4 - . .
      E5 G5 C6 . G5 . E5 . C5 E5 A5 . E5 . C5 . D5 F5 A5 . F5 . D5 . G5 - D5 . B4 - . .` },
    // 여섯 시가 지난 사무실: 느리고 쓸쓸하게
    late: { bpm: 76, ch: 'Am F C G Am F Dm E', arp: 2, rest: 1, ty: 'triangle', lg: .05, lead: `
      E5 - - . A4 - - .   F5 - - . C5 - - .   E5 - - . G4 - - .   D5 - - . B4 - - .
      A4 - C5 - E5 - - .  A4 - C5 - F5 - - .  D5 - F5 - A5 - - .  G#4 - B4 - E5 - - .` },
    // 주말과 월급날: 살짝 흔들리는 박자
    week: { bpm: 100, ch: 'G Em C D G Em Am D', kick: 1, hat: 1, sw: 1, rest: 1, lg: .02, lead: `
      B4 . D5 B4 G4 . B4 .  G4 . B4 G4 E4 . G4 .  E5 . G5 E5 C5 . E5 .  F#5 . A5 F#5 D5 - . .
      D5 G5 B5 . G5 . D5 .  B4 E5 G5 . E5 . B4 .  C5 E5 A5 . E5 . C5 .  D5 - F#5 - A5 - . .` },
    // 퇴근 작전: 발끝으로 걷는 소리
    sneak: { bpm: 118, ch: 'Dm Dm Gm A', arp: 0, st: 1, hat: 1, lg: .03, lead: `
      D4 . . F4 . . A4 .   D4 . . F4 . A4 . .   G4 . . Bb4 . . D5 .   A4 . . C#5 . E5 . .` },
    // 엔딩
    fin: { bpm: 72, ch: 'C G Am F C G F C', arp: 2, ty: 'triangle', lg: .055, lead: `
      E5 - - - G5 - - -   D5 - - - B4 - - -   C5 - - - E5 - - -   A4 - - - C5 - - -
      E5 - G5 - C6 - - -  D5 - G5 - B5 - - -  A5 - - F5 - - C5 -  C5 - - - - - - .` } };
  const parse = s => { const tk = s.trim().split(/\s+/), ev = []; tk.forEach((x, i) => { if (x === '.' || x === '-') return; let n = 1; while (tk[i + n] === '-') n++; ev[i] = [hz(x), n]; }); return { ev, n: tk.length }; };
  const stop = () => { clearInterval(timer); timer = 0; cur = null; T = null; };
  const start = name => { stop(); const s = SONG[name]; if (!s) return; s.L ??= parse(s.lead); s.C ??= s.ch.split(' ').map(CH); cur = name; T = s; step = 0; at = ac.currentTime + .1; timer = setInterval(run, 60); run(); };
  function run() { if (!T || !ac) return; if (at < ac.currentTime - .25) at = ac.currentTime + .05; const sd = 30 / T.bpm, bars = T.C.length, one = bars * 8, total = one * (T.rest ? 2 : 1);
    while (at < ac.currentTime + .3) { const k = step % total, b = k % 8, c = T.C[Math.floor(k / 8) % bars], second = k >= one;
      if (b === 0 && step) { const w = gest ? A.pick() : null; if (w !== cur) return void (w ? start(w) : stop()); } // 마디 첫머리에서 갈아탐
      const e = T.L.ev[k % T.L.n]; if (e && !second) tone(T.ty || 'square', e[0], at, sd * e[1] * (T.st ? .45 : .92), T.lg, bus);
      if (b === 0 || b === 4) tone('triangle', (b === 4 ? c[2] : c[0]) / 2, at, sd * (T.st ? .6 : 1.8), .07, bus);
      if (T.arp !== 0 && (T.arp !== 2 || b % 2 === 0)) tone('triangle', c[[0, 1, 2, 1, 0, 2, 1, 2][b]] * 2, at, sd * (T.arp === 2 ? 1.7 : .9), second ? .03 : .02, bus);
      if (T.kick && (b === 0 || b === 4)) tone('sine', 120, at, .12, .09, bus, 45);
      if (T.kick && (b === 2 || b === 6)) noise(at, .07, .016, 1800, bus);
      if (T.hat && b % 2 === 1) noise(at, .03, .01, 6000, bus);
      at += sd * (T.sw ? (b % 2 ? .84 : 1.16) : 1); step++; } }
  // 지금 화면에 맞는 가락으로. 손이 한 번 닿기 전에는 소리를 낼 수 없음
  A.poke = () => { try { if (gest) wake(); const w = gest && !document.hidden ? A.pick() : null; if (w === cur) return; if (!w) return stop(); ctx(); start(w); } catch {} };
  A.state = () => ac ? ac.state : 'none'; A.ctx = ctx; A.out = () => (ctx(), fx); A.setVol = (m, f) => { A.vol = m; A.fv = f; if (bus) bus.gain.value = m; if (fx) fx.gain.value = f; }; A.now = () => cur; A.songs = Object.keys(SONG);
  for (const ev of ['pointerup', 'click', 'keydown', 'touchend']) addEventListener(ev, () => { gest = 1; A.poke(); }, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => A.poke());
  return A; })();
