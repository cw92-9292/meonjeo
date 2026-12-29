/* 0.4: 얼굴 고르기, 스티커, 작은 임무, 퇴근길 승부 */
const LOOK = {
  style: [['side', '가르마'], ['short', '짧은 머리'], ['bob', '단발'], ['long', '긴 머리'], ['perm', '파마'], ['bun', '올림머리']],
  hair: ['#2b2140', '#3a2838', '#6b3f2a', '#a55b34', '#c98a3a', '#8b8590', '#5a3a5e', '#3f5b8c'],
  sk: ['#fbe0c4', '#f6cfa8', '#dca77c', '#a8734f'],
  cloth: ['#f2b84b', '#7db0df', '#8fc3b4', '#c7547a', '#46536e', '#fbf6e8', '#4f9a6b', '#8a5fa0'],
  bg: ['#cfe6dc', '#f7d58a', '#b9cfe4', '#e3a08c', '#d9cfe6', '#c3d79b'] };
const FACES = [[0, 1, 1, 0, 0, 0], [1, 0, 1, 1, 1, 0], [2, 2, 0, 2, 2, 0], [3, 1, 1, 3, 4, 0], [4, 3, 0, 5, 3, 0], [5, 2, 1, 6, 5, 1], [0, 5, 1, 4, 2, 1], [1, 2, 2, 7, 0, 0], [3, 4, 0, 1, 1, 1], [2, 0, 2, 3, 3, 1], [4, 6, 1, 2, 0, 1], [0, 7, 3, 0, 4, 0]].map(([a, b, c, d, e, g]) => ({ style: LOOK.style[a][0], hair: LOOK.hair[b], sk: LOOK.sk[c], cloth: LOOK.cloth[d], bg: LOOK.bg[e], glass: g }));
/* 스티커 열여섯 장. 8×8 그림 */
const INK = { k: '#2b2140', r: '#d8452e', o: '#f2663b', y: '#f2b84b', l: '#ffe28a', g: '#3f9a62', m: '#8fd0a8', b: '#5fa0ea', s: '#b9dcf0', w: '#fff6e3', p: '#e79aa8', n: '#8d5a3c', d: '#5a3a5e', a: '#a9a3a0' };
const STICK = {
  bung: ['붕어빵', '...yy....yyyyn.nyyylyynnykyyyynnyyyyyynn.yyyyn.n...yy...........'],
  coffee: ['식은 커피', '..a..a....a..a...........wwwwww..wnnnnwkwnnnnw.k.wnnnnwk..wwww..'],
  six: ['여섯 시', '..kkkk...kwwwwk.kwwkwwwkkwwkwwwkkwwkwwwkkwwkwwwk.kwkwwk...kkkk..'],
  star: ['별', '...yy......yy...yyyyyyyy.yylyyy...yyyy...yyyyyy..yy..yy..y....y.'],
  heart: ['칼퇴 사랑', '.rr..rr.rprrrrrrrprrrrrrrrrrrrrr.rrrrrr...rrrr.....rr...........'],
  home: ['우리 집', '...oo.....oooo...oooooo.oooooooo.wwwwww..wbwnnw..wwwnnw..wwwnnw.'],
  key: ['비상구 열쇠', '.yyy....y...y...y...y....yyy......y.......y.......yyy.....yy....'],
  cat: ['창가의 고양이', 'o.....o.oo...oo.ooooooo.okoookoooooooooooopoooo..oooooo..o.oo.o.'],
  pot: ['대표님의 화분', '..g..g...ggggg...gmggmg...gggg.....gg....nnnnnn...nnnn....nnnn..'],
  cloud: ['뜬구름', '..........www....wwwww..wwwwwwwwwwwwwwwwssssssss.b...b....b...b.'],
  moon: ['밤 열 시', '...yy.....yy.....yy.....yyy.....yyy....y.yyy.yyy..yyyyy....yyy..'],
  candy: ['서랍 속 사탕', 'p......p.pprrpp..prwrrp...rrwr....rrrw...prrrwp..pprrpp.p......p'],
  train: ['첫차', '.bbbbbb.bbbbbbbbbsskkssbbsskkssbbbbbbbbbblbbbblb.bbbbbb..k....k.'],
  umb: ['두고 간 우산', '...rr....rrrrrr.rrwrrwrrr..rr..r...kk......kk......kk.....kkk...'],
  kim: ['참치김밥', '..kkkk...kwwwwk.kwogwwwkkwyrgwwkkwwgywwkkwwwwwwk.kwwwwk...kkkk..'],
  crown: ['오늘의 주인공', '........y..yy..yyy.yy.yyyyyyyyyyyryyyybyyyyyyyyyllllllll........'] };
/* 하루에 셋씩 뽑는 작은 임무. t 는 다니는 동안 바로, e 는 퇴근할 때 셈 */
const MISSION = [
  { id: 'reply', n: '메시지 여섯 개에 답하기', t: S => S.hist.filter(x => x[1] >= 0).length >= 6 }, { id: 'chain', n: '네 번 이어서 답하기', t: S => (S.cb || 0) >= 4 }, { id: 'rest', n: '딴짓 15분 채우기', t: S => S.slack >= 15 }, { id: 'full', n: '기력 80 만들기', t: S => S.mood >= 80 && S.now > T(10) }, { id: 'fame', n: '평판 65 만들기', t: S => S.rep >= 65 && S.now > T(10) }, { id: 'lucky', n: '반짝이는 것 하나 줍기', t: S => (S.lk || 0) >= 1 },
  { id: 'nep', n: '「넵」 세 번 이하로 퇴근', e: (e, S) => e.nep <= 3 }, { id: 'none', n: '놓친 메시지 없이 퇴근', e: (e, S) => !e.ign }, { id: 'six', n: '18시 10분 전에 퇴근', e: (e, S) => e.t <= T(18,10) }, { id: 'safe', n: '한 번도 들키지 않고 퇴근', e: (e, S) => !e.caught && S.sn !== 0 }, { id: 'warm', n: '기력 50 넘게 남기고 퇴근', e: (e, S) => e.mood >= 50 } ];
/* 퇴근길 승부. 상대 말 = [말, 잘 통하는 답, 안 통하는 답] */
const MOVE = [['깍듯한 인사', '예의'], ['크게 맞장구', '공감'], ['내일 아침 약속', '미루기'], ['슬쩍 시계 보기', '눈치']];
const FOE = {
  head: { bite: 1, say: [['간단한 거 하나만 보고 가지. 진짜 간단해.', 2, 1], ['내가 대리 때는 말이야, 별을 보고 퇴근했어.', 3, 1], ['요즘 일찍들 가더군. 아니, 좋다는 얘기야.', 0, 3], ['사과가 웃으면? 풋사과! 하하하!', 1, 3], ['이 파일, 자네 컴퓨터에서는 열리나?', 2, 0], ['그런데 말이야, 아까 회의 때 하려던 말이…', 3, 0]] },
  ceo: { bite: 1.2, say: [['잠깐, 좋은 생각이 났어요. 내일 말고 지금.', 2, 1], ['회사가 처음에는 책상 두 개였어요. 그때가…', 3, 1], ['벌써 가요? 아니, 궁금해서요.', 0, 3], ['이 화분 이름이 뭔지 알아요? 「성장」이에요.', 1, 3], ['요즘 젊은 분들은 무슨 음악 들어요?', 1, 2], ['내가 엘리베이터를 잡아 줄까요?', 0, 1]] } };
const HITS = [['제대로 통했다!', '눈빛이 흔들린다.', '한 걸음 물러섰다.'], ['조금 물러섰다.', '고개를 끄덕인다.', '생각에 잠겼다.'], ['오히려 더 반가워한다…', '말이 길어질 낌새다…', '못 들은 척한다…']];
const BITES = ['어깨에 멘 가방이 무거워진다.', '집이 조금 멀어진다.', '비상구 불빛이 흐려진다.', '저녁밥이 식어 간다.'];
if (typeof module !== 'undefined') module.exports = { LOOK, FACES, INK, STICK, MISSION, MOVE, FOE, HITS, BITES };
