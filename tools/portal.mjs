// ポータル版の束作り(文字のファイルの分)。tools/portal.py から呼ばれる。絵・音・形の詰め方とまとめ方は portal.py
//   node tools/portal.mjs <書き出す場所> <poki|crazy|plain|offline>
// 1. ポータル版(LITE)で読むファイルを、読む順に1つの関数の中へ並べる(一番外の const と let は var に。前の順番どおりに動く)。裏で読む物(TALE_LATE)は、3D の用意が済んで、LATE.need() が呼ばれてから動かす
// 2. three.js と一緒に束ね、使わない所と LITE では通らない道を落として縮める
// 3. 機体や武器の内部の呼び名(p51、mig15 など)も、実物が分からない記号に替える。画面の名前は names.js の別名
// 4. 残った文だけを、言語ごとのファイルに書き出す
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { createRequire } from 'module'; import { fileURLToPath } from 'url';
const LIB = process.env.CS_LIB || path.join(process.env.HOME, '.cache/check-six/node_modules'), need = createRequire(path.join(LIB, 'x.js'));
const acorn = need('acorn'), walk = need('acorn-walk'), esbuild = need('esbuild'), terser = need('terser'), parse5 = need('parse5'), scope = need('eslint-scope'), MagicString = need('magic-string').default || need('magic-string');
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
const NOT = new Set(listOf('LITE_NOT')), TOO = listOf('TALE_TOO'), FULL = new Set(listOf('FULL_ONLY').filter(f => !TOO.includes(f))), ONLY = listOf('TALE_ONLY'), EARLY = ONLY.slice(0, 4), LATE = listOf('TALE_LATE').filter(f => !NOT.has(f));
const CODE = [...listOf('CODE').filter(f => !FULL.has(f) && f !== 'newtab').map(f => f === 'credits' ? 'thanks' : f), ...ONLY.slice(4)]; CODE.splice(CODE.indexOf('save') + 1, 0, 'lite');
/* 始めの手順から、使い回す関数だけを抜く */
const pick = (src, names) => parse(src).body.filter(n => n.type === 'FunctionDeclaration' ? names.includes(n.id.name) : n.type === 'VariableDeclaration' && n.declarations.some(d => names.includes(d.id.name))).map(n => src.slice(n.start, n.end)).join('\n');
const LANGS = vm.runInNewContext(/const LANGS = (\[[^\]]*\])/.exec(head)[1]);

/* ---------- 名前と音の表 ---------- */
/* 実物の名前は、鍵だけを残して消す */
function plainNames() { const src = read('names.js'), s = new MagicString(src); walk.simple(parse(src), { VariableDeclarator(n) { if (n.id.name === 'REAL') for (const p of n.init.properties) s.overwrite(p.value.start, p.value.end, '0'); } }); return s.toString(); }
/* 1권 に出る機体と砲の音、効果音、曲だけを目次に残す。昔の無線の声(v_)は使わない */
const PLANES = ['p51', 'yak9p', 'mig15'], RIDES = ['p51'], HEARD = new Set(['e_p51', 'e_yak9p', 'e_mig15', 'g_m2', 'g_b20a', 'g_b20b', 'g_nr23', 'g_n37', 'fx', 'fx2', 'm_calm', 'm_fight', 'm_danger', 'm_st']);
function soundTable() { const box = {}; vm.runInNewContext(read('sndtab.js').replace('const SNDTAB', 'this.SNDTAB'), box); const T = Object.fromEntries(Object.entries(box.SNDTAB).filter(([f]) => HEARD.has(f))); return { code: `const SNDTAB = ${JSON.stringify(T)};`, files: Object.keys(T) }; }
const SND = soundTable();
/* 人の声。1권 の長が呼ぶ物だけ。どれを呼ぶかは、それぞれの長の vox と scene.js の VOX に書いてある */
const VOX = new Set([...['scene', 'book1', 'fox', 'low'].flatMap(f => [...cut(read(f + '.js')).matchAll(/(?:vox: |VOX = \{ 1: )\[([^\]]*)\]/g)]).flatMap(m => m[1].match(/\w+_\w+/g) || [])]), recs = read('rec.js'), RECFILE = vm.runInNewContext('(' + /const FILE = (\{[^}]*\})/.exec(recs)[1] + ')'), HAVE = vm.runInNewContext(/const HAVE = (\[[^\]]*\])/.exec(recs)[1].replace('/*rec*/', '')).filter(n => [...VOX].some(k => new RegExp(`^${RECFILE[k]}(_[23])?$`).test(n)));
const voices = () => recs.replace(/const HAVE = \[[^\]]*\]/, `const HAVE = ${JSON.stringify(HAVE)}`).replace(/const FILE = \{[^}]*\}/, `const FILE = ${JSON.stringify(Object.fromEntries(Object.entries(RECFILE).filter(([k]) => VOX.has(k))))}`);

/* ---------- 並べる ---------- */
/* 操縦席は、乗る機体の分だけ。PITS.機種 = … の並びから、要らない行を落とす */
const pits = f => { const src = read(f + '.js'), s = new MagicString(src); for (const n of parse(src).body) { const L = n.type === 'ExpressionStatement' && n.expression.left; if (L?.object?.name === 'PITS' && !RIDES.includes(L.property.name)) s.remove(n.start, n.end); } return s.toString(); };
/* 실제 기록 の鍵は、文ごと落とす */
const bookOf = () => read('diary.js').replace(/ real: 'leaf_real\d+',/g, '');
const special = { names: plainNames, sndtab: () => SND.code, rec: voices, diary: bookOf, pits: () => pits('pits'), pits2: () => pits('pits2') }, file = f => inside(f, special[f] ? special[f]() : read(f + '.js'));
/* 2つに分けて束ねる。first.js は、日付を書いて空の絵を見せるまで(流れと文)。game.js は、three.js と残り全部。1つにすると、遅い回線では、日付を書き始める前に全部を待つことになる
   片方の一番外の名前をもう片方が使う所は、調べて橋を架ける。first → game は window.BRIDGE で渡し、game → first は window の上に、読むたびに今の値を返す口を作る */
const CATCH = `.catch(e => { console.error(e); window.broken_(window.WORDS?.html_121 || 'Some game files did not load. Check your connection and reload.', true); });`;
const firstBody = `${inside('head', head)}
at = f => f;
${OFF ? `/* 通信のない所で動かす版。中身は pack/ の束(字にした物)から出す */
var packs = {}; window.PACK = (f, s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); packs[f] = u; };
pull = async f => { if (!packs[f]) await add_('pack/' + f.replace(/\\W/g, '_') + '.js'); const u = packs[f]; delete packs[f]; return new Response(u); };
var FIRST = Promise.resolve();` : `/* 日付を書くのに要る物、次に空の絵。残りはその後で頼む(index.html の FIRST と同じ) */
var FIRST = !document.createElement('link').relList?.supports?.('preload') ? Promise.resolve() : Promise.race([new Promise(r => setTimeout(r, 6000)), Promise.all([ask('lang-' + LANG + '.js', 'script'), ask('fonts/hand-' + LANG + '.woff2', 'fetch'), ask('paper.webp', 'image')]).then(() => ask('sky.webp', 'image'))]);`}
${inside('fill', pick(fill, ['fillWords']))}
${inside('start', pick(start, ['loading', 'broken', 'tellTips']))}
var add_ = async (src, n = 3) => { for (;;) try { return await new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error(src)); }; document.body.append(s); }); } catch (e) { if (!--n) throw e; await new Promise(r => setTimeout(r, (4 - n) * 700)); } };
window.broken_ = broken; PAGE.lay();
${file('portal')}
await PORT.ready;
${file('names')}
await add_('lang-' + LANG + '.js');
${file('words')}
${EARLY.map(file).join('')}
fillWords();
var open_, done_, gate_ = new Promise(r => { open_ = r; }), late_ = new Promise(r => { done_ = r; }); window.LATE = { need: () => { open_(); return late_; }, wait: () => LATE.need() };
LOGBOOK.open(); loading(.2);`;
const gameBody = `${CODE.map(f => file(f) + (f === 'save' ? 'await CARRY.ready;\n' : '')).join('')}
{ const t = document.createElement('canvas'); if (!t.getContext('webgl2')) return broken($t('html_120')); }
${process.env.PEEK ? 'window.PEEK = s => eval(s);' : ''}
await boot();
await gate_;
${LATE.map(file).join('')}
done_();`;
const namesOf = src => { const G = scope.analyze(acorn.parse(`async () => {}; ${src}`, { ecmaVersion: 2023, sourceType: 'script', ranges: true, allowAwaitOutsideFunction: true, allowReturnOutsideFunction: true }), { ecmaVersion: 2023, sourceType: 'script' }).globalScope; return { own: new Set(G.variables.filter(v => v.defs.length).map(v => v.name)), use: new Set(G.through.map(r => r.identifier.name)) }; };
const N1 = namesOf(firstBody), N2 = namesOf(gameBody), down = [...N2.use].filter(n => N1.own.has(n)).sort(), up = [...N1.use].filter(n => N2.own.has(n)).sort(), twin = [...N1.own].filter(n => N2.own.has(n)); if (twin.length) throw new Error('両方にある名前 ' + twin);
const DEF = { LITE: 'true', SLIM: 'true', TALE: 'true', FIFTY: 'false', PREFS_KEY: '"dogfight-prefs"', 'window.PORTAL': JSON.stringify(PORTAL), 'window.SITE': '0', 'window.COUNT': '""', 'window.PACKED': 'true', 'window.VER': '""', 'window.__clock': 'undefined', 'window.__wreck': 'undefined', 'window.ASK_HOME': 'null' };
const bundle = async (contents, sourcefile) => (await esbuild.build({ stdin: { contents, resolveDir: LIB, sourcefile }, bundle: true, write: false, format: 'iife', target: 'es2020', minifySyntax: true, minifyWhitespace: false, legalComments: 'none', treeShaking: true, nodePaths: [LIB], alias: { three: path.join(LIB, 'three/build/three.module.js') }, define: DEF, logLevel: 'error' })).outputFiles[0].text;
const small = async (code, o = {}) => { if (process.env.PEEK) return code;      // PEEK=1: 中を覗ける形でまとめる(tools/test/portal_walk.py)。縮めないので、出す物には使わない
  const r = await terser.minify(code, { ecma: 2020, compress: { passes: 3, toplevel: true, pure_getters: false, ...o }, mangle: { toplevel: true }, format: { comments: false } }); return r.code; };
const early = await small(await bundle(`(async () => {\n${firstBody}\nwindow.BRIDGE = { ${down.join(', ')} }; await FIRST; await add_('game.js');\n})()${CATCH}`, 'first.js'));
const main = await small(await bundle(`import * as THREE from 'three';\n(async () => {\nvar { ${down.join(', ')} } = window.BRIDGE;\nfor (const [k, get, set] of [${up.map(n => `['${n}', () => ${n}, v => { ${n} = v; }]`).join(', ')}]) Object.defineProperty(window, k, { get, set, configurable: true });\n${gameBody}\n})()${CATCH}`, 'game.js'));
put('first.js', early); put('game.js', main); console.log('橋', down.length, up.length, up.join(' '));

/* ---------- 頁 ---------- */
const page5 = parse5.parse(cut(html.replace(/<!--[\s\S]*?-->/g, '')), { sourceCodeLocationInfo: true }), src5 = cut(html.replace(/<!--[\s\S]*?-->/g, '')), H = new MagicString(src5), find = (n, f, L = []) => { for (const c of n.childNodes || []) { if (f(c)) L.push(c); else find(c, f, L); } return L; };
const body = find(page5, n => n.nodeName === 'body')[0], attr = (n, k) => n.attrs?.find(a => a.name === k)?.value;
for (const n of find(body, n => n.attrs && attr(n, 'data-full') !== undefined || n.nodeName === 'script')) H.remove(n.sourceCodeLocation.startOffset, n.sourceCodeLocation.endOffset);
const bodyAt = body.sourceCodeLocation, inner = H.slice(bodyAt.startTag.endOffset, bodyAt.endTag.startOffset).replace(/(poster(?:_tall|_pad)?\.webp)\?v=\w+/g, '$1').replace(/\n\s*\n+/g, '\n').replace(/>\s*\n\s*</g, '><').trim();
const css = (await esbuild.transform(/<style>([\s\S]*?)<\/style>/.exec(html)[1].replace(/(\.webp)\?v=\w+/g, '$1'), { loader: 'css', minify: true, target: 'es2020' })).code.trim(), lay = await small(page, { toplevel: false });
const layed = (await terser.minify(page, { ecma: 2020, compress: { passes: 2 }, format: { comments: false } })).code;
put('index.html', `<!DOCTYPE html>
<html lang="en" class="tale"><head><meta charset="utf-8"><title>CHECK SIX</title>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><meta name="theme-color" content="#d3d8c4"><link rel="icon" href="data:,">
<style>${css}</style>
<script>${layed}</script></head>
<body class="${attr(body, 'class')}">${coded(inner)}
<script src="first.js"></script></body></html>
`);

/* ---------- 文 ---------- */
/* 使っている文の鍵。コードと頁に、引用符でくくって書いてある言葉 */
const all = early + main + inner, KEYS = new Set([...all.matchAll(/["'`]([a-z][a-z0-9_]*)["'`]/g)].map(m => m[1])), sizes = {};
/* 'slip_' + k や `leaf_q_${k}` のように、その場で組み立てる鍵の頭。HAND[…] + '_f8' は、鉛筆と打った字の分を足す */
const HEADS = new Set([...all.matchAll(/["'`]([a-z][a-z0-9]*_[a-z0-9_]*)(?:["'`]\s*\+|\$\{)/g)].map(m => m[1]));
for (const m of all.matchAll(/\+\s*["'`](_[a-z0-9]+)["'`]/g)) for (const h of ['pen', 'memo']) KEYS.add(h + m[1]);
for (const lang of LANGS) {
  let src = read(`lang/${lang}.js`); const ast = parse(src), s = new MagicString(src); let obj = null; walk.simple(ast, { ReturnStatement(n) { if (!obj && n.argument?.type === 'ObjectExpression' && n.argument.properties.length > 500) obj = n.argument; }, AssignmentExpression(n) { if (n.right.type === 'ObjectExpression') obj = n.right; } });
  const P = obj.properties, name = p => p.key.name ?? p.key.value; for (const p of P) { const k = name(p); for (const h of HEADS) if (k.startsWith(h) && /^[a-z0-9]{1,9}$/.test(k.slice(h.length))) KEYS.add(k); } const over = new Map(P.filter(p => /_p$/.test(name(p))).map(p => [name(p).slice(0, -2), p])), L = [];
  for (const p of P) { const k = name(p); if (/_p$/.test(k) || !KEYS.has(k)) continue; const v = (over.get(k) || p).value; L.push(`${k}: ${src.slice(v.start, v.end)}`); }
  s.overwrite(obj.start, obj.end, `{\n${L.join(',\n')}\n}`); const code = coded(await small(s.toString())); put(`lang-${lang}.js`, code); sizes[lang] = [L.length, code.length];
}
/* ---------- 出どころ ---------- */
/* 音の元の題には実物の機体の名前が入っている。画面の一覧(thanks.js)は作った人と許諾だけにして、題と頁はこの文書に全部書く。書体は言語で違うので、英語と日本語の両方を見る。昔の無線の声(credits_62)は使っていない */
{ const L = ['CHECK SIX - credits', '', 'Everything here was edited for the game. Titles are the ones their authors gave them.', ''], seen = new Set(); let SRCS, LICENCE; const T = s => String(s || '').replace(/<[^>]*>/g, '');
 for (const lang of ['en', 'ja']) {
  const box = vm.createContext({ window: { PORTAL: '' }, LANG: lang, TALE: true, LITE: false, document: {}, console }), run = s => vm.runInContext(s, box); run(read('names.js') + '\nthis.NAMES = NAMES;'); run(read(`lang/${lang}.js`)); run(read('words.js') + '\nthis.$t = $t;');
  const src = read('credits.js'), R = run(`(() => { ${src.slice(0, src.indexOf('/* ---------- 一覧'))}\nreturn { SRCS, CREDIT, LICENCE, old: $t('credits_62') }; })()`); if (lang === 'en') ({ SRCS, LICENCE } = R);
  for (const [h, , items] of R.CREDIT) { if (h === R.old) continue; const keys = [...new Set(items.flatMap(q => q[1]))].filter(k => !seen.has(k)); if (!keys.length) continue; L.push(lang === 'en' ? T(h).toUpperCase() : 'JAPANESE FONTS'); for (const k of keys) { seen.add(k); const [t, who, lic, u] = R.SRCS[k]; L.push(`"${T(t)}" by ${T(who)}, ${LICENCE[lic][0]}`, `  ${u}`); } L.push(''); }
 }
  L.push('LICENCES', ...[...new Set([...seen].map(k => SRCS[k][2]))].map(k => `${LICENCE[k][0]}: ${LICENCE[k][1].replace('/deed.ko', '/')}`), '', 'TERRAIN', 'Contains modified Copernicus Sentinel data 2023.', 'Elevation: Terrain Tiles (Mapzen, hosted on AWS Open Data), https://registry.opendata.aws/terrain-tiles/', '', 'CODE', 'three.js, MIT License, Copyright 2010-2023 three.js authors, https://github.com/mrdoob/three.js', '', fs.readFileSync(path.join(LIB, 'three/LICENSE'), 'utf8').trim(), '');
  put('CREDITS.txt', L.join('\r\n'));
}
put('list.json', JSON.stringify({ sounds: SND.files, voices: HAVE, planes: PLANES, langs: LANGS, codes: CODES }));
console.log(KIND, 'first.js', (early.length / 1024).toFixed(0) + 'KB', 'game.js', (main.length / 1024).toFixed(0) + 'KB', 'index.html', (fs.statSync(path.join(OUT, 'index.html')).size / 1024).toFixed(0) + 'KB', Object.entries(sizes).map(([k, [n, b]]) => `${k} ${n}문 ${(b / 1024).toFixed(0)}KB`).join(' '));
