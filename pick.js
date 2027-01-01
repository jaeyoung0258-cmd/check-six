'use strict';
/* ==================================================================
   고르는 화면の空(3D)。画面の文字と釦は pickui.js
     where(時代, 맵)  その場所の空に年を立て、その時代の2機を前に飛ばす。맵を替えれば雲をくぐって次の場所へ、時代を替えれば字がめくれる
     ride(型)         選んだ機体を手前に大きく、その後ろに型番を立てる。型番の前を機体が横切るのは、表紙と同じ見せ方
     hot(on)          준비を押した。後燃器を入れ、カメラが後ろへ回る
     dash(次)         年の字の間を抜けて、次の画面へ
     versus(ふたり)   ふたりとも決まった後の対面
     finale(q)        戦いの終わり。戦っていた空に点を立て、残った機体がその前を飛ぶ
     parade(q)        時代ごとの5機が、年の順に1機ずつ並ぶ(연속 출격 で最後の時代まで抜けた時。parade.js)
     prop(f)          機体の代わりに、物を1つ見せる(훈장)。空だけを用意し、物の置き方は f が決める
     coat(q)          塗装選び。自分の機体だけを大きく飛ばし、塗り替えるたびに一回転する
   使うのは멀티플레이(meet.js)と、혼자 고르는 화면(solo.js)、結果の画面(finale.js)、塗装の画面(paintui.js)、훈장 の画面(mint.js)。機体と字を収める場所は S.stage の四角。画面の形が変わっても、その四角に合わせて寄り引きする
   S.over: 戦いの途中や結果の画面の上に、この舞台を重ねている間(연속 출격 で時代が替わる時)。戦いの方は描かずに待たせる(game.js の beat)
   S.hero: 手前に大きく見せる方。자유 대전 では、自分の機体も相手の機体も手前に出せる
   本物の時刻と天気(맵)をそのまま舞台にするので、入る時に借りて(lend)、出る時に返す
   ================================================================== */
const PICK = (() => {
const S = { on: false, over: false, stage: 'mtStage', hero: 'me', keep: false, step: '', map: -1, era: -1, pair: ['', ''], ride: '', mate: '', duo: false, hot: 0, hotTo: 0, arms: true, vs: null }, FAR = 260;
const T = { map: 9, ride: 9, mate: 9, pair: 9, step: 9 };      // それぞれが替わってからの秒数
const TINT_ = { noon: '#e9eff0', late: '#eef0ec', dusk: '#f2dcbd', night: '#1b2740' }, tintOf = i => SKIES[i]?.id === 'storm' && SKIES[i].hour !== 'night' ? '#8b949b' : TINT_[SKIES[i]?.hour] || '#e9eff0';
const out = k => 1 - (1 - clamp(k, 0, 1)) ** 3, both = k => { k = clamp(k, 0, 1); return k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2; }, spring = k => { k = clamp(k, 0, 1); return 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; }, still = () => calm.matches;

/* ---------- 入る、出る、場所を替える ---------- */
let cut = null, own = null, turn = { a: 0, e: 0, rest: 0 }, hold = null;
function enter(stage = 'mtStage', keep = false) { S.stage = stage; S.keep = keep; if (S.on) return; S.on = true; S.hero = 'me'; S.step = ''; S.map = S.era = -1; S.pair = ['', '']; S.ride = S.mate = ''; S.vs = null; cut = null; S.hot = S.hotTo = 0; for (const k in T) T[k] = 9; }
/* 戦いが始まる時。字を片付けるだけで、맵の時刻と天気はそのまま残す。戻って来れば、また立つ */
function rest() { S.step = ''; S.gust = null; racket('', null); if (score) score.g.visible = false; S.vs = S.dash = null; cut = null; hush(); $('mist').style.opacity = 0; if (year) year.g.visible = false; for (const k in names) names[k].visible = false; S.era = -1; S.ride = S.mate = ''; S.pair = ['', '']; }
/* stay: 天気はそのまま残す(その空でそのまま戦う時) */
function leave(stay) { if (!S.on) return; rest(); S.on = S.over = false; $('mist').style.background = ''; if (!stay && WX.S.name !== 'clear') WX.set('clear'); view.shake = wet = 0; S.map = -1; }
/* 맵の時刻と天気にする。S.keep なら、借りずに自分の設定のまま(자유 대전)。いちばん重い仕事なので、雲の中(cut)で行う */
function world_(i) { const M = SKIES[i]; S.map = i; T.map = 0; lift.now = lift.to = 0; if (!S.keep) lend({ ...prefs, me: prefs.me, foe: prefs.foe, hour: M.hour }); else prefs.hour = M.hour; sameHour(); if (WX.S.name !== (typeof M.wx === 'string' ? M.wx : 'own') || typeof M.wx !== 'string') WX.set(M.wx); $('mist').style.background = tintOf(i); dye(M); if (M.id !== 'storm') wet = 0; post.cut(); dirty = true; }
/* 雲をくぐる。真っ白になった瞬間に f を呼ぶ */
function through(f) { if (still() || document.hidden) return f(); if (cut && !cut.done) { cut.f = f; return; } if (S.map >= 0) $('mist').style.background = tintOf(S.map); cut = { t: 0, f, done: false }; snd('wind', { v: .5, rate: 1.5 }) || shot(300, .4, .5, 'lowpass'); }
/* 白い所から始めて、晴れていく */
function dawn() { if (still()) return; cut = { t: 0, done: true }; const m = $('mist'); m.style.background = tintOf(S.map); m.style.opacity = 1; }
function where(era, map, duo) {
  const first = S.step !== 'where', m = map !== S.map; S.duo = !!duo; S.arms = duo ? ERAS[era].arms : TABLE.HALLS[era].load; if (first) { S.step = 'where'; T.step = 0; S.ride = S.mate = ''; S.hot = S.hotTo = 0; S.vs = null; turn = { a: 0, e: 0, rest: 0 }; }
  const go = () => { if (S.map !== map) world_(map); setYear(S.duo ? ERAS[era].year : TABLE.HALLS[era].y, first || m); pair_(era); }; if (m && S.map >= 0) { S.next = map; through(() => { if (S.next === map) go(); }); } else go();
}
/* その時代を代表する2機。離れてから、次の2機が入ってくる */
function pair_(era) { const E = ERAS[era], [a, b] = S.duo ? [E.me, E.foe] : TABLE.HALLS[era].L, L = [a === 'f16c' ? 'f15k' : a, b]; if (S.step === 'where' && L.join() === S.pair.join()) return; const was = S.pair[0]; S.pair = L; bring('me', L[0], was ? 'pair' : ''); bring('foe', L[1], was ? 'pair' : ''); }
/* 機体を替える。いまの機体が抜けるのを待ってから、読み終えた形を並べる。もう並んでいる機体に戻した時は、読んでいる途中の別の機体が後から割り込まないように、wanted(game.js)も戻す。gone: 抜け始めてからの秒数(9 は、抜けていない) */
const gone = { me: 9, foe: 9 }, want = { me: '', foe: '' }, clockOf = side => S.step === 'where' ? 'pair' : side === S.hero ? 'ride' : 'mate';
async function bring(side, id, leaving) {
  want[side] = id; const ok = () => S.on && want[side] === id; if (craft[side]?.id === id) { wanted[side] = id; gone[side] = 9; T[clockOf(side)] = still() ? 9 : 0; if (S.step === 'ride' && side === S.hero && still()) pass(id); return; }
  if (leaving && !still()) { if (gone[side] >= 9) gone[side] = 0; } else gone[side] = 9; const kit = needKit(id).then(() => 1, () => 0); if (leaving && !still()) await nap(300); const got = await kit; if (!ok()) return;
  if (got) try { await board(side, id); } catch { } if (!ok()) return; if (craft[side]?.id !== id) return UI.notice(NO_KIT); gone[side] = 9; T[clockOf(side)] = still() ? 9 : 0; if (S.step === 'ride' && side === S.hero && still()) pass(id); dirty = true; ready();
}
function ride(id, mate, duo, arms, hero = 'me') {
  S.arms = arms; S.duo = !!duo; const first = S.step !== 'ride', turned = !first && hero !== S.hero; if (first) { S.step = 'ride'; T.step = 0; S.hot = S.hotTo = 0; S.vs = null; S.pair = ['', '']; S.hero = hero; turn = { a: 0, e: 0, rest: 0 }; if (year) year.g.visible = false; }
  const far = hero === 'me' ? 'foe' : 'me'; mate = mate || ''; if (turned) return flip(id, mate, hero, far);
  if (S.ride !== id) { S.last = S.ride; S.ride = id; T.name = 0; hot(false); bring(hero, id, first ? '' : 'me'); } if (S.mate !== mate) { const was = S.mate; S.mate = mate; if (mate) bring(far, mate, was ? 'foe' : ''); else gone[far] = 0; }
}
/* 手前と奥を入れ替える。どちらも抜けて行き、入れ替わって入ってくる */
let flips = 0; function flip(id, mate, hero, far) {
  const n = ++flips, go = () => { if (n !== flips || S.step !== 'ride') return; S.hero = hero; turn = { a: 0, e: 0, rest: 0 }; bring(hero, id, ''); if (mate) bring(far, mate, ''); }; S.last = S.ride; S.ride = id; S.mate = mate; T.name = 0; hot(false); want[hero] = id; want[far] = mate; if (still()) return go(); gone.me = gone.foe = 0; setTimeout(go, 290);
}
function hot(on) { if (S.hotTo === (on ? 1 : 0)) return; S.hotTo = on ? 1 : 0; if (on && !still()) { view.shake = .5; if (AIRCRAFT[S.ride]?.engine === 'ab') snd('boom3', { v: .5, rate: .52, cut: 460 }); } }

/* ---------- 音。機体ごとの実際の録音を使う ---------- */
let own_ = null;
/* hit: 通り過ぎる所まで、あと何秒か。録音のいちばん大きい所を、そこに合わせる  from, to: 来る側と、抜けていく側(左なら -1) */
let flew = null; function pass(id, hit = .55, from = -.6, to = .3, v = .42) { if (flew) { try { flew.g.gain.setTargetAtTime(0, ac.currentTime, .08); flew.s.stop(ac.currentTime + .4); } catch {} flew = null; } if (!ac || !prefs.loud) return; const f = sndEng(id), c = sndClip(f, 'pass'); sndPull(sndFiles(id), true); if (!c) return; const s = ac.createBufferSource(), p = bus.panned ? bus.panned(bus.sfx) : bus.sfx, g = gain(v, p), t = ac.currentTime, rate = sndKin(id)[1], off = (c.at || 1.1) - hit * rate; if (p.pan) { p.pan.setValueAtTime(from, t); p.pan.setValueAtTime(from, t + Math.max(0, hit - .2)); p.pan.linearRampToValueAtTime(to, t + Math.max(.05, hit) + .2); } s.buffer = c.buf; s.playbackRate.value = rate; s.connect(g); s.start(t + Math.max(0, -off / rate), c.a + Math.max(0, off)); flew = { s, g }; }
/* すぐ横を抜けた瞬間の、腹に響く音 */
function thump(id, wall) { const E = AIRCRAFT[id].engine; if (wall) { snd('boom1', { v: .55, rate: .72 }); snd('boom2', { v: .40, rate: .84, wait: .10 }); } if (E === 'ab') snd('boom3', { v: .62, rate: .55, cut: 620 }); else if (E === 'jet') snd('boom3', { v: .52, rate: .62, cut: 560 }); try { if (E !== 'prop') navigator.vibrate?.(18); } catch {} }
/* 現れながら撃つ砲、まくフレア、後燃器に火が入る音。q: いまの姿(ARRIVE.at)。現れ終わったか、途中で切り上げた時は null */
let guns_ = null, cold = true;
function racket(id, q, dt) {
  const w = q?.c.guns, on = w && q.t_ >= w[0] && q.t_ < w[1]; if (guns_ && (!on || guns_.id !== id)) { for (const [f, r] of guns_.L) { const c = on ? null : sndClip(f, 'tail'), v = r.g.gain.value; sndStop(r, .014); if (c && q && prefs.loud) { const s = ac.createBufferSource(), g = gain(v, bus.sfx); s.buffer = c.buf; s.connect(g); s.start(0, c.a); } } guns_ = null; }
  if (!q) { cold = true; return; } const lit = q.thr > .92; if (lit && cold && q.t > .1 && Math.abs(q.t - q.hit) > .16 && AIRCRAFT[id].engine === 'ab') snd('boom3', { v: .5, rate: .5, cut: 520 }); cold = !lit;
  if (!ac || !prefs.loud) return; const near = clamp(70 / len(sub(q.X, q.C)), .35, 1) * .5; if (on && !guns_) { const L = [...new Set(AIRCRAFT[id].guns.map(gunFile))].map(f => [f, sndClip(f, 'loop')]).filter(x => x[1]).map(([f, c]) => [f, sndRing(c, bus.sfx, near, 1, 0)]); guns_ = { id, L }; } if (guns_) for (const [, r] of guns_.L) set(r.g.gain, near / Math.sqrt(guns_.L.length), .03);
  for (const t of q.c.flare || []) if (t > 0 && q.t_ >= t && q.t_ - dt < t) snd('flare', { v: .55, rate: .92 + .18 * Math.random() });
}
/* 手前の機体のエンジン。待っている間は低く、준비を押すと後燃器まで上がる。現れる時は、すぐ横を抜けた後から聞こえ始める */
function hum() {
  if (!ac || !bus.sfx || !prefs.loud) return; const id = S.vs ? '' : S.step === 'ride' ? S.ride : S.step === 'end' && S.fin.lead.length ? craft[S.fin.lead[0]]?.id || '' : S.step === 'coat' || S.step === 'parade' && S.par.met ? craft.me?.id || '' : '', r = own_; if (r && r.id !== id) { hush(); } if (!id || own_) { if (own_) { const ride_ = S.step === 'ride', h = Math.max(S.hot, ride_ ? .8 * (S.lit || 0) : 0), k = own_.id === id ? out((T.ride - (ride_ ? ARRIVE.hitOf(id) - .1 : .3)) / .8) : 0; for (const [q, n] of own_.L) set(n.g.gain, k * (q === 'lo' ? .075 * (1 - .4 * h) : q === 'hi' ? .06 + .10 * h : .28 * h) * volLow(), .12); } return; }
  const F = sndLoops(id), K = Object.keys(F); if (!K.length || !K.every(k => sndClip(F[k], k))) return; own_ = { id, L: K.map(k => [k, sndRing(sndClip(F[k], k), bus.sfx, 0, sndKin(id)[1])]) };
}
const volLow = () => TALK.now ? .6 : 1; function hush() { if (!own_) return; for (const [, n] of own_.L) { try { sndStop(n, .25); } catch {} } own_ = null; }

/* ---------- 字の肌 ---------- */
/* 日差しには任せず、맵ごとに決めた色(maps.js の ink)で塗る。表は上から下への濃淡。縁は細く面取りして、向きで明るさを変える(日暮れは、暗い字の縁だけが金色に光る)。ときどき、光が斜めに横切る */
const v3 = () => ({ value: new THREE.Vector3() }), ink = { uTop: v3(), uLow: v3(), uLit: v3(), uDim: v3(), uWay: v3(), uAt: v3(), uAx: v3(), uGl: { value: -9 }, uHot: { value: new THREE.Vector4(0, 0, 0, 0) } };
const inkSkin = edge => airy(new THREE.MeshBasicMaterial(), { key: 'ink' + edge, uniforms: ink, head: 'uniform vec3 uTop,uLow,uLit,uDim,uWay,uAt,uAx; uniform float uGl; uniform vec4 uHot; varying float vHi; varying vec3 vNw;', edit: s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHi; varying vec3 vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHi=position.y; vNw=mat3(modelMatrix)*normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>\n{ float g=(dot(vWp-uAt,uAx)+vHi*.30-uGl)*5.5; g=exp(-g*g); ${edge ? 'float k=.5+.5*dot(normalize(vNw),uWay); gl_FragColor.rgb=mix(uDim,uLit,k*k)+uLit*g*.5;' : 'gl_FragColor.rgb=mix(uLow,uTop,smoothstep(-.55,.40,vHi))*(1.+.22*g)+uLit*g*.16;'} if(uHot.w>0.){ vec3 d=vWp-uHot.xyz; gl_FragColor.rgb+=vec3(1.,.42,.13)*uHot.w/(1.+dot(d,d)*.0045); } }`); } });
let inks = null; const inkOf_ = () => inks || (inks = [inkSkin(0), inkSkin(1)]), solid = (q, deep) => { const g = new THREE.ExtrudeGeometry(q.S, { depth: deep, curveSegments: 6, bevelEnabled: true, bevelSegments: 1, bevelSize: .011, bevelThickness: .014, bevelOffset: -.004 }); g.deleteAttribute('uv'); return g; };
function dye(M) { const e = 1 / EXPO[M.hour]; ['uTop', 'uLow', 'uLit', 'uDim'].forEach((k, i) => ink[k].value.fromArray(mul(M.ink[i], e))); }
/* at: 字の真ん中  X: 字の並ぶ向き  half: 並びの半分の幅  t: 光が横切り始めてからの秒数 */
function gleam(at, X, half, t, K = SKIES[S.map].key) { ink.uAt.value.fromArray(at); ink.uAx.value.fromArray(mul(X, 1 / half)); ink.uWay.value.fromArray(norm(add(mul(view.r, K[0]), add(mul(view.up, K[1]), mul(view.fwd, -.25))))); ink.uGl.value = still() ? -9 : -1.7 + 3.6 * ((t % 7.5) / 1.25); }

/* ---------- 空に立てる年。1字ずつ板のようにめくれて、次の年になる ---------- */
let year = null; const digits = {}, digit = c => digits[c] || (digits[c] = (() => { const q = wordShapes(c, LATIN), g = solid(q, .10); g.translate(-q.w / 2, -.5, -.05); return { g, w: q.w }; })());
const lay = s => { const L = [...s].map(c => digit(c).w + .02), w = L.reduce((a, b) => a + b, 0); let x = -w / 2; return { w, x: L.map(v => { const p = x + v / 2; x += v; return p; }) }; };
/* y: 立てる年。時代の並びは、맞대결(halls.js の HALLS)と 함께 출격、연속 출격(run.js の ERAS)で違うので、番号では受け取らない */
function setYear(y, fresh) {
  const s = String(y); if (!year) { const g = new THREE.Group(), L = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(digit('0').g, inkOf_()); m.frustumCulled = false; g.add(m); return m; }); scene.add(g); year = { g, L, a: s, b: s, t: 9, up: 1 }; } year.g.visible = true; if (S.era === y && !fresh) return;
  const flip = !fresh && S.era >= 0 && year.b !== s; year.up = +s >= +year.b ? 1 : -1; year.a = flip ? year.b : s; year.b = s; year.t = flip && !still() ? 0 : 9; S.era = y; if (flip) { for (let i = 0; i < 4; i++) if (year.a[i] !== year.b[i]) setTimeout(() => S.on && (shot(190 + i * 26, .05, .5, 'lowpass'), shot(1900, .03, .10)), 120 + i * 70); stinger('title', .35); }
}
function drawYear(dt, at, size, X, Y, Z) {      // at: 字の並びの真ん中  size: 字の高さ
  if (!year) return; year.t += dt; const A = lay(year.a), B = lay(year.b); year.L.forEach((m, i) => {
    const same = year.a[i] === year.b[i], k = both((year.t - i * .07) / .46), c = k < .5 ? year.a[i] : year.b[i]; m.geometry = digit(c).g; m.position.set(lerp(A.x[i], B.x[i], k), 0, 0); m.rotation.x = same ? 0 : (k < .5 ? k : k - 1) * PI * year.up; const s = 1 + (same ? 0 : .10 * Math.sin(PI * k)); m.scale.setScalar(s); });
  year.w = lerp(A.w, B.w, both(year.t / .5)); year.g.scale.setScalar(size); year.g.position.fromArray(at); orient(year.g, X, Y, Z); gleam(at, X, year.w * size / 2, T.map + (S.dash ? 3 : 0));
}

/* ---------- 機体の後ろに立てる型番 ---------- */
const SHORT = { p51: 'F-51', f86: 'F-86', yak9p: 'YAK-9', il10: 'IL-10', mig15: 'MIG-15', mig17: 'MIG-17', mig19s: 'MIG-19', mig21: 'MIG-21', mig23: 'MIG-23', su7: 'SU-7', su25: 'SU-25', a37: 'A-37', f16c: 'KF-16', f35a: 'F-35' }, names = {};
const nameOf = id => SHORT[id] || AIRCRAFT[id].name.toUpperCase();
const nameMesh = id => wordMesh(nameOf(id));
function wordMesh(s) {
  if (names[s]) return names[s]; if ([...s].some(c => !LATIN[c])) return null; const g = solid(wordShapes(s, LATIN, .03), .06); g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -.5, 0);
  const m = new THREE.Mesh(g, inkOf_()); m.frustumCulled = false; m.w = b.max.x - b.min.x; m.visible = false; scene.add(m); return names[s] = m;
}

/* この画面の外(出撃の始めの空、時代の幕の絵)でも、同じ字を立てる。i: 空(SKIES)の番号  at: 字の真ん中  size: 字の高さ  t: 光が横切り始めてからの秒数。戻り値の w は、高さを1とした幅 */
function stand(s, i, at, X, Y, size, t = 0) { const m = wordMesh(s), M = SKIES[i]; if (!m) return null; if (at) { dye(M); m.visible = true; m.scale.setScalar(size); m.position.fromArray(at); orient(m, X, Y, cross(X, Y)); gleam(at, X, m.w * size / 2, t, M.key); } return m; }

/* ---------- 飛ぶ道。大きな輪を描いて進み、雲に掛かりそうなら上か下へよける ---------- */
const lift = { now: 0, to: 0, t: 0 };
function road(M, R, v, t) { const [x, y, z, look] = M.eye, h = look * PI / 180, w = v / R, a = h + w * t; return { p: [x + R * (Math.cos(h) - Math.cos(a)), y, z + R * (Math.sin(h) - Math.sin(a))], a, h }; }
function steer(M, R, v, t, dt) {
  if ((lift.t -= dt) < 0) {
    lift.t = .4; const cost = q => { let c = Math.abs(q) * .0006; for (let s = 0; s <= 9; s += 1) { const { p, a } = road(M, R, v, t + s), y = p[1] + q, r = [Math.cos(a), 0, Math.sin(a)]; for (const [i, j] of [[0, 0], [40, 0], [-40, 0], [0, 40], [0, -30]]) c += clouds.inside([p[0] + r[0] * i, y + j, p[2] + r[2] * i]) * (s < 4 ? 1 : .6); if (y - Math.max(0, groundAt(p[0], p[2])) < 260) c += 9; if (WX.S.now.cover > .5 && y > WX.S.now.base - 120 && y < WX.S.now.top + 420) c += .6; } return c; };
    let best = lift.to, top = cost(lift.to) - .15; for (const q of [0, 120, -120, 260, -260, 420, -420, 620, 860]) { const c = cost(q); if (c < top) { top = c; best = q; } } if (T.map < .3) lift.now = best; lift.to = best;
  } lift.now += (lift.to - lift.now) * (1 - Math.exp(-dt * .9));
}
/* 機体に当てる光。空の日差しに、横からの光を混ぜる。夜や嵐でも形が見えるようにする、撮影の照明 */
/* 夜の灯りは暗い機体に合わせて強くしてある。銀や明るい灰色の機体では白く飛ぶので、その分だけ弱める */
const GLARE = { p51: .34, f86: .58, f5a: .60, mig15: .55, mig17: .58, mig19s: .60, su7: .66, f16c: .60, kf21: .78, fa50: .80, mig29: .85, a5: .75 };
function shine(P, K, id, V = view) { light(P); const [x, y, z, mix, k0, r, g_, b] = K, g0 = GLARE[id] || 1, k = k0 * (hourNow === 'night' ? g0 : 1 - (1 - g0) * .45), E = air.sunAt(P[1]), d = norm(add(mul([SUN.x, SUN.y, SUN.z], mix), add(mul(V.r, x), add(mul(V.up, y), mul(V.fwd, -z))))); sunLight.color.setRGB(E[0] * k * r, E[1] * k * g_, E[2] * k * b); sunLight.target.position.fromArray(P); sunLight.position.set(P[0] + d[0] * 40, P[1] + d[1] * 40, P[2] + d[2] * 40); }
function put(side, P, n, u, t, thr, fly) { const c = craft[side], v = seen[side]; setSeat(c, false); v.pos = P; v.n = n; v.u = flat(u, n); v.r = cross(v.n, v.u); v.k = 1; c.root.visible = true; c.root.scale.setScalar(1); c.root.position.fromArray(P); orient(c.root, v.n, v.u, v.r); if (fly) c.surfaces(clamp(fly.G / 9, -1, 1) * .8 + .1, clamp(fly.w / 3.2, -1, 1) * .8, 0, .1); else c.surfaces(.12 + .08 * Math.sin(t * .8), .16 * Math.cos(t * .55), 0, .1); if (c.disc) c.disc.uT.value = t * 23; { const L = loadBy(S.arms, c.id); stores(side, L ? 9 : -1, L || undefined); } v.thr = thr; }
/* すぐ横を流れる筋。止まって見える背景の前で、速さを見せる */
const DUST = Array.from({ length: 30 }, (_, i) => [Math.sin(i * 12.9898) * .5 + .5, Math.sin(i * 78.233) * .5 + .5, Math.sin(i * 37.719) * .5 + .5]);
function rush_(P, n, t, k) {
  if (still()) return; const night = SKIES[S.map].hour === 'night', c = night ? [.10, .13, .20] : SKIES[S.map].hour === 'dusk' ? [.55, .42, .30] : [.9, .95, 1], B = 90, V = 210, r = norm(cross(n, UP)), u = cross(r, n);
  for (let i = 0; i < DUST.length; i++) { const [a, b, d] = DUST[i], z = ((d * B * 2 - t * V * (.8 + .4 * a)) % (B * 2) + B * 2) % (B * 2) - B, x = (a - .5) * B, y = (b - .5) * B * .8; if (Math.hypot(x, y) < 7) continue; const p = add(P, add(mul(n, z), add(mul(r, x), mul(u, y)))), e = sub(p, view.pos), q = dot(e, view.fwd); if (q < 4) continue; fx.streak(mad(p, n, 3.6 + 3 * k), p, .022, 2, c, (.16 + .22 * k) * smooth((q - 4) / 9) * (1 - Math.abs(z) / B)); }
}
/* 年の字の足もとに流れる霞。字が海からそびえて見える */
function feet(at, size, X, Y, t, C, k, wide = year.w) { if (!C[3]) return; const w = wide * size, n = 9; for (let i = 0; i < n; i++) { const [a, b, c] = DUST[i + 11], x = (((i + .5 + c * .6) / n + t * .006 * (.7 + .6 * a)) % 1 - .5) * w * 1.5, z = (i % 2 ? 1 : -1) * size * (.10 + .16 * b); fx.puff(add(mad(at, X, x), add(mul(Y, -size * (.52 - .10 * a)), mul(view.fwd, z))), size * (.46 + .24 * b), i % 4, a * 6 + t * .02 * (b - .5), C.slice(0, 3), C[3] * k * smooth((w * .75 - Math.abs(x)) / (w * .22)), 0, 0); } }
const begin_ = () => { fx.begin(); fx.px.value = pxSize(); fx.eye = view.pos; fx.fwd = view.fwd; WX.draw(); }, mist_ = (side, k) => { const id = craft[side].id; if (AIRCRAFT[id].engine !== 'prop' && k > .02) burn.mist({ p: AIRCRAFT[id], type: id }, seen[side], k); };
let framed = null;                            // 舞台の四角の代わり(photo)
const box = () => { if (framed) return framed; const r = PAGE.box($(S.stage)); return r.width > 60 && r.height > 40 ? r : { left: 0, top: 44, width: W, height: H - 120, bottom: H - 76 }; };
const sizeOf = id => AIRCRAFT[id].len * .55 + AIRCRAFT[id].b * .45;
const hideRest = L => { for (const s in craft) if (craft[s] && !L.includes(s)) craft[s].root.visible = false; };

/* ---------- 시대와 맵 ---------- */
function whereScene(dt, t) {
  for (const k in names) names[k].visible = false;
  const M = SKIES[S.map], r = box(), low = PAGE.box($('mtTell')), e = still() ? 1 : out(T.map / 1.15), fov = 50 + 26 * (1 - e) + (S.dash ? 34 * S.dash.k : 0), { p, h } = road(M, 1500, 55, T.map), look = h + Math.sin(T.map * .06) * .10, q = (M.eye[4] + .6 * Math.sin(t * .23)) * PI / 180; steer(M, 1500, 55, T.map, dt);
  p[1] = Math.max(p[1] + lift.now, groundAt(p[0], p[2]) + 220); const f = [Math.sin(look) * Math.cos(q), Math.sin(q), -Math.cos(look) * Math.cos(q)]; if (low.height) r.height = Math.min(r.height, low.top + low.height * .30 - r.top); CX = r.left + r.width / 2; CY = r.top + r.height * .5; view.f = f; view.u = UP; view.fov = fov; cam.pit = 0; const F = H / 2 / Math.tan(fov * PI / 360), F0 = H / 2 / Math.tan(25 * PI / 180); aimCamera(p, f, spin(UP, f, .03 * Math.sin(t * .31)), fov, true);
  const D = FAR * (still() ? 1 : 1 + 3.2 * (1 - e)) * (S.dash ? 1 - .93 * S.dash.k : 1), size = Math.min(r.height * .82, r.width * .84 / (year?.w || 2.5)) * FAR / F0, X = norm(spin(view.r, view.up, .17)), at = add(mad(p, view.fwd, D), mul(X, Math.sin(t * .19) * 3)); drawYear(dt, at, size, X, view.up, cross(X, view.up));
  const span = Math.min(r.height * .72, r.width * .27), Q = (x, y, d) => add(mad(p, view.fwd, d), add(mul(view.r, x * r.width * d / F0), mul(view.up, y * r.height * d / F0))), dir = (x, y, z) => norm(add(add(mul(view.r, x), mul(view.up, y)), mul(view.fwd, z))), shown = [];
  for (const [side, x, y, q_, nx, ny, nz, roll, w] of [['me', .13, -.24, 1, .74, .15, -.60, .98, 0], ['foe', -.31, -.10, .46, .82, .05, -.50, .74, 2]]) { const d = F0 / (span * q_);
    if (!craft[side] || craft[side].id !== want[side] && gone[side] > 1) { if (craft[side]) craft[side].root.visible = false; continue; } gone[side] += dt; const g = gone[side] < 9 ? clamp(gone[side] / .32, 0, 1) : 0, k = spring((T.pair - w * .06) / .95), s = sizeOf(craft[side].id), n = dir(nx, ny, nz); if (g >= 1) { craft[side].root.visible = false; continue; }
    const P0 = Q(x + .015 * Math.sin(t * .5 + w), y + .02 * Math.sin(t * .63 + w), d * s), P = add(P0, mul(n, -(1 - k) * 70 * (1 + w) + g * g * 130 + (S.dash ? S.dash.k * 90 : 0))); put(side, P, n, spin(flat(UP, n), n, roll + .10 * Math.sin(t * .7 + w) + (1 - Math.min(1, k)) * 2.6 + g * 1.8), t + w, side === 'me' ? 1 : .96); shown.push(side); }
  hideRest(shown); world.update(camera, dt); shine(shown[0] ? seen[shown[0]].pos : p, M.key, craft[shown[0]]?.id); post.hole.w = 0; begin_(); for (const s of shown) { jets({ type: craft[s].id }, seen[s], seen[s].thr); mist_(s, .55 + .3 * Math.sin(t * 1.3)); } if (shown[0]) rush_(seen[shown[0]].pos, seen[shown[0]].n, t, .3 + (cut ? 1 : 0)); feet(at, size, X, view.up, t, M.fog, S.dash ? 1 - S.dash.k : 1); moveBits(dt, fx); fx.end();
}

/* ---------- 기종 ---------- */
/* 決めの構え。nose: カメラの向きから測った機首の角度(180 でこちら向き、正は画面の右へ)  el: カメラの高さ  bank: 傾き。ゆっくり次の構えへ移っていく。腹の下の武装が見える構えを、2つに1つ入れる */
const POSES = [{ nose: 158, el: 13, bank: .74, fov: 46, up: 3 }, { nose: 150, el: -15, bank: -.52, fov: 50, up: 3 }, { nose: 116, el: 9, bank: .92, fov: 42, up: 3 }, { nose: 142, el: -9, bank: -.95, fov: 46, up: 3 }], HOT = { nose: 34, el: -7, bank: .30, fov: 54, up: 3 }, KEEP_ = 5.4, MOVE = 1.7;
const blend = (a, b, k) => { const o = {}; for (const q in a) o[q] = lerp(a[q], b[q], k); return o; };
/* 1つ目は、その機体が現れて落ち着いた所の構え(arrive.js の rest)。後ろ姿から始まる機体は、そこから長めに回り込む */
function poseAt(t, id) { const q0 = ARRIVE.restOf(id), rest = { nose: q0[0], el: q0[1], bank: q0[2], fov: q0[3], up: q0[4] ?? 3 }, back = q0[0] < 90, L = [rest, ...POSES.slice(back ? 0 : 1)], n = L.length, u = Math.max(0, t) / KEEP_, i = Math.floor(u), mv = back && i % n === 0 ? 2.6 : MOVE, k = both(((u - i) * KEEP_ - (KEEP_ - mv)) / mv), q = blend(L[i % n], L[(i + 1) % n], k); t = Math.max(0, t); q.nose += 5 * Math.sin(t * .37); q.bank += .05 * Math.sin(t * .83); return q; }
const unturn = dt => { if (hold) return; turn.rest = Math.max(0, turn.rest - dt); if (!turn.rest) { const k = Math.exp(-dt * 1.4); turn.a *= k; turn.e *= k; } };
/* 現れる場面の通り道。初めの1コマで、雲と地面に当たらない高さを選ぶ。いちばん低い所が地面に近い時は、上り下りを縮める(drop)。海のすぐ上を飛ぶカット(alt)は、向こうに陸の見える開けた海を近くから探して、そこで撮る(low) */
function scout(id, D, p, L, to) {
  const Q = ARRIVE.take(id, D), pts = []; S.drop = 1; S.low = [];
  Q.E.forEach((s, i) => { const way = []; for (let n = 96; n <= s.n; n += 12) { const o = s.L[n], y = to(o.Y), c = to(o.C), x = p[0] + y[0] + c[0], z = p[2] + y[2] + c[2]; if (s.c.alt !== undefined) way.push([x, z]); else pts.push([x, y[1], z, Math.max(0, groundAt(x, z)), c[1]]); } if (way.length) S.low[i] = shore(way, to(s.L[s.n].f)); });
  const low = Math.min(0, ...pts.map(q => q[1])), cost = q => { let c = Math.abs(q) * .0005; for (const o of pts) { const y = p[1] + q + o[1] * S.drop + o[4]; c += clouds.inside([o[0], y, o[2]]) * 1.6; if (WX.S.now.cover > .5 && y > WX.S.now.base - 120 && y < WX.S.now.top + 300) c += .8; if (y - o[3] < 160) c += 2; } return c; };
  if (low < -40) S.drop = clamp((p[1] + lift.now - Math.max(...pts.map(q => q[3])) - 170) / -low, .1, 1); let best = lift.now, top = cost(best) - .1; for (const q of [0, 120, -120, 260, -260, 420, -420, 620, 860]) { const c = cost(q); if (c < top) { top = c; best = q; } } lift.now = lift.to = best; lift.t = 2;
}
/* 通り道(way)をそのままずらして、両側まで海の所を探す。見つからない時は、いちばん平らな所の上を飛ぶ */
function shore(way, f) {
  const r = norm([f[2], 0, -f[0]]), run = [way[0], way[way.length >> 1], way[way.length - 1]]; let best = null, top = 1e9;
  for (const R of [0, 500, 1000, 1700, 2600, 3800, 5400]) { for (let j = 0; j < (R ? 12 : 1); j++) { const x = R * Math.cos(j * PI / 6), z = R * Math.sin(j * PI / 6); let hi = 0, land = 0; for (const [a, b] of run) for (const k of [0, -130, 130, -260, 260]) hi = Math.max(hi, groundAt(a + x + r[0] * k, b + z + r[2] * k)); for (const d of [500, 900, 1500, 2300]) for (const k of [-.4, 0, .4]) land += groundAt(run[0][0] + x + (f[0] + r[0] * k) * d, run[0][1] + z + (f[2] + r[2] * k) * d) > 25 ? 1 : 0; const c = hi * .6 + (hi > 1 ? 9 : 0) - Math.min(land, 5) + R * .0004; if (c < top) { top = c; best = { x, z, y: Math.max(0, hi), wet: hi < 1 }; } } if (top < -3) break; }
  return best;
}
/* 型番を起こす時(現れ始めて何秒目か)。望遠で寄っている間は字が壁のように写るので、画面に収まる大きさになるまで寝かせておく */
function standAt(id, D, s, r, F, f, to) {
  const m = nameMesh(id); let at = -9; if (m) for (let t = 0; t < ARRIVE.hitOf(id) - .06; t += 1 / 30) { const o = ARRIVE.at(id, t, D), w = Math.max(s * 1.05, o.wall), z = dot(sub(mul(f, w), to(o.C)), to(o.f)), cap = Math.min(r.height * .66, r.width * .92 / m.w) * (D + w) / F * o.big; if (z > 0 && cap * H / 2 / Math.tan(o.fov * PI / 360) / z > r.height * 1.5) at = t; } return at;
}
function rideScene(dt, t) {
  const M = SKIES[S.map], r = box(), A_ = S.hero, B_ = A_ === 'me' ? 'foe' : 'me', id = craft[A_]?.id === want[A_] ? craft[A_].id : S.ride, me = craft[A_] && craft[A_].id === want[A_] || gone[A_] < 1; T.name = (T.name ?? 9) + dt; S.hot += (S.hotTo - S.hot) * (1 - Math.exp(-dt * 3.2)); if (still()) S.hot = S.hotTo;
  unturn(dt); const sec = ARRIVE.sec(id); if (T.ride < sec && (S.hotTo || hold)) T.ride = sec;      // 現れている途中で출격を押すか、指で回し始めたら、そこで切り上げる
  const g = gone[A_] < 9 ? clamp((gone[A_] += dt) / .30, 0, 1) : 0, o = blend(poseAt(still() ? 0 : T.ride - sec, id), HOT, both(S.hot)), e = still() ? 1 : out(T.step / 1.2); steer(M, 5200, 80, T.map, dt); const { p, a } = road(M, 5200, 80, T.map), p0 = [...p], L = [Math.sin(a), 0, -Math.cos(a)], R = cross(L, UP), to = v => add(add(mul(R, v[0]), mul(UP, v[1])), mul(L, -v[2]));
  const el = clamp(o.el + turn.e, -52, 74) * DEG, na = (o.nose + turn.a) * DEG, cl = o.up * DEG, fov = o.fov + 3 * S.hot, F = H / 2 / Math.tan(fov * PI / 360), f = norm(add(mul(L, Math.cos(el)), [0, -Math.sin(el), 0])), s = sizeOf(id), fit_ = Math.min(r.height * 1.40, r.width * .70), D = s * F / fit_, n = add(mul(add(mul(L, Math.cos(na)), mul(R, Math.sin(na))), Math.cos(cl)), [0, Math.sin(cl), 0]);
  const q = me && craft[A_] && g === 0 && !still() ? ARRIVE.at(id, T.ride, D) : null; if (q && (S.scouted !== id || T.ride <= dt * 1.5)) { S.scouted = id; S.rung = false; S.stand = standAt(id, D, s, r, F, f, to); scout(id, D, p0, L, to); post.cut(); } else if (q && q.cut !== S.cutNo) post.cut(); S.cutNo = q ? q.cut : -1; if (!q) S.scouted = '';
  p[1] = Math.max(p[1] + lift.now, groundAt(p[0], p[2]) + 260); const Y = q ? q.Y : still() ? [0, 0, 0] : ARRIVE.after(id, T.ride, D), P = add(add(p, [0, Math.sin(t * .6) * .22, 0]), to([Y[0], Y[1] * (q || T.ride < sec + 4 ? S.drop ?? 1 : 1), Y[2]])), low = q && S.low?.[q.cut], sea = low?.wet ? 0 : undefined; if (low) { P[0] += low.x; P[1] = low.y + q.c.alt; P[2] += low.z; }
  /* E: 落ち着いた後のカメラ。字と奥の機体は、現れている間もこのカメラの前に置いたまま、回り込むカメラから見る */
  CX = r.left + r.width * .52; CY = r.top + r.height * .60; view.fov = fov; cam.pit = 0; const ex = norm(cross(f, UP)), E = { pos: mad(P, f, -D), r: ex, up: cross(ex, f), fwd: f }; if (q) { view.f = to(q.f); view.u = spin(flat(UP, view.f), view.f, q.tilt * DEG); view.fov = q.fov; view.shake = q.shake; aimCamera(add(P, to(q.C)), view.f, view.u, q.fov, true); } else { view.f = f; view.u = UP; view.shake = Math.max(view.shake - dt * 1.4, S.hot * .16); aimCamera(E.pos, f, UP, fov + 16 * (1 - e) * (sec ? 0 : 1), true); }
  /* 通り過ぎる音は、最初の1コマが出てから鳴らす。読み込みで画面が一瞬止まっても、絵とずれない */
  if (q && !S.rung && T.ride > dt * 1.5) { const pan = t => { const o = ARRIVE.at(id, clamp(t, 0, sec - .01), D), e = sub(o.X, o.C); return clamp(dot(e, norm(cross(o.f, UP))) / len(e), -1, 1) * .7; }; S.rung = true; pass(id, q.hit - T.ride, pan(q.hit - .25), pan(q.hit + .12), AIRCRAFT[id].engine === 'prop' ? 1 : .6); }
  const shown = [], A = q ? add(P, to(q.X)) : P, hit = q ? q.hit : 0, since = T.ride - hit; if (q && since >= 0 && since < dt) thump(id, q.cone > .3);
  /* 景色の流れ(post.js)。カメラの進む先から、放射状に */
  if (q && !few) { const W_ = norm(to(q.W)), k = dot(W_, view.fwd), z = spot(mad(view.pos, W_, k < 0 ? -4000 : 4000)), near = Math.exp(-((since / .22) ** 2)); S.gust = { blur: .8, rush: z.on ? [clamp(z.x / W, -.3, 1.3), clamp(1 - z.y / H, -.3, 1.3), (.014 + .055 * near) * Math.abs(k)] : null }; } else S.gust = null;
  /* 型番。機体の後ろに立ち、上の3分の2は隠れないように置く。替わる時は横へ滑って入れ替わり、機体が現れる時は板のように起き上がる。離しても E から見た大きさは同じ。機体が横を抜けた風で、少し揺れる */
  for (const k in names) names[k].visible = false; if (year) year.g.visible = false; const sway = q && since > 0 && AIRCRAFT[id].engine !== 'prop' ? .085 * Math.exp(-since * 2.8) * Math.sin(since * 10) : 0, wall = q ? Math.max(s * 1.05, q.wall) : s * 1.05, lie = q ? (1 - spring((T.ride - S.stand) / .42)) * PI / 2 : 0, word = (id, k, dir) => { const m = id && nameMesh(id); if (!m || Math.abs(k) >= 1 || q && T.ride <= S.stand) return; const d = D + wall, px = d / F, cap = Math.min(r.height * .66, r.width * .92 / m.w) * px * (q ? q.big : 1), x = (r.left + r.width / 2 - CX + dir * k * (r.width + 120)) * px, y = (CY - (r.top + r.height * .035)) * px - cap / 2 * (q ? 2 / q.big - 1 : 1), y_ = sway || lie ? spin(E.up, E.r, sway + lie) : E.up; m.visible = true; m.scale.setScalar(cap); m.position.fromArray(add(mad(E.pos, E.fwd, d), add(mul(E.r, x), mul(E.up, y)))); orient(m, E.r, y_, cross(E.r, y_)); if (!dir || dir < 0) gleam([m.position.x, m.position.y, m.position.z], E.r, m.w * cap / 2, q ? Math.max(0, since + .2) : T.name); };
  if (still() || q) word(S.ride, 0, 1); else { if (S.last && T.name < .26) word(S.last, both(T.name / .26), 1); word(S.ride, 1 - out((T.name - (sec ? .50 : .10)) / .42), -1); }      // 機体がすぐに来る時は、現れる場面で字が起きるまで出さない。読み込みに手間取る時だけ、先に字が入る
  const thr = Math.max(lerp(.84, 1, S.hot), q ? q.thr : still() ? 0 : ARRIVE.idle(id, T.ride - sec)); if (me && craft[A_] && g < 1) { if (q) put(A_, A, to(q.n), to(q.u), t, thr, q); else put(A_, add(P, mul(n, g * g * 90)), n, spin(flat(UP, n), n, o.bank + g * 2.4), t, thr); shown.push(A_); }
  racket(id, q, dt); { const J = LOOK[id].jets[0], ab = S.lit = J && LOOK[id].flame && shown.length ? smooth((thr - .90) / .08) : 0, h = ink.uHot.value; if (ab > .01) { const q = local(seen[A_], [J[0] - 2.6, J[1], 0]); h.set(q[0], q[1], q[2], ab * (M.hour === 'night' ? 1.1 : .9) * (.9 + .2 * Math.random()) / EXPO[M.hour]); } else h.w = 0; }
  /* 相手の機体。奥を小さく飛び、選び直せば入れ替わる。함께 출격なら、すぐ後ろの僚機。手前の機体が現れている間は画面を譲り、落ち着く頃に後から入って来る(late) */
  const late = sec && !still() ? out((T.ride - sec + .7) / 1.3) : 1; if (S.mate && craft[B_] && late > 0 && (craft[B_].id === want[B_] || gone[B_] < 1)) { const g2 = gone[B_] < 9 ? clamp((gone[B_] += dt) / .30, 0, 1) : 0, k2 = still() ? 1 : spring(T.mate / 1.1), d = D * (S.duo ? 1.9 : 2.6) * sizeOf(craft[B_].id) / s, at = add(mad(E.pos, E.fwd, d), add(mul(E.r, (r.left + r.width * (S.duo ? .12 : .90) - CX) * d / F), mul(E.up, (CY - r.top - r.height * (S.duo ? .86 : .16)) * d / F))), na2 = S.duo ? na : -na * .92, n2 = norm(add(add(mul(L, Math.cos(na2)), mul(R, Math.sin(na2))), [0, .03, 0])); if (g2 < 1) { put(B_, add(at, mul(n2, -(1 - k2 * late) * 80 + g2 * g2 * 90)), n2, spin(flat(UP, n2), n2, (S.duo ? o.bank : -o.bank) * .8 + (1 - Math.min(1, k2)) * 2 + .06 * Math.sin(t * .9)), t + 3, .9); shown.push(B_); } }
  hideRest(shown); world.update(camera, dt); shine(A, M.key, id, E); post.hole.w = 0; begin_(); for (const q of shown) jets({ type: craft[q].id }, seen[q], seen[q].thr); if (shown[0] === A_) mist_(A_, Math.max(q ? clamp((q.G - 2.4) / 4.6, 0, 1) : 0, S.hot * .35)); if (q) ARRIVE.paint(id, q, P, to, seen[A_], sea); rush_(A, seen[A_]?.n || n, t, .25 + .9 * S.hot + (q ? .8 : 0)); moveBits(dt, fx); fx.end();
}

/* ---------- 対面 ---------- */
/* ふたりとも준비を押した。左下から自分、右上から相手が入り、向かい合う */
function versus(me, foe) { S.vs = { t: 0, me, foe }; want.me = me; want.foe = foe; gone.me = gone.foe = 9; if (!still()) { view.shake = .8; snd('boom1', { v: .5, rate: .7 }); pass(me); } dirty = true; }
function versusScene(dt, t) {
  const V = S.vs, M = SKIES[S.map]; V.t += dt; const { p, a } = road(M, 5200, 80, T.map); steer(M, 5200, 80, T.map, dt); p[1] = Math.max(p[1] + lift.now, groundAt(p[0], p[2]) + 260); const L = [Math.sin(a), 0, -Math.cos(a)], fov = 40 - 5 * out(V.t / 3), F = H / 2 / Math.tan(fov * PI / 360), f = norm(add(L, [0, .06, 0])); CX = W / 2; CY = H / 2; view.f = f; view.u = UP; view.fov = fov; cam.pit = 0; view.shake = Math.max(0, view.shake - dt * 1.6); aimCamera(p, f, spin(UP, f, -.05), fov, true); for (const k in names) names[k].visible = false; if (year) year.g.visible = false; const shown = [];
  for (const [side, x, y, dir, roll] of [['me', -.215, -.09, 1, .62], ['foe', .225, .10, -1, -.62]]) {
    if (!craft[side] || craft[side].id !== want[side]) continue; const s = sizeOf(craft[side].id), k = still() ? 1 : out((V.t - (side === 'me' ? 0 : .16)) / .55), d = s * F / Math.min(H * .80, W * .40), n = norm(add(add(mul(view.r, dir * .80), mul(view.up, .10 * dir)), mul(view.fwd, -.58))), slide = (1 - k) * 1.1 - .035 * Math.min(3, V.t), P = add(mad(p, view.fwd, d), add(mul(view.r, (x - dir * slide) * W * d / F), mul(view.up, y * H * d / F + Math.sin(t * .9 + x * 9) * .12))); put(side, P, n, spin(flat(UP, n), n, roll + (1 - k) * 1.6 + .04 * Math.sin(t * .8 + x)), t + x, 1); shown.push(side); }
  hideRest(shown); world.update(camera, dt); shine(mad(p, view.fwd, 30), M.key); post.hole.w = 0; begin_(); for (const q of shown) { jets({ type: craft[q].id }, seen[q], 1); mist_(q, .8 * (1 - V.t / 1.6)); } rush_(mad(p, view.fwd, 40), view.r, t, .8); moveBits(dt, fx); fx.end();
}

/* ---------- 結果 ---------- */
/* 戦いの終わり(finale.js)。点を大きく立て、残った機体がその前を飛ぶ。落とされた機体は、字の向こうで煙を引いて海へ落ちていく
   q = { word 立てる字('2:0' や '12,796')  lead 前を飛ぶ機体の slot。手前から。誰も残っていなければ空  foe 前を飛ぶのが相手か  fall 落ちていく機体の数
         gold 新記録か  sky SKIES の番号  left { slot: 残っているミサイル }  done 見せ終わった所から始めるか(리뷰などから戻って来た時) } */
const GOLD = { noon: [[1.9, 1.0, .28], [.95, .30, .03], [2.8, 2.2, 1.1], [.42, .15, .02]], late: [[1.9, 1.0, .28], [.95, .30, .03], [2.8, 2.2, 1.1], [.42, .15, .02]], dusk: [[1.1, .34, .03], [.60, .15, .01], [3.6, 2.6, 1.0], [.36, .10, .01]], night: [[1.7, .90, .24], [.80, .26, .03], [2.6, 2.0, .9], [.30, .11, .02]] };
/* 画面の四角の中での置き場所 [横, 縦, 大きさの比]。先頭の縦は字の下の端から決める(endScene)。2機目からは、奥に付いてくる僚機 */
const LEAD = [[.15, 0, 1], [-.37, -.13, .36], [.42, .16, .25], [-.44, .20, .20]], FELL = [[-.45, 0], [.40, .9], [-.22, 1.8], [.56, 2.6]];
let score = null;
function finale(q) {
  S.fin = q; S.step = 'end'; S.vs = S.dash = null; S.hot = S.hotTo = 0; S.map = q.sky; turn = { a: 0, e: 0, rest: 0 }; lift.now = lift.to = 0; const late = q.done || still(); T.map = T.step = T.ride = late ? 40 : 0; if (year) year.g.visible = false; for (const k in names) names[k].visible = false;
  $('mist').style.background = tintOf(q.sky); dye(q.gold ? { ...SKIES[q.sky], ink: GOLD[SKIES[q.sky].hour] } : SKIES[q.sky]); post.cut(); dirty = true;
  if (!score) { score = { g: new THREE.Group(), L: [] }; scene.add(score.g); } while (score.L.length < q.word.length) { const m = new THREE.Mesh(digit('0').g, inkOf_()); m.frustumCulled = false; score.g.add(m); score.L.push(m); }
  score.s = q.word; score.at = lay(q.word); score.t = late ? 99 : 0; score.set = 0; score.L.forEach((m, i) => { m.visible = i < q.word.length; }); score.g.visible = true; if (!late && q.lead.length) setTimeout(() => S.fin === q && S.step === 'end' && pass(craft[q.lead[0]].id), 160);
}
/* 点。どの桁も勢いよくめくれていて、左から順に止まる */
const SPIN = 13;
function drawScore(dt, at, size, X, Y, Z) {
  const A = score, still_ = A.t > 90; A.t += dt; let n = 0, now = 0;
  [...A.s].forEach((c, i) => {
    const m = A.L[i], num_ = c >= '0' && c <= '9', stop = .42 + .15 * n, u = A.t - stop; if (num_) n++; let ch = c, rx = 0, k = 1;
    if (still_) now++; else if (!num_) { k = spring((A.t - .30) / .4); if (A.t < .30) k = 0; now++; } else if (u < 0) { const v = (A.t - stop) * SPIN, j = Math.floor(v), f = v - j, a = ((+c + j) % 10 + 10) % 10; ch = String(f < .5 ? a : (a + 1) % 10); rx = (f < .5 ? f : f - 1) * PI; k = Math.min(1, A.t / .16); } else { now++; k = 1 + .15 * Math.exp(-u * 9); rx = -.42 * Math.exp(-u * 7) * Math.cos(u * 19); }
    m.geometry = digit(ch).g; m.position.set(A.at.x[i], 0, 0); m.rotation.x = rx; m.scale.setScalar(Math.max(.001, k)); });
  if (now > A.set) { if (!still_ && A.t > .4) { const last = now === A.s.length; shot(last ? 120 : 190 + now * 26, last ? .16 : .06, .5, 'lowpass'); shot(1900, .03, .10); view.shake = Math.max(view.shake, last ? .55 : .26); if (last) snd('boom1', { v: .32, rate: .8 }); } A.set = now; }
  A.g.scale.setScalar(size); A.g.position.fromArray(at); orient(A.g, X, Y, Z); gleam(at, X, A.at.w * size / 2, T.map);
}
/* 遠くへ落ちていく機体。頭は燃えながら海へ向かい、通った所に煙の柱が残る。カメラに付いて来る背景として、海の上に描く */
function fallen(n, t, r, F0) {
  const f = norm([view.fwd[0], 0, view.fwd[2]]), far = 2600, u1 = far / F0, hour = SKIES[S.map].hour, night = hour === 'night', g = night ? .030 : hour === 'dusk' ? .075 : .12, tall = Math.min(1150, Math.max(600, view.pos[1] * .92)), P = (x, y) => { const p = add(mad(view.pos, f, far), mul(view.r, x * r.width * u1)); return [p[0], y, p[2]]; };
  for (let i = 0; i < Math.min(n, FELL.length); i++) {
    const [x, wait] = FELL[i], T0 = T.ride + 4.2 - wait, drop = 12 + i, head = clamp(T0 / drop, 0, 1); if (T0 <= 0) continue; const N = few ? 16 : 26, lean = i % 2 ? -.06 : .07, top = tall * (1 - i * .10), Y = v => top * (1 - Math.pow(v, 1.5)), X_ = v => x + lean * v, step = top / N;
    // 煙。通った高さを等分して置くので、頭の速さに関わらず途切れない。古いほど太く、薄い
    for (let j = 0; j <= N; j++) { const v = Math.min(head, Math.pow(j / N, 1 / 1.5)), age = T0 - v * drop, [a, b] = DUST[(j * 7 + i * 3) % DUST.length], rr = Math.max(step * .74, 20 + 15 * Math.sqrt(Math.max(0, age))) * (.85 + .35 * a); fx.puff(add(P(X_(v) + (a - .5) * .010 + .012 * Math.sin(age * .13 + i), Y(v)), [0, age * 1.4, 0]), rr, (i + j) % 4, a * 6 + t * .03 * (b - .5), [g, g * 1.02, g * 1.10], .78 * Math.exp(-age / 30) * (night ? .85 : 1), 0, 0); if (v >= head) break; }
    if (head < 1) { const p = P(X_(head), Y(head)), w = .8 + .2 * Math.sin(t * 31 + i); fx.puff(p, 17 * w, (i + 1) % 4, t * 3, [1, .58, .22], 1, 1, 1); fx.puff(add(p, [0, 16, 0]), 30 * w, i % 4, -t * 2, [1, .34, .08], .62, 1, 1); if (night) fx.puff(p, 90, 0, 0, [1, .36, .10], .22, 1, 1); } else { const age = T0 - drop; if (age < 7) fx.puff(P(X_(1), 14 + 30 * Math.min(1, age)), 26 + 26 * age, i % 4, i, [.85, .90, .95], .60 * (1 - age / 7), 0, 0); }
  }
}
function endScene(dt, t) {
  const Q = S.fin, M = SKIES[S.map], r = box(), e = still() ? 1 : out(T.map / 1.15), fov = 50 + 24 * (1 - e), { p, h } = road(M, 1500, 55, T.map), look = h + Math.sin(T.map * .06) * .10, q = (M.eye[4] + .6 * Math.sin(t * .23)) * PI / 180; steer(M, 1500, 55, T.map, dt); unturn(dt);
  p[1] = Math.max(p[1] + lift.now, groundAt(p[0], p[2]) + 220); const f = [Math.sin(look) * Math.cos(q), Math.sin(q), -Math.cos(look) * Math.cos(q)]; CX = r.left + r.width / 2; CY = r.top + r.height * .5; view.f = f; view.u = UP; view.fov = fov; cam.pit = 0; view.shake = Math.max(0, view.shake - dt * 1.8); aimCamera(p, f, spin(UP, f, .03 * Math.sin(t * .31)), fov, true);
  const F0 = H / 2 / Math.tan(25 * PI / 180), D = FAR * (still() ? 1 : 1 + 3.2 * (1 - e)), px = FAR / F0, tall = Math.min(r.height * .70, r.width * .94 / score.at.w), high = r.height * .47 - tall / 2, size = tall * px, X = norm(spin(view.r, view.up, .17)), at = add(mad(p, view.fwd, D), add(mul(X, Math.sin(t * .19) * 3), mul(view.up, high * px))); drawScore(dt, at, size, X, view.up, cross(X, view.up));
  /* 先頭の機体は、字の下から3分の1だけに重ねる。点が読めなくなるので、それより上へは出さない。桁の多い得点は字が小さいので、もっと下げる */
  const long = score.s.length > 3, wide = r.width > r.height * 1.25, span = Math.min(r.height * (long ? .92 : 1), r.width * (wide ? .50 : .60)), low = (high - tall * (long ? .30 : .17) - span * .30) / r.height, Q_ = (x, y, d) => add(mad(p, view.fwd, d), add(mul(view.r, x * r.width * d / F0), mul(view.up, y * r.height * d / F0))), side = Q.foe ? -1 : 1, shown = [];
  Q.lead.slice(0, LEAD.length).forEach((slot, i) => {
    const c = craft[slot]; if (!c) return; const [x0, y0, z] = LEAD[i], x = i || wide ? x0 : .09, y = i ? y0 : low, s = sizeOf(c.id), d = F0 / (span * z) * s, go = still() ? 1 : spring((T.ride - .10 - i * .14) / 1.05), way = norm(add(add(mul(view.r, .78 * side), mul(view.up, .20)), mul(view.fwd, -.56))), a = i ? 0 : turn.a * DEG * side, n = norm(spin(spin(way, view.up, -a), view.r, i ? 0 : -turn.e * DEG)), roll = (.92 + .09 * Math.sin(t * .7 + i * 1.7)) * side + (1 - Math.min(1, go)) * 5.4 * side;
    const P = add(Q_(x * side + .012 * Math.sin(t * .5 + i * 2), y + .016 * Math.sin(t * .63 + i * 2), d), mul(way, -(1 - go) * (60 + 40 * i))); if (go <= 0) { c.root.visible = false; return; } put(slot, P, n, spin(flat(UP, n), n, roll), t + i, go < .98 ? 1 : .955); stores(slot, Q.left?.[slot] ?? -1); shown.push(slot); });
  hideRest(shown); world.update(camera, dt); shine(shown[0] ? seen[shown[0]].pos : p, M.key, craft[shown[0]]?.id); post.hole.w = 0; begin_(); fallen(Q.fall, t, r, F0); for (const s of shown) { jets({ type: craft[s].id }, seen[s], seen[s].thr); mist_(s, Math.max(0, .9 * (1 - T.ride / 1.6))); } if (shown[0]) rush_(seen[shown[0]].pos, seen[shown[0]].n, t, .3 + .8 * Math.max(0, 1 - T.ride)); feet(at, size, X, view.up, t, M.fog, 1, score.at.w); moveBits(dt, fx); fx.end();
}

/* 終わりの舞台を、画面とは別の大きさの絵に1枚撮る(share.js)。点は止まり、機体は並び終えた所。r は点と機体を収める四角。雲は何コマか重ねて滑らかになるので、少し回してから写す */
function photo(w, h, r) {
  const b = { W, H, CX, CY, T: { ...T }, turn, lift: lift.now, at: score.t, set: score.set, shake: view.shake }, c = document.createElement('canvas'), g = renderer.domElement;
  try { framed = { ...r, bottom: r.top + r.height }; W = w; H = h; resize_(1); T.map = 7; T.ride = T.step = 9; score.t = 99; turn = { a: 0, e: 0, rest: 0 }; view.shake = 0; post.cut(); for (let i = 0; i < 4; i++) { endScene(i ? .016 : 0, clock); paint(); } c.width = w; c.height = h; c.getContext('2d').drawImage(g, 0, 0, w, h); return c; }
  finally { framed = null; ({ W, H, CX, CY, turn } = b); Object.assign(T, b.T); lift.now = b.lift; score.t = b.at; score.set = b.set; view.shake = b.shake; fit(); post.cut(); }
}

/* ---------- 塗装 ---------- */
/* 自分の機体が、ゆっくり向きを変えながら飛ぶ。塗り替える時(mid がある時)は翼を一回転させ、背中が向こうを向いた所で mid を呼ぶ(paintui.js が、そこで新しい柄を着せる)。字の板は裏返って次の字になる
   q = { word 立てる字  ink 字の色4つ(無ければ空の色)  mid 塗り替える関数 } */
const ROLL = .95;
function coat(q) {
  const first = S.step !== 'coat', late = still(); if (first) { S.step = 'coat'; S.vs = null; S.hot = S.hotTo = 0; S.hero = 'me'; S.arms = prefs.arms; S.skin = null; T.step = T.ride = late ? 9 : 0; T.roll = 9; turn = { a: 0, e: 0, rest: 0 }; view.shake = 0; if (year) year.g.visible = false; if (craft.me) pass(craft.me.id); }
  if (first || S.skin.word !== q.word) { S.old = S.skin; S.skin = q; T.name = first || late ? 9 : 0; S.inked = 0; } S.mid = null; if (q.mid) if (late) q.mid(); else { S.mid = q.mid; T.roll = 0; snd('wind', { v: .34, rate: 1.7 }); } dirty = true;
}
function coatScene(dt, t) {
  const M = SKIES[S.map], r = box(), c = craft.me, s = sizeOf(c.id), e = still() ? 1 : out(T.step / 1.2), go = still() ? 1 : spring((T.ride - .02) / .95), u = clamp(T.roll / ROLL, 0, 1); T.name += dt; T.roll += dt; if (S.mid && u > .40) { const f_ = S.mid; S.mid = null; f_(); }
  if (!hold) { turn.rest = Math.max(0, turn.rest - dt); if (!turn.rest && !still()) { turn.a += 10 * dt; turn.e *= Math.exp(-dt * 1.2); } } steer(M, 5200, 80, T.map, dt); const { p, a } = road(M, 5200, 80, T.map); p[1] = Math.max(p[1] + lift.now, groundAt(p[0], p[2]) + 260);
  const L = [Math.sin(a), 0, -Math.cos(a)], R = cross(L, UP), el = clamp(20 + 7 * Math.sin(t * .21) + turn.e, -58, 80) * PI / 180, na = (148 + turn.a) * PI / 180, fov = 44 + 16 * (1 - e), F = H / 2 / Math.tan(fov * PI / 360), f = norm(add(mul(L, Math.cos(el)), [0, -Math.sin(el), 0])), D = s * F / Math.min(r.height * 1.34, r.width * .56), n = norm(add(add(mul(L, Math.cos(na)), mul(R, Math.sin(na))), [0, .05, 0]));
  CX = r.left + r.width * .57; CY = r.top + r.height * .62; view.f = f; view.u = UP; view.fov = fov; cam.pit = 0; const P = add(p, [0, Math.sin(t * .6) * .22, 0]); aimCamera(mad(P, f, -D), f, UP, fov, true);
  /* 字。真横を向いて見えなくなった所で、次の字と色に替える */
  for (const k in names) names[k].visible = false; if (year) year.g.visible = false; const k = clamp(T.name / .56, 0, 1), q = k < .5 && S.old ? S.old : S.skin, m = wordMesh(q.word); if (S.inked !== q) { S.inked = q; dye(q.ink ? { ...M, ink: q.ink } : M); }
  if (m) { const d = D + s * 1.15, px = d / F, cap = Math.min(r.height * .62, r.width * .66 / m.w) * px, at = add(mad(view.pos, view.fwd, d), add(mul(view.r, (r.left + r.width * .505 - CX) * px), mul(view.up, (CY - (r.top + r.height * .055)) * px - cap / 2))), w = (k < .5 ? out(k * 2) : out(k * 2 - 1) - 1) * PI / 2, y = spin(view.up, view.r, w); m.visible = true; m.scale.setScalar(cap); m.position.fromArray(at); orient(m, view.r, y, cross(view.r, y)); gleam(at, view.r, m.w * cap / 2, T.name); }
  put('me', add(P, add(mul(view.r, -(1 - go) * D * 1.5), mul(view.up, -(1 - go) * D * .55))), n, spin(flat(UP, n), n, .70 * Math.sin(na) + .07 * Math.sin(t * .47) + (1 - Math.min(1, go)) * 4.4 + both(u) * 2 * PI), t, .86);      // どちらを向いても、背中がカメラの側へ傾く
  hideRest(['me']); world.update(camera, dt); shine(P, M.key, c.id); post.hole.w = 0; begin_(); jets({ type: c.id }, seen.me, seen.me.thr); mist_('me', Math.max(.9 * (1 - T.ride / 1.5), u < 1 ? .85 * Math.sin(PI * u) : 0)); rush_(P, n, t, .25 + .8 * (1 - Math.min(1, go)) + (u < 1 ? .7 * Math.sin(PI * u) : 0)); moveBits(dt, fx); fx.end();
}

/* ---------- 編隊 ---------- */
/* 古い機体から1機ずつ、右斜め後ろへ列を作る。1機が入るたびに寄って見せ、後ろの年がめくれる。そろったら引いて、全機を舞台の四角に収める
   q = { L [{ slot, era }] 古い順。最後が先頭を飛ぶ自分の機体  tag(i, x, y, k) 機体の下に名前を置く。k は濃さ  all 全機がそろった時に1度だけ呼ぶ } */
const BEAT = 1.35, LINE = { back: 9.6, side: 8.4, up: 2.1 };
function parade(q) { S.par = { ...q, n: -1, met: false }; S.step = 'parade'; S.vs = S.dash = null; S.hot = S.hotTo = 0; S.era = -1; turn = { a: 0, e: 0, rest: 0 }; T.map = T.step = T.ride = still() ? 40 : 0; if (score) score.g.visible = false; for (const k in names) names[k].visible = false; view.shake = 0; dirty = true; }
/* 待たずに、全機がそろった所まで進める */
const skip = () => { if (S.step === 'parade' && !S.par.met) T.ride = Math.max(T.ride, BEAT * S.par.L.length + .2); }, bare = () => { if (S.step === 'parade') { S.par.met = true; S.par.bare = still() ? 9 : .001; T.ride = Math.max(T.ride, BEAT * S.par.L.length + 2); } };      // bare: 年の字を空へ抜いて、機体だけにする(上に別の画面を重ねる時)
function paradeScene(dt, t) {
  const Q = S.par, N = Q.L.length, M = SKIES[S.map], to = box(), r = Q.r ||= { left: to.left, top: to.top, width: to.width, height: to.height }, fin = BEAT * N, u = T.ride, at_ = Math.min(N - 1, Math.floor(u / BEAT)), wide = both((u - fin - .15) / 1.6), ease = Q.bare && !still() ? 1 - Math.exp(-dt * 5) : 1, e = still() ? 1 : out(T.step / 1.2); steer(M, 5200, 80, T.map, dt); const { p, a } = road(M, 5200, 80, T.map); p[1] = Math.max(p[1] + lift.now, groundAt(p[0], p[2]) + 260); unturn(dt); for (const k of ['left', 'top', 'width', 'height']) r[k] += (to[k] - r[k]) * ease; if (Q.bare) Q.bare += dt;
  if (at_ !== Q.n) { Q.n = at_; setYear(ERAS[Q.L[at_].era].year, at_ === 0 || still()); if (!still()) pass(craft[Q.L[at_].slot].id); if (at_ === N - 1 && !still()) { view.shake = .5; snd('boom3', { v: .5, rate: .52, cut: 460 }); } } if (!Q.met && u > fin + .9) { Q.met = true; Q.all?.(); }
  const L = [Math.sin(a), 0, -Math.cos(a)], R = cross(L, UP), el = clamp(lerp(9, 7, wide) + 2 * Math.sin(t * .19) + turn.e, -40, 60) * PI / 180, na = (lerp(146, 149, wide) + 3 * Math.sin(t * .13) + turn.a) * PI / 180, fov = 40 + 16 * (1 - e), F = H / 2 / Math.tan(fov * PI / 360), f = norm(add(mul(L, Math.cos(el)), [0, -Math.sin(el), 0])), n = norm(add(add(mul(L, Math.cos(na)), mul(R, Math.sin(na))), [0, .04, 0])), side = norm(cross(n, UP)), X = norm(cross(f, UP)), Y = cross(X, f);
  const spots = Q.L.map((o, i) => { const k = N - 1 - i; return add(p, add(mul(n, -LINE.back * k), add(mul(side, LINE.side * k), [0, LINE.up * k + .20 * Math.sin(t * .6 + i * 1.9), 0]))); }), sz = Q.L.map(o => sizeOf(craft[o.slot].id));
  /* 全機が入る寄り。左右の端が舞台の端にそろうまで、中心を少しずつ寄せる */
  let C = mul(add(spots[0], spots[N - 1]), .5), D = 40; for (let j = 0; j < 5; j++) { let lo = 9, hi = -9, top = 0; D = 20; for (let i = 0; i < N; i++) { const q = sub(spots[i], C), x = dot(q, X), z = dot(q, f), w = sz[i] * .55; D = Math.max(D, (Math.abs(x) + w) * F / (r.width * .48) - z, (Math.abs(dot(q, Y)) + w * .4) * F / (r.height * .34) - z); } for (let i = 0; i < N; i++) { const q = sub(spots[i], C), d = D + dot(q, f), w = sz[i] * .55; lo = Math.min(lo, (dot(q, X) - w) / d); hi = Math.max(hi, (dot(q, X) + w) / d); top += dot(q, Y) / N; } C = add(C, add(mul(X, (lo + hi) / 2 * D), mul(Y, top))); }
  /* 1機ずつの寄りから、全体の引きへ */
  const near = i => sz[i] * F / Math.min(r.height * 1.12, r.width * .44), j0 = Math.max(0, at_ - 1), mv = at_ ? both((u - at_ * BEAT) / .62) : 1, one = add(mul(spots[j0], 1 - mv), mul(spots[at_], mv)), dn = lerp(near(j0), near(at_), mv), foc = add(mul(one, 1 - wide), mul(C, wide)), dist = Math.exp(lerp(Math.log(dn), Math.log(D), wide));
  CX = r.left + r.width / 2; CY = r.top + r.height * lerp(.60, .66, wide); view.f = f; view.u = UP; view.fov = fov; cam.pit = 0; view.shake = Math.max(0, view.shake - dt * 1.4); aimCamera(mad(foc, f, -dist), f, spin(UP, f, .02 * Math.sin(t * .27)), fov, true);
  const d = dist + 75, px = d / F, size = Math.min(r.height * .74, r.width * .80 / (year?.w || 2.5)) * px, yc = (CY - (r.top + r.height * .03)) * px - size / 2, at = add(mad(view.pos, view.fwd, d), mul(view.up, yc + (Q.bare ? size * 1.5 * both(Q.bare / .7) : 0))), Z = norm(spin(view.r, view.up, .10)); if (year && Q.bare > .7) year.g.visible = false; else drawYear(dt, at, size, Z, view.up, cross(Z, view.up));
  const shown = []; Q.L.forEach((o, i) => { const c = craft[o.slot], go = still() ? 1 : spring((u - i * BEAT - .04) / .92), g = Math.min(1, go); if (go <= 0) { c.root.visible = false; return Q.tag?.(i, 0, 0, 0); } const P = add(spots[i], add(mul(n, -(1 - go) * 78), mul(side, (1 - go) * 16))), roll = .54 + .05 * Math.sin(t * .7 + i * 1.7) + (1 - g) * 4.2; put(o.slot, P, n, spin(flat(UP, n), n, roll), t + i, go < .98 ? 1 : .955); shown.push(o.slot); const q = spot(add(spots[i], [0, -sz[i] * .22, 0])); Q.tag?.(i, q.x, q.y, q.on ? smooth((u - i * BEAT - .45) / .3) * (i === at_ || wide > 0 ? 1 : 1 - mv) : 0); });
  hideRest(shown); world.update(camera, dt); shine(foc, M.key, craft[Q.L[wide > .5 ? N - 2 : at_].slot].id); post.hole.w = 0; begin_(); for (const s of shown) jets({ type: craft[s].id }, seen[s], seen[s].thr); { const s = Q.L[at_].slot; if (shown.includes(s)) mist_(s, Math.max(0, .9 * (1 - (u - at_ * BEAT) / 1.5))); } rush_(foc, n, t, .3 + .8 * Math.max(0, 1 - (u - at_ * BEAT))); moveBits(dt, fx); fx.end();
}

/* ---------- 物を1つ ---------- */
/* 空を背に、f(dt, t, { r 舞台の四角, F 焦点距離, M 空, at(画面の横, 縦, 距離) 画面の点 }) が物を置く。機体は出さない */
function prop(f) { S.step = 'prop'; S.vs = null; S.hot = S.hotTo = 0; S.prop = f; T.step = still() ? 9 : 0; view.shake = 0; if (year) year.g.visible = false; dirty = true; }
function propScene(dt, t) {
  const M = SKIES[S.map], r = box(), fov = 40, F = H / 2 / Math.tan(fov * PI / 360), { p, h } = road(M, 2600, 42, T.map), look = h + Math.sin(T.map * .05) * .06, q = (M.eye[4] + 1.5) * PI / 180; steer(M, 2600, 42, T.map, dt); p[1] = Math.max(p[1] + lift.now, groundAt(p[0], p[2]) + 260); const f = [Math.sin(look) * Math.cos(q), Math.sin(q), -Math.cos(look) * Math.cos(q)]; CX = r.left + r.width / 2; CY = r.top + r.height / 2; view.f = f; view.u = UP; view.fov = fov; cam.pit = 0; view.shake = Math.max(0, view.shake - dt * 1.8); aimCamera(p, f, UP, fov, true);
  for (const k in names) names[k].visible = false; if (year) year.g.visible = false; hideRest([]); S.prop(dt, t, { r, F, M, at: (x, y, d) => add(mad(view.pos, view.fwd, d), add(mul(view.r, (x - CX) * d / F), mul(view.up, (CY - y) * d / F))) }); world.update(camera, dt); shine(mad(p, view.fwd, 30), M.key); post.hole.w = 0; begin_(); moveBits(dt, fx); fx.end();
}

/* ---------- 毎フレーム ---------- */
function dash(f) { if (still() || S.step !== 'where') return f(); S.dash = { t: 0, k: 0, f }; stinger('title', .5); snd('boom3', { v: .4, rate: .5, cut: 420 }); }
function scene_(dt) {
  if (!S.on || S.map < 0 || !craft.me || !craft.foe) return false; const t = still() ? 2 : clock; for (const k of ['map', 'ride', 'mate', 'pair', 'step']) T[k] += dt; if (still()) { T.map = Math.min(T.map, 9); }
  let fog = 0; if (cut) { cut.t += dt; if (!cut.done) { fog = smooth(cut.t / .22); if (cut.t > .25) { cut.done = true; cut.t = 0; fog = 1; const f = cut.f; f(); } } else { fog = 1 - smooth((cut.t - .04) / .62); if (cut.t > .7) cut = null; } }
  if (S.dash) { const D = S.dash; D.t += dt; D.k = clamp(D.t / .62, 0, 1) ** 2.4; fog = Math.max(fog, smooth((D.t - .40) / .22)); if (D.t > .64) { S.dash = null; $('mist').style.background = tintOf(S.map); cut = { t: 0, done: true }; fog = 1; D.f(); } } $('mist').style.opacity = fog.toFixed(3); hum();
  S.gust = null; if (guns_ && (S.vs || S.step !== 'ride')) racket('', null); if (S.vs) versusScene(dt, t); else if (S.step === 'end') endScene(dt, t); else if (S.step === 'coat') coatScene(dt, t); else if (S.step === 'parade') paradeScene(dt, t); else if (S.step === 'prop') propScene(dt, t); else if (S.step === 'ride') rideScene(dt, t); else if (S.step === 'where') whereScene(dt, t); else return false; return true;
}

/* 指で機体を回す。機種を選んでいる間だけ。時代の画面では、横へ払うと次の時代へ(pickui.js) */
function grip(v) { const up = e => { if (hold?.id !== e.pointerId) return; hold = null; turn.rest = 2.6; }; v.addEventListener('pointerdown', e => { if (!['ride', 'end', 'coat', 'parade'].includes(S.step)) return; hold = { id: e.pointerId, x: PAGE.x(e), y: PAGE.y(e), a: turn.a, e: turn.e }; try { v.setPointerCapture(e.pointerId); } catch {} }); v.addEventListener('pointermove', e => { if (hold?.id !== e.pointerId) return; turn.a = hold.a - (PAGE.x(e) - hold.x) * .55; turn.e = clamp(hold.e + (PAGE.y(e) - hold.y) * .42, -60, 66); dirty = true; }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) v.addEventListener(t, up); }
grip($('mtStage'));
return { S, T, enter, through, dawn, grip, leave, rest, where, ride, hot, dash, versus, finale, photo, coat, parade, skip, bare, prop, spring, stand, scene: scene_, nameOf, world: world_, get busy() { return !!(cut && !cut.done || S.dash); } };
})();
