/* 0.99.99 유료 상품과 보상형 광고
   - 상품은 모두 한 번 사면 계속 쓰는 것(소모품 없음). 상품 번호(pid)는 Play Console 에 등록하는 번호와 같아야 함
   - 결제와 광고는 앱에서만 됨: 앱의 다리(window.NATIVE.shop, window.NATIVE.ad)가 있을 때만 켜짐. 웹판과 Claude 안의 시험판에서는 꺼져 있음
   - 산 것은 스토어가 기억함. 앱을 열 때와 「구매 복원」을 누를 때 스토어에 물어 기기에 적어 둠(kaltoe-ent). 환불된 것은 그때 빠짐
   - 웹판은 기기에 적힌 값을 믿지 않음: 저장소를 고쳐 쓰는 것으로는 열리지 않게. 계정에 묶는 것은 서버 확인이 생긴 뒤에
   - 광고는 보고 싶을 때만 보는 보상형 하나. 보상은 편의와 꾸미기를 게임의 하루 동안 써 보는 것뿐(돈, 기력, 평판, 퇴근 시각은 주지 않음)
   - 만든 사람은 설정의 만든 사람 칸에서 산 것처럼 미리 볼 수 있음(preview). 저장되지 않고 다시 열면 풀림 */
const PAY = (() => {
  const KEY = 'kaltoe-ent';
  const ITEMS = [
    { id: 'pass', pid: 'pass_lifetime', ic: 'badge', n: '평생 사원증', d: '지난날 다시 출근하기와 내 퇴근 통계가 열립니다. 광고를 보고 써 보던 것은 광고 없이 바로 씁니다.' },
    { id: 'slots', pid: 'slots_plus', ic: 'slotp', n: '저장 슬롯 추가', d: '저장 슬롯이 3개에서 6개로 늘어납니다. 직업마다, 엔딩마다 캐릭터를 따로 키울 수 있습니다.' },
    { id: 'fast', pid: 'speed_max', ic: 'fast', n: '가장 빠르게', d: '하루 빠르기의 마지막 단계(2배)가 열립니다. 0.5~1.5배는 무료이며, 퇴근 시각이나 엔딩에는 영향을 주지 않습니다.' },
    { id: 'look', pid: 'look_pack', ic: 'wear', n: '옷장과 사무실 꾸미기', d: '옷 여덟 벌(휴양지 셔츠, 우주복, 후드와 헤드폰, 동물 잠옷, 야구 점퍼, 한복과 갓, 산타, 마법사)과 사무실 여섯 곳(바닷가, 우주 정거장, 벚꽃 공원, 설산 산장, 네온 도시, 바닷속 연구소). 창밖이 움직이고 밤에는 모습이 달라집니다. 외형만 바뀝니다.' },
    { id: 'job_cafe', pid: 'job_cafe', job: 'cafe', n: '카페 아르바이트 편' },
    { id: 'job_nurse', pid: 'job_nurse', job: 'nurse', n: '간호사 편' },
    { id: 'job_teach', pid: 'job_teach', job: 'teach', n: '선생님 편' },
    { id: 'job_all', pid: 'job_all', ic: 'away', n: '직업 편 세 편 묶음', d: '카페 아르바이트, 간호사, 선생님 편을 한 번에.' }
  ];
  const byId = id => ITEMS.find(x => x.id === id), byPid = p => ITEMS.find(x => x.pid === p);
  const nat = () => typeof NATIVE !== 'undefined' && NATIVE && NATIVE.on ? NATIVE : null;
  const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
  const write = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} };
  const price = {}, bills = []; let test = null, fake = 0, busy = 0;
  const tell = () => { try { dispatchEvent(new Event('kt-pay')); } catch {} };

  const shopOn = () => !!nat()?.shop, adOn = () => fake ? true : !!nat()?.ad;
  /* 산 것인지. 미리보기 중이면 그 값만, 아니면 앱에서 스토어가 확인해 준 것만 */
  const own = id => test ? !!test[id] : !!(nat() && read().own?.[id]);
  const has = id => own(id) || (byId(id)?.job ? own('job_all') : false);
  const job = j => has('job_' + j);

  /* 스토어에서 값과 산 것을 읽어 옴. 닿지 못하면 전에 적어 둔 것을 그대로 둠 */
  async function load() {
    const s = nat()?.shop; if (!s) return false;
    try { (await s.list(ITEMS.map(x => x.pid))).forEach(p => { const it = byPid(p.id); if (it && p.price) price[it.id] = p.price; }); } catch {}
    try { const L = await s.owned(), o = read(); o.own = {}; bills.length = 0; L.forEach(p => { const it = byPid(p.id); if (!it) return; o.own[it.id] = 1; bills.push({ id: it.id, n: it.n, at: p.at || '', no: p.no || '' }); }); o.at = Date.now(); write(o); tell(); return true; } catch { return false; }
  }
  /* 사기. 돌려주는 값: 'ok' 샀음, 'cancel' 그만둠, 'pending' 결제가 아직 끝나지 않음, 'off' 살 수 없는 곳, 'err' 실패 */
  async function buy(id) {
    const s = nat()?.shop, it = byId(id); if (!s || !it) return 'off'; if (busy) return 'err'; busy = 1;
    try { const r = await s.buy(it.pid); if (r === 'ok') { const o = read(); (o.own ??= {})[id] = 1; write(o); tell(); load(); } return r; } catch { return 'err'; } finally { busy = 0; }
  }
  /* 보상형 광고 하나를 보여 줌. 끝까지 봐서 보상을 받으면 true, 중간에 닫으면 false, 광고를 받아 오지 못했으면 'none' */
  async function ad() {
    if (fake) { await new Promise(r => setTimeout(r, 900)); return true; }
    const a = nat()?.ad; if (!a || busy) return false; busy = 1;
    try { const r = await a.show(); return r === 'none' ? 'none' : !!r; } catch { return 'none'; } finally { busy = 0; }
  }
  setTimeout(() => { if (nat()) load(); }, 1500);
  return { ITEMS, byId, has, job, shopOn, adOn, load, buy, ad, price: id => price[id] || '', bills: () => bills.slice(),
    preview: o => { test = o || null; tell(); }, previewing: () => test, fakeAd: v => { fake = v ? 1 : 0; tell(); }, faking: () => !!fake };
})();
