/* 콜사인の決まり(sign.js)を確かめる。画面なし、1秒
     node tools/test/sign.js        自分で決めた例を全部通す
     node tools/test/sign.js 이름    その名前がどう扱われるかを見る */
'use strict';
const { world } = require('./headless.js'), { SIGN } = world('SIGN'); if (process.argv[2]) { const n = SIGN.tidy(process.argv[2]); console.log(JSON.stringify(n), SIGN.size(n), SIGN.odd(n) || 'ok'); process.exit(); }
let bad = 0; const want = (a, b, s) => { if (a !== b) { bad++; console.log(`  틀림 ${s}: ${JSON.stringify(a)}, 나와야 할 것 ${JSON.stringify(b)}`); } };
/* 形。[入れた物, 残る物] */
for (const [a, b] of [['  청룡  ', '청룡'], ['청 룡', '청 룡'], ['가나다라마바사아자차', '가나다라마바사아'], ['abcdefghijklmnop', 'abcdefghijkl'], ['매버릭Maverick', '매버릭Maveric'], ['<b>x</b>', 'bxb'], ['a.b/c?d=e', 'abcde'], ['\u3164\u3164', ''], ['\u200bㅋㅋ\u200b', 'ㅋㅋ'], ['청룡'.normalize('NFD'), '청룡'], ['ＡＢＣ', 'ABC'], ['ｶﾞﾝﾀﾞﾑ', 'ガンダム'], ['🛩️매🛩️', '매'], ['Zoë', 'Zoë'], ['a\u0301\u0301\u0301\u0301b', 'áb'], ['\u202eabc', 'abc'], ['Ivan_Иван', 'Ivan_Иван'], ['', ''], [null, ''], ['青龍 一番', '青龍 一番'], ['a\n\n b', 'a b']]) want(SIGN.tidy(a), b, `tidy ${JSON.stringify(a)}`);
/* 付けてよい名前。中に、たまたま悪い字が並ぶ物も入れておく */
for (const s of ['청룡', '백호', '보라매', '콧핏', 'Cockpit', 'Yoshito', 'Ishitsuka', 'Fukuoka', 'Nazim', 'Hancock', 'Dickens', 'Grape', 'Analog', 'Class A', 'Bass', 'Titan', 'Sussex', 'Scum', 'Japan', 'Raccoon', 'F-15', 'KF21', '제트 21', 'ㅋㅋㅋ', 'シネマ', 'よしね', '大鷹', 'ハヤブサ', 'Иван', '시바', '개미', '새벽', '김보지윤'.slice(0, 2), '발시려', '조나단', '여우', '007', 'Maverick', 'Goose', 'Iceman', 'Official1'.slice(0, 5), '공군', '대장', '병아리', '신병', '나침반', '자세', '보지않는'.slice(1), '재영', '呉宰瑛', ...SIGN.names]) want(SIGN.odd(SIGN.tidy(s)), '', `괜찮은 이름 ${s}`);
/* 付けられない名前。[訳, 名前…] */
for (const [why, ...L] of [['rude', '시발', '씨발', '시1발', '시 발', '씨-발', '씨이발', 'ㅅㅂ', 'ㅆㅂ', 'ㅂㅅ', '병신', '개새끼', '개색기', '새끼', '지랄', '좆같네', '섹스왕', '히틀러', 'Fuck', 'FUCK YOU', 'f u c k', 'fu3k'.replace('3', 'c'), 'sh1t', 'B1TCH', 'n1gg3r', 'BigDick', 'big dick', 'a s s', 'Nazi', 'KKK', 'fúck', 'ｆｕｃｋ', 'fцck'.replace('ц', 'u'), 'сunt', '死ね', 'しね', 'シネ', 'チンコ', 'まんこ', '傻逼'], ['staff', '운영자', '관리자', 'Admin', 'GM', '運営', 'CHECK SIX', 'Official'], ['taken', '컴퓨터 1', 'Bot 2', 'CPU3'], ['digits', '01012345678', '1234567'], ['empty', '', '  ', '\u3164', '🛩️']]) for (const s of L) want(SIGN.odd(SIGN.tidy(s)), why, `못 쓰는 이름 ${s}`);
/* ほかの人の名前 */
want(SIGN.show('씨발', '무명'), '무명', 'show'); want(SIGN.show('컴퓨터 1', '무명'), '컴퓨터 1', 'show'); want(SIGN.show(undefined, '무명'), '무명', 'show'); want(SIGN.show({}, '무명') !== '[object Object]', true, 'show'); want(SIGN.cut('청룡', 3), '청', 'cut'); want(SIGN.size('청룡ab'), 10, 'size');
const t = process.hrtime.bigint(); for (let i = 0; i < 2e5; i++) SIGN.show('청룡' + i % 8, ''); const ms = Number(process.hrtime.bigint() - t) / 1e6; if (ms > 900) { bad++; console.log('  느림', ms); }
console.log(bad ? `문제 ${bad}` : `콜사인 규칙 문제없음 (이름 20만 번에 ${ms.toFixed(0)}ms)`); process.exit(bad ? 1 : 0);
