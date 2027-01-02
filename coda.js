'use strict';
/* ==================================================================
   1950年代の編の、戦いの後。5번 の終わりから 6번 の始まりまで
     집        양양 の家の脇を低く越える。'날개 흔들기' を押すと、어머니 が出てきて、田んぼまで追う       yang.js
     필름      その日の写真銃。さっき自分が撃った場面を、翼のカメラの位置から白黒で                      plate.js の film
     칠판      灯りが点き、강릉 の 칠판 に "미그 1" が書かれる                                            plate.js の board
     서류      チョークの音がペンの音に替わり、형 の 리력서 を上から下へ
     안둥      형 の側の 칠판
     이륙      赤い機首の 미그 が、カメラの上を越えていく                                                  strip.js
   字は、その場にある物に書かれた字と、左下の小さな「時と所」だけ。1つの画は4秒より長く、ゆっくりした動きと寄りは使わない(칠판 の、分からないくらいの寄りだけ)
   ================================================================== */
const CODA = (() => {
const S = { on: false, i: -1, t: 0, T: 0, cap: null, tape: [], film: null, n: -1, seen: 0 };
const soft = (a, b, x) => smooth((x - a) / (b - a)), root = document.documentElement;
const quiet = (v, k = .05) => { if (ac && bus.sfx) bus.sfx.gain.setTargetAtTime(v * volOf('vf'), ac.currentTime, k); };      // 発動機や風など、空の音をまとめて絞る

/* ---------- 記録。最後の1合を、フィルムのために取っておく ---------- */
const poseOf = o => [o.pos, o.nose, o.u, o.f, o.V];
function tape(w) { const P = w.play, L = S.tape, on = P.beat === 'sign' || P.beat === 'fall' || P.beat === 'last' && P.k; if (!on) { if (P.beat !== 'coda') L.length = 0; return; } if (P.beat === 'fall' && P.t > 4) return; if (P.beat === 'last' && L.length && L[L.length - 1].b !== 'last') L.length = 0; L.push({ t: w.t, b: P.beat, me: poseOf(w.me), o: poseOf(w.foe), fire: !!w.me.firing }); if (L.length > 1500) L.shift(); }
/* フィルムに焼く時刻の並び。翼の合図と、当たった前後。間が空いていれば、そこでつなぐ(引き金を離して、また引いた所) */
function reel() {
  const L = S.tape, a = L.find(q => q.b === 'sign'), b = L.find(q => q.b === 'fall'); if (!a || !b) return null; const r0 = a.t + .15, r1 = a.t + MIG52.ROCK.from + MIG52.ROCK.one * 2 + .1, end = b.t + 2.5, R = b.t - r1 > 1.1 ? [[r0, r1 + .2], [b.t - .65, end]] : [[r0, end]]; return { R, T: R.reduce((s, q) => s + q[1] - q[0], 0) };
}
const timeAt = t => { for (const [a, b] of S.film.R) { if (t < b - a) return a + t; t -= b - a; } const e = S.film.R[S.film.R.length - 1]; return e[1]; };
const mix_ = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
function replay(o, key, t, dt) { const L = S.tape; if (!L.length) return; let i = S.at || 0; if (!L[i] || L[i].t > t) i = 0; while (i < L.length - 2 && L[i + 1].t < t) i++; S.at = i; const A = L[i], B = L[i + 1] || A, k = B.t > A.t ? clamp((t - A.t) / (B.t - A.t), 0, 1) : 0, a = A[key], b = B[key]; o.pos = mix_(a[0], b[0], k); o.nose = norm(mix_(a[1], b[1], k)); o.u = o.cu = flat(mix_(a[2], b[2], k), o.nose); o.f = norm(mix_(a[3], b[3], k)); o.V = a[4] + (b[4] - a[4]) * k; o.pin = 1; o.n = 1; o.w = 0; o.stall = 0; o.shake = 0; void dt; return A; }

/* 写真銃の向きを、写している相手の方へ少し寄せる。撃つ時は相手の先を狙うので、機首のままでは枠の端にしか写らない。遅れて付いていくので、寄せているとは見えない */
const LEAN = .62;
function lean(dt) { const F = S.film, o = F?.on && fight.all.find(q => q.slot === F.on); if (!o || o.sunk) return S.lean; const v = vis(fight.me), d = norm(sub(vis(o).pos || o.pos, v.pos || fight.me.pos)), k = LEAN * smooth((.62 - between(d, v.n)) / .30), q = mul(sub(d, v.n), k); return S.lean = S.lean ? add(S.lean, mul(sub(q, S.lean), 1 - Math.exp(-(dt || 1 / 16) * 6))) : q; }

/* ---------- 画 ---------- */
const SHOTS = {
  home: { sky: 1, cap: '1952년 1월 15일, 양양', load: () => YANG.ready(), in() { S.pre = 0; quiet(1); YANG.enter(); }, step(dt) { YANG.step(dt); if (!S.pre && YANG.S.t > YANG.T1 - .42) { S.pre = 1; FOLEY.thread(); } }, cam: dt => YANG.cam(dt), mark: () => YANG.mark(), done: () => YANG.over(), out() { YANG.leave(); } },
  /* 형 の側から見た집。미그 が越えて、右(북쪽)へ曲がっていく */
  yardmig: { talk: [[5.6, 'n67']], sky: 1, cap: '양양', load: () => YANG.ready(), in() { S.pre = 0; quiet(1); YANG.enter({ T: 21, mark: 0, ships: [{ o: fight.me, v: 92, at: 3.2, dx: -3, y: 18, climb: 18.0, ease: .5, turn: -.100, from: 2.0, arc: 1.05, me: 1 }] }); }, step(dt) { YANG.step(dt); }, cam: dt => YANG.cam(dt), mark: () => YANG.mark(), done: () => YANG.over(), out() { YANG.leave(); } },
  /* 1秒16コマ。lead 始まりの札、T_ 場面の長さ、tail 流れ終わって白く残る */
  film: { talk: [[.8, 'n51']], sky: 1, lead: .62, tail: .95, in() { S.film = reel() || { R: [[0, 0]], T: 0 }; S.n = -1; S.at = 0; const w = fight; w.foe.sunk = false; w.foe.alive = true; w.me.alive = true; MIG52.go(w, 'coda'); SCENE.S.shot = null; SCENE.S.wake = null; bits.length = 0; w.shots.length = 0; w.me.rail = { fly() {} }; w.foe.rail = { fly() {} }; SHOTS.film.pose(0); SCENE.fresh(w.foe); SCENE.fresh(w.me); quiet(0); FOLEY.reel(SHOTS.film.lead + S.film.T); ROLL.open({ card: 'lead' }); post.cut(); },
    pose(dt) { const t = timeAt(clamp(S.t - SHOTS.film.lead, 0, S.film.T)); for (const [o, key] of [[fight.me, 'me'], [fight.foe, 'o']]) { replay(o, key, t, dt); o.ground = groundAt(o.pos[0], o.pos[2]); } },
    step(dt) { SHOTS.film.pose(dt); const t = S.t - SHOTS.film.lead, w = fight; if (t > 0 && S.film.T) { const at = timeAt(clamp(t, 0, S.film.T)), L = S.tape, b = L.find(q => q.b === 'fall'); if (b && at > b.t && !S.film.hit) { S.film.hit = 1; SCENE.S.wake = { T: [], at: 0, t: 0 }; SCENE.struck(w.foe); } } },
    fire() { const t = S.t - SHOTS.film.lead; return t > 0 && t < S.film.T && !!S.tape[S.at]?.fire; },
    /* 左の翼の前縁に付いたカメラ。機体に固定されているので、自機が傾けば景色も傾く。横の画角は17度 */
    cam: () => SHOTS.film.lens(15.2), lens(z, to) { const v = vis(fight.me), p = add(v.pos || fight.me.pos, add(mul(v.n, 2.0), add(mul(v.u, -.35), mul(v.r, -1.35)))), f = norm(add(v.n, add(mul(v.r, .010), add(mul(v.u, -.002), to || [0, 0, 0])))); view.f = f; view.u = v.u; view.shake = fight.me.firing ? .22 : 0; cam.pit = 0; const j = S.n; CX = W / 2 + Math.sin(j * 12.9) * .7; CY = H / 2 + Math.sin(j * 7.7) * .9; view.fov = z || 15.2; aimCamera(p, f, v.u, view.fov, true); hulk(fight.me).root.visible = false; return true; },
    T: () => SHOTS.film.lead + S.film.T + SHOTS.film.tail, look: () => ({ film: 1 }),
    out() { ROLL.shut(); fight.foe.sunk = true; fight.me.rail = null; hulk(fight.me).root.visible = true; } },
  /* 任務の戦い(war.js)の写真銃。録っておいた全機の動き(WAR.film)を、そのまま置き直す */
  gun: { sky: 1, lead: .62, tail: .95, in() { SHOTS.gun.set(WAR.film); FOLEY.reel(SHOTS.gun.lead + S.film.T); ROLL.open(S.film); }, set(F) { F ||= { L: [], T: 0 }; S.film = F; S.n = -1; S.at = 0; S.cutAt = 0; const w = fight; WAR.S.shot = null; WAR.hold_(w); WRECK.reset(); SHOTS.gun.pose(); for (const o of w.all) { o.guard = 0; o.hp = 100; o.fire = 0; o.took = {}; o.wreck = null; for (const f in o.fit) o.fit[f] = 1; if (!o.sunk) SCENE.fresh(o); } bits.length = 0; w.shots.length = 0; S.shot_ = 0; S.lean = null; quiet(0); post.cut(); },
    pose() { const F = S.film, L = F.L; if (!L.length) return; const t = L[0].t + clamp(S.t - SHOTS.gun.lead, 0, F.T); let i = S.at || 0; if (!L[i] || L[i].t > t) i = 0; while (i < L.length - 2 && L[i + 1].t < t) i++; S.at = i; const A = L[i], B = L[i + 1] || A, k = B.t > A.t ? clamp((t - A.t) / (B.t - A.t), 0, 1) : 0; for (const o of fight.all) { const a = A.P[o.slot], b = B.P[o.slot] || a; if (!a) { o.sunk = true; continue; } o.sunk = false; o.alive = true; o.pos = mix_(a[0], b[0], k); o.nose = norm(mix_(a[1], b[1], k)); o.u = o.cu = flat(mix_(a[2], b[2], k), o.nose); o.f = norm(mix_(a[3], b[3], k)); o.V = a[4]; o.pin = 1; o.n = 1; o.w = 0; o.stall = 0; o.shake = 0; o.hp = 100; const hit = F.k && t > F.k && o.slot === F.on; o.fire = hit ? 1 : 0; o.fit.engine = hit ? .3 : 1; o.smoke_ = (hit ? lerp(.25, 1, smooth((t - F.k) / .5)) : Math.min(a[5], .12)) * smooth((S.t - SHOTS.gun.lead - .3) / 1.1); o.ground = groundAt(o.pos[0], o.pos[2]); } },
    /* 当たる弾は火花だけ。落ちるのは、記録の時刻に1度だけ。煙は、レンズのすぐ前では薄くする(相手の真後ろを飛ぶと、煙しか写らない) */
    step() { SHOTS.gun.pose(); for (const k in craft) for (const l of craft[k]?.leaks || []) l.T = null; const F = S.film, t = F.L.length ? F.L[0].t + S.t - SHOTS.gun.lead : 0, o = F.k && t > F.k && !S.shot_ && fight.all.find(q => q.slot === F.on); if (o) { S.shot_ = 1; if (!o.sunk) { SCENE.struck(o); boom(vis(o).pos || o.pos, mul(o.f, o.V * .8), 2.2, { grow: 6, life: .8, f0: 6, f1: 30, fire: 1, a: .9, drag: 1.2 }); } } for (const b of bits) { const z = dot(sub(b.p, view.pos), view.f); if (z < 190) { b.a0 ??= b.a; b.a = b.a0 * smooth((z - 60) / 120); } } }, fire() { const t = S.t - SHOTS.gun.lead; return t > 0 && t < S.film.T && !!S.film.L[S.at]?.fire; }, cam: dt => SHOTS.film.lens(S.film.fov, SHOTS.gun.lean(dt)), lean, T: () => SHOTS.gun.lead + S.film.T + SHOTS.gun.tail, look: () => ({ film: 1 }), out() { ROLL.shut(); hulk(fight.me).root.visible = true; for (const o of fight.all) { o.pin = 0; o.smoke_ = undefined; } } },
  /* 灯りが点く。1度ちらついて、点く */
  board: { talk: [[.9, 'n52'], [3.1, 'n53']], T: 6.6, cap: '강릉', in() { FOLEY.lamp(.115); FOLEY.chalk(1.25); FOLEY.hush(true); }, draw() { const t = S.t, on = t < .14 ? 0 : t < .19 ? .75 : t < .27 ? .10 : lerp(1.18, 1, soft(.27, .9, t)); PLATE.board({ a: 'g15a', b: 'g15b', tm: 'g15t', k: (t - 1.25) / 3.0, lit: on, z: 1.02 + .022 * t / 6.1, x: .010 * t / 6.1, y: -.004 }); } },
  /* 리력서。上から下へ同じ速さで。最後の欄だけが、いま書かれていく。書き終えてから、そのまま待つ */
  form: { talk: [[.8, 'n61'], [5.6, 'n62'], [10.8, 'n63'], [16.4, 'n64']], T: 24.6, in() { FOLEY.pen(4.7); }, step() { void 0; /* 画が止まっている間に、次の空を用意する */ }, draw() { const t = S.t, z = lerp(-.106, .066, ease(clamp((t - 1.0) / 9.0, 0, 1))); PLATE.paper({ z, k: (t - 13.4) / 5.0, lit: soft(.35, 1.5, t) * (1 - soft(SHOTS_T() - .9, SHOTS_T() - .2, t)) }); } },
  andong: { T: 5.2, cap: '1951년 12월, 안둥', in() { FOLEY.hush(false); FOLEY.jet({ p: 0, v: .0, cut: 300 }); }, step() { FOLEY.jet({ p: .04, v: .30 * soft(0, 1.4, S.t), cut: 460, soft: .2 }); }, draw() { const t = S.t; PLATE.board({ a: 'an', lit: 1, z: 1.03 + .02 * t / 5.2, x: -.006 * t / 5.2, y: .006 }); } },
  strip: { sky: 1, in() { quiet(0); STRIP.enter(); }, step: dt => STRIP.step(dt), cam: dt => STRIP.cam(dt), done: () => STRIP.over(), out() { STRIP.leave(); } }
};
/* 動かない絵。a はじめ  b 書いた後(消した後)  tm その時刻の絵  ink その音  at 書き始めるまでの秒  tail 書き終えてから  sub [[出る, 消える, 字, 横, 縦, 濃い字か] …] 外国の字の読み */
const still = o => ({ need: [o.a, o.b, o.tm].filter(Boolean), inks: o.ink ? [o.ink] : [], cap: o.cap, sub: o.sub, T: () => (o.at || 0) + (o.ink ? FOLEY.lengthOf(o.ink) : 0) + o.tail, in() { FOLEY.hush(!o.quiet); if (o.lamp) FOLEY.lamp(.115); if (o.ink) FOLEY.ink(o.ink, o.at, o.v ?? 1); }, draw() { const t = S.t, T = SHOTS_T(), k = clamp(t / T, 0, 1), lit = (o.lamp ? t < .14 ? 0 : t < .19 ? .75 : t < .27 ? .10 : lerp(1.18, 1, soft(.27, .9, t)) : soft(0, .7, t)) * (1 - soft(T - .45, T - .03, t)); PLATE.board({ a: o.a, b: o.b, tm: o.tm, k: o.ink ? (t - o.at) / FOLEY.lengthOf(o.ink) : -1, lit, z: lerp(o.z?.[0] ?? 1.02, o.z?.[1] ?? 1.05, k), x: lerp(o.x?.[0] ?? 0, o.x?.[1] ?? 0, o.pan ? ease(k) : k), y: lerp(o.y?.[0] ?? 0, o.y?.[1] ?? 0, o.pan ? ease(k) : k) }); }, mark: o.mark, talk: o.talk });
/* 画の長さ。話が画より長ければ、話し終わって一息つくまで延ばす */
const lasts = q => { const T = typeof q.T === 'function' ? q.T() : q.T; if (T === undefined || q.brief || !q.talk?.length) return T; let t = 0; for (const [a, id] of q.talk) t = Math.max(a, t) + COMM.lenOf(id) + .6; return Math.max(T, t + .5); };
const SHOTS_T = () => lasts(now());
/* 絵の上の小さな札。飛んでいる時の札と同じ形 */
const tag_ = (s, u, v, a) => { if (a <= 0) return; s = $k(s); const [x, y] = PLATE.at(u, v); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `600 15px ${KR}`; g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 6; g.fillStyle = '#fff'; g.fillText(s, x, y - 25); g.fillRect(x - .5, y - 18, 1, 14); g.shadowBlur = 0; g.globalAlpha = 1; };
/* 焼いておいた短いフィルム。1秒に16コマ */
const reel_ = o => ({ talk: o.talk, need: [o.film, o.card], T: () => .75 + o.n / 16 + .95, in() { quiet(0); FOLEY.reel(.75 + o.n / 16); }, draw() { const t = S.t - .75, T = o.n / 16, n = Math.floor(S.t * 16), i = clamp(Math.floor(t * 16), 0, o.n - 1); PLATE.film(PLATE.T[o.film], { n, cell: (o.from || 0) + i, on: t > T + .85 ? 0 : 1, white: t < 0 ? 0 : t < .07 ? 1 : t > T ? soft(0, .16, t - T) : 0, slip: t > T ? .06 * Math.sin(n * 2.1) * soft(0, .3, t - T) : 0, lead: t < 0 ? PLATE.T[o.card] : null }); } });
/* 영사실 で回す3回。from から n コマ */
const PROJ = [{ film: 'f115', from: 14, n: 78, lead: .7, card: 'lead', lum: .46 }, { film: 'f115', from: 14, n: 78, lead: .7, card: 'lead', lum: .46 }, { film: 'f418', from: 6, n: 68, lead: .9, card: 'ld44', lum: .44 }];
function turn_() { if (S.pass > 1) return; WAR.hide('reel'); WAR.click?.(1); S.pass++; S.pt = -1.15; S.idle = S.shown = S.reel_ = 0; FOLEY.thread(); }
/* 絵の上に降る雪。3つの層 */
let FLK = []; const flakes_ = () => { FLK = Array.from({ length: few ? 110 : 190 }, (_, i) => { const d = i % 9 === 0 ? 2 : i % 3 === 0 ? 1 : 0; return { x: Math.random(), y: Math.random(), d, r: [.55 + Math.random() * .5, 1.0 + Math.random() * .8, 2.4 + Math.random() * 2.2][d], v: [.050, .105, .23][d] * (.8 + .4 * Math.random()), w: Math.random() * 6.28, a: [.55, .72, .30][d] }; }); };
const snow_ = lit => { if (lit <= 0) return; const t = S.t; g.save(); g.fillStyle = '#fff'; for (const f of FLK) { const y = ((f.y + f.v * t) % 1.06) - .03, x = ((f.x + f.v * .34 * t + .012 * Math.sin(t * (.7 + f.v * 3) + f.w)) % 1.06) - .03; g.globalAlpha = f.a * lit; g.beginPath(); g.arc(x * W, y * H, f.r * H / 390, 0, 7); g.fill(); } g.restore(); g.globalAlpha = 1; };
Object.assign(SHOTS, {
  /* 1번 の前。1944年の칠판 の上の方だけ。名前が3つ */
  n1: { ...still({ a: 'd1a', tail: 10.8, cap: '1944년, 대구', z: [1.42, 1.34], x: [.16, .12], y: [-.10, -.075] }), talk: [[.9, 'n11'], [5.6, 'n12']] },
  /* 1번 の後。대구 の 칠판、翌年の春、워싱턴 の地図 */
  d44: still({ y: [.046, .046], a: 'd1a', tail: 6.6, talk: [[1.2, 'n13']], z: [1.03, 1.06], sub: [[1.0, 5.6, '속도를 버리지 마라', .705, .715]] }),
  d45: still({ y: [.046, .046], a: 'd1b', b: 'd1c', tm: 'd1_t', ink: 'd1', at: 1.7, tail: 2.6, talk: [[3.6, 'n14']], cap: '1945년 3월', z: [1.03, 1.06], sub: [[7.4, 10.8, '만주', .925, .305]] }),
  map: still({ a: 'mapa', b: 'mapb', tm: 'map_t', ink: 'map', at: 5.2, tail: 8.4, talk: [[.9, 'n15'], [6.4, 'n16']], cap: '1945년 8월, 워싱턴', z: [1.02, 1.05], mark() { const t = S.t - 5.2 - FOLEY.lengthOf('map'); tag_('집', .5495, .5035, soft(.5, 1.0, t) * (1 - soft(7.6, 8.1, t))); } }),
  /* 2번 の前。원호 の 이력서、어머니 の手紙 */
  file: { talk: [[1.0, 'n21'], [5.8, 'n22']], need: ['pwa', 'pwb', 'pw_t', 'desk'], inks: ['pw'], cap: '1949년 10월, 여의도', T: () => 7.0 + FOLEY.lengthOf('pw'), in() { FOLEY.hush(true); FOLEY.ink('pw', 5.0, 1.4); }, draw() { const t = S.t, T = SHOTS_T(); PLATE.paper({ a: 'pwa', b: 'pwb', tm: 'pw_t', z: lerp(-.050, .066, ease(clamp((t - .6) / 4.0, 0, 1))), k: (t - 5.0) / FOLEY.lengthOf('pw'), lit: soft(.2, 1.1, t) * (1 - soft(T - .5, T - .05, t)) }); } },
  let50: still({ talk: [[1.6, 'n23'], [8.4, 'n24']], a: 'l50', cap: '1950년 봄', tail: 12.6, z: [1.26, 1.26], x: [.088, -.094], y: [-.062, -.055], pan: 1 }),
  /* 6月25日 の朝。외출 の札を消して、비상 */
  j25: { need: ['j25a', 'j25b', 'j25c', 'j25_t', 'j25b_t'], inks: ['j25', 'j25b'], cap: '1950년 6월 25일, 여의도', T: () => 1.9 + FOLEY.lengthOf('j25') + .5 + FOLEY.lengthOf('j25b') + 2.0, in() { FOLEY.hush(true); const a = FOLEY.lengthOf('j25'); FOLEY.ink('j25', 1.9, 1.1); FOLEY.ink('j25b', 2.4 + a, 1.15); }, draw() { const t = S.t, T = SHOTS_T(), a = FOLEY.lengthOf('j25'), u = t - 2.4 - a, z = 1.03 + .03 * t / T, lit = soft(0, .7, t) * (1 - soft(T - .45, T - .03, t)); PLATE.board(u < 0 ? { a: 'j25a', b: 'j25b', tm: 'j25_t', k: (t - 1.9) / a, lit, z } : { a: 'j25b', b: 'j25c', tm: 'j25b_t', k: u / FOLEY.lengthOf('j25b'), lit, z }); } },
  g20: still({ y: [.046, .046], talk: [[2.4, 'n34']], a: 'g20a', b: 'g20b', tm: 'g20_t', ink: 'g20', at: 1.5, tail: 2.6, cap: '강릉', lamp: 1, z: [1.02, 1.045] }),
  led: still({ y: [.046, .046], talk: [[1.4, 'n42']], a: 'leda', b: 'ledb', tm: 'led_t', ink: 'led', at: 1.9, tail: 2.2, v: 1.4, z: [1.03, 1.06] }),
  g12: still({ y: [.046, .046], talk: [[2.0, 'n43']], a: 'g12a', b: 'g12b', tm: 'g12_t', ink: 'g12', at: 1.6, tail: 3.0, z: [1.02, 1.045] }),
  /* 4번 の後。밤새 눈을 맞은 자리에, 비행기 모양만 남아 있다 */
  spot: { talk: [[1.6, 'n41']], need: ['spot'], cap: '1952년 1월 12일, 강릉', T: 9.5, in() { FOLEY.hush(false); FOLEY.wind(.16, 1.2); flakes_(); }, draw() { const t = S.t, T = SHOTS_T(); PLATE.board({ a: 'spot', lit: soft(0, .9, t) * (1 - soft(T - .6, T - .05, t)), z: 1.06 + .035 * t / T, x: -.004, y: .012 }); }, mark: () => snow_(soft(0, .9, S.t) * (1 - soft(SHOTS_T() - .6, SHOTS_T() - .05, S.t))), out() { FOLEY.wind(0); } },
  /* 형 の写真銃と、미그 の機首に増える星 */
  f112: reel_({ talk: [[.4, 'n68']], film: 'f112', card: 'ld112', n: 84 }),
  star: still({ a: 'sta', b: 'stb', tm: 'star_t', ink: 'star', at: 1.7, tail: 3.2, talk: [[1.0, 'n69']], v: 1.3, cap: '안둥', z: [1.04, 1.07], x: [.0, .012] }),
  /* 1952년 5월 の밤。필름을 세 번 돌린다。세 번째는 1944년의 필름 */
  proj: { talk: [[.6, 'n75']], need: ['rooma', 'roomb', 'f115', 'f418', 'ld44', 'lead'], cap: '1952년 5월, 강릉', in() { Object.assign(S, { pass: 0, pt: -1.6, idle: 0, shown: 0, end_: 0, z: 1.02, told: 0, still_: 0 }); FOLEY.hush(true); FOLEY.thread(); S.reel_ = 0; }, done: () => S.still_ > 1.9, out() { WAR.hide('reel'); FOLEY.hush(false); },
    step(dt) { const R = PROJ[S.pass]; S.pt += dt; if (S.pt >= 0 && !S.reel_) { S.reel_ = 1; FOLEY.reel(R.lead + R.n / 16 + .5); } const over = S.pt > R.lead + R.n / 16 + .5; /* 세 번째를 보면서 한마디、다 돌고 나서 마지막 한마디 */ if (S.pass === 2) { if (!S.told && S.pt > 2.2) { S.told = 1; COMM.say('n76', { room: 1, keep: 30, gap: .3 }); } if (S.told === 1 && S.end_ > .7) { S.told = 2; COMM.say('n77', { room: 1, keep: 30, gap: .3 }); } if (S.told === 2 && !COMM.busy()) S.still_ += dt; } S.z += (1.02 + .055 * S.pass - S.z) * Math.min(1, dt * .8); if (!over) return; if (S.pass === 2) { S.end_ += dt; return; } S.idle += dt; if (S.idle > .9 && !S.shown) { S.shown = 1; WAR.btn('reel', '다시 돌리기', { icon: 'reel', at: 'mid', key: 'KeyR', go: turn_ }); } if (S.idle > 12) turn_(); },
    draw() { const R = PROJ[S.pass], t = S.pt, T = R.lead + R.n / 16, n = Math.floor(S.t * 16), i = clamp(Math.floor((t - R.lead) * 16), 0, R.n - 1), dark = S.pass === 2 ? 1 - soft(0, .22, S.end_) : 1, on = t < 0 ? 0 : soft(0, .12, t) * dark, tail = t > T ? soft(0, .14, t - T) : 0; PLATE.room({ film: R.film, i: R.from + i, n, on, white: tail, lum: t < R.lead ? .78 : lerp(R.lum, .95, tail), lead: t < R.lead ? R.card : null, z: S.z, x: lerp(0, -.035, (S.z - 1.02) / .11), y: lerp(.004, -.030, (S.z - 1.02) / .11) }); } },
  /* 3번 の後。어머니 はもう 문 の前に立っていて、북쪽 を見ている */
  yard3: { talk: [[2.2, 'n32'], [7.0, 'n33']], sky: 1, cap: '양양', load: () => YANG.ready(), in() { quiet(1); const u = fight.us || [fight.me]; YANG.enter({ T: 13.5, mom: 'gate', near: [5.4, 7.6, .46, 3.4], mark: 0, press: 0, ships: [{ o: fight.me, v: 76, at: 4.4, dx: -2, y: 21, climb: 7, me: 1 }, ...(u[1] ? [{ o: u[1], v: 76, at: 5.2, dx: 19, dy: 6, y: 25, climb: 7.6 }] : [])] }); }, step(dt) { YANG.step(dt); }, cam: dt => YANG.cam(dt), mark: () => YANG.mark(), done: () => YANG.over(), out() { YANG.leave(); } },
  /* 1번 の後。해 질 녘 の 활주로 に、3機が順に降りる */
  dusk: { sky: 1, load: () => APRON.ready(), in() { quiet(0); APRON.enter(); }, step: dt => APRON.step(dt), cam: dt => APRON.cam(dt), mark: () => APRON.mark(), done: () => APRON.over(), out() { APRON.leave(); } },
  /* 끝。마당 から見上げる */
  gam: { sky: 1, cap: '1955년 10월, 양양', capX: .215, load: () => GAM.ready(), in() { quiet(0); GAM.enter(); }, step: dt => GAM.step(dt), cam: dt => GAM.cam(dt), mark: () => GAM.mark(), done: () => GAM.over(), out() { GAM.leave(); } },
  /* 숨은 끝。2機が続けて家を越え、田んぼの先で북 と 남 に分かれる */
  home_b: { sky: 1, cap: '1952년 1월 15일, 양양', load: () => YANG.ready(), in() { quiet(1); YANG.enter({ T: 23, ships: [{ o: fight.foe, v: 76, at: 3.1, dx: -9, y: 21, climb: 13.2, ease: .55, turn: -.130, from: 1.7, arc: 1.15, late: .5 }, { o: fight.me, v: 74, at: 3.7, dx: 4, y: 17, climb: 11.6, ease: .6, turn: .125, from: 1.6, arc: 1.15, me: 1 }] }); }, step(dt) { YANG.step(dt); }, cam: dt => YANG.cam(dt), mark: () => YANG.mark(), done: () => YANG.over(), out() { YANG.leave(); } },
  board_b: still({ a: 'g15a', b: 'g15c', tm: 'g15c_t', ink: 'g15c', at: 1.3, tail: 3.2, cap: '강릉', lamp: 1, z: [1.02, 1.045], x: [0, .010] }),
  let52b: still({ a: 'l52b', cap: '1952년 5월', tail: 13, z: [1.26, 1.26], x: [.088, -.094], y: [-.062, -.055], pan: 1 }),
  let52: still({ talk: [[1.4, 'n73'], [8.6, 'n74']], a: 'l52', cap: '1952년 5월', tail: 14, z: [1.26, 1.26], x: [.088, -.094], y: [-.062, -.055], pan: 1 }),
  g27: still({ a: 'g27a', b: 'g27b', tm: 'g27_t', ink: 'g27', at: 1.8, tail: 2.2, cap: '1953년 7월 27일, 강릉', z: [1.02, 1.045] }),
  g27b: still({ talk: [[2.6, 'n78']], a: 'g27c', b: 'g27d', tm: 'g27b_t', ink: 'g27b', at: 1.8, tail: 3.4, z: [1.02, 1.045] })
});
/* 英語と日本語では、絵に書いてある韓国語の読みを足す(fifty_en.js の gloss)。読みが画より長ければ、画も延ばす */
for (const [k, L] of Object.entries(window.FIFTY_WORDS?.gloss || {})) { const q = SHOTS[k], T = q.T, end = Math.max(0, ...L.map(w => w[1] < 99 ? w[1] : 0)); q.sub = [...(q.sub || []), ...L]; q.T = () => Math.max(typeof T === 'function' ? T() : T, end); }
/* 動き出しと止まりだけをなめらかに。間は同じ速さ */
const ease = x => { const a = .16; if (x < a) return x * x / (2 * a * (1 - a)); if (x > 1 - a) return 1 - (1 - x) * (1 - x) / (2 * a * (1 - a)); return (x - a / 2) / (1 - a); };
let ORDER = ['home', 'film', 'board', 'form', 'andong', 'strip'];

/* ---------- 進行 ---------- */
function begin(order, then) { if (order) ORDER = order; S.then = then || null; S.on = true; wet = 0; S.i = -1; S.seen = 1; root.classList.add('quiet'); SCENE.S.state = 'coda'; next(); }
const now = () => S.on ? SHOTS[ORDER[S.i]] : null;
/* 前の場所に残った、翼端の筋、煙、航跡、粒を消す */
const wipe = () => { trails = {}; soot = {}; paths = {}; bits.length = 0; for (const k in craft) for (const l of craft[k]?.leaks || []) l.T = null; };
/* 左下の時と所。同じ高さに出る字幕とぶつかるなら、はじめから字幕の上に置く */
const lift_ = (s, x) => { const r = x + g.measureText(s).width + 16; return (now()?.talk || []).reduce((u, [t, id]) => { if (t > 4.2) return u; const [l, h] = COMM.reach(id, { z: H < 480 ? 18 : 23, wide: .72 }); return l < r ? Math.max(u, h + 4) : u; }, 0); };
function next() { $('ffSkip').hidden = true; const a = now(); a?.out?.(); if (a?.talk) COMM.clear(); wipe(); S.i++; S.t = 0; S.black = 0; const b = now(); if (!b) return end(); S.talk = (b.talk || []).slice(); if (typeof b.in === 'function') b.in(); S.cap = b.cap ? { s: b.cap, t: 0 } : null; if (!b.sky) quiet(0); dirty = true; }
function end() { S.on = false; S.cap = null; quiet(0); clear(); const f = S.then; S.then = null; f ? f() : SCENE.finish(); }
function stop() { FOLEY.stop(); quiet(1); S.cap = null; if (!S.on) return; const a = now(); S.on = false; a?.out?.(); STRIP.dusk(); clear(); }
/* 1コマ進める。返す数は、空の計算の速さ */
function step(dt) { const q = now(); if (!q) return 1; S.t += dt; S.dt = dt; PLATE.tick(dt); if (S.cap) S.cap.t += dt; while (S.talk?.length && S.t >= S.talk[0][0]) COMM.say(S.talk.shift()[1], { room: 1, keep: 30, gap: .3 }); q.step?.(dt); const T = lasts(q); if ((q.done ? q.done() : S.t >= T) && !(q.talk && COMM.busy() && !q.brief && S.t < (T || S.t) + 6)) { next(); return step.call(null, 0); } return q.rate ? q.rate(dt) : q.sky ? 1 : 0; }
/* 画面を室内の絵で塗る。空の画の時は false。フィルムは、コマが替わった時だけ描き直す */
let held_ = null;
function plate() {
  if (typeof WAR !== 'undefined' && WAR.S.on && WAR.S.ask) WAR.take();
  if (SCENE.S.dark) { renderer.setRenderTarget(null); renderer.setClearColor(0, 1); renderer.clear(true, false, false); return true; } if (typeof WAR !== 'undefined' && WAR.S.on && WAR.S.lens) return lens_(WAR.S.lens); const q = now(); if (!q) return false; if (!q.sky) { q.draw(); return true; } if (!q.look) return false;
  const n = Math.floor(S.t * 16), F = q, t = S.t - F.lead; if (n === S.n) return true; S.n = n; const [a, b] = post.full; if (!held_ || held_.width !== a || held_.height !== b) { held_?.dispose(); held_ = new THREE.WebGLRenderTarget(a, b, { depthBuffer: false, generateMipmaps: false }); }
  const white = t < 0 ? 0 : t < .07 ? 1 : t > F_T() ? soft(0, .16, t - F_T()) : S.cutAt && Math.abs(t - S.cutAt) < .06 ? .8 : 0; if (t >= 0 && t <= F_T() + .2) { SCENE.S.to = held_; paintSky(); SCENE.S.to = null; if (t <= F_T()) ROLL.grab(held_.texture); }
  if (F.hidden) { renderer.setRenderTarget(null); renderer.setClearColor(0, 1); renderer.clear(true, false, false); return true; }
  PLATE.film(held_.texture, { n, on: t > F_T() + F.tail - .10 ? 0 : 1, white, slip: t > F_T() ? .06 * Math.sin(n * 2.1) * soft(0, .3, t - F_T()) : 0, lead: t < 0 ? PLATE.T[S.film.card || 'lead'] : null }); return true;
}
/* 任務の景色を、フィルムとして写す。L: { k 0 白黒の4:3 〜 1 いつもの画面, t 秒 } */
function lens_(L) { const [a, b] = post.full; if (!held_ || held_.width !== a || held_.height !== b) { held_?.dispose(); held_ = new THREE.WebGLRenderTarget(a, b, { depthBuffer: false, generateMipmaps: false }); } const n = Math.floor(L.t * 16); if (L.k < .22 && n === L.n) return true; L.n = n; SCENE.S.to = held_; paintSky(); SCENE.S.to = null; PLATE.film(held_.texture, { n, on: L.on ?? 1, white: L.white || 0, wide: L.k, lead: L.card && L.t < .75 ? PLATE.T[L.card] : null }); return true; }
const F_T = () => S.film.T, paintSky = () => skyPaint();
/* ---------- 用意。表紙を見ている間に、絵と音を取り寄せ、1度ずつ見えない所に描いて、GPU の用意まで済ませる ---------- */
const rest = ms => new Promise(r => setTimeout(r, ms));
let busy = null;
/* 並べた画に要る物だけを取り寄せる */
const ready = async L => { FOLEY.load(); const K = [...new Set(L.flatMap(k => SHOTS[k]?.need || []))], N = L.flatMap(k => SHOTS[k]?.inks || []); await Promise.all([K.length && PLATE.fill(K), N.length && FOLEY.more(N), ...L.map(k => SHOTS[k]?.load?.())]); };
const prep = () => busy || (busy = (async () => {
  await rest(300); FOLEY.load(); await PLATE.fill(); if (!S.built) { await YANG.ready(); await rest(60); await STRIP.load(); for (const G of [YANG, STRIP]) { while (!calm_()) await rest(200); probe(G); await rest(90); } S.built = true; } S.ready = true;
})().catch(e => console.warn('coda', e.message)).finally(() => { busy = null; }));
/* 室内の絵を下ろす。次に始めた時に、また開く */
const clear = () => { S.ready = false; PLATE.free(); };
/* 止まっても目立たない時。表紙、次を取り寄せている暗い画面、始まりの、まだ遠い間、落とされた直後、当たって見送っている間 */
const calm_ = () => { const s = SCENE.S, P = fight?.play; return s.state === 'cover' || s.dark || s.dead > 0 || s.state === 'coda' && P?.t > 3 || P?.beat === 'in' && P.t < 3.5; };
function probe(G) { if (S.on) return; const [a, b] = post.full, T = new THREE.WebGLRenderTarget(a, b, { depthBuffer: false }), land = world.group.visible; world.group.visible = false; G.peek(true); SCENE.S.to = T; try { skyPaint(); } finally { SCENE.S.to = null; G.peek(false); world.group.visible = land; T.dispose(); post.cut(); } }
/* 左下の、時と所 */
function hud() { if (S.on) { now()?.mark?.(); if (now()?.talk) {
    /* 말이 나오는 동안, 화면 아래를 어둡게 해서 칠판이나 종이의 글씨와 겹쳐도 읽히게 한다 */
    const low = H < 480, c = COMM.S.cur; S.band = (S.band || 0) + ((c && c.t < c.T + .1 ? 1 : 0) - (S.band || 0)) * .12; if (S.band > .01) { const h = low ? 92 : 128, q = g.createLinearGradient(0, H - h, 0, H); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.52, `rgba(0,0,0,${.58 * S.band})`); q.addColorStop(1, `rgba(0,0,0,${.78 * S.band})`); g.fillStyle = q; g.fillRect(0, H - h, W, h); }
    COMM.subtitle(H - (low ? 25 : 44), { z: low ? 18 : 23, wide: .72, bare: 1 }); } for (const [a, b, s, u, v, ink] of now()?.sub || []) { const [x_, y_] = u ? PLATE.at(u, v) : [W / 2, H - 26], k = soft(a, a + .5, S.t) * (1 - soft(b - .5, b, S.t)); if (k > 0) { g.globalAlpha = k; g.font = `500 17px ${KR}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.shadowColor = ink ? 'transparent' : 'rgba(0,0,0,.9)'; g.shadowBlur = ink ? 0 : 8; g.fillStyle = ink ? 'rgba(44,26,16,.92)' : 'rgba(255,255,255,.96)'; g.fillText($k(s), x_, y_); g.shadowBlur = 0; g.globalAlpha = 1; } } } const c = S.cap; if (!c || !S.on) return; const T = 4.2, a = clamp((c.t - .55) / .5, 0, 1) * clamp((T - c.t) / .6, 0, 1); if (a <= 0) return; g.globalAlpha = a; g.font = `500 15px ${KR}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const x = Math.max(26, SL + 18) + (now()?.capX || 0) * W, y = H - 24 - (c.up ??= lift_($k(c.s), x)); g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 8; g.fillStyle = 'rgba(255,255,255,.94)'; g.fillText($k(c.s), x, y); g.shadowBlur = 0; g.globalAlpha = 1; }
return { S, SHOTS, begin, step, plate, hud, tape, stop, next, now, quiet, ready, get id() { return S.on ? ORDER[S.i] : ''; }, skip() { const q = now(); if (!q || q.hidden) return false; FOLEY.stop(); next(); return true; }, cam: dt => { const q = now(); return !!q?.cam && q.cam(dt) !== false; }, firing: () => !!now()?.fire && now().fire(), prep };
})();
