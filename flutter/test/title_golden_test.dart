// 첫 화면을 그림으로 떠서 test/goldens 에 둡니다. 깃헙 빌드가 이 그림을 ci-flutter 가지에 올려,
// 플러터를 직접 돌리지 않고도 화면이 어떻게 나오는지 볼 수 있습니다.
import 'dart:io';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:game/main.dart';

Future<void> loadJua() async {
  final bytes = File('assets/fonts/Jua-Regular.ttf').readAsBytesSync();
  final loader = FontLoader('Jua')..addFont(Future.value(ByteData.view(Uint8List.fromList(bytes).buffer)));
  await loader.load();
}

Future<void> showApp(WidgetTester tester) async {
  tester.view.physicalSize = const Size(720, 1480);
  tester.view.devicePixelRatio = 2.0;
  addTearDown(tester.view.reset);
  await tester.pumpWidget(const GameApp());
  await tester.runAsync(() async {
    await precacheImage(const AssetImage('assets/logo.png'), tester.element(find.byType(TitlePage)));
  });
  await tester.pumpAndSettle();
}

void main() {
  setUpAll(loadJua);

  testWidgets('첫 화면', (tester) async {
    await showApp(tester);
    expect(find.text('먼저 가보겠습니다'), findsOneWidget);
    await expectLater(find.byType(GameApp), matchesGoldenFile('goldens/title.png'));
  });

  testWidgets('웹판의 기록 코드를 넣으면 요약이 나온다', (tester) async {
    await showApp(tester);
    await tester.enterText(find.byKey(const Key('code')), File('test/fixtures/save_d300.txt').readAsStringSync());
    await tester.tap(find.byKey(const Key('read')));
    await tester.pumpAndSettle();
    expect(find.text('2년 차 4월 첫째 주 월요일 · 대리 Lv 33 · 3,383만 원'), findsOneWidget);
    expect(find.text('김대리 님의 기록'), findsOneWidget);
    await expectLater(find.byType(GameApp), matchesGoldenFile('goldens/title_loaded.png'));
  });

  testWidgets('틀린 코드는 까닭을 알려 준다', (tester) async {
    await showApp(tester);
    await tester.enterText(find.byKey(const Key('code')), 'KT2.abc.KT1.AAAA');
    await tester.tap(find.byKey(const Key('read')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('error')), findsOneWidget);
    expect(find.byKey(const Key('summary')), findsNothing);
  });
}
