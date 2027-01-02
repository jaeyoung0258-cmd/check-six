/* 1950年代の編の英語と日本語(fifty_en.js, fifty_ja.js)に抜けがないか、字幕が読める速さか。  node tools/test/fifty/tongue.js
   1 編のファイルにある韓国語の文字列は、どれも両方の表にある   2 両方の表の鍵は同じ   3 無線と話の行は全部ある   4 声の長さに比べて長すぎる行、2行に入らない行はない
   SLOW=1 なら、速い順に20行ずつ出す */
const fs = require('fs'), path = require('path'), vm = require('vm'), W = path.resolve(__dirname, '../../..'), K = /[가-힣]/, read = f => fs.readFileSync(`${W}/${f}.js`, 'utf8');
/* 文字列、テンプレート、正規表現、コメントを見分けて、ハングルの入った文字列だけを返す。[行, 文, 印] */
function scan(src) {
  const out = [], stack = []; let i = 0, line = 1, last = ''; const nl = s => { for (const c of s) if (c === '\n') line++; }, reOk = () => !last || /[(,=:[!&|?{};+\-*%~^<>]$/.test(last) || /\b(return|typeof|case|in|of)$/.test(last);
  while (i < src.length) {
    const c = src[i], d = src[i + 1]; if (c === '\n') { line++; i++; continue; } if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && d === '/') { const j = src.indexOf('\n', i); i = j < 0 ? src.length : j; continue; } if (c === '/' && d === '*') { const j = src.indexOf('*/', i + 2); nl(src.slice(i, j + 2)); i = j + 2; continue; }
    if (c === "'" || c === '"') { let j = i + 1; while (src[j] !== c) j += src[j] === '\\' ? 2 : 1; const t = src.slice(i + 1, j); if (K.test(t)) out.push([line, t, c]); i = j + 1; last = c; continue; }
    if (c === '`' || (c === '}' && stack.length && stack[stack.length - 1] === 0)) {
      if (c === '}') stack.pop(); let j = i + 1, t = ''; while (src[j] !== '`') { if (src[j] === '\\') { t += src.slice(j, j + 2); j += 2; continue; } if (src[j] === '$' && src[j + 1] === '{') break; t += src[j]; j++; }
      if (K.test(t)) out.push([line, t, '`']); nl(t); if (src[j] === '`') { i = j + 1; last = '`'; } else { stack.push(0); i = j + 2; last = '{'; } continue;
    }
    if (c === '{' && stack.length) { stack[stack.length - 1]++; i++; last = c; continue; } if (c === '}' && stack.length) { stack[stack.length - 1]--; i++; last = c; continue; }
    if (c === '/' && reOk()) { let j = i + 1, k = false; while (src[j] !== '/' || k) { if (src[j] === '\\') j++; else if (src[j] === '[') k = true; else if (src[j] === ']') k = false; j++; } i = j + 1; last = '/x/'; continue; }
    if (/[\w$]/.test(c)) { let j = i; while (j < src.length && /[\w$\u0080-\uffff]/.test(src[j])) j++; last = src.slice(i, j); i = j; continue; }
    last = c; i++;
  }
  return out;
}
const table = l => { const w = { FIFTY_WORDS: null, typeReady: null }; w.window = w; vm.runInNewContext(read(`fifty_${l}`), { window: w, document: { fonts: { add() {} } }, pull: async () => ({ ok: false }), FontFace: class {}, console, Promise }); return w.FIFTY_WORDS; };
const box = { console, clamp: (a, b, c) => Math.min(c, Math.max(b, a)), LANG: 'ko' }; box.window = box; vm.createContext(box); vm.runInContext(read('lines') + '\n;var L_ = LINES;', box); vm.runInContext(read('voxtab') + '\n;var V_ = VOXTAB;', box);
const bad = [], say = (...a) => bad.push(a.join(' ')), EN = table('en'), JA = table('ja'), T = { en: EN, ja: JA }, num = s => s.replace(/\d+/g, '#');
/* 2 */
for (const part of ['who', 'say', 'text', 'gloss']) for (const k in EN[part]) if (!(k in JA[part]) && !/^(tag|pin|row):/.test(k)) say('일본어 표에 없음', part, k); for (const part of ['who', 'say', 'text', 'gloss']) for (const k in JA[part]) if (!(k in EN[part]) && k !== '#. ') say('영어 표에 없음', part, k);
/* 3 */
const ids = Object.keys(box.L_.T); for (const l in T) for (const id of ids) if (!T[l].say[id]) say(l, '대사 없음', id);
/* 1 */
const FILES = read_list(); function read_list() { const m = fs.readFileSync(`${W}/index.html`, 'utf8').match(/const FIFTY_ONLY = \[([^\]]+)\]/); return m[1].match(/[a-z_0-9]+/g).filter(f => f !== 'lines' && f !== 'voxtab'); }
const keys = Object.keys(EN.text), norm = new Map(keys.map(k => [num(k.replace(/^(tag|pin|row):/, '')), 1])), bits = keys.map(k => num(k)).join('\n');
/* 外に出ない字と、ほかの字とつないでから表を引く字(つないだ後の形が表にあるかは、walk.py の lang で見る) */
const INNER = new Set(['한국어', '촬영 버튼을', '스페이스를', '찍기 버튼', '기를 잃었다']);
for (const f of FILES) for (const [line, t, q] of scan(read(f))) { if (/\bvec[234]\b/.test(t)) continue; const s = num(t.replace(/<[^>]*>/g, '').replace(/^["',.: ]+|["',: ]+$/g, '').trim()); if (!K.test(s) || INNER.has(s) || norm.has(s) || norm.has(num(t))) continue; if (q === '`' || /^[^가-힣]*[가-힣]{1,3}[^가-힣]*$/.test(s)) { if (s.split(/\s*#\s*/).every(p => !K.test(p) || bits.includes(p.trim()))) continue; } say(`${f}.js:${line}`, '표에 없음', JSON.stringify(t)); }
/* 4 声の長さ(秒)に対する字の数と、2行に入るか。英語は半角、日本語は全角の数で */
const LIM = { en: { cps: 21, line: 62 }, ja: { cps: 9.5, line: 30 } }, wide = s => [...s].reduce((a, c) => a + (c.charCodeAt(0) < 0x2e80 && c !== '…' ? .55 : 1), 0), fast = { en: [], ja: [] };
for (const l in T) for (const [id, s] of Object.entries(T[l].say)) { const v = box.V_[id]?.[2]; if (K.test(s)) say(l, id, '한글이 남음', s); if (!v) continue; fast[l].push([s.length / v, id, s, v]); const lines = l === 'en' ? s.length / LIM.en.line : wide(s) / LIM.ja.line; if (lines > 2) say(l, id, '두 줄에 안 들어감', s); if (s.length / (v + 1.4) > LIM[l].cps) say(l, id, `너무 빠름 ${(s.length / v).toFixed(1)}자/초`, s); }
for (const l in T) for (const part of ['text', 'who']) for (const [k, v] of Object.entries(T[l][part])) if (K.test(typeof v === 'function' ? v('1', '2', '3') : v)) say(l, '한글이 남음', k);
if (process.env.SLOW) for (const l in fast) { console.log(l); for (const q of fast[l].sort((a, b) => b[0] - a[0]).slice(0, 20)) console.log('  ', q[0].toFixed(1), q[1], q[3], q[2]); }
console.log(bad.join('\n')); console.log(`대사 ${ids.length}줄, 글 ${keys.length}개, 파일 ${FILES.length}개.`, bad.length ? `문제 ${bad.length}` : '문제 없음'); process.exit(bad.length ? 1 : 0);
