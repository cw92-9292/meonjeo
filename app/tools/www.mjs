// 저장소 맨 위의 게임 파일을 app/www 로 모으고, 앱 다리(native.js)를 묶어 index.html 에 꽂음.
// 게임 파일은 손대지 않고 그대로 씀: 웹판과 앱이 같은 코드로 돌아감.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, transform } from 'esbuild';

const app = join(dirname(fileURLToPath(import.meta.url)), '..'), root = join(app, '..'), www = join(app, 'www');
rmSync(www, { recursive: true, force: true }); mkdirSync(www);
const keep = f => /\.(js|css|html|json|png)$/.test(f) && f !== 'package.json';
for (const f of readdirSync(root)) if (keep(f)) cpSync(join(root, f), join(www, f));
cpSync(join(root, 'vendor'), join(www, 'vendor'), { recursive: true });

// 앱에 담는 게임 코드는 줄여서 넣음: 주석과 빈칸을 지우고 함수 안의 이름을 짧게 바꿔, 꺼내 읽기 어렵게 함.
// 파일끼리 주고받는 맨 위의 이름은 그대로 둠(문법도 바꾸지 않음). 웹판과 Claude 시험판에는 손대지 않음.
let before = 0, after = 0;
for (const f of readdirSync(www)) { if (!f.endsWith('.js')) continue; const src = readFileSync(join(www, f), 'utf8'); const out = (await transform(src, { minify: true, target: f === 'oops.js' ? 'es2015' : 'esnext', legalComments: 'none', charset: 'utf8' })).code; writeFileSync(join(www, f), out); before += src.length; after += out.length; } /* oops.js 는 옛 웹뷰에서도 읽혀야 하므로 옛 문법을 그대로 둠 */
{ const src = readFileSync(join(www, 'style.css'), 'utf8'), out = (await transform(src, { loader: 'css', minify: true, legalComments: 'none', charset: 'utf8' })).code; writeFileSync(join(www, 'style.css'), out); }
console.log(`코드 줄임: ${(before / 1024).toFixed(0)} KB → ${(after / 1024).toFixed(0)} KB`);

await build({ entryPoints: [join(app, 'src/native.js')], bundle: true, format: 'iife', target: 'es2020', minify: true, outfile: join(www, 'native.js') });

const p = join(www, 'index.html'); let h = readFileSync(p, 'utf8');
const at = h.indexOf('<script src="net.js');
if (at < 0) throw new Error('index.html 에서 net.js 를 찾지 못했습니다');
h = h.slice(0, at) + '<script src="native.js"></script>' + h.slice(at);
writeFileSync(p, h);
// 글꼴을 앱 안에 담음: 인터넷이 없어도 같은 글꼴로 보이고, 앱이 구글 글꼴 서버를 부르지 않음
mkdirSync(join(www, 'fonts'));
cpSync(join(root, 'flutter/assets/fonts/Jua-Regular.ttf'), join(www, 'fonts/Jua-Regular.ttf'));
cpSync(join(root, 'flutter/assets/fonts/Jua-OFL.txt'), join(www, 'fonts/Jua-OFL.txt'));
{ let h = readFileSync(p, 'utf8'); const n = h.length;
  h = h.replace(/<link rel="preconnect"[^>]*>/g, '').replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<style>@font-face{font-family:"Jua";src:url(fonts/Jua-Regular.ttf) format("truetype");font-display:swap}</style>');
  if (h.length === n || h.includes('fonts.googleapis.com')) throw new Error('index.html 의 글꼴 링크를 바꾸지 못했습니다');
  writeFileSync(p, h); }
// 0.99.99 광고의 앱 번호를 monet.json 에서 읽어 안드로이드와 아이폰의 설정 파일에 적음(한 곳만 고치면 되게)
{ const M = JSON.parse(readFileSync(join(app, 'monet.json'), 'utf8')), ok = x => /^ca-app-pub-\d{16}~\d{10}$/.test(x || '');
  if (!ok(M.admobAppAndroid) || !ok(M.admobAppIos)) throw new Error('monet.json 의 AdMob 앱 번호 모양이 다릅니다 (ca-app-pub-숫자16자리~숫자10자리)');
  writeFileSync(join(app, 'android/app/src/main/res/values/monet.xml'), `<?xml version='1.0' encoding='utf-8'?>\n<resources>\n    <string name="admob_app_id" translatable="false">${M.admobAppAndroid}</string>\n</resources>\n`);
  const ip = join(app, 'ios/App/App/Info.plist'); let pl = readFileSync(ip, 'utf8');
  const re = /(<key>GADApplicationIdentifier<\/key>\s*<string>)[^<]*(<\/string>)/;
  if (!re.test(pl)) throw new Error('Info.plist 에 GADApplicationIdentifier 가 없습니다');
  pl = pl.replace(re, `$1${M.admobAppIos}$2`); writeFileSync(ip, pl); }
const v = JSON.parse(readFileSync(join(root, 'version.json'), 'utf8')).v;
console.log(`www 준비: ${readdirSync(www).length}개 파일, 판 ${v}`);
