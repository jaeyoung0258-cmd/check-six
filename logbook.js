'use strict';
/* ==================================================================
   비행 일지 の流れ。開くと、鉛筆で日付が書かれ、紙が空になり、そのまま飛んでいる。終わると日誌がひとりでに書かれる
   もう一度開くと、読みかけの頁が開いている。選ぶ画面は無く、設定は表紙の内側(cover)に置く
   LOGBOOK.open()      始め。3D を読むより先に呼ばれる(index.html)
   LOGBOOK.calm        日付を書いて空が見えるまでは、3D の重い用意を待たせる約束(game.js の boot が待つ)
   LOGBOOK.ready()     3D の用意ができた(boot の終わり)
   LOGBOOK.fallen()    落とされた。最後の行を消させる     LOGBOOK.done()  1장が終わった。日誌を書く
   覚えておく物(dogfight-log): at 開いている頁  pages[長] = { L 文の鍵と値, n [낼 술, 받을 술, 구멍], photo 写真, smear 消した跡 }  seen もう見た場面(cuts.js)と文
   ================================================================== */
const LOGBOOK = (() => {
const { el, esc, later } = LEAF, KEY = 'dogfight-log', M = DIARY.M, M_ = M, HAND = { 1: 'pen', 2: 'ink', 3: 'memo' }, hand = no => M[no].hand || HAND[M[no].b], made = no => DIARY.ORDER.indexOf(no) < DIARY.MADE, after = no => DIARY.ORDER[DIARY.ORDER.indexOf(no) + 1], before = no => DIARY.ORDER[DIARY.ORDER.indexOf(no) - 1];
const S = { no: 1, state: '', ready: false, want: 0, smear: null, from: '', t: { open: performance.now(), sky: 0, live: 0 }, sure: 0 };
let B = { v: 2, at: 1, pages: {}, seen: {} }; try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && d.v === 2 && d.pages && typeof d.pages === 'object') B = { ...B, ...d }; } catch {}
const save = () => { for (const slim of [0, 1]) try { localStorage.setItem(KEY, JSON.stringify(slim ? { ...B, pages: Object.fromEntries(Object.entries(B.pages).map(([k, p]) => [k, { ...p, photo: '', smear: '' }])) } : B)); return; } catch {} };      // 置き場所が足りない時は、写真と跡を諦めて文だけ残す
let free, sky; const calm = new Promise(r => { free = r; }), wait = ms => new Promise(r => later(ms, r, true)), q = s => LEAF.root.querySelector(s), ico = '<i class="ck"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500c2 1.600 3.400 3.400 4.600 5.800C12 12 16 6.400 21 3"/></svg></i>';

/* ---------- 開く ---------- */
function open() {
  const raw = +new URLSearchParams(location.search).get('raw'); if (RAWS.includes(raw)) { window.TRY = 1; S.raw = raw; } LEAF.type(); sky = el('div', '', `<img alt="" fetchpriority="high" src="${at('sky.webp')}"><i></i><i></i>`); sky.id = 'sky'; document.body.append(sky); if (S.raw) { free(); sky.classList.add('on'); S.state = 'sky'; return; } S.again = left(); if (S.again) { if (B.td) S.today = TODAY.plan(B.td); return dawn(S.again.no); } const tk = new URLSearchParams(location.search).get('today'); if (tk && TODAY.ok(tk)) return toToday(tk, false); if (B.pages[17]) { free(); return today('sheet'); } if (B.pages[B.at]) { free(); return show(B.at); } dawn(1);
}
/* 途中で消えた飛行(store.js)。あれば、日付を書いた後、その続きの空へ */
function left() { try { const q = JSON.parse(localStorage.getItem('dogfight-now') || 'null'); return q && q.v === 1 && q.s && DIARY.M[q.no] && made(q.no) ? q : null; } catch { return null; } }
const forget = () => { S.again = null; try { localStorage.removeItem('dogfight-now'); } catch {} };
/* 日付を書き、紙を空に変える。live: 3D がもう動いている(2장から後)。書いている間に裏で用意し、紙の下からそのまま本物の空が出る */
async function dawn(no, live, fade) {
  S.no = no; S.state = 'dawn'; S.smear = null; const td = S.today, txt = td ? TODAY.date(td.key) : $t(M[no].date), bk = td ? 3 : M_[no].b, c = el('canvas'), d = el('p', td ? 'memo' : hand(no)), im = new Image(), W_ = PAGE.w, H_ = PAGE.h, k = Math.min(2, devicePixelRatio || 1); c.id = 'dawn'; d.id = 'date'; c.width = W_ * k; c.height = H_ * k; const g = c.getContext('2d'), P = el('canvas'); P.width = c.width; P.height = c.height; const p = P.getContext('2d');
  const paper = () => { const b = bk; p.fillStyle = ['', '#d3d8c4', '#eef1ea', '#f4f5f6'][b]; p.fillRect(0, 0, P.width, P.height); if (b === 2) { p.fillStyle = '#d5e4d6'; const h = P.height / 12; for (let i = 1; i < 12; i += 2) p.fillRect(0, i * h, P.width, h); } if (b === 1 && im.width) { const s = Math.max(P.width / im.width, P.height / im.height); p.drawImage(im, (P.width - im.width * s) / 2, (P.height - im.height * s) / 2, im.width * s, im.height * s); } g.drawImage(P, 0, 0); }; paper(); if (fade) { c.style.opacity = 0; c.style.transition = 'opacity .55s'; } document.body.append(c, d); if (fade) { void c.offsetWidth; c.style.opacity = 1; } im.onload = () => { if (S.state === 'dawn') paper(); }; im.src = at('paper.webp');
  await LEAF.type(); const set = live ? SCENE.start(no, true) : null; await new Promise(r => LEAF.write(d, txt, { ms: 78, wait: 70, done: r, keep: true }));
  if (live) { await set; await wait(200); LEAF.away(); LEAF.root.classList.add('now'); S.state = 'fly'; SCENE.go(); d.classList.add('sky'); later(1000, () => d.classList.add('off'), true); later(1900, () => d.remove(), true); await melt(g, P, W_, H_); c.remove(); return; }
  const pic = sky.firstChild; await Promise.all([Promise.race([pic.decode ? pic.decode().catch(() => {}) : null, wait(2600)]), wait(240)]);
  S.state = 'sky'; sky.classList.add('on'); d.classList.add('sky'); later(1000, () => d.classList.add('off'), true); later(1900, () => d.remove(), true); await melt(g, P, W_, H_); c.remove(); free(); fly(no);
}
/* 紙が、雲の形に抜けていって空になる。紙と空の境は、しばらく白い雲に見える */
function melt(g, P, w, h) {
  if (LEAF.quiet.matches) { S.t.sky = performance.now(); return Promise.resolve(); }
  const n = 176, m = Math.max(40, Math.round(n * h / w)), N = noise(n, m), M = el('canvas'), T = el('canvas'); M.width = n; M.height = m; T.width = P.width; T.height = P.height; const mg = M.getContext('2d'), t = T.getContext('2d'), D = mg.createImageData(n, m), LONG = 1.0, t0 = LEAF.clock;
  const layer = (edge, u) => { for (let i = 0; i < N.length; i++) { const j = i * 4; D.data[j] = D.data[j + 1] = D.data[j + 2] = 255; D.data[j + 3] = 255 * LEAF.soft((N[i] + edge - u * (1 + edge)) / edge); } mg.putImageData(D, 0, 0); };
  return new Promise(ok => { const frame = () => { const u = LEAF.lim((LEAF.clock - t0) / LONG, 0, 1), W_ = P.width, H_ = P.height; if (u > .5 && !S.t.sky) S.t.sky = performance.now(); g.globalCompositeOperation = 'copy'; layer(.42, Math.max(0, u * 1.06 - .06)); g.drawImage(M, 0, 0, W_, H_); g.globalCompositeOperation = 'source-over'; layer(.16, Math.min(1, u * 1.35)); t.globalCompositeOperation = 'copy'; t.drawImage(M, 0, 0, W_, H_); t.globalCompositeOperation = 'source-in'; t.drawImage(P, 0, 0); g.drawImage(T, 0, 0); if (u < 1) later(16, frame, true); else ok(); }; frame(); });
}
function noise(n, m) {
  const O = new Float32Array(n * m); let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (const [c, a] of [[3, 1], [7, .55], [15, .3], [34, .16]]) { const w = c + 2, G = Float32Array.from({ length: w * w }, r); for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) { const u = x / n * c, v = y / n * c, i = u | 0, j = v | 0, p = LEAF.soft(u - i), q_ = LEAF.soft(v - j), b = j * w + i; O[y * n + x] += a * ((G[b] * (1 - p) + G[b + 1] * p) * (1 - q_) + (G[b + w] * (1 - p) + G[b + w + 1] * p) * q_); } }
  let lo = 9, hi = 0; for (const v of O) { lo = Math.min(lo, v); hi = Math.max(hi, v); } for (let i = 0; i < O.length; i++) O[i] = (O[i] - lo) / (hi - lo); return O;
}
/* その장を飛ぶ。3D がまだなら、空の絵のまま待つ */
function fly(no) {
  S.no = no; S.smear = null; S.want = no; S.state = 'sky'; if (!S.ready) return sky.classList.add('on'); S.want = 0; let n = 0; const go = () => { if (++n < 4) return requestAnimationFrame(go); sky.classList.remove('on'); LEAF.away(); S.state = 'fly'; if (!S.t.live) { S.t.live = performance.now(); setTimeout(() => LATE.need().catch(() => {}), 2500); } }, q = S.again; S.again = null; Promise.resolve(q && q.no === no ? SCENE.reopen(q).catch(e => { console.warn('이어하기', e); forget(); return SCENE.start(no); }) : SCENE.start(no)).then(go);
}
function ready() { S.ready = true; if (S.raw) return rawGo(S.raw); if (S.want) fly(S.want); }

/* ---------- 頁 ---------- */
/* 右上の表は刷った欄ではなく、自分で鉛筆の線を引いた物。술は1되に1本、구멍は数 */
const RULE = '<svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><path d="M2 25.500C22 23.600 48 26.600 71 24.400S92 24.800 99 25.800M33.500 3C32.400 18 34.400 37 33 58M69.600 2.400C70.800 20 68.800 40 70.200 57"/></svg>', mark_ = (v, i) => v === '' ? '' : i < 2 ? '|'.repeat(v) : String(v), tight = (v, i) => i < 2 && v > 6 ? ` style="font-size:calc(var(--u)*${(44.4 / v).toFixed(2)})"` : '';      // 線が7本を超えたら、列からはみ出さないように細かく引く
const head = (no, n, date = $t(M[no].date)) => `<div class="fh"><div><b>${$t('leaf_log')}</b><span class="${hand(no)}" id="dt">${date}</span></div><div class="tl ${hand(no)}">${RULE}${[1, 2, 3].map(i => `<b>${$t('pen_n' + i + (i < 3 && M[no].b === 3 ? 'b' : ''))}</b>`).join('')}${n.map((v, i) => `<span id="n${i}"${tight(v, i)}>${mark_(v, i)}</span>`).join('')}</div></div>`;
const photo = src => `<figure class="ph">${src ? `<img src="${src}" alt="${esc($t('leaf_photo'))}">` : `<img src="${at('sky.webp')}" alt="">`}</figure>`, smear = s => s ? `<img class="sm" src="${s}" alt="" style="left:calc(var(--u)*-7);top:calc(var(--u)*-3);width:calc(100% + var(--u)*14);height:calc(100% + var(--u)*8)">` : '', tab = (at, no) => `<nav class="tbs">${[...(at === 'fallen' ? [] : [['in', 'leaf_in']]), ...(at === 'prac' || at === 'pock' ? [['fore', 'leaf_fore']] : no && B.pages[no]?.back ? [at === 'back' ? ['fore', 'leaf_fore'] : ['back', 'leaf_back_']] : []), ...(at !== 'prac' && no || at === 'fallen' ? [['prac', 'leaf_prac']] : []), ...(at !== 'pock' && at !== 'fallen' && no ? [['pock', 'leaf_pock']] : [])].map(([k, t]) => `<button class="tb" type="button" data-tab="${k}" aria-label="${esc($t(t))}"><span>${$t(t)}</span></button>`).join('')}</nav>`;
/* 左の端の索引。押すと、その頁へ */
function tabs(from, no) { for (const b of LEAF.root.querySelectorAll('.fl:not(.off) [data-tab]')) b.onclick = () => { const k = b.dataset.tab; if (S.state === 'verso') { VERSO.shut(); S.state = 'page'; } if (k === 'in') cover(from); else if (k === 'back') verso(no); else if (k === 'prac') prac(from); else if (k === 'pock') pocket(from); else if (k === 'fore') front_(); }; }
/* 연습 と 주머니 から、開いた時の頁へ戻る */
function front_() { if (S.side === 'fallen' && S.fell) return fallen(S.fell.r, S.fell.back, true); if (S.side === 'today') return today(); S.state = 'page'; show(B.pages[S.no] ? S.no : B.at, false, 'turn'); }
function prac(from, how = 'turn') { S.side = from || S.side || 'page'; const go = () => { S.state = 'prac'; sky?.classList.remove('on'); LEAF.S.book = 1; LEAF[how](tab('prac', S.side === 'fallen' ? 0 : S.no) + PRAC.html()); PRAC.S.no = S.no; PRAC.S.from = S.side; tabs(S.side, S.no); PRAC.wire(LEAF.root.querySelector('.fl:not(.off)')); }; SCENE_wake(); typeof PRAC === 'undefined' ? LATE.need().then(go) : go(); }
function pocket(from, how = 'turn') { S.side = from || S.side || 'page'; const go = () => { S.state = 'pock'; sky?.classList.remove('on'); LEAF.S.book = 1; LEAF[how](tab('pock', S.no) + POCKET.html()); tabs(S.side, S.no); POCKET.wire(LEAF.root.querySelector('.fl:not(.off)')); }; SCENE_wake(); typeof POCKET === 'undefined' ? LATE.need().then(go) : go(); }
/* 술の線は、めくるほど増える。その本の、この장までを足した数 */
const owed_ = (no, n) => { let a = 0, b = 0; for (const k of DIARY.ORDER) { if (M[k]?.b === M[no].b && B.pages[k]) { a += k === no ? n[0] : B.pages[k].n[0]; b += k === no ? n[1] : B.pages[k].n[1]; } if (k === no) break; } return [a, b, n[2]]; };
const body = (no, P, L, tools) => `<div class="bd"><div class="l">${photo(P.photo)}<p class="rl"><b>${$t('leaf_real')}</b> ${$t(M[no].real)}</p></div><div class="r"><div class="ln ${hand(no)}" id="ln">${smear(P.smear)}${L.map(s => `<p>${esc(s)}</p>`).join('')}</div>${tools && M[no].b === 1 ? plan(P) : ''}${tools ? margin(no) : ''}${tools ? `<div class="tool" id="tool" style="padding-right:calc(var(--u)*13)">${before(no) && B.pages[before(no)] ? `<button type="button" id="prev">${$t('leaf_back')}</button>` : ''}<button type="button" id="redo_"><i class="eb"></i><span>${$t('leaf_again')}</span></button></div>` : ''}</div></div>${tools ? `<button class="nx" id="nx" type="button" aria-label="${esc($t('leaf_next'))}"></button>` : ''}`;
/* 맞은 자리。真上から見た F-51 の絵に、撃たれた所を赤い×で付ける。1권 だけ。x は翼、y は機首の向きで、どちらも -1〜1 */
const TOP_ = 'M50 6 52.500 14 53 24 57 34 92 46 92 53 57 52 54.500 58 54 78 66 86 66 91 53 90 50 96 47 90 34 91 34 86 46 78 45.500 58 43 52 8 53 8 46 43 34 47 24 47.500 14Z';
const plan = P => !P.m ? '' : `<svg class="plan" viewBox="0 0 100 100" role="img" aria-label="${esc($t('leaf_hole1'))}"><path d="${TOP_}"/>${P.m.map(([x, y]) => { const X = 50 + LEAF.lim(x, -1, 1) * 41, Y = 47 - LEAF.lim(y, -1, 1) * 44; return `<path class="x" d="M${(X - 2.8).toFixed(1)} ${(Y - 2.6).toFixed(1)}l5.600 5.300M${(X + 2.6).toFixed(1)} ${(Y - 2.8).toFixed(1)}l-5.300 5.600"/>`; }).join('')}</svg>`;
/* 余白。頼まれずにした事の文。まだ見ていない物は、うすい下線だけ */
const margin = no => { const A = M[no].acts || {}, had = B.seen['a' + no] || []; return `<div class="mg ${hand(no)}">${Object.entries(A).map(([id, k]) => had.includes(id) ? `<span data-a="${id}">${esc($t(k))}</span>` : `<i style="width:${Math.min(96, [...$t(k)].length * 3.4)}%" aria-label="${esc($t('leaf_more'))}"></i>`).join('')}</div>`; };
/* 書き終わった頁。fresh なら、いま書かれていく */
function show(no, fresh, how = 'sheet') {
  LEAF.S.book = M_[no].b;   if (DIARY.M[no].void) return empty(no, how); const P = B.pages[no], L = P.L.map(DIARY.text), N = owed_(no, P.n), Z = N.map((v, i) => i < 2 ? v - P.n[i] : ''); S.no = no; S.state = 'page'; LEAF[how](tab('fore', no) + head(no, fresh ? Z.map(v => v || '') : N) + body(no, P, fresh ? L.map(() => '') : L, true), '', !fresh && how === 'sheet'); sky?.classList.remove('on');
  if (fresh) N.forEach((v, i) => { const t = tight(v, i); if (t) q(`.fl:not(.off) #n${i}`).style.fontSize = t.slice(18, -1); });
  const end = () => { q('#tool').classList.add('on'); q('#nx').classList.add('on'); }; LEAF.slim(q('.fl:not(.off) .l')); tabs('page', no); q('#redo_').onclick = () => redo(no); q('#nx').onclick = () => next(no); if (q('#prev')) q('#prev').onclick = () => { B.at = before(no); save(); show(B.at, false, 'turn'); };
  if (!fresh) { LEAF.root.querySelectorAll('.fl:not(.off) .ln p').forEach(LEAF.snug); return later(200, end); } const E = [...LEAF.root.querySelectorAll('.fl:not(.off) .ln p')], line = i => i < L.length ? LEAF.write(E[i], L[i], { ms: 66, wait: i ? 260 : 60, done: () => line(i + 1) }) : tally(0); const tally = (j, k = (Z[j] || 0) + 1) => { if (j > 2) return note(); if (j < 2 && N[j] && Z[j] >= N[j]) return tally(j + 1); const v = N[j], one = j === 2 || !v; later(one ? 260 : 190, () => { q('#n' + j).textContent = one ? mark_(v, j) : '|'.repeat(k); if (v || one && j === 2) LEAF.scrape(.10); one || k >= v ? tally(j + 1) : tally(j, k + 1); }); }; const M = S.fresh.map(a => q(`.fl:not(.off) .mg [data-a=${a}]`)).filter(Boolean), T_ = M.map(e => e.textContent); for (const e of M) e.textContent = ''; const note = (i = 0) => i < M.length ? LEAF.write(M[i], T_[i], { ms: 50, wait: 320, done: () => note(i + 1) }) : later(500, end); later(620, () => line(0));
}
/* 4장。日付と、1行目を消した跡だけの頁。することは、めくることだけ */
const SMUDGE = '<i class="smg"></i>';
function empty(no, how = 'turn') {
  LEAF.S.book = M_[no].b;   const fresh = !B.pages[no]; if (fresh) B.pages[no] = { L: [], n: [0, 0, 0], photo: '', smear: '' }; B.at = no; save(); S.no = no; S.state = 'page'; sky?.classList.remove('on');
  LEAF[how](tab('fore', no) + head(no, owed_(no, [0, 0, '']), fresh ? '' : undefined) + `<div class="bd" style="flex-direction:column"><div class="ln ${hand(no)} vd">${SMUDGE}</div></div><div class="tool" id="tool" style="padding-right:calc(var(--u)*13)"><button type="button" id="prev">${$t('leaf_back')}</button></div><button class="nx" id="nx" type="button" aria-label="${esc($t('leaf_next'))}"></button>`, '', !fresh && how === 'sheet');
  tabs('page', no); q('#prev').onclick = () => { B.at = before(no); save(); show(B.at, false, 'turn'); }; q('#nx').onclick = () => next(no); const end = () => { q('.fl:not(.off) #tool')?.classList.add('on'); q('.fl:not(.off) #nx')?.classList.add('on'); }; fresh ? later(900, () => LEAF.write(q('.fl:not(.off) #dt'), $t(M[no].date), { ms: 95, done: () => later(1300, end) })) : later(200, end);
}
/* 다시 4장。4장 の頁をもう一度開く。消した行の所を鉛筆でこすると、押された跡が読める。こすり終わると、鉛筆の色が紙いっぱいに広がって、雪のやんだ空になる */
function press(no, how = 'turn') {
  LEAF.S.book = M_[no].b; S.no = no; S.state = 'press'; S.gap = before(no); sky?.classList.remove('on'); LEAF[how](tab() + head(4, owed_(4, [0, 0, ''])) + `<div class="bd" style="flex-direction:column"><div class="ln pen vd">${SMUDGE}<div class="er" id="er" role="button" aria-label="${esc($t('leaf_a6'))}" style="cursor:crosshair;top:calc(var(--u)*-6)"></div></div></div><div class="tool on" style="padding-right:calc(var(--u)*13)"><button type="button" id="prev">${$t('leaf_back')}</button></div>`);
  tabs('press'); q('.fl:not(.off) #prev').onclick = () => { S.rub = null; S.state = 'page'; show(S.gap, false, 'turn'); }; LATE.need().then(() => SCENE.fetch?.(no)).catch(() => {}); later(420, () => { S.rub = LEAF.press(q('.fl:not(.off) #er'), M[no].rub.map(k => $t(k)), () => { S.rub = null; q('.fl:not(.off) .tool')?.classList.remove('on'); later(1900, () => snow(no)); }); });
}
async function snow(no) {
  if (S.state !== 'press') return; S.state = 'dawn'; S.smear = null; const c = el('canvas'), W_ = PAGE.w, H_ = PAGE.h, k = Math.min(2, devicePixelRatio || 1), P = el('canvas'), im = new Image(); c.id = 'dawn'; P.width = c.width = W_ * k; P.height = c.height = H_ * k; const g = c.getContext('2d'), p = P.getContext('2d'); g.scale(k, k); document.body.append(c); im.src = at('paper.webp'); const set = SCENE.start(no, true); await new Promise(r => LEAF.hatch(g, W_, H_, 1.5, r));
  await set; await wait(160); p.fillStyle = '#c9cec0'; p.fillRect(0, 0, P.width, P.height); if (im.width) { const s = Math.max(P.width / im.width, P.height / im.height); p.drawImage(im, (P.width - im.width * s) / 2, (P.height - im.height * s) / 2, im.width * s, im.height * s); } p.drawImage(c, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(P, 0, 0); LEAF.away(); LEAF.root.classList.add('now'); S.state = 'fly'; SCENE.go(); await melt(g, P, W_, H_); c.remove();
}
/* 本が替わる時。紙が溶けて、同じ海で年月が過ぎる(years.js)。終わったら、次の本の日付へ */
async function pass(to) {
  S.state = 'dawn'; S.pass = to; const c = el('canvas'), W_ = PAGE.w, H_ = PAGE.h, k = Math.min(2, devicePixelRatio || 1), P = el('canvas'), im = new Image(); c.id = 'dawn'; P.width = c.width = W_ * k; P.height = c.height = H_ * k; const g = c.getContext('2d'), p = P.getContext('2d'), paper = () => { p.fillStyle = M_[S.gap].b === 2 ? '#eef1ea' : '#d3d8c4'; p.fillRect(0, 0, P.width, P.height); if (M_[S.gap].b === 1 && im.width) { const s = Math.max(P.width / im.width, P.height / im.height); p.drawImage(im, (P.width - im.width * s) / 2, (P.height - im.height * s) / 2, im.width * s, im.height * s); } }; im.src = at('paper.webp');
  SCENE_wake(); try { await SCENE.start(M[to].years, true); } catch (e) { console.warn('세월', e); return dawn(to, true); } paper(); g.drawImage(P, 0, 0); document.body.append(c); LEAF.away(); LEAF.root.classList.add('now'); S.state = 'fly'; SCENE.go(); await melt(g, P, W_, H_); c.remove();
}
function passed() { const to = S.pass; S.pass = 0; save(); forget(); if (to) dawn(to, true, true); }
/* 名前と日付だけの頁 */
const dead = no => `<div class="dd">${Array.from({ length: M[no].dead - 1 }, (_, i) => `<p><b>${$t('leaf_dead' + (i + 1))}</b><span>${$t('leaf_dead' + (i + 1) + 'd')}</span></p>`).join('')}<p><b>${$t('leaf_dead' + M[no].dead)}</b></p></div>`;
/* その장の頁へ入る。日付だけの頁と、こする頁は、飛ぶ前にそこで止まる */
function enter(no, how = 'sheet') { S.gap = 0; S.today = null; B.td = ''; if (no === 'today') return today(how); if (M[no].void) return empty(no, how); if (M[no].rub) return press(no, how); dawn(no, S.ready); }
/* 뒷면。飛んだとおりに見直す(verso.js) */
function verso(no) {
  if (S.state !== 'page' && S.state !== 'verso') return; SCENE_wake(); S.no = no; S.state = 'verso'; if (M[no].dead) { LEAF.S.book = M_[no].b; LEAF.turn(tab('back', no) + `<div class="fh"><div><b style="letter-spacing:.02em">${$t('leaf_dead')}</b></div></div>` + dead(no)); return tabs('page', no); } LEAF.S.book = M_[no].b; LEAF.turn(tab('back', no) + `<div class="fh"><div><b>${$t('leaf_back_')}</b><span class="${hand(no)}">${$t(M[no].date)}</span></div><small class="sn">${$t('leaf_seen')}</small></div>` + VERSO.html(no)); tabs('page', no); const r = LEAF.root.querySelector('.fl:not(.off) .pg'); later(LEAF.quiet.matches ? 30 : 880, () => { if (S.state === 'verso') VERSO.open(no, r); });
}
/* 뒷면 の4つの数 */
const nums = no => { const P = B.pages[no], D = M[no]; return (D.q || []).map((k, i) => { const v = P.q?.[i], t = Array.isArray(v) ? $t(v[1] === 's' ? 'leaf_sec' : v[1] === '%' ? 'leaf_pct' : 'leaf_m', v[0]) : v ?? '-'; return `<div><b class="${hand(no)}">${t}</b><span>${$t('leaf_q_' + k)}</span></div>`; }).join(''); };
/* 選んだ場面を、表の写真にする */
function stick(no, src) { const P = B.pages[no]; if (!P) return; P.photo = src; P.pick = 1; save(); }
/* 뒷면 で選んだ所から、続きを飛ぶ */
function resume(no, q, tape) { S.no = no; S.smear = null; S.state = 'sky'; LEAF.clear(); SCENE.reopen(q, false, tape).then(() => { LEAF.away(); S.state = 'fly'; }).catch(e => { console.warn('뒷면', e); fly(no); }); }
/* 終わった頁をまるごと消して、もう一度飛ぶ */
function redo(no) {
  if (S.state !== 'page') return; S.state = 'wipe'; SCENE_wake(); q('#tool').classList.remove('on'); q('#nx').classList.remove('on'); const E = [...LEAF.root.querySelectorAll('.fl:not(.off) .ln p'), ...[0, 1, 2].map(i => q('#n' + i))]; E.forEach((e, i) => later(i * 170, () => { e.style.transition = 'opacity .28s'; e.style.opacity = .06; LEAF.scrape(.2, { f: 900, v: .17, beat: 12 }); })); later(E.length * 170 + 420, () => { S.redo = 1; forget(); fly(no); });
}
const SCENE_wake = () => { if (typeof wake === 'function') wake(); };
/* 次の頁。もう書いた頁なら、めくるだけ。まだなら、장 사이 の頁で、出撃の無い日の行が書かれ、整備の쪽지を1枚選ぶと、次の日付が書かれて空になる。まだ作っていない所は、日付だけの頁 */
function next(no) {
  if (S.state !== 'page') return; if (no === 17) return today(); const to = after(no); if (to && B.pages[to]) { B.at = to; save(); return show(to, false, 'turn'); } S.state = 'blank'; S.gap = no; if (!to || !made(to)) { LEAF.S.book = M_[to || no].b; return bare(no, to); } between(no, to, M[no].idle?.(B) || [], M[no].b, M[to].pre);
}
function between(no, to, D, book, pre) {
  LEAF.S.book = book; const hd = HAND[book], P = pre ? [] : typeof SLIP !== 'undefined' && M[to].slips !== 0 ? SLIP.offer(to, B) : [];
  LEAF.turn(tab() + `<div class="gp"><div class="dys">${D.map(() => `<p class="dy ${hd}"></p>`).join('')}</div>${P.length ? `<div class="slp" id="slp"><small>${$t('leaf_slip')}</small>${P.map(k => `<button type="button" class="crew" data-s="${k}" aria-pressed="false">${CIRC}${esc($t('slip_' + k))}</button>`).join('')}</div>` : ''}</div><div class="tool on" style="padding-right:calc(var(--u)*13)"><button type="button" id="prev">${$t('leaf_back')}</button></div><button class="nx" id="nx" type="button" aria-label="${esc($t('leaf_next'))}"></button>`);
  const top = '.fl:not(.off) ', E = [...LEAF.root.querySelectorAll(top + '.dy')], go = k => { if (S.state !== 'blank') return; if (pre) return between(no, to, pre, M[to].b); if (M[to].void) return empty(to); if (M[to].rub) return press(to); B.slip = { no: to, id: k || '' }; save(); if (M[to].years && !B.seen['years' + M[to].years]) return pass(to); S.state = 'dawn'; SCENE_wake(); dawn(to, true); }; tabs('blank'); q('#prev').onclick = () => { S.state = 'page'; show(no, false, 'turn'); }; q('#nx').onclick = () => go('');
  for (const b of LEAF.root.querySelectorAll(top + '[data-s]')) b.onclick = () => { if (S.took) return; S.took = 1; SCENE_wake(); for (const x of LEAF.root.querySelectorAll(top + '[data-s]')) x.setAttribute('aria-pressed', x === b); LEAF.scrape(.25, { f: 2300, v: .2, beat: 9 }); later(760, () => go(b.dataset.s)); }; S.took = 0;
  const day = i => i < E.length ? LEAF.write(E[i], $t(D[i]), { ms: 60, wait: 200, done: () => day(i + 1) }) : later(260, () => { q('#slp')?.classList.add('on'); if (!P.length) q('#nx').classList.add('on'); }); later(700, () => day(0)); if (typeof LATE !== 'undefined') LATE.need().then(() => SCENE.fetch?.(to)).catch(() => {});
}
const CIRC = '<svg viewBox="0 0 100 44" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M58 3.4C24 1.2 3.6 10 3.2 22.6 2.8 36 26 42.2 52 41.6 80 41 97.4 33 96.8 20.6 96.2 9.4 74 2.6 46 5.2"/></svg>';
/* まだ書いていない所。日付だけ */
function bare(no, to) {
  const D = M[no].idle?.(B) || []; LEAF.turn(tab() + `<div class="bd" style="flex-direction:column;gap:0;padding-top:0">${D.map(() => `<p class="dy ${hand(no)}"></p>`).join('')}` + (to ? head(to, ['', '', ''], '') : '') + `<div class="ln pen" style="flex:1;margin-top:calc(var(--u)*3)"></div><p class="rl" style="margin-top:calc(var(--u)*2)">${$t('leaf_blank')}</p></div><div class="tool on" style="margin-top:0"><button type="button" id="prev">${$t('leaf_back')}</button></div>`);
  tabs('blank'); q('#prev').onclick = () => { S.state = 'page'; show(no, false, 'turn'); }; const E = [...LEAF.root.querySelectorAll('.fl:not(.off) .dy')], day = i => i < E.length ? LEAF.write(E[i], $t(D[i]), { ms: 60, wait: 200, done: () => day(i + 1) }) : to && later(500, () => LEAF.write(q('.fl:not(.off) #dt'), $t(M[to].date), { ms: 80 })); later(800, () => day(0));
}
/* 맨몸판(raw.js)。遊びだけを試す所 */
const RAWS = [7, 9, 10, 12, 14]; function rawGo(n) { if (!S.ready) return; SCENE_wake(); S.state = 'raw'; sky?.classList.remove('on'); LEAF.away(); SCENE.raw(n); }

/* ---------- 落とされた ----------
   r: その時の様子(diary.js の fallen)と、at その時の秒、same 같은 데서 지운 횟수。消し終わったら back()
   3度目からは연습の索引が出て、5度目からは장を넘길 수 있다。again は、연습から戻った時(もう書いてある頁を、そのまま出す) */
function fallen(r, back, again) {
  LEAF.S.book = M_[S.no].b; S.state = 'fallen'; S.fell = { r, back }; const L = DIARY.fallen(r).map(DIARY.text), P = { photo: r.photo, smear: S.smear ? S.smear.toDataURL() : '' }, Z = owed_(S.no, [0, 0, '']).map(v => v || ''), top = '.fl:not(.off) '; LEAF[again ? 'turn' : 'sheet']((r.same > 2 ? tab('fallen') : '') + head(S.no, Z) + body(S.no, P, again ? [L[0], L[1], L[2]] : [L[0], '', ''], false).replace(`class="ln ${hand(S.no)}" id="ln"`, `class="ln ${hand(S.no)}" id="ln" style="z-index:1"`)); const [, b, c] = LEAF.root.querySelectorAll(top + '.ln p'); if (r.same > 2) { tabs('fallen'); if (!S.today) B.hw = { no: S.no, at: r.at, n: r.same, id: typeof PRAC === 'object' ? PRAC.pick(S.no, r) : 'guns' }; save(); }
  if (r.same > 4) { q(top + '.r').insertAdjacentHTML('beforeend', `<div class="tool" id="tool"><button type="button" id="skp">${$t('leaf_skip')}</button></div>`); q('#skp').onclick = () => { if (S.state !== 'fallen') return; S.rub = null; SCENE_wake(); instead(S.no); }; later(1500, () => q('#tool')?.classList.add('on')); }
  const wipe = () => { const e = el('div', 'er'); e.setAttribute('role', 'button'); e.setAttribute('aria-label', $t('leaf_a1')); q(top + '#ln').append(e); c.textContent = ''; S.rub = LEAF.rub(e, L[2], 2, lo => { S.rub = null; S.fell = null; S.smear = LEAF.keepSmear(lo, S.smear); LEAF.write(c, $t(HAND[M_[S.no].b] + '_f8'), { ms: 64, wait: 40, done: () => later(520, () => { S.state = 'fly'; Promise.resolve(back()).then(() => LEAF.away()); }) }); }); };
  if (again) return later(420, wipe); LEAF.write(b, L[1], { ms: 40, wait: 420, done: () => LEAF.write(c, L[2], { ms: 52, wait: 160, done: wipe }) });
}
/* 넘긴 장。1行目だけが自分の物で、次の行に、だれが代わりにやったか。덕수のいない5장と6장は、その行が空いたまま */
function instead(no) {
  const D = M[no], r = { owe: 0, owed: 0, kills: 0, holes: 0, erase: 0, trucks: 0, spans: 0, shots: 0, hits: 0, left: 1, acts: [] }; forget(); S.fell = null; if (S.today) { const k = S.today.key; S.today = null; B.td = ''; save(); return void k, today('sheet'); } if (typeof STORE === 'object') STORE.drop(no); B.hw = null; S.fresh = [];
  B.pages[no] = { L: [no === 5 ? ['pen_5_6'] : D.page(r)[0], no === 5 || no === 6 ? ['pen_void'] : [D.b === 1 ? 'pen_instead' : HAND[D.b] + '_instead']], n: [0, 0, 0], photo: SCENE.S.pic || '', smear: S.smear ? S.smear.toDataURL() : '', on: new Date().toISOString().slice(0, 10), back: 0, skip: 1 }; B.at = no; save(); show(no, true, 'turn');
}
/* ---------- 終わった ---------- */
function done(no, rec, pic) { if (S.today) return doneToday(no, rec, pic); forget(); const T_ = typeof STORE === 'object' && STORE.done(no), sum = T_ && typeof VERSO === 'object' ? VERSO.sum(T_, fight) : null; const k = 'a' + no, had = B.seen[k] || []; S.fresh = rec.acts.filter(a => !had.includes(a)); B.seen[k] = [...had, ...S.fresh]; S.redo = 0; B.pages[no] = { ...DIARY.page(no, rec), photo: pic || '', smear: S.smear ? S.smear.toDataURL() : '', on: new Date().toISOString().slice(0, 10), back: T_ || M[no].dead ? 1 : 0, m: M[no].b === 1 && no !== 44 ? (rec.marks || []).slice(-24) : undefined, q: sum && M[no].num ? M[no].num(rec, sum) : null }; B.at = no; B.hw = null; POCKET.page(no, rec, B.pages[no]); save(); show(no, true); }

/* ---------- 表紙の内側。設定 ---------- */
/* 조종사 기록 카드。選ぶと、鉛筆の丸が付く。上から順に、시안 の札と同じ並び。その下に、前からある物を小さく置く */
const CALLS = 6, VOL = [['vt', 'card_v0'], ['ve', 'card_v1'], ['vg', 'card_v2'], ['vm', 'card_v3']];
const ROWS = () => ({ hand: [['', 'card_r'], ['left', 'card_l']], exp: [[0, 'card_e0'], [1, 'card_e1'], [2, 'card_e2']], hue: [['', 'card_c0'], ['safe', 'card_c1']], still: [[false, 'card_s0'], [true, 'card_s1']], cap: [[0, 'card_t0'], [1, 'card_t1'], [2, 'card_t2']], one: [[false, 'leaf_off'], [true, 'leaf_on']],
  lang: LANGS.map(l => [l, '', $t('lang_' + l)]), loud: [[true, 'leaf_on'], [false, 'leaf_off']], seat: [[false, 'leaf_v0'], [true, 'leaf_v1']], num: [[false, 'leaf_hide'], [true, 'leaf_show']], flip: [[false, 'leaf_same'], [true, 'leaf_flip']], gfx: [['auto', 'leaf_g0'], ['0', 'leaf_g1'], ['1', 'leaf_g2'], ['3', 'leaf_g3']] });
const now_ = k => k === 'lang' ? LANG : k === 'gfx' ? prefs.gfx === '2' ? '1' : prefs.gfx : k === 'cap' ? prefs.cap ?? 1 : k === 'exp' ? prefs.exp || 0 : k === 'hand' || k === 'hue' ? prefs[k] || '' : !!prefs[k];
const devNow = d => d === 'tilt' ? !!prefs.dev?.tilt : d === 'pad' ? GEAR.kind === 'pad' : d === 'key' ? GEAR.kind === 'key' : touch;
/* from: 'page' 頁から  'blank' 次の頁から  'sky' 飛んでいる途中 */
function cover(from) {
  if (typeof prefs === 'undefined' || typeof GEAR === 'undefined') return; S.back = S.state; S.state = 'cover'; S.from = from; S.sure = 0; const fly_ = from === 'sky', R = ROWS(), pick = (k, cls = '') => `<dd class="${cls}" role="group">${R[k].map(([v, t, s], i) => `<button type="button" class="pickw" data-k="${k}" data-i="${i}" aria-pressed="${now_(k) === v}">${CIRC}${s || $t(t)}</button>`).join('')}</dd>`, one = (t, body, c = '') => `<div class="${c}"><dt>${$t(t)}</dt>${body}</div>`, keys = Object.keys(GEAR.ACTS), pad = GEAR.kind === 'pad';
  const html = `<div class="fm"><div class="fh"><div><b>${$t('card_h')}</b></div></div><div class="cardw"><dl class="card_"><div class="tw2">${one('card_call', `<dd><button type="button" class="pen cs" id="cvCall">${$t('call_' + (prefs.call || 0))}</button></dd>`)}${one('card_hand', pick('hand'))}</div>
${one('card_dev', `<dd role="group">${[['touch', 'card_d0'], ['tilt', 'card_d1'], ['pad', 'card_d2'], ['key', 'card_d3']].map(([d, t]) => `<button type="button" class="pickw" data-dev="${d}" aria-pressed="${devNow(d)}">${CIRC}${$t(t)}</button>`).join('')}<small id="cvDev" role="status"></small></dd>`)}${one('card_exp', pick('exp'))}<div class="tw2">${one('card_hue', pick('hue'))}${one('card_still', pick('still'))}</div><div class="tw2">${one('card_cap', pick('cap'))}${one('card_one', pick('one'))}</div>
${one('card_snd', `<dd class="lvs">${VOL.map(([k, t]) => `<label class="lv_">${$t(t)}<input type="range" min="0" max="10" step="1" value="${prefs[k] ?? 10}" data-v="${k}" aria-label="${esc($t(t))}"></label>`).join('')}</dd>`)}
${one(touch ? 'card_btn' : 'card_key', touch ? `<dd><button type="button" class="pickw" id="cvEdit">${$t('card_mvb')}</button></dd>` : `<dd>${keys.map(a => `<button type="button" class="kb" data-a="${a}"><span>${$t('gear_' + a)}</span><b>${pad ? GEAR.padName(a) : GEAR.keyName(a)}</b></button>`).join('')}</dd>`)}
${window.top !== window.self ? '' : one('card_move', `<dd class="qr_"><canvas id="cvQr" width="4" height="4" aria-hidden="true"></canvas><span>${$t('card_qr')}</span></dd>`)}
${[['leaf_s4', 'lang'], ['leaf_s1', 'loud'], ['leaf_s8', 'seat'], ['leaf_s5', 'num'], ['leaf_s6', 'flip'], ['leaf_s7', 'gfx']].map(([t, k]) => `<div class="sm_"><dt>${$t(t)}</dt>${pick(k)}</div>`).join('')}</dl></div>
${window.TRY ? `<div class="raw"><span>${$t('leaf_go')}</span>${DIARY.ORDER.slice(0, DIARY.MADE).map(n => `<button type="button" data-go="${n}">${n === 44 ? '4&prime;' : n}</button>`).join('')}<button type="button" data-go="today">${$t('leaf_today')}</button><span style="margin-left:1.4em">${$t('leaf_raw')}</span>${RAWS.map(n => `<button type="button" data-raw="${n}">${n}</button>`).join('')}</div>` : ''}
<div class="ac"><button type="button" class="go" id="cvBack">${$t(fly_ ? 'leaf_fly' : 'leaf_shut')}</button>${fly_ ? `<button type="button" id="cvRedo">${$t('leaf_redo')}</button>` : ''}<button type="button" id="cvSrc">${$t('leaf_src')}</button><button type="button" id="cvWipe">${$t('leaf_wipe')}</button></div></div>`;
  if (fly_) LEAF.sheet(html, 'cv', true); else LEAF.turn(html, 'cv'); const Q = s => LEAF.root.querySelector('.fl:not(.off) ' + s), all = s => LEAF.root.querySelectorAll('.fl:not(.off) ' + s), ring = () => LEAF.scrape(.22, { f: 2300, v: .2, beat: 9 });
  for (const b of all('[data-k]')) b.onclick = () => { const { k, i } = b.dataset, v = R[k][i][0]; if (now_(k) === v) return; SCENE_wake(); set_(k, v); ring(); for (const x of b.parentElement.querySelectorAll('[data-k]')) x.setAttribute('aria-pressed', x === b); };
  for (const b of all('[data-dev]')) b.onclick = async () => { const d = b.dataset.dev, say = t => { Q('#cvDev').textContent = t ? $t(t) : ''; }; SCENE_wake(); ring(); say(''); if (d === 'tilt') { const want = !prefs.dev?.tilt; if (!await GEAR.tilt(want) && want) say('card_notilt'); } else if (d === 'pad') { GEAR.poll(); if (!GEAR.S.pad) say('card_nopad'); else GEAR.use('pad'); } else GEAR.use(d); for (const x of all('[data-dev]')) x.setAttribute('aria-pressed', devNow(x.dataset.dev)); };
  for (const e of all('[data-v]')) e.oninput = () => { SCENE_wake(); const k = e.dataset.v; if (k === 'vt' || k === 'vm') setVol(k, +e.value); else { prefs[k] = +e.value; savePrefs(); } GEAR.vols(); }; for (const b of all('[data-a]')) b.onclick = async () => { const t = b.lastChild, was = t.textContent; t.textContent = '…'; b.title = $t('card_press'); const v = await GEAR.bind(b.dataset.a, pad ? 'pad' : 'key'); t.textContent = v === null ? was : pad ? GEAR.padName(b.dataset.a) : GEAR.keyName(b.dataset.a); };
  Q('#cvCall').onclick = () => { prefs.call = ((prefs.call || 0) + 1) % CALLS; savePrefs(); Q('#cvCall').textContent = $t('call_' + prefs.call); LEAF.scrape(.2, { f: 2300, v: .2, beat: 12 }); }; if (Q('#cvEdit')) Q('#cvEdit').onclick = () => GEAR.edit(); if (Q('#cvQr')) LATE.need().then(() => CARRY.pack()).then(s => QR.draw(Q('#cvQr'), location.origin + location.pathname + '#log=' + s)).catch(() => Q('.qr_')?.remove());
  Q('#cvBack').onclick = shut; Q('#cvSrc').onclick = () => openSources(); for (const b of all('[data-raw]')) b.onclick = () => { if (fly_) SCENE.quit(); rawGo(+b.dataset.raw); }; for (const b of all('[data-go]')) b.onclick = () => { if (fly_) SCENE.quit(); forget(); SCENE_wake(); enter(+b.dataset.go || b.dataset.go); }; if (fly_) Q('#cvRedo').onclick = () => { SCENE.quit(); forget(); fly(S.no); };
  Q('#cvWipe').onclick = e => { if (!S.sure) { S.sure = 1; e.currentTarget.textContent = $t('leaf_sure'); return; } forget(); try { localStorage.removeItem(KEY); } catch {} if (typeof STORE === 'object') STORE.wipe().finally(() => location.reload()); else location.reload(); }; Q('#cvBack').focus?.({ preventScroll: true });
}
function set_(k, v) { if (k === 'loud') { if (prefs.loud !== v) toggleSound(); } else if (k === 'lang') { prefs.lang = v; savePrefs(); later(260, () => location.reload(), true); } else { prefs[k] = v; if (k === 'seat' && S.state !== 'raw') prefs.view = v ? 'pit' : 'out'; savePrefs(); if (k === 'gfx') setGfx(); GEAR.dress(); } SCENE.tune?.(); }
function shut() { if (S.state !== 'cover') return; if (S.from === 'sky') { S.state = 'fly'; LEAF.away(); return SCENE.pause(false); } S.state = 'page'; if (S.from === 'today') return today(); if (S.from === 'press') return press(S.no); if (S.back === 'prac') return prac(); if (S.back === 'pock') return pocket(); show(S.no, false, 'turn'); }

/* ---------- 오늘의 한 장 ----------
   17장 まで書き終わった後は、開くと今日の日付の頁。まだ飛んでいなければ日付だけで、めくれば空へ */
const numText = v => Array.isArray(v) ? $t(v[1] === 's' ? 'leaf_sec' : v[1] === '%' ? 'leaf_pct' : 'leaf_m', v[0]) : String(v ?? '-');
function toToday(k, live) { S.today = TODAY.plan(k); B.td = k; save(); return dawn(S.today.no, live); }
function today(how = 'turn', fresh) {
  const k = B.last && fresh ? B.last : TODAY.key(), R = B.today?.d === k ? B.today : null; LEAF.S.book = 3; S.today = null; S.state = 'today'; sky?.classList.remove('on'); const L = R ? R.L.map(TODAY.text) : [], Q = R ? (M[R.no].q || []).map((n, i) => [numText(R.q?.[i]), $t('leaf_q_' + n)]) : [], who = TODAY.dead(k), back = B.pages[17] ? 17 : B.pages[B.at] ? B.at : 0;
  LEAF[how](tab() + `<div class="fh"><div><b>${$t('leaf_log')}</b><span class="memo" id="dt">${fresh || R ? TODAY.date(k) : ''}</span></div></div><div class="bd">${R ? `<div class="l">${photo(R.photo)}</div><div class="r"><div class="ln memo" id="ln">${L.map(s => `<p>${fresh ? '' : esc(s)}</p>`).join('')}</div></div>` : '<div class="ln memo" style="flex:1"></div>'}</div>${R ? `<div class="tn">${Q.map(([v, t]) => `<div><b>${v}</b><span>${t}</span></div>`).join('')}</div>` : ''}${who ? `<p class="rl" style="margin-top:calc(var(--u)*1.4)">${$t('leaf_dead' + who)}, ${$t('leaf_dead' + who + 'd')}</p>` : ''}<div class="tool" id="tool" style="padding-right:calc(var(--u)*13)"><small id="tdSay" role="status"></small>${back ? `<button type="button" id="prev">${$t('leaf_back')}</button>` : ''}${R ? `<button type="button" id="tdSend">${$t('leaf_send')}</button><button type="button" id="tdRedo">${$t('leaf_again')}</button>` : ''}</div>${R ? '' : `<button class="nx" id="nx" type="button" aria-label="${esc($t('leaf_next'))}"></button>`}`, 'td', !fresh && how === 'sheet');
  tabs('today'); const top = '.fl:not(.off) ', end = () => { q(top + '#tool')?.classList.add('on'); q(top + '#nx')?.classList.add('on'); }, fly_ = () => { if (S.state !== 'today') return; SCENE_wake(); forget(); toToday(k, S.ready); }; if (q(top + '#prev')) q(top + '#prev').onclick = () => { S.state = 'page'; show(back, false, 'turn'); }; if (q(top + '#nx')) q(top + '#nx').onclick = fly_; if (q(top + '#tdRedo')) q(top + '#tdRedo').onclick = fly_;
  if (q(top + '#tdSend')) q(top + '#tdSend').onclick = async e => { const b = e.currentTarget; b.disabled = true; try { const r = await TODAY.send(await TODAY.card({ ...R, q: Q }), k); if (r > 1) q(top + '#tdSay').textContent = $t(r === 2 ? 'leaf_sent' : 'clip_10'); } catch (x) { console.warn('보내기', x); } b.disabled = false; };
  if (!R) return later(620, () => LEAF.write(q(top + '#dt'), TODAY.date(k), { ms: 78, done: () => later(400, end) })); if (!fresh) return later(200, end); const E = [...LEAF.root.querySelectorAll(top + '.ln p')], line = i => i < L.length ? LEAF.write(E[i], L[i], { ms: 52, wait: i ? 240 : 60, done: () => line(i + 1) }) : later(500, end); later(620, () => line(0));
}
function doneToday(no, rec, pic) {
  const k = S.today.key, T_ = typeof STORE === 'object' && STORE.done(no, 90), sum = T_ && typeof VERSO === 'object' ? VERSO.sum(T_, fight) : null, was = B.today, gap = was ? TODAY.days(k) - TODAY.days(was.d) : 9, run = gap === 0 ? was.run || 1 : gap === 1 ? (was.run || 1) + 1 : 1; forget(); S.today = null; B.td = ''; B.last = k; const num = M[no].num && (sum || M[no].num.length < 2) ? M[no].num(rec, sum || {}) : []; B.today = { d: k, no, run, L: TODAY.lines(no, rec, run), q: num, photo: pic || '' }; B.daily = (B.daily || 0) + (gap ? 1 : 0); POCKET.page(no, rec, B.today, true); save(); today('sheet', true);
}

/* ---------- 鍵盤 ----------
   矢印は釦を選ぶ。頁の上では、右の矢印でめくる。パッドの釦も、gear.js がここの鍵に読み替える */
addEventListener('keydown', e => {
  if (!LEAF.S.on || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return; const s = S.state, c = e.code, top = LEAF.root.querySelector('.fl:not(.off)'), f = document.activeElement, on = top?.contains(f) && f !== top, eat = () => e.preventDefault(); if (typeof $ === 'function' && !$('sources').hidden || document.getElementById('gedit')) return;
  if (s === 'fallen' || s === 'press') { if (/^(Backspace|Delete|Space|Enter)$/.test(c)) { eat(); S.rub?.auto(); } return; }
  if (s === 'cover') { if (c === 'Escape') { eat(); shut(); } else if (/^Arrow/.test(c) && !(f?.type === 'range' && /Left|Right/.test(c))) { eat(); UI.step(top, c); } return; }
  if (s === 'verso') { if (c === 'Escape') { VERSO.shut(); S.state = 'page'; show(S.no, false, 'turn'); } else if (c === 'Space' && !on) { eat(); VERSO.S.play = !VERSO.S.play; } return; }
  if (!/^(page|blank|today|prac|pock)$/.test(s) || !top) return; const nx = top.querySelector('#nx.on'); if (c === 'Escape') { const t = top.querySelector('[data-t=cover]'); if (t) { eat(); t.click(); } } else if (c === 'Backspace' && s === 'page') redo(S.no); else if (/^(ArrowLeft|PageUp)$/.test(c) && !on) top.querySelector('#prev')?.click(); else if (/^(ArrowRight|PageDown)$/.test(c) && nx && (!on || f === nx)) { eat(); nx.click(); } else if (c === 'Enter' && !on && nx) { eat(); nx.click(); } else if (/^Arrow/.test(c) && typeof UI === 'object') { eat(); UI.step(top, c); }
});
/* 뒤표지 주머니 が数える物 */
const tally = () => ({ kills: B.kills || 0, pages: Object.values(B.pages).filter(p => !p.skip && p.L?.length).length, last: B.pages[17] ? 1 : 0 });
return { S, RAWS, rawGo, prac, pocket, tally, enter, passed, today, nums, stick, resume, verso, back: () => { if (B.pages[B.at]) { S.no = B.at; S.state = 'page'; show(B.at); if (window.TRY) next(B.at); } else fly(1); }, open, calm, ready, fallen, done, cover, show, fly, dawn, keep: save, get book() { return B; } };
})();
