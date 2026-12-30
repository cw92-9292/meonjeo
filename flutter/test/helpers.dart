// 시험끼리 함께 쓰는 것: 글꼴, 웹판에서 꺼낸 자료, 휴대폰 크기의 화면.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:game/game_data.dart';
import 'package:game/main.dart';

Future<void> loadJua() async {
  final bytes = File('assets/fonts/Jua-Regular.ttf').readAsBytesSync();
  final loader = FontLoader('Jua')..addFont(Future.value(ByteData.view(Uint8List.fromList(bytes).buffer)));
  await loader.load();
}

/// tools/data.mjs 가 만든 자료. 깃헙 빌드는 시험 앞에 이 파일을 만듭니다.
GameData loadData() =>
    GameData.fromJson(jsonDecode(File('assets/data/game.json').readAsStringSync()) as Map<String, dynamic>);

Future<void> showApp(WidgetTester tester, GameData data) async {
  tester.view.physicalSize = const Size(720, 1480);
  tester.view.devicePixelRatio = 2.0;
  addTearDown(tester.view.reset);
  await tester.pumpWidget(GameApp(data: data));
  await tester.runAsync(() async {
    await precacheImage(const AssetImage('assets/logo.png'), tester.element(find.byType(TitlePage)));
  });
  await tester.pumpAndSettle();
}
