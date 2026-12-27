// ポータル版の束作り(文字のファイルの分)。tools/portal.py から呼ばれる。絵・音・形の詰め方とまとめ方は portal.py
//   node tools/portal.mjs <書き出す場所> <poki|crazy|plain|offline>
// 1. LITE で読むファイルを、読む順に1つの関数の中へ並べる(一番外の const と let は var に。前の順番どおりに動く)
// 2. three.js と一緒に束ね、使わない所と LITE では通らない道を落として縮める
// 3. 機体や武器の内部の呼び名(p51、mig15 など)も、実物が分からない記号に替える。画面の名前は names.js の別名
// 4. 残った文だけを、言語ごとのファイルに書き出す
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const LIB = process.env.CS_LIB || path.join(process.env.HOME, '.cache/check-six/node_modules'), need = createRequire(path.join(LIB, 'x.js'));
const acorn = need('acorn'), walk = need('acorn-walk'), esbuild = need('esbuild'), terser = need('terser'), parse5 = need('parse5'), MagicString = need('magic-string').default || need('magic-string');
const DIR = path.dirname(path.dirname(fileURLToPath(import.meta.url))), [, , OUT, KIND = 'plain'] = process.argv, OFF = KIND === 'offline', PORTAL = OFF ? 'plain' : KIND;
const read = f => fs.readFileSync(path.join(DIR, f), 'utf8'), put = (f, s) => { fs.mkdirSync(path.dirname(path.join(OUT, f)), { recursive: true }); fs.writeFileSync(path.join(OUT, f), s); };
const parse = s => acorn.parse(s, { ecmaVersion: 2023, sourceType: 'script', allowAwaitOutsideFunction: true });

/* ---------- 内部の呼び名 ---------- */
export const CODES = {
  p51: 'zb01', f86: 'zb02', f5a: 'zb03', f4d: 'zb04', a37: 'zb05', f4e: 'zb06', f5e: 'zb07', f16c: 'zb08', f15k: 'zb09', fa50: 'zb10', f35a: 'zb11', kf21: 'zb12',
  yak9p: 'zr01', il10: 'zr02', mig15: 'zr03', mig17: 'zr04', mig19s: 'zr05', su7: 'zr06', mig21: 'zr07', a5: 'zr08', mig23: 'zr09', su25: 'zr10', mig29: 'zr11', mig19: 'zr12',
  c54: 'zw01', b29: 'zw02', rb47: 'zw03', b52: 'zw04', rc135: 'zw05', tu2: 'zw06', an2: 'zw07', tu16: 'zw08', il28: 'zw09',
  nr23: 'zg04', n37: 'zg05', m39: 'zg06', gsh23: 'zg07', m61: 'zg08', gsh30: 'zg09', nr30: 'zg10', gau22: 'zg11',
  aim9p: 'zm01', pl2: 'zm02', aim9m: 'zm03', r60m: 'zm04', r73: 'zm05', aim9x: 'zm06', irist: 'zm07', hvar: 'zm08', rs132: 'zm11', fab250: 'zm12', fab100: 'zm13', aim9: 'zm14',
  t34: 'zs01', gaz51: 'zs02', zpu4: 'zs03', chaho: 'zs04', kongbang: 'zs05', sungho: 'zs06', rokaf: 'zn01', kpaf: 'zn02', dprk: 'zn03', f4_nick: 'zb06_nick'
};      // m2 と m3 は、僚機の番号(m + 2)と同じ字なので替えない
const TOKEN = new RegExp(`(?<![A-Za-z0-9#])(${Object.keys(CODES).sort((a, b) => b.length - a.length).join('|')})(?![A-Za-z0-9])`, 'g'), coded = s => s.replace(TOKEN, m => CODES[m]);
const cut = s => s.replace(/[ \t]*\/\* @full[\s\S]*?\/\* @end \*\//g, '');

/* ---------- 1つのファイルを、関数の中に置ける形へ ---------- */
function inside(name, src) {
  src = cut(src); const s = new MagicString(src), ast = parse(src);
  for (const n of ast.body) {
    if (n.type === 'ExpressionStatement' && n.directive) s.remove(n.start, n.end);
    if (n.type === 'VariableDeclaration' && n.kind !== 'var') s.overwrite(n.start, n.start + n.kind.length, 'var');
    if (n.type === 'ClassDeclaration') { s.appendLeft(n.start, `var ${n.id.name} = `); s.appendRight(n.end, ';'); }
  }
  const swap = (a, b) => { const x = src.slice(a, b), y = coded(x); if (x !== y) s.overwrite(a, b, y); };
  walk.full(ast, n => {
    if (n.type === 'Literal' && (typeof n.value === 'string' || n.regex)) swap(n.start, n.end); if (n.type === 'TemplateElement') swap(n.start, n.end);
    if (n.type === 'Property' && !n.computed) { const k = src.slice(n.key.start, n.key.end); if (n.shorthand && coded(k) !== k) throw new Error(`${name}: 略した書き方の ${k}`); swap(n.key.start, n.key.end); }
    if (n.type === 'MemberExpression' && !n.computed) swap(n.property.start, n.property.end);
  });
  return `/* ${name} */\n${s.toString()}\n`;
}

/* ---------- index.html から ---------- */
const html = read('index.html'), scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]), one = key => { const L = scripts.filter(s => s.includes(key)); if (L.length !== 1) throw new Error(`index.html の ${key}`); return L[0]; };
const head = one('const plainOf'), page = one('const PAGE'), fill = one('function fillWords'), start = one('const FULL_ONLY'), listOf = k => vm.runInNewContext(new RegExp(`const ${k} = (\\[[^\\]]*\\])`).exec(start)[1]);
const FULL = new Set(listOf('FULL_ONLY')), CODE = listOf('CODE').filter(f => !FULL.has(f)); CODE.splice(CODE.indexOf('save') + 1, 0, 'lite', 'thanks');
/* 始めの手順から、使い回す関数だけを抜く */
const pick = (src, names) => parse(src).body.filter(n => n.type === 'FunctionDeclaration' ? names.includes(n.id.name) : n.type === 'VariableDeclaration' && n.declarations.some(d => names.includes(d.id.name))).map(n => src.slice(n.start, n.end)).join('\n');
const LANGS = vm.runInNewContext(/const LANGS = (\[[^\]]*\])/.exec(head)[1]);

/* ---------- 名前と音の表 ---------- */
/* 実物の名前は、鍵だけを残して消す */
function plainNames() { const src = read('names.js'), s = new MagicString(src); walk.simple(parse(src), { VariableDeclarator(n) { if (n.id.name === 'REAL') for (const p of n.init.properties) s.overwrite(p.value.start, p.value.end, '0'); } }); return s.toString(); }
/* 型の名前を呼ぶ声(s_ t_)は使わない。音のファイルからも切り出すので、目次を作り直す。切り方は portal.py に渡す */
function soundTable() {
  const src = read('sndtab.js'), box = {}; vm.runInNewContext(src.replace('const SNDTAB', 'this.SNDTAB'), box); const T = JSON.parse(JSON.stringify(box.SNDTAB)), cuts = {};
  for (const [f, L] of Object.entries(T)) { const keep = Object.entries(L).filter(([k]) => !/^[st]_/.test(k)); if (keep.length === Object.keys(L).length) continue; let at = 0; cuts[f] = []; T[f] = {}; for (const [k, q] of keep.sort((a, b) => a[1][0] - b[1][0])) { cuts[f].push([q[0], q[1]]); T[f][k] = [at, ...q.slice(1)]; at += q[1]; } }
  return { code: `const SNDTAB = ${JSON.stringify(T)};`, cuts, files: Object.keys(T) };
}
const SND = soundTable();

/* ---------- 並べる ---------- */
const special = { names: plainNames, sndtab: () => SND.code }, file = f => inside(f, special[f] ? special[f]() : read(f + '.js'));
const text = `import * as THREE from 'three';
const boot_ = async () => {
${inside('head', head)}
at = f => f;
${OFF ? `/* 通信のない所で動かす版。中身は pack/ の束(字にした物)から出す */
var packs = {}; window.PACK = (f, s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); packs[f] = u; };
pull = async f => { if (!packs[f]) await add_('pack/' + f.replace(/\\W/g, '_') + '.js'); const u = packs[f]; delete packs[f]; return new Response(u); };` : ''}
${inside('fill', pick(fill, ['fillWords']))}
${inside('start', pick(start, ['loading', 'broken', 'tellTips']))}
var add_ = async (src, n = 3) => { for (;;) try { return await new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error(src)); }; document.body.append(s); }); } catch (e) { if (!--n) throw e; await new Promise(r => setTimeout(r, (4 - n) * 700)); } };
window.broken_ = broken; PAGE.lay();
${file('portal')}
await PORT.ready; loadType();
${file('names')}
await add_('lang-' + LANG + '.js');
${file('words')}
fillWords(); tellTips(); loading(.2);
${CODE.map(f => file(f) + (f === 'save' ? 'await CARRY.ready;\n' : '')).join('')}
{ const t = document.createElement('canvas'); if (!t.getContext('webgl2')) return broken($t('html_120')); }
${process.env.PEEK ? 'window.PEEK = s => eval(s);' : ''}
await boot();
};
boot_().catch(e => { console.error(e); window.broken_(window.WORDS?.html_121 || 'Some game files did not load. Check your connection and reload.', true); });
`;
const made = await esbuild.build({
  stdin: { contents: text, resolveDir: LIB, sourcefile: 'game.js' }, bundle: true, write: false, format: 'iife', target: 'es2020', minifySyntax: true, minifyWhitespace: false, legalComments: 'none', treeShaking: true, nodePaths: [LIB],
  alias: { three: path.join(LIB, 'three/build/three.module.js') }, define: { LITE: 'true', SLIM: 'true', TALE: 'false', 'window.PORTAL': JSON.stringify(PORTAL), 'window.SITE': '0', 'window.COUNT': '""', 'window.PACKED': 'true', 'window.VER': '""', 'window.__clock': 'undefined', 'window.__wreck': 'undefined', 'window.ASK_HOME': 'null' }, logLevel: 'error'
});
const small = async (code, o = {}) => { if (process.env.PEEK) return code;      // PEEK=1: 中を覗ける形でまとめる(tools/test/portal_same.py)。縮めないので、出す物には使わない
  const r = await terser.minify(code, { ecma: 2020, compress: { passes: 3, toplevel: true, pure_getters: false, ...o }, mangle: { toplevel: true }, format: { comments: false } }); return r.code; };
const main = await small(made.outputFiles[0].text);
put('game.js', main);

/* ---------- 頁 ---------- */
const page5 = parse5.parse(cut(html.replace(/<!--[\s\S]*?-->/g, '')), { sourceCodeLocationInfo: true }), src5 = cut(html.replace(/<!--[\s\S]*?-->/g, '')), H = new MagicString(src5), find = (n, f, L = []) => { for (const c of n.childNodes || []) { if (f(c)) L.push(c); else find(c, f, L); } return L; };
const body = find(page5, n => n.nodeName === 'body')[0], attr = (n, k) => n.attrs?.find(a => a.name === k)?.value;
for (const n of find(body, n => n.attrs && attr(n, 'data-full') !== undefined || n.nodeName === 'script')) H.remove(n.sourceCodeLocation.startOffset, n.sourceCodeLocation.endOffset);
const bodyAt = body.sourceCodeLocation, inner = H.slice(bodyAt.startTag.endOffset, bodyAt.endTag.startOffset).replace(/(poster(?:_tall)?\.webp)\?v=\w+/g, '$1').replace(/\n\s*\n+/g, '\n').replace(/>\s*\n\s*</g, '><').trim();
const css = (await esbuild.transform(/<style>([\s\S]*?)<\/style>/.exec(html)[1].replace(/(\.webp)\?v=\w+/g, '$1'), { loader: 'css', minify: true, target: 'es2020' })).code.trim(), lay = await small(page, { toplevel: false });
const layed = (await terser.minify(page, { ecma: 2020, compress: { passes: 2 }, format: { comments: false } })).code;
put('index.html', `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>CHECK SIX</title>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><meta name="theme-color" content="#122647"><meta name="description" content="A browser dogfight. Chase them down from 1950 to 2026."><link rel="icon" href="data:,">
<style>${css}</style>
<script>${layed}</script></head>
<body class="${attr(body, 'class')}">${coded(inner)}
<script src="game.js"></script></body></html>
`);

/* ---------- 文 ---------- */
const all = main + inner, KEYS = new Set([...all.matchAll(/(?<![\w-])([a-z][a-z0-9]*(?:_[a-z0-9]+)*_[a-z0-9]+)(?![\w-])/g)].map(m => m[1])), sizes = {};
for (const lang of LANGS) {
  let src = read(`lang/${lang}.js`); const ast = parse(src), s = new MagicString(src); let obj = null; walk.simple(ast, { ReturnStatement(n) { if (!obj && n.argument?.type === 'ObjectExpression' && n.argument.properties.length > 500) obj = n.argument; }, AssignmentExpression(n) { if (n.right.type === 'ObjectExpression') obj = n.right; } });
  const P = obj.properties, name = p => p.key.name ?? p.key.value, over = new Map(P.filter(p => /_p$/.test(name(p))).map(p => [name(p).slice(0, -2), p])), L = [], miss = new Set(KEYS);
  for (const p of P) { const k = name(p); if (/_p$/.test(k) || !KEYS.has(k)) continue; miss.delete(k); const v = (over.get(k) || p).value; L.push(`${k}: ${src.slice(v.start, v.end)}`); }
  s.overwrite(obj.start, obj.end, `{\n${L.join(',\n')}\n}`); const code = coded(await small(s.toString())); put(`lang-${lang}.js`, code); sizes[lang] = [L.length, code.length];
}
/* ---------- 出どころ ---------- */
/* 音の元の題には実物の機体の名前が入っている。画面の一覧(thanks.js)は作った人と許諾だけにして、題と頁はこの文書に全部書く */
{
  const box = vm.createContext({ window: { PORTAL: '' }, LANG: 'en', document: {}, console }), run = s => vm.runInContext(s, box); run(read('names.js') + '\nthis.NAMES = NAMES;'); run(read('lang/en.js')); run(read('words.js') + '\nthis.$t = $t;');
  const src = read('credits.js'), { SRCS, CREDIT, LICENCE } = run(`(() => { ${src.slice(0, src.indexOf('/* ---------- 一覧'))}\nreturn { SRCS, CREDIT, LICENCE }; })()`), L = [], T = s => String(s || '').replace(/<[^>]*>/g, '');
  L.push('CHECK SIX - credits', '', 'Everything here was edited for the game. Titles are the ones their authors gave them.', ''); const seen = new Set();
  for (const [h, , items] of CREDIT) { const keys = [...new Set(items.flatMap(q => q[1]))].filter(k => !seen.has(k)); if (!keys.length) continue; L.push(T(h).toUpperCase()); for (const k of keys) { seen.add(k); const [t, who, lic, u] = SRCS[k]; L.push(`"${T(t)}" by ${T(who)}, ${LICENCE[lic][0]}`, `  ${u}`); } L.push(''); }
  L.push('LICENCES', ...[...new Set([...seen].map(k => SRCS[k][2]))].map(k => `${LICENCE[k][0]}: ${LICENCE[k][1].replace('/deed.ko', '/')}`), '', 'TERRAIN', 'Contains modified Copernicus Sentinel data 2023.', 'Elevation: Terrain Tiles (Mapzen, hosted on AWS Open Data), https://registry.opendata.aws/terrain-tiles/', '', 'CODE', 'three.js, MIT License, Copyright 2010-2023 three.js authors, https://github.com/mrdoob/three.js', '', fs.readFileSync(path.join(LIB, 'three/LICENSE'), 'utf8').trim(), '');
  put('CREDITS.txt', L.join('\r\n'));
}
put('list.json', JSON.stringify({ cuts: SND.cuts, sounds: SND.files, langs: LANGS, codes: CODES }));
console.log(KIND, 'game.js', (main.length / 1024).toFixed(0) + 'KB', 'index.html', (fs.statSync(path.join(OUT, 'index.html')).size / 1024).toFixed(0) + 'KB', Object.entries(sizes).map(([k, [n, b]]) => `${k} ${n}문 ${(b / 1024).toFixed(0)}KB`).join(' '));
