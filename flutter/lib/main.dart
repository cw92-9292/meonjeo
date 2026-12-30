// 「먼저 가보겠습니다」 플러터판. 지금은 1단계: 첫 화면과 기록 코드 읽기.
// 게임 규칙과 화면은 웹판(저장소 맨 위의 js 파일)에서 단계별로 옮겨 옵니다.
import 'package:flutter/material.dart';

import 'chat_page.dart';
import 'game_data.dart';
import 'record.dart';
import 'save_codec.dart';

const ink = Color(0xFF2B2140);
const paper = Color(0xFFFFF6E3);
const deep = Color(0xFF6F9FBF);
const sun = Color(0xFFF2663B);
const gold = Color(0xFFF2B84B);
const teal = Color(0xFF3F8479);
const red = Color(0xFFD8452E);

/// 플러터판의 판 번호. 웹판(0.99.x)과 따로 셉니다.
const flutterStage = '플러터판 2단계';

void main() => runApp(const GameApp());

class GameApp extends StatelessWidget {
  const GameApp({super.key, this.data});

  /// 시험에서는 읽어 둔 자료를 넘깁니다. 없으면 앱이 직접 읽습니다.
  final GameData? data;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: '먼저 가보겠습니다',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        fontFamily: 'Jua',
        scaffoldBackgroundColor: deep,
        colorScheme: ColorScheme.fromSeed(seedColor: sun),
      ),
      home: TitlePage(data: data),
    );
  }
}

/// 웹판의 카드: 종이색 바탕에 남색 굵은 테두리.
class PaperCard extends StatelessWidget {
  const PaperCard({super.key, required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: paper,
        border: Border.all(color: ink, width: 3),
      ),
      child: child,
    );
  }
}

/// 웹판의 단추: 아래쪽에 두꺼운 그림자 줄.
class InkButton extends StatelessWidget {
  const InkButton({super.key, required this.label, required this.onPressed, this.primary = false});
  final String label;
  final VoidCallback? onPressed;
  final bool primary;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: double.infinity,
      height: 52,
      child: OutlinedButton(
        onPressed: onPressed,
        style: OutlinedButton.styleFrom(
          backgroundColor: primary ? sun : paper,
          foregroundColor: primary ? paper : ink,
          side: const BorderSide(color: ink, width: 3),
          shape: const RoundedRectangleBorder(),
          textStyle: const TextStyle(fontFamily: 'Jua', fontSize: 17),
        ),
        child: Text(label),
      ),
    );
  }
}

class TitlePage extends StatefulWidget {
  const TitlePage({super.key, this.data});
  final GameData? data;

  @override
  State<TitlePage> createState() => _TitlePageState();
}

class _TitlePageState extends State<TitlePage> {
  final _code = TextEditingController();
  String? _name, _summary, _error;
  GameData? _data;
  String? _dataError;
  var _turn = 0;

  @override
  void initState() {
    super.initState();
    _data = widget.data;
    if (_data == null) {
      GameData.load().then((d) {
        if (mounted) setState(() => _data = d);
      }).catchError((Object e) {
        if (mounted) setState(() => _dataError = '대사를 읽지 못했습니다.');
      });
    }
  }

  /// 대화 맛보기: 처음에는 「간단한 건데」, 그다음부터는 차례로 다른 대사.
  void _openTalk() {
    final d = _data;
    if (d == null) return;
    final ids = d.talks.keys.toList();
    final id = _turn == 0 && d.talks.containsKey('one') ? 'one' : ids[(_turn * 37) % ids.length];
    _turn++;
    Navigator.of(context).push(MaterialPageRoute<void>(
      builder: (c) => ChatPage(
        data: d,
        talk: d.talks[id]!,
        onNext: () {
          Navigator.of(c).pop();
          _openTalk();
        },
      ),
    ));
  }

  @override
  void dispose() {
    _code.dispose();
    super.dispose();
  }

  void _read() {
    final text = _code.text.trim();
    setState(() {
      _name = _summary = _error = null;
      if (text.isEmpty) {
        _error = '기록 코드를 붙여 넣어 주세요.';
        return;
      }
      try {
        final o = ktUnpack(text);
        _summary = recordSummary(o);
        _name = recordName(o);
      } on SaveError catch (e) {
        _error = e.message == '잘림'
            ? '코드가 중간에 잘렸습니다. 처음부터 끝까지 다시 복사해 주세요.'
            : '기록 코드가 아닙니다. 웹판 「기록」 탭의 「기록 코드 복사」로 받은 글을 넣어 주세요.';
      } catch (_) {
        _error = '이 기록은 읽지 못했습니다.';
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(16, 20, 16, 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  decoration: BoxDecoration(border: Border.all(color: ink, width: 3)),
                  child: Image.asset('assets/logo.png', width: 240, height: 240, filterQuality: FilterQuality.none),
                ),
              ),
              const SizedBox(height: 16),
              const Text('먼저 가보겠습니다', textAlign: TextAlign.center, style: TextStyle(fontSize: 30, color: ink, height: 1.2)),
              const SizedBox(height: 4),
              const Text('오늘 몇 시에 퇴근했어?', textAlign: TextAlign.center, style: TextStyle(fontSize: 16, color: ink)),
              const SizedBox(height: 18),
              PaperCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text(flutterStage, style: TextStyle(fontSize: 18, color: ink)),
                    const SizedBox(height: 6),
                    Text(
                      _data == null
                          ? (_dataError ?? '대사를 읽는 중입니다.')
                          : '웹판의 대사 ${grouped(_data!.talks.length)}건을 그대로 읽었습니다. 대화방에서 답을 골라 볼 수 있습니다. 하루의 시계와 일은 다음 단계에서 잇습니다.',
                      key: const Key('stage'),
                      style: const TextStyle(fontSize: 14, color: ink, height: 1.5),
                    ),
                    const SizedBox(height: 10),
                    InkButton(key: const Key('talk'), label: '대화 맛보기', primary: true, onPressed: _data == null ? null : _openTalk),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              PaperCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text('기록 읽기', style: TextStyle(fontSize: 18, color: ink)),
                    const SizedBox(height: 6),
                    const Text(
                      '웹판에서 하던 기록을 그대로 읽는지 확인합니다.',
                      style: TextStyle(fontSize: 14, color: ink, height: 1.5),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      key: const Key('code'),
                      controller: _code,
                      minLines: 2,
                      maxLines: 3,
                      style: const TextStyle(fontSize: 13, color: ink),
                      decoration: const InputDecoration(
                        hintText: 'KT2.… 로 시작하는 기록 코드',
                        filled: true,
                        fillColor: Colors.white,
                        border: OutlineInputBorder(borderRadius: BorderRadius.zero, borderSide: BorderSide(color: ink, width: 2)),
                        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.zero, borderSide: BorderSide(color: ink, width: 2)),
                      ),
                    ),
                    const SizedBox(height: 10),
                    InkButton(key: const Key('read'), label: '기록 코드 확인', onPressed: _read),
                    if (_summary != null) ...[
                      const SizedBox(height: 12),
                      Text(_name == null || _name!.isEmpty ? '읽은 기록' : '$_name 님의 기록', style: const TextStyle(fontSize: 16, color: teal)),
                      const SizedBox(height: 2),
                      Text(_summary!, key: const Key('summary'), style: const TextStyle(fontSize: 15, color: ink, height: 1.5)),
                    ],
                    if (_error != null) ...[
                      const SizedBox(height: 12),
                      Text(_error!, key: const Key('error'), style: const TextStyle(fontSize: 14, color: red, height: 1.5)),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
