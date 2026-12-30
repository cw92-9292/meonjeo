// 대화방: 온 말을 읽고 답을 고르면 돌아오는 말이 옵니다. 웹판의 대화방 화면을 옮긴 것.
// 아직 하루의 시계, 일, 평판과는 이어져 있지 않습니다(다음 단계).
import 'package:flutter/material.dart';

import 'game_data.dart';
import 'main.dart' show ink, paper, gold;

const _chatBg = Color(0xFFD9E7EA);
const _mine = Color(0xFFF2B84B);

class FaceBox extends StatelessWidget {
  const FaceBox({super.key, required this.person, this.size = 40});
  final Person? person;
  final double size;

  @override
  Widget build(BuildContext context) {
    final p = person;
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(color: p?.bg ?? const Color(0xFFD9CBAA), border: Border.all(color: ink, width: 2)),
      child: p == null
          ? null
          : Stack(children: [
              // 얼굴 그림은 다음 단계에서 웹판의 도트 얼굴로 바꿉니다. 지금은 머리와 옷 색만.
              Positioned(left: size * .2, right: size * .2, top: size * .12, height: size * .3, child: ColoredBox(color: p.hair)),
              Positioned(left: size * .12, right: size * .12, bottom: 0, height: size * .28, child: ColoredBox(color: p.cloth)),
            ]),
    );
  }
}

class Bubble extends StatelessWidget {
  const Bubble({super.key, required this.text, this.mine = false});
  final String text;
  final bool mine;

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      constraints: const BoxConstraints(maxWidth: 250),
      decoration: BoxDecoration(color: mine ? _mine : paper, borderRadius: BorderRadius.circular(6)),
      child: Text(text, style: const TextStyle(fontSize: 15, color: ink, height: 1.4)),
    );
  }
}

class ChatPage extends StatefulWidget {
  const ChatPage({super.key, required this.data, required this.talk, this.onNext});
  final GameData data;
  final Talk talk;

  /// 「다른 대화」를 눌렀을 때. 없으면 단추가 보이지 않음.
  final VoidCallback? onNext;

  @override
  State<ChatPage> createState() => _ChatPageState();
}

class _ChatPageState extends State<ChatPage> {
  Choice? _picked;

  @override
  Widget build(BuildContext context) {
    final d = widget.data, t = widget.talk;
    final face = d.faceOf(t.room);
    return Scaffold(
      backgroundColor: _chatBg,
      body: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Container(
              color: paper,
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
              child: Row(children: [
                TextButton(
                  key: const Key('back'),
                  onPressed: () => Navigator.of(context).maybePop(),
                  child: const Text('‹ 목록', style: TextStyle(fontSize: 15, color: ink)),
                ),
                FaceBox(person: face, size: 32),
                const SizedBox(width: 10),
                Expanded(child: Text(d.roomName(t.room), style: const TextStyle(fontSize: 17, color: ink), overflow: TextOverflow.ellipsis)),
              ]),
            ),
            Container(height: 3, color: ink),
            Expanded(
              child: ListView(
                padding: const EdgeInsets.fromLTRB(12, 16, 12, 8),
                children: [
                  for (final line in t.lines) _incoming(d, t, line),
                  if (_picked != null) ...[
                    Align(alignment: Alignment.centerRight, child: Bubble(text: _picked!.say, mine: true)),
                    if (_picked!.back.isNotEmpty) _incoming(d, t, _picked!.back),
                  ],
                ],
              ),
            ),
            Container(height: 3, color: ink),
            Container(
              color: paper,
              padding: const EdgeInsets.fromLTRB(12, 10, 12, 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: _picked == null
                    ? [
                        const Text('답장 고르기', style: TextStyle(fontSize: 13, color: ink)),
                        const SizedBox(height: 6),
                        for (var i = 0; i < t.choices.length; i++) _choice(i, t.choices[i]),
                      ]
                    : [
                        Text(_effects(_picked!), key: const Key('effects'), style: const TextStyle(fontSize: 14, color: ink, height: 1.4)),
                        if (widget.onNext != null) ...[
                          const SizedBox(height: 8),
                          _plainButton('다른 대화', const Key('next'), widget.onNext!),
                        ],
                      ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _incoming(GameData d, Talk t, String line) {
    final (who, text) = d.speakerOf(t.room, line);
    return Align(
      alignment: Alignment.centerLeft,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        if (who != null) Padding(padding: const EdgeInsets.only(left: 2, bottom: 2), child: Text(who, style: const TextStyle(fontSize: 12, color: ink))),
        Bubble(text: text),
      ]),
    );
  }

  Widget _choice(int i, Choice c) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: SizedBox(
        height: 48,
        child: OutlinedButton(
          key: Key('choice$i'),
          onPressed: () => setState(() => _picked = c),
          style: OutlinedButton.styleFrom(
            backgroundColor: gold,
            foregroundColor: ink,
            alignment: Alignment.centerLeft,
            side: const BorderSide(color: ink, width: 3),
            shape: const RoundedRectangleBorder(),
            textStyle: const TextStyle(fontFamily: 'Jua', fontSize: 15),
          ),
          child: Text(c.say, overflow: TextOverflow.ellipsis),
        ),
      ),
    );
  }

  Widget _plainButton(String label, Key key, VoidCallback onPressed) {
    return SizedBox(
      height: 46,
      child: OutlinedButton(
        key: key,
        onPressed: onPressed,
        style: OutlinedButton.styleFrom(
          backgroundColor: paper,
          foregroundColor: ink,
          side: const BorderSide(color: ink, width: 3),
          shape: const RoundedRectangleBorder(),
          textStyle: const TextStyle(fontFamily: 'Jua', fontSize: 15),
        ),
        child: Text(label),
      ),
    );
  }

  /// 고른 답의 효과를 한 줄로: 일 +34분, 평판 +5
  String _effects(Choice c) {
    String sign(num n) => n > 0 ? '+$n' : '−${-n}';
    final parts = [
      if (c.work != 0) '일 ${sign(c.work)}분',
      if (c.rep != 0) '평판 ${sign(c.rep)}',
      if (c.mood != 0) '기력 ${sign(c.mood)}',
    ];
    return parts.isEmpty ? '달라진 것이 없습니다.' : parts.join(', ');
  }
}
