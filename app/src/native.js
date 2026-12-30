// 앱 안에서만 쓰는 다리. tools/www.mjs 가 native.js 로 묶어 index.html 에 꽂음.
// 게임 쪽(net.js)은 window.NATIVE 가 있으면 구글 화면을 바깥 브라우저로 열고, 여기서 NET.back 으로 돌려받음.
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { tune } from './tune.js';

const BACK = 'com.meonjeogabo.game://login';
const SITE = 'https://cw92-9292.github.io/meonjeo/';

if (Capacitor.isNativePlatform()) {
  window.NATIVE = { on: true, back: BACK, open: url => Browser.open({ url }) };
  tune({ light: () => Haptics.impact({ style: ImpactStyle.Light }), medium: () => Haptics.impact({ style: ImpactStyle.Medium }), vibrate: ms => Haptics.vibrate({ duration: ms }) });
  const closed = () => dispatchEvent(new Event('kt-login-closed'));

  // 구글 → 게임 서버 → 앱 주소로 돌아옴. 세션이 생기면 화면을 다시 읽어 로그인한 채로 시작
  App.addListener('appUrlOpen', async ({ url }) => {
    if (!url || !url.startsWith(BACK)) return;
    try { await Browser.close(); } catch {}
    let ok = false;
    try { ok = typeof NET !== 'undefined' && await NET.back(url); } catch {}
    if (ok) location.reload(); else closed();
  });
  Browser.addListener('browserFinished', closed);

  // 휴대폰의 뒤로 단추: 갈래 화면이면 한 칸 뒤로, 대화방이면 목록으로, 그 밖에는 앱을 내려 둠(끄지 않음)
  const shown = id => { const n = document.getElementById(id); return n && !n.hidden && n.getClientRects().length ? n : null; };
  App.addListener('backButton', () => {
    const sub = shown('subh') && shown('sbk');
    if (sub) return sub.click();
    if (shown('play') && document.getElementById('room')?.getAttribute('aria-hidden') === 'false') return document.getElementById('back')?.click();
    App.minimizeApp();
  });

  // 방침, 약관, 소개와 바깥 주소는 게임 화면을 덮지 않게 바깥 브라우저로
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href]'); if (!a) return;
    const h = a.getAttribute('href') || '';
    const url = /^(privacy|terms|about)\.html/.test(h) ? SITE + h : /^https?:\/\//.test(h) ? h : '';
    if (!url) return;
    e.preventDefault(); Browser.open({ url });
  }, true);
}
