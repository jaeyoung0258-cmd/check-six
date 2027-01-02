'use strict';
/* ==================================================================
   横に持ったまま字を打つ、ゲームの中の文字盤。電話で콜사인(signui.js)を打つ時に使う
   端末の文字盤は、端末の向きに立つ。画面の回転を止めてある電話では、こちらが頁を倒して描いている(index.html の PAGE)だけなので、文字盤は縦に出て、持ち替えないと打てない。これは頁の中の釦なので、頁といっしょに倒れる
   open({ text, hint, fit, odd, done, own })
     text     初めに入っている字。選んだ形で出て、打ち始めると置き換わる   hint  欄の下の言葉
     fit(s)   その長さが入るか   odd(s)  付けられない訳の言葉。付けられるなら ''
     done(s)  決めた時と、板の外を触った時   own(s)  端末の文字盤に替わる時。漢字や、ほかの国の字のため。한국어 では出さない
   close()    決めずに閉じる
   hangul     한글 の組み立て(두벌식)。put(q, 字母) と cut(q) が、新しい q を返す。q = { done 決まった字, c 初声, v 中声, t 終声 }   画面には依存しない(tools/test/typer.js)
   釦は、触れた時に打つ。両方の親指で続けて打っても落ちない。釦の間の隙間も、近い方の釦になる(index.html の #tyKeys button::after)。画面が替わる釦(LATE)だけは、離した時。触れた時に消すと、離した指が下の釦を押してしまう
   ================================================================== */
const TYPER = (() => {
/* ---------- 한글 の組み立て ---------- */
const HEAD = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', BODY = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ', FOOT = ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
const PAIR = { ㅗㅏ: 'ㅘ', ㅗㅐ: 'ㅙ', ㅗㅣ: 'ㅚ', ㅜㅓ: 'ㅝ', ㅜㅔ: 'ㅞ', ㅜㅣ: 'ㅟ', ㅡㅣ: 'ㅢ', ㄱㅅ: 'ㄳ', ㄴㅈ: 'ㄵ', ㄴㅎ: 'ㄶ', ㄹㄱ: 'ㄺ', ㄹㅁ: 'ㄻ', ㄹㅂ: 'ㄼ', ㄹㅅ: 'ㄽ', ㄹㅌ: 'ㄾ', ㄹㅍ: 'ㄿ', ㄹㅎ: 'ㅀ', ㅂㅅ: 'ㅄ' }, PART = Object.fromEntries(Object.entries(PAIR).map(([a, b]) => [b, a]));
const none = { c: '', v: '', t: '' }, now = q => q.c && q.v ? String.fromCharCode(0xac00 + (HEAD.indexOf(q.c) * 21 + BODY.indexOf(q.v)) * 28 + (q.t ? FOOT.indexOf(q.t) : 0)) : q.c + q.v, next = (q, n) => ({ done: q.done + now(q), ...none, ...n }), all = q => q.done + now(q);
function put(q, k) {
  if (BODY.includes(k)) {
    if (q.t) { const p = PART[q.t] || ' ' + q.t; return { done: q.done + now({ ...q, t: p[0].trim() }), c: p[1], v: k, t: '' }; }      // 終声は、次の字の初声へ移る。갑ㅅ + ㅏ → 갑사
    if (q.v) { const w = PAIR[q.v + k]; return w ? { ...q, v: w } : next(q, { v: k }); }
    return { ...q, v: k };
  }
  if (!HEAD.includes(k)) return next({ ...next(q), c: k });
  if (q.c && q.v) { const w = q.t ? PAIR[q.t + k] : FOOT.includes(k) && k; if (w) return { ...q, t: w }; }
  return next(q, { c: k });
}
/* 組み立てている間は字母を1つずつ、決まった字は丸ごと消す */
function cut(q) { for (const k of ['t', 'v', 'c']) if (q[k]) return { ...q, [k]: PART[q[k]] ? PART[q[k]][0] : '' }; return { ...q, done: [...q.done].slice(0, -1).join('') }; }

/* ---------- かな ---------- */
/* ゛゜小 を押すたびに、最後の字をこの並びで回す */
const RING = 'あぁ いぃ うぅゔ えぇ おぉ かが きぎ くぐ けげ こご さざ しじ すず せぜ そぞ ただ ちぢ つっづ てで とど はばぱ ひびぴ ふぶぷ へべぺ ほぼぽ やゃ ゆゅ よょ わゎ'.split(' '), move = (s, d) => s.replace(d > 0 ? /[\u3041-\u3096]/g : /[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) + d * 0x60));
function turn(q) { const s = [...all(q)], c = s.pop() || '', h = move(c, -1), r = RING.find(w => w.includes(h)); if (!c || !r) return q; const n = r[(r.indexOf(h) + 1) % r.length]; return { done: s.join('') + (h === c ? n : move(n, 1)), ...none }; }

/* ---------- 釦の並び ----------
   1段は20の幅。字は2つ分。^ 윗글자  < 消す  空白は隙間。下の段は [釦, 幅] */
const NUM = '1234567890', ROWS = { ko: [NUM, 'ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ', 'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ', '^ㅋㅌㅊㅍㅠㅜㅡ<'], en: [NUM, 'qwertyuiop', 'asdfghjkl', '^zxcvbnm<'], hira: ['あいうえおはひふへほ', 'かきくけこまみむめも', 'さしすせそや ゆ よ', 'たちつてとらりるれろ', 'なにぬねのわをんー '] };
const KANA = [['hira', 2], ['kata', 2], ['en', 2], ['own', 2]], BASE = { ko: [['ko', 3], ['en', 3], ['-', 2], ['space', 8], ['ok', 4]], en: [['own', 3], ['-', 2], ['_', 2], ['space', 9], ['ok', 4]], ja: [...KANA, ['-', 2], ['space', 6], ['ok', 4]], kana: [...KANA, ['turn', 5], ['del', 3], ['ok', 4]] };
const NAME = { ko: '한글', en: 'ABC', hira: 'かな', kata: 'カナ', turn: '゛゜小' }, TWIN = { ㅂ: 'ㅃ', ㅈ: 'ㅉ', ㄷ: 'ㄸ', ㄱ: 'ㄲ', ㅅ: 'ㅆ', ㅐ: 'ㅒ', ㅔ: 'ㅖ' }, LATE = new Set(['ko', 'en', 'hira', 'kata', 'own', 'ok', 'wipe']);
const DRAW = { up: 'M12 4.5l7 7.500h-3.700v6.500H8.700V12H5z', del: 'M8.500 6H21v12H8.500L3 12zM12 9.500l5 5M17 9.500l-5 5', own: 'M3 6.500h18v11H3zM6.500 10h.01M10 10h.01M14 10h.01M17.500 10h.01M8 14h8' }, art = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${DRAW[k]}"/></svg>`;
const empty = { done: '', ...none }, S = { q: empty, all: false, mode: '', up: 0, o: null, t: 0, rep: 0 }; let box = null, text, say, keys;
const kana = () => S.mode === 'hira' || S.mode === 'kata', face = k => S.mode === 'kata' ? move(k, 1) : !S.up ? k : S.mode === 'ko' ? TWIN[k] || k : k.toUpperCase();

function lay() {
  const B = (k, w, c = '', at = '') => { const fn = k.length > 1, n = NAME[k] || (k === 'space' ? $t('type_4') : k === 'ok' ? $t('sign_11') : k === 'own' && LANG === 'ja' ? '漢字' : DRAW[k] ? art(k) : face(k)), l = k === 'up' ? 'type_2' : k === 'del' ? 'type_3' : k === 'own' ? 'type_6' : ''; return `<button type="button" data-k="${k}" class="${fn ? 'fn ' : ''}${k === S.mode ? 'on ' : ''}${c}" style="grid-column:${at}span ${w}"${l ? ` aria-label="${$t(l)}"` : ''}>${n}</button>`; };
  const R = ROWS[kana() ? 'hira' : S.mode], D = { '^': ['up', 3], '<': ['del', 3] };
  keys.innerHTML = R.map(r => [...r].map((c, i) => c === ' ' ? '<i style="grid-column:span 2"></i>' : B(...(D[c] || [c, 2]), r === NUM ? 'num' : r.length > 9 || D[r[0]] ? '' : !i ? 'tyA' : i === 8 ? 'tyZ' : '', r.length > 9 || D[r[0]] || i ? '' : '2/')).join('')).join('') + BASE[kana() ? 'kana' : LANG].map(q => B(...q)).join(''); box.style.setProperty('--kn', R.length + 1); caps();
}
/* 윗글자 と大文字。字の所だけを替える */
function caps() { for (const b of keys.children) if (b.dataset.k?.length === 1) b.textContent = face(b.dataset.k); const u = keys.querySelector('[data-k=up]'); if (u) { u.classList.toggle('on', S.up > 0); u.classList.toggle('held', S.up > 1); u.setAttribute('aria-pressed', S.up > 0); } }
function draw() { const a = document.createElement('b'), u = document.createElement('u'); a.textContent = S.q.done; u.textContent = now(S.q); text.replaceChildren(a, u, document.createElement('i')); text.classList.toggle('all', S.all); }
const tell = (s, bad) => { say.textContent = s; say.className = bad ? 'bad' : ''; };
/* 打っている途中の字は、たまたま悪い言葉に見えることがある。手が止まってから言う */
const look = () => { clearTimeout(S.t); tell(S.o.hint); S.t = setTimeout(() => { const s = all(S.q), w = s.trim() && S.o.odd(s); if (w) tell(w, true); }, 700); };
function change(q) { const s = all(q); if (s.length >= all(S.q).length && !S.o.fit(s)) { clearTimeout(S.t); tell(S.o.hint, true); return; } S.q = q; S.all = false; draw(); look(); }
function type(c) { if (c === ' ' && (S.all || !all(S.q))) return; change(put(S.all ? empty : S.q, c)); const up = S.mode === 'en' && S.up < 2 ? +(c === ' ') : S.up > 1 ? 2 : 0; if (up !== S.up) { S.up = up; caps(); } }
/* 頭の字と、空白の次は大文字から */
const fresh = () => { if (S.mode === 'en' && S.up < 2 && (S.all || !all(S.q))) { S.up = 1; caps(); } };
function press(k) {
  if (k === 'up') { S.up = (S.up + 1) % (S.mode === 'en' ? 3 : 2); caps(); } else if (k === 'del') { change(S.all ? empty : cut(S.q)); fresh(); } else if (k === 'wipe') { change(empty); fresh(); } else if (k === 'turn') change(turn(S.q)); else if (k === 'space') type(' ');
  else if (k === 'ok') { const s = all(S.q), w = S.o.odd(s), f = S.o.done; if (w) { clearTimeout(S.t); return tell(w, true); } close(); f(s); } else if (k === 'own') { const s = all(S.q), f = S.o.own; close(); f(s); } else if (NAME[k]) { S.q = next(S.q); S.mode = k; S.up = 0; lay(); draw(); fresh(); } else type(face(k));
}

/* ---------- 板 ---------- */
function make() {
  box = document.createElement('div'); box.id = 'typer'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', $t('sign_12'));
  box.innerHTML = `<div id="tyTop"><div id="tyBox"><span id="tyTx" role="status"></span><button type="button" data-k="wipe" aria-label="${$t('type_5')}">${pic('close')}</button></div><p id="tySay" aria-live="polite"></p></div><div id="tyKeys"></div>`; document.body.append(box); text = $('tyTx'); say = $('tySay'); keys = $('tyKeys');
  const of = e => e.target.closest?.('#typer button'), lift = () => { clearTimeout(S.rep); for (const b of box.querySelectorAll('.dn')) setTimeout(() => b.classList.remove('dn'), 70); }, again = () => { press('del'); S.rep = setTimeout(again, 80); };
  box.addEventListener('pointerdown', e => { const b = of(e), k = b?.dataset.k; if (!b) return; clearTimeout(S.rep); b.classList.add('dn'); if (LATE.has(k)) return; UI.tap(); press(k); if (k === 'del') S.rep = setTimeout(again, 420); }); for (const t of ['pointerup', 'pointercancel']) box.addEventListener(t, lift);
  box.addEventListener('touchend', e => { const b = of(e); if (b && !LATE.has(b.dataset.k)) e.preventDefault(); }, { passive: false });      // もう打ったので、click は出させない
  /* detail 0: 読み上げや鍵盤から押した時は、触れた時の知らせが来ない。欄を触ると、選んだ形が解けて続きから打てる。外を触ったら、打った分で決める */
  box.addEventListener('click', e => { const b = of(e), k = b?.dataset.k; if (b) { if (LATE.has(k) || !e.detail) press(k); } else if (e.target.closest('#tyBox')) { S.all = false; draw(); } else if (!e.target.closest('#tyKeys')) { const s = all(S.q), f = S.o.done; close(); if (s.trim()) f(s); } });
}
/* つないだ鍵盤があれば、そのまま打てる */
const hard = e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key; if (k === 'Backspace') press('del'); else if (k === 'Enter') press('ok'); else if (k === 'Escape') close(); else if ([...k].length === 1) type(k); else return; e.preventDefault(); e.stopPropagation(); };
function open(o) { if (!box) make(); Object.assign(S, { o, q: { done: o.text, ...none }, all: !!o.text, up: 0 }); S.mode ||= LANG === 'ja' ? 'kata' : LANG; box.hidden = false; lay(); draw(); fresh(); clearTimeout(S.t); tell(o.hint); addEventListener('keydown', hard, true); }
function close() { if (!box || box.hidden) return; clearTimeout(S.t); clearTimeout(S.rep); box.hidden = true; removeEventListener('keydown', hard, true); }
return { S, open, close, hangul: { put, cut, all, empty }, turn };
})();
