// 기록 한 줄 요약. 웹판 ui.js 의 sum_ 과 글자 하나까지 같은 결과를 냅니다.
// 달력(life.js), 직위(game.js 의 RANK), 레벨(game.js), 금액(world.js 의 wonT)에서 옮겼습니다.

const _ord = ['', '첫째', '둘째', '셋째', '넷째'];
const _dow = '월화수목금';

/// 직위 이름. 순서는 game.js 의 RANK 와 같습니다.
const rankNames = ['인턴', '사원', '주임', '주임', '대리', '대리', '과장', '차장', '부장', '회장'];

/// 한 해는 근무일 240일, 한 달은 20일, 한 주는 5일.
const yearDays = 240, monthDays = 20, weekDays = 5;

int monthOf(int d, [int sm = 0]) => ((d ~/ monthDays) + sm) % 12 + 1;
int yearOf(int d) => d ~/ yearDays + 1;
int weekOf(int d) => (d ~/ weekDays) % 4 + 1;

String dayLabel(int d, [int sm = 0]) =>
    '${monthOf(d, sm)}월 ${_ord[weekOf(d)]} 주 ${_dow[d % weekDays]}요일';

int needXp(int lv) => (lv - 1) * 50 + (lv - 1) * (lv - 1) * 2;

int lvOf(num xp) {
  var l = 1;
  while (needXp(l + 1) <= xp) {
    l++;
  }
  return l;
}

/// 1234567 → 1,234,567
String grouped(int n) {
  final s = n.abs().toString(), b = StringBuffer(n < 0 ? '-' : '');
  for (var i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 == 0) b.write(',');
    b.write(s[i]);
  }
  return b.toString();
}

/// 금액을 읽기 좋게: 4,777,000원 / 3,594만 원 / 50억 원 / 1조 2,000억 원
String wonT(num n) {
  final a = (n + 0.5).floor().abs(); // JS 의 Math.round 와 같은 반올림
  final s = n < 0 ? '−' : '';
  const jo = 1000000000000, eok = 100000000, man = 10000;
  if (a >= jo) {
    final e = a % jo ~/ eok;
    return '$s${a ~/ jo}조 ${e != 0 ? '${grouped(e)}억 ' : ''}원';
  }
  if (a >= eok) {
    final m = a % eok ~/ man;
    return '$s${grouped(a ~/ eok)}억 ${m != 0 ? '${grouped(m)}만 ' : ''}원';
  }
  if (a >= 10000000) return '$s${grouped(a ~/ man)}만 원';
  return '$s${grouped(a)}원';
}

bool _truthy(Object? v) => v == true || (v is num && v != 0) || (v is String && v.isNotEmpty);

/// 기록(JSON)을 한 줄로: 2년 차 4월 첫째 주 월요일 · 대리 Lv 33 · 3,594만 원
String recordSummary(Map<String, dynamic> o) {
  final c = o['C'] as Map<String, dynamic>;
  final d = (c['d'] as num).toInt();
  final sm = ((c['sm'] as num?) ?? 0).toInt();
  final rk = ((c['rk'] as num?) ?? 0).toInt();
  final xp = (c['xp'] as num?) ?? 0;
  final s = o['S'];
  final coin = (s is Map<String, dynamic> ? s['coin'] : c['coin']) as num;
  final won = coin * (_truthy(c['won']) ? 1 : 2000);
  return '${yearOf(d)}년 차 ${dayLabel(d, sm)} · ${rankNames[rk]} Lv ${lvOf(xp)} · ${wonT(won)}';
}

/// 프로필의 이름. 없으면 빈 글.
String recordName(Map<String, dynamic> o) {
  final pf = o['pf'];
  return pf is Map<String, dynamic> && pf['n'] is String ? pf['n'] as String : '';
}
