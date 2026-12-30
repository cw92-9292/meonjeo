// 첫 화면을 그림으로 떠서 test/goldens 에 둡니다. 깃헙 빌드가 이 그림을 ci-flutter 가지에 올려,
// 플러터를 직접 돌리지 않고도 화면이 어떻게 나오는지 볼 수 있습니다.
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:game/main.dart';

import 'helpers.dart';

void main() {
  final data = loadData();
  setUpAll(loadJua);

  testWidgets('첫 화면', (tester) async {
    await showApp(tester, data);
    expect(find.text('먼저 가보겠습니다'), findsOneWidget);
    expect(find.byKey(const Key('talk')), findsOneWidget);
    await expectLater(find.byType(GameApp), matchesGoldenFile('goldens/title.png'));
  });

  testWidgets('웹판의 기록 코드를 넣으면 요약이 나온다', (tester) async {
    await showApp(tester, data);
    await tester.enterText(find.byKey(const Key('code')), File('test/fixtures/save_d300.txt').readAsStringSync());
    await tester.ensureVisible(find.byKey(const Key('read')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('read')));
    await tester.pumpAndSettle();
    expect(find.text('2년 차 4월 첫째 주 월요일 · 대리 Lv 33 · 3,383만 원'), findsOneWidget);
    expect(find.text('김대리 님의 기록'), findsOneWidget);
    await tester.ensureVisible(find.byKey(const Key('summary')));
    await tester.pumpAndSettle();
    await expectLater(find.byType(GameApp), matchesGoldenFile('goldens/title_loaded.png'));
  });

  testWidgets('틀린 코드는 까닭을 알려 준다', (tester) async {
    await showApp(tester, data);
    await tester.enterText(find.byKey(const Key('code')), 'KT2.abc.KT1.AAAA');
    await tester.ensureVisible(find.byKey(const Key('read')));
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const Key('read')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('error')), findsOneWidget);
    expect(find.byKey(const Key('summary')), findsNothing);
  });
}
