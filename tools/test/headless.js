/* ゲームを画面なしで動かす「世界」。even.js, mslask.js, movepay.js が使う
     const { world, seeded, link } = require('./headless.js'), A = world('DUEL, JUKE, stepFight, pilot, STEP');
   ファイルは1つの場を分け合うので、まとめて1つの関数に入れ、名前を挙げた物だけを返す。ゲームに計算のファイルや、読み込みの時に要る名前(TALE, FIFTY など)が増えて走らなくなったら、ここだけ直す
   SITE を付けると、別のフォルダーの版で動く(直す前と比べる時) */
'use strict';
const fs = require('fs'), path = require('path'), SITE = path.resolve(process.env.SITE || path.join(__dirname, '../..')), FILES = ['lang/ko', 'names', 'words', 'sign', 'save', 'stat', 'aircraft', 'types', 'bay', 'wards', 'aero', 'sim', 'ammo', 'missile', 'moves', 'ai', 'juke', 'hunt', 'team', 'station', 'ground', 'missions', 'sortie', 'run', 'halls', 'radar', 'versus', 'drilltab', 'drill', 'pairs', 'pairtab', 'demotab', 'newtab'];
const read = f => fs.readFileSync(path.join(SITE, f), 'utf8'), src = {};
/* more: いつものファイルの後に足すファイル  win: window に置く物(WIRE の時計 __clock など) */
function world(names, more = [], win = {}) {
  src[more] ||= [...FILES, ...more].map(f => read(f + '.js').replace(/^'use strict';/, '')).join('\n;').replace(/const \$t =/g, 'const $t_ =');
  const no = () => {}, doc = { addEventListener: no, body: { classList: { contains: () => false, toggle: no, add: no, remove: no } }, getElementById: () => null };
  return new Function('window', 'document', 'localStorage', 'addEventListener', 'matchMedia', 'navigator', 'location', '$t', 'LANG', 'TALE', 'LITE', 'SLIM', 'FIFTY', 'MutationObserver', `'use strict';${src[more]}\n;return { ${names} };`)({ WORDS: {}, addEventListener: no, ...win }, doc, { getItem: () => null, setItem: no }, no, () => ({ matches: false }), {}, { search: '', hash: '', hostname: '' }, k => k, 'ko', false, false, false, false, class { observe() {} });
}
const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* 2つの世界の対戦を、通信の代わりにつなぐ。本物と同じく、送る物を文字にしてから渡す */
function link(W, ws) { const p = ws.map((w, i) => JSON.parse(JSON.stringify(W[i].DUEL.pack(w)))); W[0].DUEL.read(ws[0], 'b', p[1]); W[1].DUEL.read(ws[1], 'a', p[0]); }
/* 前に置いた順の引数と、名前=値 に分ける */
function args(d) { const pos = []; for (const a of process.argv.slice(2)) { const i = a.indexOf('='); if (i < 0) pos.push(a); else if (a.slice(0, i) in d) d[a.slice(0, i)] = typeof d[a.slice(0, i)] === 'number' ? +a.slice(i + 1) : a.slice(i + 1); else { console.error(`모르는 설정 ${a}. 쓸 수 있는 것: ${Object.keys(d).join(' ')}`); process.exit(1); } } return [pos, d]; }
module.exports = { world, seeded, link, args, read, SITE };
