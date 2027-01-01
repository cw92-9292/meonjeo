// 앱 안에서만 쓰는 다리. tools/www.mjs 가 native.js 로 묶어 index.html 에 꽂음.
// 게임 쪽(net.js)은 window.NATIVE 가 있으면 구글 화면을 바깥 브라우저로 열고, 여기서 NET.back 으로 돌려받음.
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { tune } from './tune.js';
import { AdMob, AdmobConsentStatus } from '@capacitor-community/admob';
import { NativePurchases, PURCHASE_TYPE } from '@capgo/native-purchases';
import MON from '../monet.json';

const BACK = 'com.meonjeogabo.game://login';
const SITE = 'https://cw92-9292.github.io/meonjeo/';

if (Capacitor.isNativePlatform()) {
  window.NATIVE = { on: true, back: BACK, open: url => Browser.open({ url }) };

  // 0.99.99 보상형 광고(AdMob). 게임 쪽 pay.js 가 NATIVE.ad.show() 를 부름: 끝까지 봐서 보상을 받으면 true
  // 번호는 app/monet.json. testAds 가 true 이면 어떤 번호를 적었든 구글의 시험 광고만 나옴
  if (MON.ads) {
    const unit = Capacitor.getPlatform() === 'ios' ? MON.rewardedIos : MON.rewardedAndroid;
    let ready = null, loaded = false;
    const start = () => ready ??= (async () => {
      // 유럽 등 동의가 필요한 곳에서만 동의 창이 뜸. 한국에서는 뜨지 않음
      try { const c = await AdMob.requestConsentInfo(); if (c.isConsentFormAvailable && c.status === AdmobConsentStatus.REQUIRED) await AdMob.showConsentForm(); } catch {}
      await AdMob.initialize({ initializeForTesting: !!MON.testAds });
    })().catch(e => { ready = null; throw e; });
    const prep = async () => { await start(); await AdMob.prepareRewardVideoAd({ adId: unit, isTesting: !!MON.testAds }); loaded = true; };
    window.NATIVE.ad = {
      // 받아 둔 광고가 없으면 그 자리에서 받아서 보여 줌(처음에는 몇 초 걸림). 한 번 본 뒤에는 다음 것을 미리 받아 둠
      show: async () => {
        try { if (!loaded) await prep(); } catch { return 'none'; } // 광고를 받아 오지 못함(인터넷이 없거나 지금 줄 광고가 없음)
        try { loaded = false; const r = await AdMob.showRewardVideoAd(); return !!r; }
        catch { return false; } // 끝까지 보지 않고 닫음
        finally { setTimeout(() => prep().catch(() => {}), 1500); }
      }
    };
    // 앱을 켤 때는 광고 도구를 깨우지 않음: 「광고 보고 쓰기」를 처음 누를 때 시작함. 광고를 보지 않는 사람에게는 광고 요청이 나가지 않게
  }

  // 0.99.99 결제(Google Play, App Store). 모두 한 번 사면 계속 쓰는 상품. 게임 쪽 pay.js 가 부름
  if (MON.shop) {
    const paid = t => t && (t.purchaseState == null || t.purchaseState === 'PURCHASED' || t.purchaseState === '1');
    window.NATIVE.shop = {
      list: async ids => (await NativePurchases.getProducts({ productIdentifiers: ids, productType: PURCHASE_TYPE.INAPP })).products.map(p => ({ id: p.identifier, price: p.priceString, title: p.title })),
      owned: async () => (await NativePurchases.getPurchases({ productType: PURCHASE_TYPE.INAPP })).purchases.filter(paid).map(t => ({ id: t.productIdentifier, at: t.purchaseDate || '', no: t.orderId || t.transactionId || '' })),
      buy: async id => {
        try { const t = await NativePurchases.purchaseProduct({ productIdentifier: id, productType: PURCHASE_TYPE.INAPP, quantity: 1 }); return paid(t) ? 'ok' : 'pending'; }
        catch (e) { const c = e && e.code; return c === 'USER_CANCELED' ? 'cancel' : c === 'PURCHASE_PENDING' ? 'pending' : c === 'ITEM_ALREADY_OWNED' ? 'ok' : 'err'; }
      }
    };
  }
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
