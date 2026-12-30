# 먼저 가보겠습니다

메신저에 답하며 여섯 시 퇴근을 노리는 도트 게임의 웹 판입니다.

- 플레이: https://cw92-9292.github.io/meonjeo/
- 기록은 브라우저에 저장되고, 구글로 로그인하면 게임 서버(Supabase)에도 저장됩니다.

## 구조

- `index.html`, `*.js`, `style.css`: 게임. 빌드 과정 없이 그대로 올립니다.
- `netcfg.js`: 게임 서버 주소와 공개용 키. 비밀 키는 넣지 않습니다.
- `net.js`: 서버 저장과 로그인. `vendor/supabase.js`를 씁니다.
- `server/schema.sql`: 서버의 표와 권한. Supabase의 SQL Editor에서 한 번 실행합니다.
- `app/`: 위 게임 파일을 그대로 감싼 안드로이드 앱(Capacitor). 앱 ID `com.meonjeogabo.game`.
  - `npm run sync`가 게임 파일을 `app/www`로 모으고 앱 다리(`src/native.js`)를 꽂습니다.
  - 올릴 때마다 깃헙이 시험용 APK를 만듭니다(Actions의 「안드로이드 앱」). 서명 Secrets(`KT_KEYSTORE_B64`, `KT_KEYSTORE_PASSWORD`, `KT_KEY_ALIAS`, `KT_KEY_PASSWORD`)가 있으면 스토어용 AAB도 만듭니다.
- `flutter/`: 플러터로 다시 짜는 판. 지금은 1단계(첫 화면, 기록 코드 읽기와 쓰기).
  - 대사와 자료는 웹판 파일이 원본입니다. `node flutter/tools/data.mjs`가 빌드 때마다 꺼냅니다.
  - 올릴 때마다 깃헙이 검사, 시험, 시험용 APK를 돌리고 결과와 화면 그림을 `ci-flutter` 가지에 올립니다(Actions의 「플러터판」).

## 판을 올릴 때

웹판(이 저장소), Claude 안의 시험판, 기획서 세 곳을 함께 올립니다. `index.html`의 `?v=`와 `version.json`의 판 번호를 같이 바꿉니다.
- `store/`: 구글 플레이 등록 자료. `listing-ko.md`(이름, 설명, 신고 초안), 아이콘, 대표 이미지, 스크린샷.
