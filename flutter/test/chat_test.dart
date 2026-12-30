// 웹판에서 꺼낸 대사를 플러터판이 그대로 읽는지, 대화방에서 답을 고르면 돌아오는 말이 오는지 봅니다.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:game/chat_page.dart';
import 'package:game/main.dart';

import 'helpers.dart';

void main() {
  final data = loadData();
  setUpAll(loadJua);

  test('웹판의 대사를 그대로 읽는다', () {
    expect(data.talks.length, greaterThan(1600));
    final t = data.talks['one']!;
    expect(t.room, 'boss');
    expect(data.roomName('boss'), '팀장');
    expect(t.lines, ['간단한 건데', '어제 그 자료, 숫자만 한 번 봐줄래?']);
    expect(t.choices.length, 4);
    expect(t.choices.first.say, '넵 바로 보겠습니다');
    expect(t.choices.first.back, '역시 빠르네 ㅎㅎ');
    expect(t.choices.first.work, 34);
    expect(t.choices.first.rep, 5);
    expect(t.choices[3].rank, 4);
    expect(data.roomName('team'), '우리 팀');
    expect(data.isGroup('team'), true);
    expect(data.isGroup('boss'), false);
    expect(data.speakerOf('team', 'sis: 이름 크게 써놨는데요'), ('선임', '이름 크게 써놨는데요'));
    expect(data.speakerOf('boss', '간단한 건데'), (null, '간단한 건데'));
  });

  test('모든 대사에 말, 답, 방 이름이 있다', () {
    for (final t in data.talks.values) {
      expect(t.lines, isNotEmpty, reason: t.id);
      expect(t.choices.length, greaterThanOrEqualTo(2), reason: t.id);
      expect(data.roomName(t.room), isNot(t.room), reason: '${t.id} 의 방 ${t.room}');
      for (final c in t.choices) {
        expect(c.say, isNotEmpty, reason: t.id);
      }
    }
  });

  testWidgets('대화방에서 답을 고르면 돌아오는 말이 온다', (tester) async {
    await showApp(tester, data);
    await tester.tap(find.byKey(const Key('talk')));
    await tester.pumpAndSettle();
    expect(find.byType(ChatPage), findsOneWidget);
    expect(find.text('팀장'), findsOneWidget);
    expect(find.text('간단한 건데'), findsOneWidget);
    expect(find.text('넵 바로 보겠습니다'), findsOneWidget);
    await expectLater(find.byType(GameApp), matchesGoldenFile('goldens/chat.png'));

    await tester.tap(find.byKey(const Key('choice0')));
    await tester.pumpAndSettle();
    expect(find.text('역시 빠르네 ㅎㅎ'), findsOneWidget);
    expect(find.text('일 +34분, 평판 +5'), findsOneWidget);
    await expectLater(find.byType(GameApp), matchesGoldenFile('goldens/chat_answered.png'));

    // 「다른 대화」: 다른 대사의 방이 열림
    await tester.tap(find.byKey(const Key('next')));
    await tester.pumpAndSettle();
    expect(find.byType(ChatPage), findsOneWidget);
    expect(find.text('간단한 건데'), findsNothing);
    await expectLater(find.byType(GameApp), matchesGoldenFile('goldens/chat_next.png'));

    await tester.tap(find.byKey(const Key('back')));
    await tester.pumpAndSettle();
    expect(find.byType(ChatPage), findsNothing);
  });
}
