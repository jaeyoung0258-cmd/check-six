/* ゲームの中の文字盤(typer.js)の、字の組み立てを確かめる。画面なし、1秒
     node tools/test/typer.js              全部
     node tools/test/typer.js ㄱㅏㅂㅅㅏ     その順に打つとどうなるかを見る */
'use strict';
const { world, seeded } = require('./headless.js'), { TYPER } = world('TYPER', ['typer']), { put, cut, all, empty } = TYPER.hangul, run = s => [...s].reduce(put, empty), type = s => all(run(s));
if (process.argv[2]) { let q = empty; for (const k of process.argv[2]) { q = put(q, k); console.log(k, JSON.stringify(all(q))); } while (all(q)) { q = cut(q); console.log('지움', JSON.stringify(all(q))); } process.exit(); }
let bad = 0; const want = (a, b, s) => { if (a !== b && ++bad < 20) console.log(`  틀림 ${s}: ${JSON.stringify(a)}, 나와야 할 것 ${JSON.stringify(b)}`); };
/* 1字ずつ。全部の한글を、打つ順の字母へばらして打ち、同じ字になるか。消すと、打った数だけで空になるか */
const H = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', B = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅗㅏ', 'ㅗㅐ', 'ㅗㅣ', 'ㅛ', 'ㅜ', 'ㅜㅓ', 'ㅜㅔ', 'ㅜㅣ', 'ㅠ', 'ㅡ', 'ㅡㅣ', 'ㅣ'], F = ['', 'ㄱ', 'ㄲ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const split = c => { const n = c.charCodeAt(0) - 0xac00; return H[n / 588 | 0] + B[(n % 588) / 28 | 0] + F[n % 28]; };
for (let i = 0; i < 11172; i++) { const c = String.fromCharCode(0xac00 + i), s = split(c); want(type(s), c, s); let q = run(s), n = 0; while (all(q) && n < 9) { q = cut(q); n++; } want(n, s.length, c + ' 지우기'); }
/* つながり。終声に付いた字が、次の母音で初声へ移る所まで */
const rnd = seeded(5); for (let i = 0; i < 20000; i++) { const s = Array.from({ length: 2 + rnd() * 7 | 0 }, () => String.fromCharCode(0xac00 + rnd() * 11172 | 0)).join(''), t = [...s].map(split).join(''); want(type(t), s, t); }
for (const [k, s] of [['ㄱㅏㅂㅅㅏ', '갑사'], ['ㄱㅏㅂㅅㅇㅣ', '값이'], ['ㅇㅏㄴㅎㄷㅏ', '않다'], ['ㄲㅏㄲㅏ', '까까'], ['ㄷㅗㄲㅐㅂㅣ', '도깨비'], ['ㅇㅗㅐㅜㅓㄹ', '왜ㅝㄹ'], ['ㅋㅋㅋ', 'ㅋㅋㅋ'], ['ㅏㅏ', 'ㅏㅏ'], ['ㄱㅏㄸㅏ', '가따'], ['ㅎㅏㄴAㄱ', '한Aㄱ'], ['F-15', 'F-15'], ['ㅎㅏㄴ ㄱㅡㄹ', '한 글']]) want(type(k), s, k);
/* 1度消してから打ち直す */
{ let q = run('ㅎㅏㄴㄱㅡㄹ'); q = cut(q); want(all(q), '한그', '한글에서 하나 지움'); q = put(put(q, 'ㄹ'), 'ㅣ'); want(all(q), '한그리', '지우고 다시'); q = cut(cut(cut(q))); want(all(q), '한', '차례로 지움'); want(all(cut(q)), '', '굳은 글자는 통째로'); }
/* かな */
const turn = (s, n) => { let q = { ...empty, done: s }; while (n--) q = TYPER.turn(q); return all(q); };
for (const [a, n, b] of [['は', 1, 'ば'], ['は', 2, 'ぱ'], ['は', 3, 'は'], ['ツ', 1, 'ッ'], ['ツ', 2, 'ヅ'], ['ウ', 2, 'ヴ'], ['ハヤフ', 1, 'ハヤブ'], ['ガ', 1, 'カ'], ['ョ', 1, 'ヨ'], ['ー', 1, 'ー'], ['A', 1, 'A'], ['', 1, ''], ['ん', 1, 'ん']]) want(turn(a, n), b, `${a} ${n}번`);
console.log(bad ? `문제 ${bad}` : '자판 조합 문제없음 (한글 11172자, 이어 친 낱말 2만 개, 가나)'); process.exit(bad ? 1 : 0);
