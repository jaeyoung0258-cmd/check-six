'use strict';
/* ==================================================================
   1950年代の編の、進み具合と表紙の釦と、任務の結果
     表紙    처음부터。途中まで進んでいれば 이어하기。깬 임무 は、一度終えた物だけを選んで飛べる
     結果    飛び終わると、机の地図に自分が飛んだ道と落とした所を色鉛筆で描き、横に数字を出す(desk.js の画として)
   覚えておく物は localStorage の check-six-1950-save。{ at: [任務, 並びの番号], done: { 番号: { g 等級, t 秒 } } }
   ================================================================== */
const SAGA = (() => {
const KEY = 'check-six-1950-save', NAME = { 1: '졸업 시험', 2: '낙동강 나루', 3: '속초 앞바다', 4: '승호리 철교', 5: '다시 승호리', 6: '청천강', 7: '마지막 날', 8: '동해' }, WHEN = { 1: '1944년 4월, 대구', 2: '1950년 여름', 3: '1951년 12월, 강릉', 4: '1952년 1월 12일', 5: '1952년 1월 15일', 6: '1951년 12월, 안둥', 7: '1953년 7월 27일', 8: '1955년 10월' };
let D = null; const S = { solo: 0, path: [], kills: [], st: null };
function read() { if (D) return D; try { D = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {} if (!D || typeof D !== 'object') D = { at: null, done: {} }; D.done ||= {}; try { if (localStorage.getItem('check-six-1950-end') === '1' && !Object.keys(D.done).length) for (const k in NAME) D.done[k] = {}; } catch {} return D; }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch {} };
/* ここまで来た。solo(깬 임무)の間は、続きの場所を動かさない */
function mark(id, i) { read(); if (S.solo) return; D.at = [id, i]; keep(); }
function clear(id, r) { read(); const q = D.done[id] ||= {}; if (r) { const O = 'SABC'; if (!q.g || O.indexOf(r.g) < O.indexOf(q.g)) q.g = r.g; q.t = Math.min(q.t || 1e9, Math.round(r.t)); } keep(); }
function finished() { read(); D.at = null; D.end = 1; keep(); try { localStorage.setItem('check-six-1950-end', '1'); } catch {} }

/* ---------- 表紙の釦 ---------- */
const go = f => e => { e.stopPropagation(); wake(); if (SCENE.S.state !== 'cover') return; e.currentTarget.classList.add('wait'); f(); };
function cover() {
  const L = $('ffList'), d = read(), done = Object.keys(d.done).map(Number).sort((a, b) => a - b), at = d.at && NAME[d.at[0]] ? d.at : null; S.solo = 0; L.hidden = false; L.className = ''; L.innerHTML = '<h1>1950년대 편</h1>';
  const add_ = (cls, html, f) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = html; b.onclick = go(f); L.append(b); return b; }, first = () => { S.solo = 0; TOUR.start('0', 0); };
  if (at && !(at[0] === 1 && !at[1])) { add_('big', `<b>이어하기</b><i>${at[0]}. ${NAME[at[0]]}</i>`, () => { S.solo = 0; TOUR.start(at[0], TOUR.safe(at[0], at[1])); }); add_('mid', '<b>처음부터</b>', first); } else add_('big', '<b>처음부터</b>', first);
  if (done.length) add_('mid', '<b>깬 임무 다시 하기</b>', () => list(done));
}
function list(done) {
  const L = $('ffList'), d = read(); L.className = 'ls'; L.innerHTML = '<h1>깬 임무</h1>'; for (const n of done) { const b = document.createElement('button'), q = d.done[n] || {}; b.type = 'button'; b.className = 'row'; b.innerHTML = `<b>${n}</b><i>${NAME[n]}</i><span>${WHEN[n]}</span><em>${q.g || ''}</em>`; b.onclick = go(() => { S.solo = n; TOUR.start(n); }); L.append(b); }
  const b = document.createElement('button'); b.type = 'button'; b.className = 'mid'; b.innerHTML = '<b>돌아가기</b>'; b.onclick = e => { e.stopPropagation(); cover(); }; L.append(b);
}
{ const c = document.createElement('style'); c.textContent = `.fifty #ffHome:not([hidden])~#ffList{top:50%;bottom:auto;transform:translateY(-42%);max-height:calc(100% - 66px)}.fifty #ff #ffList{gap:8px;left:calc(30px + var(--sl,0px));min-width:252px}.fifty #ff #ffList button{display:flex;align-items:baseline;gap:12px;min-height:46px;height:auto;line-height:1.2;padding:0 18px;color:#fff;text-shadow:0 1px 9px rgba(6,16,34,.8);background:rgba(10,24,50,.26)}.fifty #ff #ffList h1{margin:0 0 6px 2px;font:700 19px/1.2 var(--kr);color:#fff;text-shadow:0 1px 10px rgba(6,16,34,.85)}.fifty.film #hold{opacity:0!important;pointer-events:none!important}.fifty #ff #ffList button.big{min-height:70px;padding:12px 20px;flex-direction:column;justify-content:center;gap:5px;background:rgba(244,240,230,.94);color:#12203a;text-shadow:none}.fifty #ff #ffList .big b{font-size:23px;font-weight:800}.fifty #ff #ffList .big i{font-size:14px;font-weight:600;opacity:.78}.fifty #ff #ffList .mid{align-items:center}.fifty #ff #ffList .mid b{font-size:15.5px;font-weight:600}.fifty #ff #ffList.ls{gap:3px;min-width:330px}.fifty #ff #ffList .row{min-height:38px;align-items:center;padding:0 14px}.fifty #ff #ffList .row b{width:14px;font-size:15px}.fifty #ff #ffList .row i{flex:1;font-size:15px}.fifty #ff #ffList .row span{font-size:12.5px;opacity:.82}.fifty #ff #ffList .row em{width:16px;font:800 15px/1 var(--kr);color:#ffd34d;text-align:right}.fifty #ff #ffList button.wait{opacity:.55}@media (max-height:380px){.fifty #ff #ffList .row{min-height:33px}.fifty #ff #ffList button.big{min-height:62px;padding:10px 18px}}.fifty #ffGo span{display:none}.fifty.asked #pad>:is(#swap,#boom){visibility:hidden}.fifty:not(.many) #swap{display:none!important}
#dkCard .gr{position:absolute;right:20px;top:14px;font:800 46px/1 var(--kr);color:#8f1f1c;transform:rotate(-7deg);opacity:.92}`; document.head.append(c); }

/* ---------- 飛んだ道 ---------- */
/* 任務の土地の点 [x, z] が、地図のどこか [lon, lat]。k 見やすいように広げる倍 */
const ANCHOR = { spring44: ['dae', 0, 0, 128.70, 35.95, 3.4], july50: ['dae', 1500, 700, 128.40, 36.02, 3.4], june50: ['east', 6300, 6020, 128.655, 38.035, 3.6], home52: ['east', 6300, 6020, 128.655, 38.035, 3.6], dawn52: ['mid', -880, 2140, 126.0, 38.984, 6], morn52: ['mid', -880, 2140, 126.0, 38.984, 6], high51: ['north', 0, 0, 125.62, 39.62, 4.6], july53: ['east', 6300, 6020, 128.655, 38.035, 3.6], autumn55: ['east', 6300, 6020, 128.80, 38.10, 4.0] };
const start = () => { S.path = []; S.kills = []; S.st = { shots0: 0, hurt: 0, t: 0, tries: 0 }; };
function log(w, dt) { const q = S.st, me = w.me; if (!q || w.play.mute && !w.play.photo) return; q.t += dt; if (me !== q.me || me.fired < q.f0) { q.me = me; q.f0 = q.h0 = q.d0 = 0; } q.fired = (q.fired || 0) + me.fired - q.f0; q.f0 = me.fired; q.hit = (q.hit || 0) + me.hits - q.h0; q.h0 = me.hits; const d = w.play.hurt || 0; q.hurt += Math.max(0, d - q.d0); q.d0 = d; const l = S.path[S.path.length - 1], p = w.me.pos; if (!l || Math.hypot(l[0] - p[0], l[1] - p[2]) > 170) S.path.push([p[0], p[2]]); if (S.path.length > 420) S.path = S.path.filter((_, i) => i % 2 === 0); }
const kill = (o, mine) => S.kills.push([o.pos[0], o.pos[2], mine ? 1 : 0]);
/* 数字。shots 撃った数と当たった数 */
function tally(w, par = 150) { const q = S.st || {}, a = w?.me.tally || {}, mine = S.kills.filter(k => k[2]).length, acc = q.fired ? q.hit / q.fired : null, s = 100 - Math.max(0, (q.t || 0) - par) * .22 - Math.min(40, (q.hurt || 0) * .32) - (q.tries || 0) * 9; void a; return { t: q.t || 0, mine, acc, hurt: q.hurt || 0, tries: q.tries || 0, g: s >= 92 ? 'S' : s >= 76 ? 'A' : s >= 56 ? 'B' : 'C' }; }
const clock = t => `${t / 60 | 0}분 ${String(Math.round(t % 60)).padStart(2, '0')}초`;
/* 結果の机。o: { id, h 見出し, rows 追加の行, grade 0 なら等級を出さない, realm, last 말 } */
function result(o) {
  const r = tally(fight, o.par), A = ANCHOR[o.realm] || ANCHOR.home52, km = 111.32, X_ = S.path.map(p => p[0]), Z_ = S.path.map(p => p[1]), ext = S.path.length > 2 ? Math.max(Math.max(...X_) - Math.min(...X_), Math.max(...Z_) - Math.min(...Z_)) / 1000 : 9, kz = clamp(27 / Math.max(ext, .5), 2.2, 14), cx = S.path.length > 2 ? (Math.max(...X_) + Math.min(...X_)) / 2 : A[1], cz = S.path.length > 2 ? (Math.max(...Z_) + Math.min(...Z_)) / 2 : A[2], ox = A[3] + (cx - A[1]) / 1000 * A[5] / (km * Math.cos(A[4] * Math.PI / 180)) * .5, oy = A[4] - (cz - A[2]) / 1000 * A[5] / km * .5, to = ([x, z]) => [ox + (x - cx) / 1000 * kz / (km * Math.cos(A[4] * Math.PI / 180)), oy - (z - cz) / 1000 * kz / km], P = S.path.map(to), K = S.kills.map(k => [...to(k), k[2]]), xs = P.map(p => p[0]), ys = P.map(p => p[1]), mid = P.length ? [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2] : [A[3], A[4]], thin = P.filter((_, i) => i % Math.max(1, Math.ceil(P.length / 70)) === 0); if (o.grade !== 0) clear(o.id, r); else clear(o.id); S.last = r; const M_ = DESK.MAPS[A[0]], wide = Math.max(1.6, ((Math.max(...xs, A[3]) - Math.min(...xs, A[3])) / (M_.lo[1] - M_.lo[0])) * 10, ((Math.max(...ys, A[4]) - Math.min(...ys, A[4])) / (M_.la[1] - M_.la[0])) * 9);
  DESK.BOOK.r = { map: A[0], types: [], vox: '', still: 1, steps: [{ at: mid, d: clamp(wide * 1.75 + .9, 2.6, 6), az: -10, el: 48, min: .2, do: D => { if (thin.length > 2) D.line('p', thin, { col: DESK.BLUE, T: 2.2, w: .020, arrow: .12, wob: .003 }); K.forEach(([a, b, m], i) => D.after(.5 + i * .22, () => { const z = .018; D.line('k' + i + 'a', [[a - z, b - z * .8], [a + z, b + z * .8]], { T: .12, w: .020, wob: 0, col: m ? DESK.RED : [.25, .22, .20], snd: i ? 0 : undefined }); D.line('k' + i + 'b', [[a - z, b + z * .8], [a + z, b - z * .8]], { T: .12, w: .020, wob: 0, col: m ? DESK.RED : [.25, .22, .20], snd: 0 }); })); } }], card: { when: `${o.id}. ${NAME[o.id]}`, name: o.h || '임무 완료', grade: o.grade === 0 ? '' : r.g, rows: [...(o.rows || []), ['시간', clock(r.t)], ...(r.mine || o.kills ? [['격추', `${r.mine}대`]] : []), ...(r.acc !== null && o.acc !== 0 ? [['명중', `${Math.round(r.acc * 100)}%`]] : []), ...(r.tries ? [['다시', `${r.tries}번`]] : [])], go: S.solo ? '표지로' : '다음' } };
}
const mapOf = realm => (ANCHOR[realm] || ANCHOR.home52)[0];
return { S, NAME, WHEN, mapOf, read, mark, clear, finished, cover, start, log, kill, tally, result, get D() { return read(); } };
})();
