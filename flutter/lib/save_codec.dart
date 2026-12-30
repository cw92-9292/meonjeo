// 기록 코드 읽고 쓰기. 웹판(save.js, ui.js 의 pack/unpack)과 같은 모양이라
// 서버(saves 표의 z)와 「기록 코드 복사」로 나온 글을 그대로 주고받습니다.
//
//   KT2.<검사값>.<몸통>      몸통 = KT1.<base64(deflate-raw(UTF-8 JSON))>  또는  KT0.<base64(UTF-8 JSON)>
import 'dart:convert';
import 'dart:io';

class SaveError implements Exception {
  SaveError(this.message);
  final String message;
  @override
  String toString() => 'SaveError: $message';
}

int _imul(int x, int y) => (x * y) & 0xFFFFFFFF;

/// save.js 의 hash(cyrb53)와 같은 값. 글자는 UTF-16 단위로 읽습니다.
String ktHash(String s) {
  var a = 0xdeadbeef, b = 0x41c6ce57;
  for (final c in s.codeUnits) {
    a = _imul(a ^ c, 2654435761);
    b = _imul(b ^ c, 1597334677);
  }
  a = _imul(a ^ (a >> 16), 2246822507) ^ _imul(b ^ (b >> 13), 3266489909);
  b = _imul(b ^ (b >> 16), 2246822507) ^ _imul(a ^ (a >> 13), 3266489909);
  return ((b & 2097151) * 4294967296 + a).toRadixString(36);
}

final _kt2 = RegExp(r'^KT2\.([0-9a-z]+)\.(KT[01]\..*)$');
final _kt = RegExp(r'^KT([01])\.([A-Za-z0-9+/=]+)$');

/// 기록 코드를 풀어 게임 기록(JSON 객체)으로 돌려줍니다. 잘렸거나 모양이 다르면 [SaveError].
Map<String, dynamic> ktUnpack(String code) {
  var x = code.replaceAll(RegExp(r'\s+'), '');
  final q = _kt2.firstMatch(x);
  if (q != null) {
    if (ktHash(q.group(2)!) != q.group(1)) throw SaveError('잘림');
    x = q.group(2)!;
  } else if (x.startsWith('KT2')) {
    throw SaveError('잘림');
  }
  final m = _kt.firstMatch(x);
  if (m == null || x.length > 1000000) throw SaveError('모양이 다름');
  try {
    List<int> u = base64.decode(base64.normalize(m.group(2)!));
    if (m.group(1) == '1') u = ZLibDecoder(raw: true).convert(u);
    final o = jsonDecode(utf8.decode(u));
    if (o is Map<String, dynamic>) return o;
  } catch (_) {
    throw SaveError('모양이 다름');
  }
  throw SaveError('모양이 다름');
}

/// 몸통만: KT1.<…>
String ktPackBody(String json) =>
    'KT1.${base64.encode(ZLibEncoder(raw: true).convert(utf8.encode(json)))}';

/// 게임 기록을 기록 코드로 묶습니다.
String ktPack(Map<String, dynamic> o) {
  final k = ktPackBody(jsonEncode(o));
  return 'KT2.${ktHash(k)}.$k';
}
