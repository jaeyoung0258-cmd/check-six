'use strict';
/* ==================================================================
   1권 할아버지 の、2장から後の長。枠は tale.js
   ================================================================== */
{
const L_ = LEAVES, { live, off, far, axes, set, once, act, go, tell } = L_, rnd = (a, b) => a + (b - a) * Math.random(), jot = (k, wait = 0, ...v) => LEAF.later(wait, () => { if (SCENE.S.on) SCENE.jot(k, ...v); }, true);

/* ==================================================================
   2장  1950年8月17日 통영。원문고개 へ向かう車の列を、ロケットと機銃で止める
     油槽車が燃えると、近くの車へ燃え移る。列は、前がつかえると詰まる。詰まるまで待つか、고개に着く前に撃つか
     最後の1台は、ふるさとの村へ逃げ込む。村の中へは引き金が効かない。北と南のどちらから出てくるかを見て待つ
   C.beat: road(列) → hide(最後の1台) → home
   ================================================================== */
const VIL = [-1965, -13702], ZONE = 108, END_S = 1545;      // 村の真ん中、撃てない広さ、고개の手前(道の始まりからの m)
const IN_ = [-2178, -13745, -2120, -13728, -2050, -13708, -1996, -13698], OUT = { n: [-1996, -13698, -1990, -13772, -2052, -13858, -2150, -13846, -2200, -13826, -2282, -13938, -2287, -13980, -2252, -14144, -2148, -14276, -2085, -14385], s: [-1996, -13698, -1990, -13625, -2050, -13566, -2146, -13554, -2150, -13091, -2167, -13053, -2245, -12954] };
/* 列。[種類, 前との間] 前から順に */
const ROW = [['truck', 0], ['truck', 44], ['tanker', 46], ['truck', 44], ['zpu', 50], ['truck', 46], ['tanker', 46], ['truck', 44]];
const trucks = w => w.wards.filter(o => o.alive && !off(o)), inVil = p => Math.hypot(p[0] - VIL[0], p[2] - VIL[1]) < ZONE;
/* 照準の先が村に掛かっているか */
function onHome(me) { const f = me.nose; for (let r = 60; r < 1700; r += 45) { const p = mad(me.pos, f, r); if (p[1] < Math.max(0, groundAt(p[0], p[2])) + 5) return inVil(p); } return false; }

L_.add(2, {
  me: 'p51', foe: 'yak9p', old: 1, rocket: 1, hour: 'noon', vox: ['rad_turn', 'rad_form'],
  lay: [{ at: [-940, -12340], alt: 450, head: -41, sky: 'heat' }, { at: [-690, -14420], alt: 420, head: -113, sky: 'heat' }, { at: [-3040, -12210], alt: 460, head: 27, sky: 'heat' }],
  make(lay) {
    const h = lay.head * PI / 180, f = [Math.sin(h), 0, -Math.cos(h)], w = newFight({ me: 'p51', foe: 'yak9p', us: 3, them: 1, skill: 'rookie', start: 'front', alt: lay.alt, arms: false, seed: Math.random() * 1e9 | 0, at: lay.at }), [me, m, L] = w.us, A = me;
    const w_ = L_.base(w, { mate: m, lead: L, passed: 0, chain: 0, best: 0, jam: 0, last: null, exit: '', S: { trucks: 0, chain: 0, rockets: 6, time: 0, last: '' } }), C = w.chap; w.them[0].alive = false; Object.assign(w.them[0], { sunk: true, popped: 1, crashed: true, down: .01, hp: 0, pos: [0, -9000, 0], job: 'park' });
    set(me, [lay.at[0], lay.alt, lay.at[1]], f, 118); const r = cross(f, UP); set(m, add(me.pos, add(mul(f, -26), mul(r, 34))), f, 118); m.job = 'wing'; m.skill = 'vet'; m.guard = null; set(L, add(me.pos, add(mul(f, 120), add(mul(r, -46), [0, 26, 0]))), f, 126); L.job = 'peel'; L.paint = 'stock'; for (const o of w.us) { o.soft = 1; if (o !== me) o.guard = 0; }
    rig(me); let s = 660; ROW.forEach(([type, gap], i) => { s -= gap; const o = plant(w, { type, road: 'gate', s, V: 7.5, aim: L_.ease(2.1, 1.35, .85), tough: type === 'tanker' ? 1 : L_.ease(1.35, 1.7, 2.1) }); o.row = i; o.room = 14.5 + 8 * Math.random(); }); { const o = plant(w, { type: 'truck', road: 'gate', s: 40, V: 0 }); o.row = 9; C.last = o; o.sunk = true; o.pos = [o.pos[0], -500, o.pos[2]]; }
    w.prey = [w.wards, w.us]; w.foe = w.wards[1]; for (const o of w.wards) o.job = 'road'; void A; return w_;
  },
  marks: w => trucks(w), pick: (w, o) => !!o.p.surf,
  step(w, C, me, dt) {
    const m = C.mate, T = trucks(w), row = T.filter(o => o !== C.last).sort((a, b) => b.route.s - a.route.s), h = me.pos[1] - Math.max(0, me.ground); C.S.time = C.T; C.S.rockets = ordLeft(me);
    if (C.t > .7 && once(w, 'go')) tell(w, 'radio', { id: 'turn' }); if (C.t > 3.6 && once(w, 'count')) tell(w, 'jot', { id: 'pen_2a' }); if (!C.lines.rocket && C.T > 2.2 && T.some(o => far(o, me) < 1500 && aimAt(me, o, 0).off < .5)) { once(w, 'rocket'); tell(w, 'rocket'); }
    /* 列の動き。前の車、燃えている車との間を空ける。橋の手前で前がゆっくりになり、後ろが詰まる */
    const wreck = w.wards.filter(o => !o.alive && !o.gone_ && o.route.road && w.t - (o.down || 0) < 8); row.forEach((o, i) => { const R = o.route, a = row[i - 1], b = wreck.filter(q => q.route.s > R.s - 4 && q.route.s - R.s < 60).sort((p, q) => p.route.s - q.route.s)[0], gap = Math.min(a ? a.route.s - R.s : 1e9, b ? b.route.s - R.s : 1e9); let V = i ? 11.5 : 8.6; if (R.s > 860 && R.s < 1000) V = 3.2; R.V = gap < o.room ? .01 : Math.min(V, 1 + (gap - o.room) * .55); if (gap < o.room) o.V = Math.min(o.V, .4); if (R.s > END_S && !off(o)) { o.sunk = true; o.alive = false; o.gone_ = 1; o.down = w.t; o.popped = 1; C.passed++; if (once(w, 'over' + C.passed)) tell(w, 'jot', { id: 'pen_2c' }); } });
    this.fire(w, C, dt); this.mate(w, C, me, m, row, dt);
    /* 屋根をかすめる */
    if (h < 26 && Math.hypot(me.pos[0] - HOME.at[0], me.pos[2] - HOME.at[1]) < 34 && !C.S.acts.includes('roof')) { act(w, 'roof'); tell(w, 'roof'); }
    if (C.beat === '') { go(w, 'road'); C.run = { n: 1, t: 0, st: 'in', lost: 0, side: 1 }; } if (!w.foe || !w.foe.alive || off(w.foe)) { const n = T.reduce((a, o) => !a || far(o, me) < far(a, me) ? o : a, null); if (n) w.foe = n; }
    this.run(w, C, me, row, T, dt);
    if (C.beat === 'hide') this.hide(w, C, me, dt);
    if (C.beat === 'home' && C.t > 3.2) { C.over = true; C.t = 0; tell(w, 'home'); }
  },
  /* 1度の突入が終わったら、少しの間だけ後ろを振り返って見せ、次の入り口へ置き直す。戻ってくるまでの長い旋回は飛ばす */
  run(w, C, me, row, T, dt) {
    const q = C.run; q.t += dt; if (C.beat === 'home') return;
    if (q.st === 'back') { C.hush = 1; if (q.t < 1.9 && !q.skip) return; C.hush = 0; if (C.beat === 'road' && (!row.length || C.T > 88 || q.n > 6)) this.tail(w, C); const o = C.beat === 'hide' ? C.last : row[row.length >> 1]; if (!o) return go(w, 'home'); this.gate(w, C, me, o, ++q.n); q.t = 0; q.st = 'in'; q.lost = 0; q.skip = 0; return; }
    if (C.beat === 'hide' && C.k < 3) return; const near = T.filter(o => C.beat !== 'hide' || o === C.last), a = near.some(o => { const s = aimAt(me, o, 0); return s.off < 1.15 || s.r < 170; }); q.lost = a && near.length ? 0 : q.lost + dt;
    if (q.lost > .8 || q.t > 24 || !near.length && q.t > 1) { q.st = 'back'; q.t = 0; q.side = Math.random() < .5 ? -1 : 1; const o = w.wards.filter(o => !o.sunk && !o.gone_).sort((a, b) => far(a, me) - far(b, me))[0]; q.P = o ? o.pos : me.pos; tell(w, 'look'); }
  },
  /* 入り口。道に沿った向きを、代わる代わる。山に触れずに降りられる向きだけを使う */
  gate(w, C, me, o, n) {
    const f0 = o.route.road.at(o.route.s).f, r = C.beat === 'hide' ? 880 : 1250, H = C.beat === 'hide' ? 250 : 300, ok = f => { for (let k = 0; k < 12; k++) { const p = mad(o.pos, f, -r * (1 - k / 12)); if (groundAt(p[0], p[2]) + 55 > o.pos[1] + lerp(H, 40, k / 12)) return false; } return true; }; let f = null; for (const a of (n % 2 ? [.14, -.2, .5, -.6, 1, -1.1, 1.6] : [PI - .16, PI + .22, PI - .6, PI + .7, 2.1, -2.1, 1.4])) { const g = spin(horiz(f0), UP, a + rnd(-.06, .06)); if (ok(g)) { f = g; break; } } f = f || horiz(f0);
    const P = add(mad(o.pos, f, -r), [0, H, 0]), g = norm(add(f, [0, -(H - 60) / r * .62, 0])), s = cross(f, UP), m = C.mate; P[1] = Math.max(P[1], groundAt(P[0], P[2]) + 120); set(me, P, g, 122); me.pos = P; w.foe = o; tell(w, 'bring', { o: me }); const z = w.wards.find(o => o.type === 'zpu'), dive = C.beat === 'road' && n === 2 && z?.alive && !off(z); if (dive) { const q = add(P, add(mul(f, 340), add(mul(s, 60), [0, -30, 0]))); set(m, q, norm(sub(z.pos, q)), 128); m.job = 'hit'; m.away = 0; m.on = m.tgt = w.foe = z; m.punch = 0; C.hunt = 1; for (const A of z.aa) { A.tgt = m; A.wait = .2; } tell(w, 'danger', { o: z }); } else if (m.job !== 'hit') { m.job = 'wing'; set(m, add(P, add(mul(f, -34), mul(s, 42))), g, 122); } tell(w, 'bring', { o: m }); tell(w, 'seat');
  },
  /* 列の最後。遅れて来た1台が、ふるさとの村へ曲がっていく */
tail(w, C) { go(w, 'hide'); const o = C.last, R = o.route, L = laneBy(IN_), q = L.at(106); o.sunk = false; R.road = L; R.lane = 'in'; R.s = 106; R.V = 13; o.V = 13; o.pos = [q.p[0], groundAt(q.p[0], q.p[2]), q.p[2]]; o.f = o.nose = q.f; C.k = 1; w.foe = o; tell(w, 'bring', { o }); tell(w, 'turnoff'); },
  /* 燃え移り。油槽車が燃えたら 27m、ふつうの車なら 18.5m までの車へ、少しずつ遅れて移る。詰まった列なら、端まで続くことがある */
  fire(w, C, dt) {
    for (const o of w.wards) if (!o.alive && !o.gone_ && !o.spread) { o.spread = 1; const by = o.lit || o; by.count = (by.count || 0) + 1; C.S.trucks++; C.best = Math.max(C.best, by.count); C.S.chain = C.best; if (o.hitBy?.by === w.me || o.lit) tell(w, 'burned', { o, n: by.count, tank: o.type === 'tanker' }); const R = o.type === 'tanker' ? 27 : 18.5; for (const q of trucks(w)) if (q !== o && len(sub(q.pos, o.pos)) < R) { q.catch = .35 + .03 * len(sub(q.pos, o.pos)); q.lit = by; } }
    for (const o of w.wards) if (o.catch > 0 && (o.catch -= dt) <= 0 && o.alive) { o.hp = 0; o.why = 'blast'; o.hitBy = { by: w.me, how: 'ord', t: w.t }; }
  },
  /* 덕수。列の砲へ1度降りていく。その砲に狙われるので、先に砲を黙らせれば받을 술。自分が撃たれ続けたら、덕수が砲を撃つ(낼 술) */
  mate(w, C, me, m, row, dt) {
    const z = w.wards.find(o => o.type === 'zpu'), up = z && z.alive && !off(z), n = Object.values(me.took).reduce((a, b) => a + b, 0); C.S.holes = Math.max(C.S.holes, n); if (m.away !== undefined) m.away += dt;
    if (C.hunt) { if (up && w.slip !== 'red') for (const A of z.aa) { A.tgt = m; A.look = .3; } const mine = !up && z && (z.hitBy?.by === me || z.lit); if (!up || m.away > 9.5) { C.hunt = 0; m.job = 'wing'; m.tgt = m.guide = null; m.punch = 1; if (mine) { C.S.owed++; tell(w, 'saved', { o: z, n: C.S.owed }); } else if (up && w.slip === 'red') { } else if (up) { C.S.alone = true; CHAP.kit.pierceMate(w, z, m); tell(w, 'alone', { o: z }); } } return; }
    if (up && me.hp < 66 && m.job === 'wing' && once(w, 'help')) { m.job = 'hit'; m.away = 0; m.on = m.tgt = z; m.punch = 9; C.help = 1; }
    if (C.help && (!up || m.away > 14)) { C.help = 0; m.job = 'wing'; m.tgt = m.guide = null; m.punch = 1; if (!up && z.hitBy?.by === m) { C.S.owe++; tell(w, 'bymate', { o: z }); } }
  },
  /* 같은 데서 세 번 지우면、덕수が列の砲を引き受ける */
  help(w, C) { const z = w.wards.find(o => o.type === 'zpu'), m = C.mate; if (!z?.alive || off(z)) return; C.lines.help = 1; C.hunt = 0; m.job = 'hit'; m.away = 0; m.on = m.tgt = z; m.punch = 9; C.help = 1; },
  /* 最後の1台。村の木の下に入り、しばらくして北か南へ出る */
  hide(w, C, me, dt) {
    const o = C.last, R = o.route, lost = !o.alive || off(o); if (lost) { if (C.k < 9) { if (!C.S.last) C.S.last = C.k < 3 ? 'early' : 'got'; C.k = 9; C.at = C.t; } if (C.t - C.at > 1.5) { tell(w, 'radio', { id: 'form', wait: .05 }); go(w, 'home'); C.run.st = 'home'; C.run.t = 0; const q = w.wards.filter(o => !o.sunk && !o.gone_).sort((a, b) => far(a, me) - far(b, me))[0]; C.run.P = q ? q.pos : me.pos; { const f = horiz(me.f), m = C.mate; C.run.side = 1; m.job = 'wing'; set(m, add(me.pos, add(mul(f, -11), add(mul(cross(f, UP), -19), [0, 1.5, 0]))), me.f, me.V); tell(w, 'bring', { o: m }); } } return; }
    if (C.k === 1) { R.V = 12; if (R.s > R.road.all - 8) { C.k = 2; C.at = C.t; C.stay = rnd(6.5, 9.5); R.V = 0; o.V = 0; tell(w, 'hidden'); } }
    if (C.k === 2 && C.t - C.at > C.stay) { C.k = 3; C.at = C.t; const a = horiz(sub(me.pos, o.pos)), n = a[2] < 0; C.exit = Math.random() < .72 ? n ? 's' : 'n' : n ? 'n' : 's'; R.lane = C.exit; R.road = laneBy(OUT[C.exit]); R.s = 0; R.V = 14; tell(w, 'comes', { exit: C.exit }); C.run.st = 'in'; C.run.t = 0; C.run.lost = -.6; }      // たいてい、自分のいない側から出る
    if (C.k === 3) { R.V = R.s < 60 ? 9 : 13; if (R.s > R.road.all - 30 || C.t - C.at > 50 || C.run.n > 11) { o.sunk = true; C.S.last = 'away'; tell(w, 'jot', { id: 'pen_2g' }); C.k = 9; C.at = C.t; } }
  },
  JOB: {
    /* 편대장。合図をして、左へ離れて上がっていく */
    peel(w, o, me, dt) { o.away = (o.away || 0) + dt; const f = horiz(o.f), r = cross(f, UP); if (o.away > 9 && L_.unseen(w, o.pos)) L_.park(o); return { L: toward(o, norm(add(f, add(mul(r, o.away > 2.2 ? -.5 : 0), [0, o.away > 2.2 ? .24 : .02, 0]))), 2.6), thr: 1, fire: false }; },
    hit(w, o) { return o.on && o.on.alive ? wingStrike(w, o, o.on) : CHAP.kit.JOB.wing(w, o, w.me, STEP); }
  },
  /* 村へは、引き金が効かない */
  keys(w, C, k) { if (C.run?.st === 'back' || C.beat === 'home') { k.x = 0; k.y = .34; k.fire = k.msl = false; k.quick = 10; return k; } C.mute = onHome(w.me); if (C.mute) { if (k.fire || k.msl) { k.fire = k.msl = false; if (w.t - (C.toldHome || -9) > 7) { C.toldHome = w.t; tell(w, 'jot', { id: 'pen_2e' }); } } } if (w.me.ord && C.lines.rocket && SCENE.S.aid === 'rocket' && w.ords.length) SCENE.help(''); return k; },
  event(e, w, C) {
    const S = SCENE; switch (e.what) {
      case 'jot': jot(e.id, 0, ...e.v || []); return true;
      case 'rocket': document.documentElement.classList.add('rkt', 'rnew'); if (!touch) S.help('rocket'); LEAF.later(7000, () => { document.documentElement.classList.remove('rnew'); if (S.S.aid === 'rocket') S.help(''); }, true); return true;
      case 'burned': STORE.mark('burn', e.n); S.boom(); S.buzz([20, 30, 40]); S.S.slow = Math.max(S.S.slow, e.n > 2 ? .6 : .28); if (e.n > 1) { clearTimeout(this.ct); this.ct = 0; C.tell_ = e.n; if (!C.wait_) { C.wait_ = 1; LEAF.later(1500, () => { C.wait_ = 0; if (S.S.on) S.jot('pen_2b', C.tell_); }, true); } } else if (once(w, 'first')) jot('pen_2h', 900); return true;
      case 'turnoff': jot('pen_2i', 200); jot('pen_2d', 2600); return true; case 'hidden': return true; case 'comes': jot(e.exit === 'n' ? 'pen_2f' : 'pen_2j', 500); return true;
      case 'seat': document.documentElement.classList.toggle('gaze', C.beat === 'home'); S.reseat(); return true; case 'look': document.documentElement.classList.add('gaze'); S.S.quiet = 0; S.help(''); GRIP.drop(); post.cut(); return true;
      case 'roof': HOME.blow(w.me); return true; case 'act': jot('pen_a3', 700); return true;
      case 'danger': S.seat('bad'); S.S.tag = e.o; return true; case 'alone': STORE.mark('alone'); S.seat('hurt'); S.S.tag = null; jot('pen_2k', 800); return true;
      case 'down': if (e.o.p.surf) return true; return false;
    } if (e.k === 'loose' && e.of === w.me) STORE.mark('rocket', Math.round(far(w.foe, w.me))); return false;
  },
  /* 뒷면 の図と、덕수 の赤い字 */
  graph(q) { const n = q.ts.length, a = new Float32Array(n), b = new Float32Array(n), me = q.P.find(p => p.slot === 'me'); for (let i = 0; i < n; i++) { const m = VERSO.cell(me, i); let r = 1e9; for (const p of q.P) if (p.ward) { const c = VERSO.cell(p, i); if ((c.flag & 9) === 9) { const d = sub(c.pos, m.pos), k = len(d); if (between(m.n, mul(d, 1 / k)) < 1.3) r = Math.min(r, k); } } a[i] = r < 1e8 ? r : NaN; b[i] = m.pos[1] - Math.max(0, groundAt(m.pos[0], m.pos[2])); } return { top: 1200, unit: 'm', L: [{ v: b, k: 'leaf_alt', c: '#6d7360', w: 1.5 }, { v: a, k: 'leaf_truck', c: '#2b2e35', w: 2.1 }] }; },
  red(q) { const L = [], ev = k => q.ev.filter(e => e[1] === k), al = ev('alone')[0], B = ev('burn').sort((a, b) => b[2] - a[2])[0], K = ev('rocket').filter(e => e[2] > 900)[0], me = q.P.find(p => p.slot === 'me'); let low = 1e9, at = 0; for (let i = 0; i < q.ts.length; i++) { const m = VERSO.cell(me, i), y = m.pos[1] - Math.max(0, groundAt(m.pos[0], m.pos[2])); if (y < low) { low = y; at = q.ts[i]; } } if (al) L.push([al[0], 'mate', 'red_11']); if (B && B[2] > 2) L.push([B[0], 'me', 'red_12', B[2]]); if (K) L.push([K[0], 'me', 'red_13', K[2]]); if (low < 32) L.push([at, 'gnd', 'red_14', Math.round(low)]); if (!L.length) L.push([q.ts[q.ts.length - 1] * .4, 'me', 'red_7']); return L.sort((a, b) => a[0] - b[0]); },
  mood: (w, C) => C.beat === 'home' || C.T < 6 ? 'calm' : C.hunt || C.k === 3 ? 'danger' : 'fight',
  busy: (w, C) => trucks(w).some(o => far(o, w.me) < 1800) || C.beat === 'home',
  undress() { HOME.hide(); },
  revive(w) { for (const o of w.wards) o.route.road = o.route.lane ? laneBy(o.route.lane === 'in' ? IN_ : OUT[o.route.lane]) : laneOf('gate'); },
  /* 고개 の向こうの戦いの、遠い黒い煙 */
  dress(w, C) { HOME.show(); for (const [x, z, k] of [[-2700, -10900, 2.6], [1150, -9800, 3.4], [-6900, -12100, 3.0]]) GROUND.S.blaze.push({ at: [x, Math.max(0, groundAt(x, z)) + 2, z], t: 160 + Math.abs(x) % 60, k, n: 0, next: 9, life: 1e9, seed: Math.abs(z) }); }, after(w, C, dt) { HOME.step(dt); },
  /* 振り返る。自機の前から、燃えている列の方を見る */
  cam(w, C, dt) {
    const q = C.run; if (!q || q.st !== 'back' && q.st !== 'home') return false; const me = w.me, v = vis(me), f = horiz(v.n), r = cross(f, UP), pos = add(v.pos, add(mul(v.n, 15 + q.t * 1.1), add(mul(r, 6.4 * q.side), [0, 2.9 + q.t * .4, 0]))), y = groundAt(pos[0], pos[2]) + 3; if (pos[1] < y) pos[1] = y; const a = norm(sub(add(v.pos, [0, 1.0, 0]), pos)), b = norm(sub(q.P, pos)), F = swing(a, b, Math.min(1, .27 / Math.max(.01, between(a, b)))); CX = W / 2; CY = H / 2; cam.pit = 0; view.f = F; view.u = UP; view.fov = wideFov(50); view.shake = Math.max(0, view.shake - dt * 2.2); aimCamera(pos, F, UP, view.fov, true); return true;
  },
  /* 振り返っている間は、画面を触れば先へ進む */
  tap(w, C) { if (C.run?.st === 'back') { C.run.skip = 1; return true; } },
  /* 照準。ロケットは落ちる所の輪(groundfx.js)、機銃はいつもの輪。村に掛かっている間は、輪が薄く切れる */
  hud(w, C) {
    const me = w.me, foe = w.foe, t = foe && foe.alive && !off(foe), n = ordLeft(me), B = $('msl'); $('mslN').textContent = n; B.classList.toggle('out', !n); if (C.run?.st === 'back' || C.beat === 'home') return true; { const s = n && t ? bearOn(w, me, foe) : null; B.classList.toggle('good', !!(s?.K && s.fit < 1 && s.r < 1500 && !C.mute)); } if (C.mute) { const p = spot(mad(vis(me).pos, vis(me).n, 700)); if (p.on) { g.setLineDash([5, 7]); arcAt(p.x, p.y, 24, 0, 6.3, 1.6, 'rgba(255,255,255,.55)'); g.setLineDash([]); } }
    else if (!t || !GROUND.hud(me, foe)) SCENE.sight(me, t ? foe : null); const m = C.mate; if (m.alive && !off(m)) { const p = spot(vis(m).pos), d = far(m, me); if (p.on && d > 60) text($t('name_mate'), p.x, p.y - clamp(wingOf(m) * .45 * focal() / p.z, 12, 80) - 12, 13, { f: '"Six Text",sans-serif', w: 700 }); }
    for (const o of trucks(w)) { const p = spot(vis(o).pos); if (!p.on || p.x < 0 || p.x > W || p.y < 0 || p.y > H) { if (o === foe) SCENE.edge(o, 'rgba(255,255,255,.75)'); continue; } const d = far(o, me); if (d < 300 || d > 3400) continue; g.globalAlpha = o === foe ? .95 : .55; const y = p.y - clamp(3.2 * focal() / p.z, 5, 30) - 6; g.fillStyle = 'rgba(4,14,32,.5)'; g.beginPath(); g.moveTo(p.x - 6, y - 8.500); g.lineTo(p.x + 6, y - 8.500); g.lineTo(p.x, y + 1.500); g.fill(); g.fillStyle = o.type === 'tanker' ? '#ffc61a' : '#fff'; g.beginPath(); g.moveTo(p.x - 4.500, y - 7.500); g.lineTo(p.x + 4.500, y - 7.500); g.lineTo(p.x, y); g.fill(); g.globalAlpha = 1; }
    if (SCENE.S.tag) SCENE.place(SCENE.S.tag); return true;
  }
});

/* ---------- ふるさとの村 ----------
   わらぶきの家、石垣、大きな木、干した洗濯物。洗濯物は、低く飛べば飛んでいく */
const HOME = (() => {
  const H = { at: [-1922, -13672], g: null, cloth: null, fly: null, t: 0 }, th = [.270, .205, .112], wall = [.235, .185, .125], stone = [.110, .108, .100], leaf = [.040, .072, .024], white = [.80, .79, .74], jit = (c, k) => c.map(v => v * k), R = i => Math.abs(Math.sin(i * 78.233) * 43758.5453 % 1);
  const HOUSES = [[-1922, -13672, .3, 8.4], [-1948, -13648, 1.7, 7], [-1902, -13700, -.2, 7.4], [-1940, -13716, 1.4, 7.8], [-1968, -13742, .1, 7.2], [-1914, -13742, 1.9, 6.6], [-1985, -13664, .5, 6.8], [-1893, -13654, 1.2, 6.4], [-1934, -13692, .8, 6.6], [-1957, -13674, 1.3, 6.2], [-1884, -13678, .2, 6.8], [-1888, -13716, 1.6, 6.2], [-1962, -13716, .7, 6.6], [-1944, -13740, 1.2, 6.2], [-1904, -13632, .4, 6.4], [-1928, -13628, 1.5, 6.6]], TREE = [-1996, -13692];
  /* わら屋根の家。背の丸い寄せ棟 */
  function house(K, L, k) { const w = 2.05, h = 2.15; K.block(-L / 2 + .7, L / 2 - .7, -.6, h, -w, w, jit(wall, .85 + .3 * R(k)), wall); for (const x of [-L * .22, L * .10, L * .30]) K.block(x - .42, x + .42, .1, 1.75, w, w + .04, [.055, .042, .030]); const P = [[-3.0, 1.72], [-2.7, 2.35], [-1.7, 3.10], [-.6, 3.48], [.6, 3.48], [1.7, 3.10], [2.7, 2.35], [3.0, 1.72]], X = [[-L / 2 - .55, .55], [-L / 2 + .25, .90], [-L / 2 + 1.5, 1], [L / 2 - 1.5, 1], [L / 2 - .25, .90], [L / 2 + .55, .55]], q = (i, j) => [X[i][0], 1.72 + (P[j][1] - 1.72) * X[i][1], P[j][0] * (.62 + .38 * X[i][1])]; for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < P.length - 1; j++) K.quad(q(i, j), q(i, j + 1), q(i + 1, j + 1), q(i + 1, j), jit(th, (.86 + .22 * R(k * 9 + i * 7 + j)) * (.80 + .20 * k % 1 + .1))); for (const i of [0, X.length - 1]) for (let j = 1; j < P.length - 1; j++) i ? K.tri(q(i, 0), q(i, j), q(i, j + 1), jit(th, .8)) : K.tri(q(i, 0), q(i, j + 1), q(i, j), jit(th, .8)); for (const x of [-L * .3, 0, L * .3]) K.rod([x, 1.74, -3.02], [x, 3.52, 0], .035, .035, 4, jit(th, .55), null), K.rod([x, 3.52, 0], [x, 1.74, 3.02], .035, .035, 4, jit(th, .55), null); return K; }
  function blobs(K, c, r, n, k, col) { const N = 9, M = 5; for (let b = 0; b < n; b++) { const a = b * 2.4 + k, d = b ? r * (.42 + .30 * R(b + k)) : 0, y0 = c[1] + (b ? (R(b * 3 + k) - .35) * r * .55 : r * .25), o = [c[0] + Math.cos(a) * d, y0, c[2] + Math.sin(a) * d], s = r * (.50 + .22 * R(b * 5 + k)), p = (i, j) => { const u = i / N * 2 * PI, v = (j / M - .42) * PI * .93, q = s * (1 + .13 * Math.sin(i * 2.7 + j * 3.1 + b)); return [o[0] + Math.cos(u) * Math.cos(v) * q, o[1] + Math.sin(v) * q * .80, o[2] + Math.sin(u) * Math.cos(v) * q]; }; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) K.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), jit(col, .62 + .13 * j + .30 * R(i * 13 + j * 7 + b * 31 + k))); } }
  /* 踏み固めた土の庭。田の水や、衛星画像の畑の模様を隠し、村の広がりを見せる。家ごとに小さな菜園 */
  function yard(M) {
    const cx = VIL[0] + 34, cz = VIL[1] + 8, N = 56, K = 20, P = [], C_ = [], I = [], soil = [.300, .238, .150], road = [.375, .310, .205], leaf_ = [.105, .150, .042], n2 = (x, z) => { const f = (a, b) => R(Math.floor(a) * 57 + Math.floor(b) * 131), i = x / 9, j = z / 9, u = i - Math.floor(i), v = j - Math.floor(j), s = t => t * t * (3 - 2 * t); return lerp(lerp(f(i, j), f(i + 1, j), s(u)), lerp(f(i, j + 1), f(i + 1, j + 1), s(u)), s(v)); };
    for (let k = 0; k <= K; k++) for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, edge = 70 + 13 * Math.sin(a * 3 + 1) + 8 * Math.sin(a * 5 + 2.2), r = edge * (k / K) ** .8, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, y = Math.max(0, groundAt(x, z)) + (k === K ? -.05 : .16); let c = soil.map(v => v * (.80 + .42 * n2(x, z))); const near = Math.min(...HOUSES.map(h => Math.hypot(h[0] - x, h[1] - z))); if (near > 11 && near < 19 && n2(x * .7 + 90, z * .7) > .52) c = leaf_.map(v => v * (.8 + .5 * n2(x * 3, z * 3))); for (const L of [IN_, OUT.n, OUT.s]) for (let q = 0; q < 6 && q < L.length - 2; q += 2) { const ax = L[q], az = L[q + 1], bx = L[q + 2], bz = L[q + 3], t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1); if (Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z) < 3.4) c = road; } if (k > K - 3) c = c.map((v, m) => lerp(v, [.205, .225, .095][m], (k - K + 3) / 3)); P.push(x, y, z); C_.push(...c); }
    for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) { const a = k * N + i, b = k * N + (i + 1) % N; I.push(a, b, b + N, a, b + N, a + N); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C_), 3)); g.setIndex(I); g.computeVertexNormals(); { const q = g.attributes.normal; for (let i = 0; i < q.count; i++) if (q.getY(i) < 0) q.setXYZ(i, -q.getX(i), -q.getY(i), -q.getZ(i)); } const m = new THREE.Mesh(g, M); m.receiveShadow = true; return m;
  }
  function build() {
    const G = new THREE.Group(), M = SURFKIT.paints()[0]; G.add(yard(M)); HOUSES.forEach(([x, z, a, L], i) => { const K = SURFKIT.carve(); house(K, L, i + 1); if (i % 2 === 0) { const K2 = K; K2.block(L / 2 + 2.2, L / 2 + 5.2, -.5, 1.7, 1.2, 3.8, jit(wall, .8), jit(th, .9)); } /* 石垣と、甕 */ for (let j = 0; j < 11; j++) { const u = -L / 2 - 2.4 + j * (L + 6) / 10.5; K.block(u, u + (L + 6) / 11.2, -.7, .72 + .16 * R(i * 17 + j), 6.6, 7.15, jit(stone, .8 + .4 * R(i * 3 + j)), stone, .05, .05, .05); } for (let j = 0; j < 7; j++) { const v = -3.4 + j * 1.45; K.block(-L / 2 - 2.8, -L / 2 - 2.2, -.7, .70 + .18 * R(i * 23 + j), v, v + 1.42, jit(stone, .8 + .4 * R(i * 5 + j)), stone, .05, .05, .05); } for (let j = 0; j < 4; j++) { const u = -L * .42 + j * .62; K.rod([u, -.1, -3.7], [u, .30, -3.7], .20, .28, 7, [.055, .036, .028], null); K.rod([u, .30, -3.7], [u, .62, -3.7], .28, .17, 7, [.055, .036, .028], [.035, .024, .02]); } const m = new THREE.Mesh(K.geo(), M); m.position.set(x, Math.max(0, groundAt(x, z)) + .1, z); m.rotation.y = -a; m.castShadow = false; G.add(m); });
    { const K = SURFKIT.carve(), y = Math.max(0, groundAt(...TREE)); K.rod([0, -1, 0], [.3, 4.2, .1], .85, .55, 9, [.070, .052, .036], null); for (const [a, l] of [[.4, 4.2], [2.5, 4.6], [4.4, 3.9]]) K.rod([.3, 3.8, .1], [.3 + Math.cos(a) * l, 7.4, .1 + Math.sin(a) * l], .42, .20, 7, [.070, .052, .036], null); blobs(K, [.3, 9.2, .1], 8.6, 9, 3, leaf); const m = new THREE.Mesh(K.geo(), M); m.position.set(TREE[0], y, TREE[1]); G.add(m); for (const [x, z, s, k] of [[-1880, -13684, .55, 1], [-1935, -13765, .62, 5], [-1960, -13628, .5, 8], [-1888, -13726, .5, 11]]) { const q = SURFKIT.carve(); q.rod([0, -1, 0], [0, 4.6 * s, 0], .32, .22, 7, [.07, .052, .036], null); blobs(q, [0, 7 * s, 0], 7.2 * s, 5, k, jit(leaf, 1.1)); const t = new THREE.Mesh(q.geo(), M); t.position.set(x, Math.max(0, groundAt(x, z)), z); G.add(t); } }
    /* 洗濯物。竿が2本、白い布が5枚。頂点を毎コマ動かす */
    const n = 5, U = 5, V = 4, P = new Float32Array(n * (U + 1) * (V + 1) * 3), C = new Float32Array(P.length), I = []; for (let c = 0; c < n; c++) { const o = c * (U + 1) * (V + 1); for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) C.set(jit(white, c === 3 ? .55 : .9 + .1 * R(c)), (o + j * (U + 1) + i) * 3); for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = o + j * (U + 1) + i; I.push(a, a + 1, a + U + 2, a, a + U + 2, a + U + 1, a, a + U + 2, a + 1, a, a + U + 1, a + U + 2); } }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(P, 3)); cg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length).map((_, i) => [SUN.x, SUN.y, SUN.z][i % 3]), 3)); cg.setAttribute('color', new THREE.BufferAttribute(C, 3)); cg.setIndex(I); const cloth = new THREE.Mesh(cg, airy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), { key: 'cloth' })); cloth.frustumCulled = false; H.y = Math.max(0, groundAt(...H.at)) + .1; H.base = [H.at[0] + 1.2, H.y, H.at[1] + 5.0]; { const K = SURFKIT.carve(); for (const s of [-6.2, 6.2]) { K.rod([s, -.4, 0], [s, 2.35, 0], .05, .04, 5, [.14, .10, .06], null); } K.rod([-6.2, 2.28, 0], [6.2, 2.28, 0], .014, .014, 4, [.2, .18, .14], null); const m = new THREE.Mesh(K.geo(), M); m.position.fromArray(H.base); m.rotation.y = -.3; G.add(m); } G.add(cloth); H.cloth = { m: cloth, P, n, U, V, S: Array.from({ length: n }, (_, c) => ({ x: -4.8 + c * 2.4, off: null })) }; { /* 村の中の道 */ const P = [], C_ = [], I = []; for (const L of [IN_, OUT.n.slice(0, 6), OUT.s.slice(0, 6), [-1996, -13698, -1944, -13700, -1906, -13684, -1868, -13690]]) for (let q = 0; q < L.length - 2; q += 2) { const a = [L[q], L[q + 1]], b = [L[q + 2], L[q + 3]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / d * 2.3, nz = (b[0] - a[0]) / d * 2.3, m = Math.max(1, Math.ceil(d / 12)); for (let i = 0; i <= m; i++) { const t = i / m, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t), y = Math.max(0, groundAt(x, z)) + .24, o = P.length / 3; P.push(x + nx, y, z + nz, x - nx, y, z - nz); const c = .92 + .16 * R(o); C_.push(.40 * c, .335 * c, .225 * c, .40 * c, .335 * c, .225 * c); if (i) I.push(o - 2, o + 1, o - 1, o - 2, o, o + 1); } } const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); e.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C_), 3)); e.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); e.setIndex(I); G.add(new THREE.Mesh(e, M)); }
    H.g = G; G.userData.land = 1; scene.add(G); wave(0);
  }
  /* 布を動かす。飛ばされた布は、機体の後ろへ舞い上がってから落ちる */
  function wave(dt) {
    H.t += dt; const Q = H.cloth, { P, n, U, V } = Q, c = Math.cos(.3), s = Math.sin(.3); for (let k = 0; k < n; k++) { const S = Q.S[k]; if (S.off) { const o = S.off; o.t += dt; if (o.t > 0 && o.p[1] > H.y + .15) { o.v = o.v.map((v, i) => v * Math.exp(-dt * (i === 1 ? 1.1 : .75))); o.v[1] -= 2.1 * dt; o.p = add(o.p, mul(o.v, dt)); o.p[1] = Math.max(H.y + .15, o.p[1]); } } const O = S.off && S.off.t > 0 ? S.off : null, q = (k * (U + 1) * (V + 1)) * 3; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const u = (i / U - .5) * 2.0, v = j / V * 1.55, a = Math.sin(H.t * 2.3 + u * 1.7 + k * 1.3) * .16 * (v / 1.55) ** 1.4 + .10 * v; let x, y, z; if (O) { const t = O.t, r = O.w * t + k; const lx = u * Math.cos(r) - (v - .8) * Math.sin(r) * .6, ly = u * Math.sin(r) * .7 + (v - .8) * Math.cos(r), lz = Math.sin(u * 2.6 + t * 7) * .34 + Math.cos(v * 3 + t * 6) * .25; x = O.p[0] + lx; y = O.p[1] + Math.max(-.1, ly * (O.p[1] > H.y + .5 ? 1 : .1)); z = O.p[2] + lz + lx * .3; } else { const X = S.x + u; x = H.base[0] + X * c - a * s; y = H.base[1] + 2.26 - v; z = H.base[2] + X * s + a * c; } P.set([x, y, z], q + (j * (U + 1) + i) * 3); } } Q.m.geometry.attributes.position.needsUpdate = true;
  }
  H.show = () => { if (!H.g) build(); H.g.visible = true; airU.uClear.value.set(VIL[0] + 34, VIL[1] + 8, 84); for (const S of H.cloth.S) S.off = null; wave(0); };
  H.step = dt => { if (H.g?.visible && len(sub(view.pos, H.base)) < 1900) wave(dt); };
  H.blow = me => { const f = horiz(me.f), c = Math.cos(.3), s = Math.sin(.3); H.cloth.S.forEach((S, k) => { S.off = { t: -.06 * k, p: [H.base[0] + S.x * c, H.base[1] + 1.6, H.base[2] + S.x * s], v: add(mul(f, rnd(20, 34)), [rnd(-6, 6), rnd(11, 19), rnd(-6, 6)]), w: rnd(2, 5) * (k % 2 ? 1 : -1) }; }); snd?.('cloth', {}); };
  H.hide = () => { if (H.g) H.g.visible = false; airU.uClear.value.z = 0; };
  return H;
})();
}
