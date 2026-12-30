// 웹판에서 꺼낸 자료(assets/data/game.json)를 읽습니다. tools/data.mjs 가 빌드 때마다 새로 만듭니다.
// 대사는 웹판 game.js 가 읽어 만든 표(EV)를 그대로 받으므로, 답의 효과 값까지 웹판과 같습니다.
import 'dart:convert';
import 'dart:ui' show Color;

import 'package:flutter/services.dart' show rootBundle;

Color hexColor(String? s, [Color fallback = const Color(0xFFD9CBAA)]) {
  if (s == null || !RegExp(r'^#[0-9a-fA-F]{6}$').hasMatch(s)) return fallback;
  return Color(0xFF000000 | int.parse(s.substring(1), radix: 16));
}

/// 답 하나. 효과: w 일(분), r 평판, e 기력, c 월급, k 이 직급부터 고를 수 있음.
class Choice {
  Choice(this.raw);
  final Map<String, dynamic> raw;
  String get say => raw['say'] as String? ?? '';
  String get back => raw['back'] as String? ?? '';
  num get work => raw['w'] as num? ?? 0;
  num get rep => raw['r'] as num? ?? 0;
  num get mood => raw['e'] as num? ?? 0;
  int get rank => (raw['k'] as num?)?.toInt() ?? 0;
}

/// 메시지 한 건: 누가(room) 무슨 말(lines)을 했고 어떤 답(choices)을 고를 수 있는지.
class Talk {
  Talk(this.raw);
  final Map<String, dynamic> raw;
  String get id => raw['id'] as String;
  String get room => raw['w'] as String;
  List<String> get lines => (raw['m'] as List).cast<String>();
  late final List<Choice> choices = [for (final c in raw['c'] as List) Choice(c as Map<String, dynamic>)];
}

class Person {
  Person(this.key, this.name, this.bg, this.hair, this.cloth);
  final String key, name;
  final Color bg, hair, cloth;
}

class GameData {
  GameData.fromJson(Map<String, dynamic> j)
      : talks = {for (final e in (j['EV'] as Map<String, dynamic>).entries) e.key: Talk(e.value as Map<String, dynamic>)},
        _rooms = j['ROOM'] as Map<String, dynamic>,
        people = {
          for (final e in (j['WHO'] as Map<String, dynamic>).entries)
            e.key: Person(
              e.key,
              (e.value as Map<String, dynamic>)['n'] as String? ?? e.key,
              hexColor(((e.value as Map<String, dynamic>)['f'] as Map<String, dynamic>?)?['bg'] as String?),
              hexColor(((e.value as Map<String, dynamic>)['f'] as Map<String, dynamic>?)?['hair'] as String?, const Color(0xFF3A2F3C)),
              hexColor(((e.value as Map<String, dynamic>)['f'] as Map<String, dynamic>?)?['cloth'] as String?, const Color(0xFF46536E)),
            ),
        };

  static Future<GameData> load() async =>
      GameData.fromJson(jsonDecode(await rootBundle.loadString('assets/data/game.json')) as Map<String, dynamic>);

  final Map<String, Talk> talks;
  final Map<String, Person> people;
  final Map<String, dynamic> _rooms;

  /// 방 이름: 「우리 팀」, 「팀장」…
  String roomName(String room) {
    final r = _rooms[room];
    if (r is Map<String, dynamic> && r['n'] is String) return r['n'] as String;
    return people[room]?.name ?? room;
  }

  /// 여럿이 있는 방인가(말 앞에 「사람: 」이 붙음)
  bool isGroup(String room) {
    final r = _rooms[room];
    return r is Map<String, dynamic> && r['who'] is List;
  }

  /// 방의 얼굴로 쓸 사람. 단체방은 첫 사람.
  Person? faceOf(String room) {
    final r = _rooms[room];
    if (r is Map<String, dynamic>) {
      if (r['w'] is String) return people[r['w']];
      if (r['who'] is List && (r['who'] as List).isNotEmpty) return people[(r['who'] as List).first];
    }
    return people[room];
  }

  /// 「sis: 이름 크게 써놨는데요」 → (선임, 이름 크게 써놨는데요). 혼자 있는 방이면 말만.
  (String?, String) speakerOf(String room, String line) {
    final m = RegExp(r'^([a-z0-9]+): (.*)$').firstMatch(line);
    if (m == null) return (null, line);
    final p = people[m.group(1)];
    return p == null ? (null, line) : (p.name, m.group(2)!);
  }
}
