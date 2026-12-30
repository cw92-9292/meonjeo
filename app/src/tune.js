// 앱 안에서만 하는 손질. 게임 파일은 웹판과 같은 것을 쓰고, 앱에서 어색한 것만 여기서 고침.
// haptics: { light(), medium(), vibrate(ms) } 를 받으면 진동을 그쪽으로 보냄(아이폰에는 navigator.vibrate 가 없음)
export function tune(haptics) {
  // 1) 「매점」은 아직 팔지 않는 물건의 생김새만 보여 주는 자리라 앱에서는 감춤. 남은 탭이 칸을 고르게 나눠 가짐
  const css = document.createElement('style');
  css.textContent = 'nav [data-go="shop"]{display:none!important}nav{grid-template-columns:none!important;grid-auto-flow:column;grid-auto-columns:1fr}';
  document.head.append(css);

  // 2) 「브라우저」라는 말을 앱에 맞게. 화면에 글이 들어올 때마다 고침
  const fix = s => s.includes('브라우저') && !s.includes('휴대폰 브라우저')
    ? s.replace(/브라우저 데이터가 삭제되거나/g, '앱을 지웠다 다시 깔거나').replace(/브라우저 데이터를 삭제하면/g, '앱을 지우면').replace(/브라우저/g, '기기')
    : s;
  const walk = n => {
    if (n.nodeType === 3) { const t = fix(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; return; }
    if (n.nodeType !== 1 || n.tagName === 'SCRIPT' || n.tagName === 'STYLE' || n.tagName === 'TEXTAREA') return;
    for (const c of n.childNodes) walk(c);
  };
  const start = () => {
    walk(document.body);
    new MutationObserver(L => { for (const m of L) { if (m.type === 'characterData') walk(m.target); else for (const n of m.addedNodes) walk(n); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.body) start(); else addEventListener('DOMContentLoaded', start);

  // 3) 진동
  if (haptics) {
    const vib = p => { const d = Array.isArray(p) ? p.reduce((a, b) => a + b, 0) : +p || 0; try { if (d <= 0) return true; if (d <= 20) haptics.light(); else if (d <= 60) haptics.medium(); else haptics.vibrate(Math.min(d, 600)); } catch {} return true; };
    try { Object.defineProperty(navigator, 'vibrate', { value: vib, configurable: true, writable: true }); } catch { try { navigator.vibrate = vib; } catch {} }
  }
}
