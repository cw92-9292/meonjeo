// 저장소 맨 위의 게임 파일을 app/www 로 모으고, 앱 다리(native.js)를 묶어 index.html 에 꽂음.
// 게임 파일은 손대지 않고 그대로 씀: 웹판과 앱이 같은 코드로 돌아감.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const app = join(dirname(fileURLToPath(import.meta.url)), '..'), root = join(app, '..'), www = join(app, 'www');
rmSync(www, { recursive: true, force: true }); mkdirSync(www);
const keep = f => /\.(js|css|html|json|png)$/.test(f) && f !== 'package.json';
for (const f of readdirSync(root)) if (keep(f)) cpSync(join(root, f), join(www, f));
cpSync(join(root, 'vendor'), join(www, 'vendor'), { recursive: true });

await build({ entryPoints: [join(app, 'src/native.js')], bundle: true, format: 'iife', target: 'es2020', minify: true, outfile: join(www, 'native.js') });

const p = join(www, 'index.html'); let h = readFileSync(p, 'utf8');
const at = h.indexOf('<script src="net.js');
if (at < 0) throw new Error('index.html 에서 net.js 를 찾지 못했습니다');
h = h.slice(0, at) + '<script src="native.js"></script>' + h.slice(at);
writeFileSync(p, h);
const v = JSON.parse(readFileSync(join(root, 'version.json'), 'utf8')).v;
console.log(`www 준비: ${readdirSync(www).length}개 파일, 판 ${v}`);
