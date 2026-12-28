'use strict';
/* ==================================================================
   뒷면。その장を飛んだとおりに見直す。3D の画面(#gl と #hud)を頁の枠の大きさに縮めて、紙の上に重ねる
     VERSO.open(長)     帯(store.js)を読み、同じ空と機体を並べ、全機を帯のとおりに動かす      VERSO.shut()
     席 내 뒤 / 적 뒤 / 덕수 자리(2권 と 3권 は 2번기) / 땅。流したまま替えられる。自分と、後ろの敵、追っている敵には、手で描いた丸と名前を付ける
     図は、追っている敵と、自分の後ろの敵までの隔たり。どこを押しても、そこから見られる
     여기서부터 다시 조종 は、いちばん近い写し(4秒ごと)から本物の操縦に戻る。사진으로 붙이기 は表の写真を替える。영상으로 저장 は8秒を録る
   VERSO.sum(帯, 戦い)  帯から数える値。最初に撃った距離、後ろを取られた秒、平均高度など(diary.js の nums が使う)
   赤い字(notes)は、1권 덕수、2권 대대장、3권 2번기。5장 と 6장 には誰も書かない
   ================================================================== */
const VERSO = (() => {
const { el, esc, later } = LEAF, W1 = STORE.W, V = { on: false, no: 0, q: null, w: null, T: 0, play: true, seat: 'me', snap: 0, rec: null, cam: null, drag: false, k: 1, gnd: null, who: null, box: null };
{ const s = el('style'); s.textContent = `
.verso #gl,.verso #hud{position:fixed!important;left:0!important;top:0!important;transform-origin:0 0;transform:var(--vs);z-index:10!important;pointer-events:none;opacity:1!important}.verso .veil{display:none}.verso body.inair #hush_{display:none}
.rp{flex:1;min-height:0;display:grid;grid-template-columns:1.42fr 1fr;gap:0 calc(var(--u)*5);padding-top:calc(var(--u)*2.4)}.rp>div{min-width:0;min-height:0;display:flex;flex-direction:column}
.rpv{position:relative;aspect-ratio:16/9;background:#101410;max-height:calc(var(--u)*49);touch-action:manipulation}.rpv p{position:absolute;inset:0;display:grid;place-items:center;margin:0;color:#dfe2d2;font-size:max(12px,calc(var(--u)*3.4))}
.rpc{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;border:1.4px solid #4b5148;border-top:0}.pg .rpc button{min-height:max(38px,calc(var(--u)*8.6));text-align:center;font-size:max(12px,calc(var(--u)*3.3));border-left:1px solid #4b5148}.pg .rpc button:first-child{border-left:0}.pg .rpc [aria-pressed=true]{background:#2c3029;color:#f0f2ea}
.rpg{display:block;width:100%;flex:1;min-height:calc(var(--u)*17);max-height:calc(var(--u)*30);margin-top:calc(var(--u)*1.4);touch-action:none;cursor:ew-resize}
.rpr .redp{font-size:max(16px,calc(var(--u)*5.6));line-height:1.2;display:flex;flex-direction:column;gap:calc(var(--u)*.6);flex:1 1 0;min-height:0;overflow:auto;overscroll-behavior:contain;margin-bottom:calc(var(--u)*1.4)}.pg .redp button{flex:none;min-height:max(32px,calc(var(--u)*8));color:#b3261e;font:inherit;line-height:1.18}:lang(ja) .rpr .redp,:lang(en) .rpr .redp{font-size:max(13.5px,calc(var(--u)*4.4))}
.rpx{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid #4b5148;border-bottom:1px solid #4b5148}.rpx div{padding:calc(var(--u)*.9) 1px calc(var(--u)*.7);text-align:center;border-left:1px solid #8a917f;min-width:0}.rpx div:first-child{border:0}.rpx b{display:block;font-weight:400;font-size:max(17px,calc(var(--u)*5.6));line-height:1.15;white-space:nowrap}.rpx span{display:block;font-size:max(10.5px,calc(var(--u)*2.7));line-height:1.2;color:#50564d}
.rpb{display:grid;grid-template-columns:1.2fr 1fr;gap:calc(var(--u)*1.4);margin-top:calc(var(--u)*1.6)}.pg .rpb button{min-height:max(36px,calc(var(--u)*9.6));border:1.6px solid #2c3029;text-align:center;font-size:max(12.5px,calc(var(--u)*3.4));line-height:1.25;padding:2px 6px;font-weight:700}.pg .rpb button:first-child{background:#2c3029;color:#f0f2ea;grid-row:span 2}.rpb button.on{background:#b3261e!important;color:#fff;border-color:#b3261e!important}
`; document.head.append(s); }

/* ---------- 帯を読む ---------- */
const find = (ts, T) => { let a = 0, b = ts.length - 1; while (a < b) { const m = a + b + 1 >> 1; if (ts[m] <= T) a = m; else b = m - 1; } return a; };
const cell = (p, i) => { const D = p.D, o = i * W1; return { pos: [D[o], D[o + 1], D[o + 2]], n: [D[o + 3], D[o + 4], D[o + 5]], u: [D[o + 6], D[o + 7], D[o + 8]], V: D[o + 9], g: D[o + 10], flag: D[o + 11] }; };
/* 時刻 T の姿。場面が切り替わって位置が飛ぶ所は、つながない */
function at(q, p, T) { const i = find(q.ts, T), a = cell(p, i), j = Math.min(i + 1, q.ts.length - 1), b = cell(p, j), h = q.ts[j] - q.ts[i], d = sub(b.pos, a.pos), k = h > 0 && len(d) < Math.max(12, a.V * h * 2.2) ? clamp((T - q.ts[i]) / h, 0, 1) : 0, n = norm(add(mul(a.n, 1 - k), mul(b.n, k))); return { ...a, pos: mad(a.pos, d, k), n, u: flat(add(mul(a.u, 1 - k), mul(b.u, k)), n), f: k && len(d) > .5 ? norm(d) : n }; }
const here = f => (f & 9) === 9;
/* 自分から見た、追っている敵と、後ろの敵。[slot, 距離] か null */
function around(q, i) {
  const me = q.P.find(p => p.slot === 'me'), a = cell(me, i); let six = null, front = null; for (const p of q.P) { if (!p.team || p.ward) continue; const b = cell(p, i); if (!here(b.flag)) continue; const d = sub(b.pos, a.pos), r = len(d), u = mul(d, 1 / (r || 1)), off_ = between(a.n, u); if (off_ > 1.9 && r < 1300 && between(b.n, mul(u, -1)) < .9 && (!six || r < six[1])) six = [p.slot, r]; if (off_ < 1.15 && r < 2400 && (!front || r < front[1])) front = [p.slot, r]; }
  return { six, front };
}
function sum(q, w) {
  const me = q.P.find(p => p.slot === 'me'); let first = 0, six = 0, near = 1e9, high = 0, low = 1e9, n = 0; for (let i = 0; i < q.ts.length; i++) { const a = cell(me, i), h = i ? Math.min(.3, q.ts[i] - q.ts[i - 1]) : 0, R = around(q, i), y = a.pos[1] - Math.max(0, groundAt(a.pos[0], a.pos[2])); high += y; low = Math.min(low, y); n++; if (R.six) { if (R.six[1] < 800) six += h; near = Math.min(near, R.six[1]); } if (!first && a.flag & 2 && R.front) first = R.front[1]; } return { shots: w?.me.fired || 0, hits: w?.me.hits || 0, first: Math.round(first), six: Math.round(six), near: near < 1e9 ? Math.round(near) : 0, high: Math.round(high / Math.max(1, n)), low: Math.round(low < 1e9 ? low : 0), time: Math.round(q.ts[q.ts.length - 1] || 0) };
}

/* ---------- 赤い字 ---------- */
/* 3つまで。[秒, 席, 鍵, 値…] */
function notes(q, book, D) {
  if (D?.red === 0) return []; if (D?.red) return D.red(q).slice(0, 3); return common(q, book);
}
/* どの長にも効く見立て。後ろの敵との間合いと、撃った距離 */
function common(q, book = 1) {
  const L = [], me = q.P.find(p => p.slot === 'me'), n = q.ts.length, who = { 1: 'red_', 2: 'red2_', 3: 'red3_' }[book]; let run = null, best = null, shot = null, fires = []; const hits = q.ev.filter(e => e[1] === 'hit' && e[3] === 'me').map(e => e[0]);
  for (let i = 0; i < n; i++) { const a = cell(me, i), R = around(q, i), T = q.ts[i]; if (R.six && R.six[1] < 650) { if (!run) run = { t: T, m: R.six[1], at: T, w: me.D[i * W1 + 10] }; if (R.six[1] < run.m) { run.m = R.six[1]; run.at = T; } run.end = T; run.g = Math.max(run.g || 0, a.g); } else if (run) { if (run.end - run.t > 2 && (!best || run.m < best.m)) best = run; run = null; } if (a.flag & 2) { if (!shot || T - shot.end > .8) { shot = { t: T, r: R.front?.[1] || 0, end: T }; fires.push(shot); } shot.end = T; } } if (run && run.end - run.t > 2 && (!best || run.m < best.m)) best = run;
  if (best) { if ((best.g || 1) < 3.2) L.push([best.t, 'foe', who + 1]); L.push([best.at, 'mate', who + (best.m < 190 ? 3 : 4), Math.round(best.m)]); } const F = fires.filter(f => f.r > 0).map(f => ({ ...f, hit: hits.some(h => h >= f.t && h < f.end + .8) })), far_ = F.filter(f => f.r > 240).sort((a, b) => b.r - a.r)[0], close = F.filter(f => f.hit && f.r < 170).sort((a, b) => a.r - b.r)[0]; if (far_) L.push([far_.t, 'me', who + (far_.hit ? 2 : 5), Math.round(far_.r)]); if (close) L.push([close.t, 'me', who + 6, Math.round(close.r)]); if (!L.length) L.push([q.ts[n - 1] * .5, 'me', who + 7]);
  return L.sort((a, b) => a[0] - b[0]).slice(0, 3);
}

/* ---------- 舞台。全機を帯のとおりに動かす ---------- */
const flagOf = o => { const p = V.q.P.find(p => p.slot === o.slot); return p ? cell(p, find(V.q.ts, V.T)).flag : 0; };
function pose(o, snap) {
  const p = V.q.P.find(p => p.slot === o.slot); if (!p) { o.sunk = true; return; } const a = at(V.q, p, V.T), on = !!(a.flag & 8); o.sunk = !on; if (!on) { o.pos = [0, -9000, 0]; return; } const was = o.pos; o.pos = a.pos; o.nose = a.n; o.u = o.cu = a.u; o.f = a.f; o.V = a.V; o.n = a.g; o.w = 0; o.thr = .8; o.fire = a.flag & 4 ? .5 : 0; o.ground = groundAt(a.pos[0], a.pos[2]); if (snap || len(sub(was, a.pos)) > 90) { showPlane(o.slot, o, 0, true); trails[o.slot] = []; soot[o.slot] = []; paths[o.slot] = []; }
}
const API = {
  no: 0, off: o => o.sunk, live: o => o.alive && !o.sunk, rel: (o, me) => CHAP.rel(o, me), unseen: () => false, busy: () => false, dodge() {}, miss() {}, count() {},
  step(w, dt) { if (V.play && !V.drag) V.T = Math.min(V.T + dt, V.end); for (const o of w.wards) if (o.alive) { pose(o); if (!(flagOf(o) & 1)) kill(o); } for (const o of w.all) if (!o.ward && o.alive && !o.sunk && !(flagOf(o) & 1)) kill(o); if (V.T >= V.end - .02 && V.play) { V.wait = (V.wait || 0) + dt; if (V.wait > 1.4) { V.wait = 0; seek(V.from); } } },
  mind: (w, o) => ({ L: UP, fire: !!(flagOf(o) & 2) && V.play, thr: .8 }), ride(o) { pose(o); }, view: {
    chase: false, keys: () => ({ x: 0, y: 0, quick: 10, help: 0, fire: !!(flagOf(fight.me) & 2) && V.play, brake: false, look: false, easy: false, msl: false, flare: false }), pace: () => V.drag || !V.play ? .0001 : 1, event: e => e.k !== 'hit' && e.k !== 'boom' && e.k !== 'splash' && e.k !== 'crump' && e.k !== 'flash' && e.k !== 'aagun' && e.k !== 'flakpuff', cam: seat_, tap() {}, mood: () => 'after', hud: marks, after
  }
};
function kill(o) { o.alive = false; o.down = V.T; o.hp = 0; o.why = 'gun'; if (o.p.surf) o.crashed = true; }
/* 落ちた物を元に戻す。前の時刻へ戻った時 */
function mend(o) { o.alive = true; o.crashed = false; o.sunk = false; o.popped = 0; o.down = 0; o.hp = 100; o.fire = 0; o.fall = 0; o.spin = 0; o.why = ''; o.hitBy = null; const c = craft[o.slot]; if (!c) return; if (o.p.surf) return GROUND.mend(o); WRECK.mend(c); WRECK.hurt.delete(c); c.grow = 0; c.root.scale.setScalar(1); }
function seek(T) { V.T = clamp(T, 0, V.end); const w = fight; w.shots.length = 0; w.fx.length = 0; bits = []; V.cam = null; for (const o of w.all) { const f = flagOf(o), up = !!(f & 1); if (up && !o.alive) mend(o); else if (!up && o.alive) { kill(o); if (o.p.surf) { o.sunk = !(f & 8); } else o.sunk = true; o.popped = 1; } if (o.alive) pose(o, true); } dirty = true; }

/* ---------- 席 ---------- */
const seen_ = (w, slot) => slot ? w.all.find(o => o.slot === slot) : null;
function whom(w) { const R = around(V.q, find(V.q.ts, V.T)); V.who = { six: R.six && seen_(w, R.six[0]), front: R.front && seen_(w, R.front[0]) }; return V.who; }
const alive_ = o => o && o.alive && !o.sunk;
/* 地上の人。開けた陸の、少し高い所に立つ。林の中、山の陰、霧の下は避ける(木の葉や斜面しか見えなくなる)。開けた陸が無ければ、海の上の舟から見る
   これから6秒の道のりがよく見える所を選び、隠れたら立つ所を替える */
const wood_ = (x, z) => { const S = typeof world !== 'undefined' && world?.low?.soil; let w = 0; if (S) for (const a of [0, -85, 85]) for (const b of [0, -85, 85]) w = Math.max(w, S(x + a, z + b)[0]); return w; };
const hid_ = ([x, y, z], P) => { const dx = P[0] - x, dz = P[2] - z, d = Math.hypot(dx, dz) || 1; for (const s of [22, 60, 110, 190, 280, 400, 580, 840, 1200]) { if (s > d * .92) break; const a = x + dx * s / d, b = z + dz * s / d, h = groundAt(a, b), up = y + (P[1] - y) * s / d - h; if (h > .5 && up < 16 && up < (wood_(a, b) > .1 ? 16 : 3)) return true; } return false; };
const clear_ = (Q, P) => hid_(Q, P) ? 0 : WX.sight(Q, P);
function spotLand(P) {
  const p = V.q.P.find(q => q.slot === 'me'), way = [0, 1.2, 2.6, 4.2, 6].map(k => at(V.q, p, Math.min(V.end, V.T + k)).pos), W = WX.S.now, L = [];
  for (let r = 420; r < 2600; r += 220) for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI + r, x = P[0] + Math.cos(a) * r, z = P[2] + Math.sin(a) * r, h = groundAt(x, z), land = h >= 4, y = land ? h + 6 : 4.5; if (land || h < .5) L.push([Math.abs(r - 900) + (land ? (wood_(x, z) > .1 ? 2400 : 0) - Math.min(h, 160) * 2 : 700) + (W.fog && y < W.fogTop + 12 ? 3000 : 0), [x, y, z]]); }
  let best = null, top = 1e9; for (const [c0, q] of L.sort((a, b) => a[0] - b[0]).slice(0, 60)) { if (c0 >= top) break; let c = c0; for (const w of way) c += (1 - clear_(q, w)) * 900; if (c < top) { top = c; best = q; } } return best || [P[0] + 700, 14, P[2] + 700];
}
/* 雲の海や霧の上ばかり飛ぶ長では、地上からは何も見えない。その時は席を出さない */
function landOk() { const p = V.q.P.find(q => q.slot === 'me'), T = V.T; let n = 0; for (const k of [.15, .3, .45, .6, .75, .9]) { V.T = V.end * k; const P = at(V.q, p, V.T).pos; if (clear_(spotLand(P), P) > .3) n++; } V.T = T; return n > 2; }
function seat_(dt) {
  const w = fight, me = w.me, v = vis(me), m = w.chap.mate, W2 = whom(w), foe = alive_(W2.six) ? W2.six : alive_(W2.front) ? W2.front : null; let s = V.seat, p, F, fov = 50; const back = (o, d, h) => { const q = vis(o); return [add(mad(q.pos, q.n, -d), [0, h, 0]), q]; };
  if (s === 'foe' && !foe) s = 'me'; if (s === 'mate' && !alive_(m)) s = 'me';
  if (s === 'me') { const [P] = back(me, me.p.len * 1.75, me.p.len * .42); p = P; F = norm(sub(mad(v.pos, v.n, 60), P)); fov = 54; }
  else if (s === 'foe') { const [P, q] = back(foe, foe.p.len * 1.5, foe.p.len * .40), a = norm(sub(v.pos, P)), b = norm(sub(mad(q.pos, q.n, 80), P)); if (between(a, b) < 1.0) { p = P; F = norm(add(mul(a, .7), mul(b, .3))); } else { const c = norm(sub(v.pos, q.pos)); p = add(mad(q.pos, c, -foe.p.len * 1.5), [0, foe.p.len * .42, 0]); F = norm(sub(v.pos, p)); } fov = 48; }      // 前にいる敵の時は、敵の向こう側から自分の方を見る
  else if (s === 'mate') { const q = vis(m), a = norm(sub(v.pos, q.pos)); p = add(q.pos, add(mul(a, m.p.len * .75), [0, 2.2, 0])); F = norm(sub(v.pos, p)); const d = len(sub(v.pos, p)); fov = clamp(2 * Math.atan(me.p.b * 3.2 / d) * 180 / PI, 16, 52); }
  else { V.hid = V.gnd && clear_(V.gnd, v.pos) < .25 ? (V.hid || 0) + dt : 0; V.stood = (V.stood || 0) + dt; if (!V.gnd || !V.cam || V.cam.s !== 'gnd' || Math.hypot(V.gnd[0] - v.pos[0], V.gnd[2] - v.pos[2]) > 2600 || V.hid > .3 && V.stood > 2.2) { V.gnd = spotLand(v.pos); V.cam = null; V.hid = V.stood = 0; } p = V.gnd; const gap = foe ? len(sub(foe.pos, me.pos)) : 9e9, o = gap < 420 ? add(mul(v.pos, .62), mul(vis(foe).pos, .38)) : v.pos; F = norm(sub(o, p)); const d = len(sub(o, p)); fov = clamp(2 * Math.atan((gap < 420 ? 34 + gap * .42 : 42) / d) * 180 / PI, 4, 46); }
  const y = groundAt(p[0], p[2]) + 2.5; if (p[1] < y) p = [p[0], y, p[2]]; const C = V.cam && V.cam.s === s ? V.cam : null, e = C && V.play ? 1 - Math.exp(-dt * 7) : 1; F = C ? swing(C.F, F, e) : F; fov = C ? C.fov + (fov - C.fov) * e : fov; if (!C) post.cut(); V.cam = { s, F, fov }; CX = W / 2; CY = H / 2; cam.pit = 0; view.look = view.shake = 0; view.f = F; view.u = UP; view.fov = fov; aimCamera(p, F, UP, wideFov(fov), true); return true;
}
/* 手で描いた丸と、名前 */
const wob = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
function loop_(x, y, r, col, seed) { for (const [lw, c] of [[5 / V.k * .5, 'rgba(4,14,32,.45)'], [2.6 / V.k * .5, col]]) { g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 26; i++) { const a = -2.1 + i / 24 * 2 * PI, q = r * (1 + .035 * wob(seed + (i % 24 >> 2)) + .02 * i / 26), X = x + Math.cos(a) * q * 1.06, Y = y + Math.sin(a) * q * .95; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); } }
function marks() {
  const w = fight, me = w.me, W2 = V.who || {}, used = [], tag = (s, x, y, z, o) => { g.font = `${o.w} ${z}px ${o.f}`; const b = g.measureText(s).width / 2 + 4; for (let i = 0; i < 3 && used.some(q => Math.abs(q[0] - x) < q[2] + b && Math.abs(q[1] - y) < z * 1.1); i++) y -= z * 1.15; used.push([x, y, b]); text(s, clamp(x, b, W - b), y, z, o); }, put = (o, name, col, seed) => { if (!alive_(o)) return; const p = spot(vis(o).pos); if (!p.on || p.x < -40 || p.x > W + 40 || p.y < -40 || p.y > H + 40) return; const r = clamp((o.p.surf ? o.p.len : wingOf(o)) * .62 * focal() / p.z, 17 / V.k * .55, H * .30); loop_(p.x, p.y, r, col, seed); tag($t(name), p.x, p.y - r - 11 / V.k * .8, 13 / V.k * .92, { f: '"Six Text",sans-serif', w: 700, c: col }); };
  if (V.seat !== 'me') put(me, 'leaf_me', '#ffffff', 3); if (V.seat !== 'foe' || W2.six === null) { } put(W2.six, 'leaf_six', '#ff6a5e', 11); if (W2.front !== W2.six) put(W2.front, 'leaf_front', '#ffffff', 23); if (alive_(w.chap.mate) && V.seat !== 'mate') { const m = w.chap.mate, p = spot(vis(m).pos); if (p.on && len(sub(m.pos, view.pos)) < 900 && p.x > 0 && p.x < W && p.y > 0 && p.y < H) tag($t(w.play.name || 'name_mate'), p.x, p.y - clamp(wingOf(m) * .5 * focal() / p.z, 12, 90) - 10 / V.k, 12 / V.k * .92, { f: '"Six Text",sans-serif', w: 600 }); }
}

/* ---------- 毎コマ、写真、録画 ---------- */
function frameOf(cw, ch) { const a = renderer.domElement, c = el('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d'), k = Math.max(cw / a.width, ch / a.height); x.drawImage(a, (cw - a.width * k) / 2, (ch - a.height * k) / 2, a.width * k, a.height * k); return [c, x, k]; }
function after(dt) {
  if (V.snap) { V.snap = 0; try { const [c] = frameOf(640, 360), s = c.toDataURL('image/jpeg', .78); LOGBOOK.stick(V.no, s); note('leaf_stuck'); } catch {} }
  if (V.rec) { const R = V.rec, a = renderer.domElement, x = R.x, k = Math.max(R.c.width / a.width, R.c.height / a.height); x.drawImage(a, (R.c.width - a.width * k) / 2, (R.c.height - a.height * k) / 2, a.width * k, a.height * k); x.font = '400 26px Voice, serif'; x.fillStyle = 'rgba(255,255,255,.86)'; x.shadowColor = '#000a'; x.shadowBlur = 6; x.fillText($t('say_title').replace(/[。.]$/, '') + '  CHECK SIX', 28, R.c.height - 28); x.shadowBlur = 0; if ((R.t += dt) > 8 || V.T >= V.end - .03) endRec(); }
  if (V.g) graph();
}
const note = k => { const p = V.box?.querySelector('p'); if (!p) return; p.textContent = $t(k); p.style.cssText = 'z-index:11;color:#fff;background:#0b1c3366;font-weight:700'; document.documentElement.classList.add('vnote'); later(1500, () => { p.textContent = ''; p.style.cssText = ''; }, true); };
function record() {
  if (V.rec) return endRec(); const b = V.root.querySelector('#rpm'), c = el('canvas'); c.width = 1280; c.height = 720; const mime = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)); if (!mime || !c.captureStream) return; const st = c.captureStream(30); if (ac && bus.all) try { const d = ac.createMediaStreamDestination(); bus.all.connect(d); st.addTrack(d.stream.getAudioTracks()[0]); V.tap = d; } catch {}
  const R = V.rec = { c, x: c.getContext('2d'), t: 0, L: [], m: new MediaRecorder(st, { mimeType: mime, videoBitsPerSecond: 7e6 }), ext: mime.includes('mp4') ? 'mp4' : 'webm' }; R.m.ondataavailable = e => e.data.size && R.L.push(e.data); R.m.onstop = () => give(new Blob(R.L, { type: mime.split(';')[0] }), R.ext); V.play = true; if (V.T > V.end - 2) seek(Math.max(0, V.end - 8)); R.m.start(); b.classList.add('on'); b.textContent = $t('leaf_stop');
}
function endRec() { const R = V.rec; if (!R) return; V.rec = null; if (V.tap) { try { bus.all.disconnect(V.tap); } catch {} V.tap = null; } R.m.stop(); const b = V.root?.querySelector('#rpm'); if (b) { b.classList.remove('on'); b.textContent = $t('leaf_video'); } }
async function give(blob, ext) { const f = new File([blob], `check-six-${V.no}.${ext}`, { type: blob.type }); try { if (navigator.canShare?.({ files: [f] }) && touch) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; } const a = el('a'), u = URL.createObjectURL(blob); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 9000); }

/* ---------- 鉛筆の図。下ほど近い ---------- */
function lines(q, D) { if (D?.graph) return D.graph(q); const n = q.ts.length, a = new Float32Array(n), b = new Float32Array(n); for (let i = 0; i < n; i++) { const R = around(q, i); a[i] = R.front ? R.front[1] : NaN; b[i] = R.six ? R.six[1] : NaN; } return { top: 900, unit: 'm', L: [{ v: a, k: 'leaf_front', c: '#2b2e35', w: 1.8 }, { v: b, k: 'leaf_six', c: '#b3261e', w: 2.3 }] }; }
function graph() {
  const c = V.g, d = Math.min(2.5, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w) return; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d) || !V.sheet) { c.width = Math.round(w * d); c.height = Math.round(h * d); V.sheet = null; } const x = c.getContext('2d'), Q = V.q, G = V.lines, L0 = 6, R0 = 38, X = t => L0 + t / V.end * (w - L0 - R0), Y = r => h - 22 - clamp(r, 0, G.top) / G.top * (h - 42);
  if (!V.sheet) { const s = V.sheet = el('canvas'); s.width = c.width; s.height = c.height; const p = s.getContext('2d'); p.scale(d, d); const fs = clamp(h * .11, 10.5, 13); p.strokeStyle = '#4b5148'; p.lineWidth = 1; p.globalAlpha = .5; for (let i = 0; i < 4; i++) { const r = G.top * i / 3; p.beginPath(); p.moveTo(L0, Y(r)); p.lineTo(w - R0 + 2, Y(r)); p.stroke(); } p.globalAlpha = 1; p.font = `${fs}px Form, serif`; p.fillStyle = '#50564d'; p.textAlign = 'center'; const st = V.end > 100 ? 20 : V.end > 45 ? 10 : 5; for (let t = st; t < V.end - 2; t += st) p.fillText($t('leaf_sec', t), X(t), h - 4); p.textAlign = 'right'; for (let i = (h - 42) / 3 < 11 ? 3 : 1; i < 4; i++) p.fillText(Math.round(G.top * i / 3) + (G.unit || ''), w - 2, Y(G.top * i / 3) + 4);
    for (const q of G.L) { for (let k = 0; k < 2; k++) { p.strokeStyle = q.c; p.globalAlpha = k ? .4 : .92; p.lineWidth = k ? q.w * .7 : q.w; p.lineJoin = 'round'; p.beginPath(); let on = false; for (let i = 0; i < q.v.length; i += 2) { const r = q.v[i]; if (!(r < G.top * 1.02)) { on = false; continue; } const a = X(Q.ts[i]), b = Y(r) + wob(i * 3 + k * 77) * .6; on ? p.lineTo(a, b) : p.moveTo(a, b); on = true; } p.stroke(); } p.globalAlpha = 1; }
    { let a = L0; p.textAlign = 'left'; p.font = `${clamp(h * .15, 12.5, 17)}px Form, serif`; for (const q of G.L.slice().reverse()) { const t = $t(q.k); p.strokeStyle = p.fillStyle = q.c; p.lineWidth = q.w + .4; p.beginPath(); p.moveTo(a, 8); p.lineTo(a + 13, 7); p.stroke(); p.fillText(t, a + 18, 12); a += 34 + p.measureText(t).width; } }
    p.strokeStyle = '#2b2e35'; p.lineWidth = 1.1; const me = Q.P.find(q => q.slot === 'me'); let was = 0; for (let i = 0; i < Q.ts.length; i++) { const f = me.D[i * W1 + 11] & 2; if (f && i - was > 1) { was = i; p.beginPath(); p.moveTo(X(Q.ts[i]), h - 21); p.lineTo(X(Q.ts[i]) + .8, h - 16); p.stroke(); } } p.strokeStyle = '#b3261e'; p.lineWidth = 1.6; for (const t of Q.rub) { const a = X(t); p.beginPath(); p.moveTo(a - 4, 18); p.lineTo(a + 4, 26); p.moveTo(a + 4, 18); p.lineTo(a - 4, 26); p.stroke(); } }
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.drawImage(V.sheet, 0, 0); x.setTransform(d, 0, 0, d, 0, 0); const i = find(Q.ts, V.T), a = X(V.T); x.strokeStyle = '#2b2e35'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(a, 17); x.lineTo(a, h - 15); x.stroke(); for (const q of G.L) { const r = q.v[i]; if (r < G.top * 1.02) { x.fillStyle = q.c; x.beginPath(); x.arc(a, Y(r), 3.8, 0, 7); x.fill(); } }
}

/* ---------- 開く、閉じる ---------- */
function place() { if (!V.on || !V.box) return; const r = PAGE.box(V.box), k = Math.max(r.width / W, r.height / H); V.k = k; const x = r.left + (r.width - W * k) / 2, y = r.top + (r.height - H * k) / 2; document.documentElement.style.setProperty('--vs', `translate(${x}px,${y}px) scale(${k})`); const cut = `inset(${Math.max(0, (r.top - y) / k)}px ${Math.max(0, (r.left - x) / k)}px)`; for (const id of ['gl', 'hud']) $(id).style.clipPath = cut; V.sheet = null; }
addEventListener('resize', () => setTimeout(place, 60));
/* root: 頁の要素。html() を書き込んだ後に呼ぶ */
async function open(no, root) {
  const my = V.my = (V.my || 0) + 1; V.root = root; V.box = root.querySelector('.rpv'); V.no = no; const q = await STORE.get(no); if (my !== V.my) return; if (!q) { V.box.querySelector('p').textContent = $t('leaf_nofilm'); return; }
  V.q = q; V.end = q.ts[q.ts.length - 1] - .05; V.from = 0; V.seat = 'me'; V.play = true; V.gnd = V.cam = null; const D = LEAVES.get(no); await SCENE.stage(q); if (my !== V.my) return; const w = D ? LEAVES.make(no, SCENE.lay, q.n) : CHAP.make({ site: SCENE.lay }); V.w = w; w.play = API; API.no = no; API.leaf = null; API.name = D?.mateName; w.chap.no = no; w.chap.hide = 1;
  for (const o of w.all) { o.soft = 0; o.guard = 0; o.job = 'tape'; o.sunk = false; o.alive = true; o.down = 0; o.popped = 0; o.crashed = false; o.hp = 100; if (o.route) { o.route.V = 0; o.V = 0; } if (!o.ward) o.rail = { k: 'tape' }; for (const G of o.guns) G.ammo = 9e5; o.ammo = 9e5; } if (w.me.ord) w.me.ord = null; w.hot = true;
  begin(w); airU.uOld.value = !D || D.old ? 1 : 0; D?.dress?.(w, w.chap); star_(w); const E = SCENE.S; E.on = true; E.no = no; E.film = E.cut = E.hold = E.ring = E.tag = null; E.dead = E.slow = E.ease = E.quiet = 0; document.body.classList.remove('inair'); document.documentElement.classList.add('verso'); $('pad').hidden = true; V.on = true; paused = false; place(); V.lines = lines(q, D); V.g = root.querySelector('.rpg'); V.sheet = null;
  const N = notes(q, DIARY.M[no].b, D); root.querySelector('.redp').innerHTML = N.map(([t, s, k, ...v]) => `<button type="button" data-t="${t}" data-s="${s}">${esc($t(k, Math.round(t), ...v))}</button>`).join(''); const S = seats(w); root.querySelector('.rpc').innerHTML = S.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${k === V.seat}">${esc($t(t))}</button>`).join('');
  const sit = k => { V.seat = S.some(s => s[0] === k) ? k : 'me'; V.cam = null; for (const b of root.querySelectorAll('.rpc button')) b.setAttribute('aria-pressed', b.dataset.k === V.seat); }; for (const b of root.querySelectorAll('.rpc button')) b.onclick = () => sit(b.dataset.k); for (const b of root.querySelectorAll('.redp button')) b.onclick = () => { sit(b.dataset.s); V.play = true; seek(Math.max(0, +b.dataset.t - .4)); };
  V.box.onclick = () => { V.play = !V.play; }; const at_ = e => { const r = PAGE.box(V.g), k = V.g.clientWidth / r.width; seek(((PAGE.x(e) - r.left) * k - 6) / (V.g.clientWidth - 44) * V.end); }; V.g.onpointerdown = e => { V.drag = true; try { V.g.setPointerCapture(e.pointerId); } catch {} at_(e); }; V.g.onpointermove = e => { if (V.drag) at_(e); }; V.g.onpointerup = V.g.onpointercancel = () => { V.drag = false; };
  root.querySelector('#rpr').onclick = again; root.querySelector('#rpp').onclick = () => { V.snap = 1; }; { const b = root.querySelector('#rpm'); if (LITE || typeof MediaRecorder === 'undefined') b.hidden = true;      /* ポータルの枠の中では、ファイルを渡せない */ b.onclick = record; } seek(N[0] ? Math.max(0, N[0][0] - 2.5) : 0); V.box.querySelector('p').textContent = ''; mixSound();
}
const star_ = w => SCENE.star?.(w);
const seats = w => [['me', 'leaf_c1'], ...(V.q.P.some(p => p.team && !p.ward && [.2, .4, .6, .8].some(k => cell(p, V.q.ts.length * k | 0).flag & 8)) ? [['foe', 'leaf_c2']] : []), ...(w.chap.mate ? [['mate', API.name && API.name !== 'name_mate' ? 'leaf_c5' : 'leaf_c3']] : []), ...(landOk() ? [['gnd', 'leaf_c4']] : [])];
/* ここからもう一度操縦する */
function again() { const q = V.q, S = q.snaps.filter(s => s.T <= V.T + .5), s = S[S.length - 1] || q.snaps[0]; if (!s) return; const n = find(q.ts, s.T) + 1, tape = { ...q, ts: Array.from(q.ts.slice(0, n)), P: q.P.map(p => ({ ...p, D: Array.from(p.D.slice(0, n * W1)) })), ev: q.ev.filter(e => e[0] <= s.T), snaps: q.snaps.filter(k => k.T <= s.T), rub: q.rub.slice() }; const no = V.no; shut(); LOGBOOK.resume(no, { no, n: q.n, hour: q.hour, wx: q.wx, slip: q.slip, s: s.s }, tape); }
function shut() { V.my = (V.my || 0) + 1; if (!V.on) return; endRec(); V.on = false; V.g = null; V.box = null; document.documentElement.classList.remove('verso', 'vnote'); for (const id of ['gl', 'hud']) $(id).style.clipPath = ''; SCENE.quit(); fight = null; }
const html = no => `<div class="rp"><div><div class="rpv"><p>${$t('leaf_wait')}</p></div><div class="rpc"></div><canvas class="rpg" aria-label="${esc($t('leaf_graph'))}"></canvas></div><div class="rpr"><div class="redp"></div><div class="rpx">${LOGBOOK.nums(no)}</div><div class="rpb"><button type="button" id="rpr">${$t('leaf_from')}</button><button type="button" id="rpp">${$t('leaf_pin')}</button><button type="button" id="rpm">${$t('leaf_video')}</button></div></div></div>`;
return { S: V, open, shut, html, sum, notes, common, around, at, cell, find, seek };
})();
