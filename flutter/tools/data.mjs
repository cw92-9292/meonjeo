// 웹판의 대사와 자료를 플러터판이 읽을 수 있게 꺼냅니다(assets/data/*.json).
// 대사는 웹판 파일이 원본이고, 플러터판은 빌드할 때마다 여기서 새로 꺼내 씁니다: 대사를 두 번 고칠 일이 없습니다.
// 쓰는 법: node tools/data.mjs   (저장소 맨 위의 js 파일을 읽어 flutter/assets/data 에 씀)
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..', '..'), out = join(here, '..', 'assets', 'data');
// index.html 에 적힌 순서대로. 그림(art, cars, place, mods), 소리, 화면(ui), 서버(net)는 자료가 아니라 따로 옮김
const html = readFileSync(join(root, 'index.html'), 'utf8');
const order = [...html.matchAll(/<script src="([a-z0-9]+\.js)/g)].map(m => m[1]);
// game.js 는 규칙이지만, 대사를 읽어 만든 표(EV, POP, TEL, CHATS…)가 그 안에 있어 함께 돌려 표만 꺼냄
const skip = new Set(['audio.js', 'art.js', 'cars.js', 'mods.js', 'place.js', 'save.js', 'gift.js', 'netcfg.js', 'net.js', 'ui.js', 'credits.js']);
const files = order.filter(f => !skip.has(f));

const ctx = vm.createContext({ console, Math, JSON, Object, Array, String, Number, Infinity, NaN, isFinite, parseInt, parseFloat, Set, Map, Date, RegExp, Symbol, Error, structuredClone, module: undefined, window: {}, document: undefined });
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });

// 함수는 JSON 에 담기지 않음. 어디에 있었는지 적어 두어 손으로 옮길 목록으로 씀
const fnPaths = [];
const plain = (v, path, seen = new Set()) => {
  if (typeof v === 'function') { fnPaths.push(path); return undefined; }
  if (v === null || typeof v !== 'object') return typeof v === 'number' && !isFinite(v) ? { $num: String(v) } : v;
  if (seen.has(v)) return undefined; seen.add(v);
  if (v instanceof Set) return [...v].map((x, i) => plain(x, `${path}[${i}]`, seen));
  if (Array.isArray(v)) return v.map((x, i) => plain(x, `${path}[${i}]`, seen) ?? null);
  const o = {}; for (const k of Object.keys(v)) { const x = plain(v[k], `${path}.${k}`, seen); if (x !== undefined) o[k] = x; } return o;
};

const index = [], failed = [];
for (const f of files) {
  const src = readFileSync(join(root, f), 'utf8');
  // 맨 위의 const/let 이름만. 한 줄에 여럿(const A = 1, B = 2)인 것은 그 파일을 돌린 뒤 이름이 있는지로 가림
  const names = [...new Set([...src.matchAll(/(?:^|[;\n]|,)\s*(?:const |let )?([A-Z][A-Z0-9_]{1,})\s*=(?!=)/g)].map(m => m[1]))];
  let got = {};
  try {
    const probe = names.map(n => `try { __o[${JSON.stringify(n)}] = ${n}; } catch {}`).join('\n');
    ctx.__o = {};
    vm.runInContext(src.replace(/^'use strict';?/, ''), ctx, { filename: f });
    vm.runInContext(probe, ctx);
    got = ctx.__o;
  } catch (e) { failed.push(`${f}: ${String(e.message).slice(0, 120)}`); continue; }
  const data = {}; const before = fnPaths.length;
  for (const [k, v] of Object.entries(got)) { if (f === 'game.js' && (k === 'D_' || k === 'L_')) continue; /* 앞 파일들의 자료를 다시 묶은 것 */ const p = plain(v, `${f}:${k}`); if (p !== undefined) data[k] = p; }
  const json = JSON.stringify(data);
  writeFileSync(join(out, f.replace(/\.js$/, '.json')), json);
  index.push({ file: f, consts: Object.keys(data), bytes: json.length, functions: fnPaths.length - before });
}
writeFileSync(join(out, '_index.json'), JSON.stringify({ made: new Date().toISOString(), version: JSON.parse(readFileSync(join(root, 'version.json'), 'utf8')).v, files: index, failed, functions: fnPaths }, null, 1));
const total = index.reduce((a, x) => a + x.bytes, 0);
console.log(`자료 ${index.length}개 파일, ${(total / 1024).toFixed(0)} KB, 손으로 옮길 함수 ${fnPaths.length}곳, 못 읽은 파일 ${failed.length}개`);
for (const x of index) console.log(`  ${x.file.padEnd(11)} ${String((x.bytes / 1024).toFixed(0)).padStart(4)} KB  함수 ${String(x.functions).padStart(3)}  ${x.consts.slice(0, 8).join(' ')}${x.consts.length > 8 ? ` …(${x.consts.length})` : ''}`);
for (const x of failed) console.log('  실패:', x);
