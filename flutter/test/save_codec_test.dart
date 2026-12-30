// 웹판이 실제로 만든 기록 코드와 값(test/fixtures)으로 플러터판의 읽기, 쓰기를 맞춰 봅니다.
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:game/record.dart';
import 'package:game/save_codec.dart';

void main() {
  final exp = jsonDecode(File('test/fixtures/expected.json').readAsStringSync()) as Map<String, dynamic>;
  String fix(String f) => File('test/fixtures/$f').readAsStringSync();

  test('검사값이 웹판과 같다', () {
    for (final h in exp['hashes'] as List) {
      expect(ktHash(h[0] as String), h[1], reason: 'hash of "${(h[0] as String).length} chars"');
    }
  });

  test('웹판이 만든 기록 코드를 읽는다', () {
    for (final s in exp['saves'] as List) {
      final code = fix(s['file'] as String);
      expect(code.length, s['chars']);
      final o = ktUnpack(code);
      expect((o['C'] as Map)['d'], s['d']);
      expect(recordName(o), s['name']);
      if (s['sum'] != null) expect(recordSummary(o), s['sum']);
      if (s['khash'] != null) expect(ktHash(code.substring(code.indexOf('.', 4) + 1)), s['khash']);
      if (s['logLen'] != null) expect(((o['C'] as Map)['log'] as List).length, s['logLen']);
      if (s['keys'] != null) expect(o.length, s['keys']);
    }
  });

  test('묶었다 풀어도 같은 기록이다', () {
    Directory('build/ci-out').createSync(recursive: true);
    for (final f in ['save_d6.txt', 'save_d300.txt', 'save_kt0.txt']) {
      final o = ktUnpack(fix(f));
      final again = ktPack(o);
      expect(again.startsWith('KT2.'), true);
      expect(jsonEncode(ktUnpack(again)), jsonEncode(o));
      // 플러터가 묶은 코드를 웹판이 읽는지는 밖에서 따로 확인합니다
      File('build/ci-out/dart_packed_$f').writeAsStringSync(again);
    }
  });

  test('잘리거나 모양이 다른 코드는 거절한다', () {
    final code = fix('save_d6.txt');
    expect(() => ktUnpack(code.substring(0, code.length - 7)), throwsA(isA<SaveError>().having((e) => e.message, 'message', '잘림')));
    expect(() => ktUnpack('KT2.abc'), throwsA(isA<SaveError>().having((e) => e.message, 'message', '잘림')));
    expect(() => ktUnpack('안녕하세요'), throwsA(isA<SaveError>().having((e) => e.message, 'message', '모양이 다름')));
    expect(() => ktUnpack('KT1.AAAA'), throwsA(isA<SaveError>()));
    expect(() => ktUnpack(''), throwsA(isA<SaveError>()));
    // 줄바꿈과 빈칸이 섞여도 읽음
    final spaced = '${code.substring(0, 40)}\n ${code.substring(40, 900)}  \n${code.substring(900)}\n';
    expect((ktUnpack(spaced)['C'] as Map)['d'], 6);
  });

  test('기록 한 줄 요약이 웹판과 글자까지 같다', () {
    for (final c in exp['sums'] as List) {
      expect(recordSummary(c['o'] as Map<String, dynamic>), c['sum'], reason: jsonEncode(c['o']));
    }
  });

  test('달력과 레벨', () {
    expect(dayLabel(0), '1월 첫째 주 월요일');
    expect(dayLabel(1080), '7월 첫째 주 월요일');
    expect(dayLabel(1080, 6), '1월 첫째 주 월요일');
    expect(yearOf(1080), 5);
    expect(lvOf(0), 1);
    expect(lvOf(51), 1);
    expect(lvOf(52), 2);
    expect(wonT(400000000), '4억 원');
    expect(wonT(-700000), '−700,000원');
  });
}
