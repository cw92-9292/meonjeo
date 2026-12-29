# 먼저 가보겠습니다

메신저에 답하며 여섯 시 퇴근을 노리는 도트 게임의 웹 판입니다.

- 플레이: https://cw92-9292.github.io/meonjeo/
- 기록은 브라우저에 저장되고, 구글로 로그인하면 게임 서버(Supabase)에도 저장됩니다.

## 구조

- `index.html`, `*.js`, `style.css`: 게임. 빌드 과정 없이 그대로 올립니다.
- `netcfg.js`: 게임 서버 주소와 공개용 키. 비밀 키는 넣지 않습니다.
- `net.js`: 서버 저장과 로그인. `vendor/supabase.js`를 씁니다.
- `server/schema.sql`: 서버의 표와 권한. Supabase의 SQL Editor에서 한 번 실행합니다.
