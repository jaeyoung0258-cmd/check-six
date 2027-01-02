'use strict';
/* ==================================================================
   飛行シミュレーション(3D)。実物の大きさ・実時間。描画と入力には依存しない
   座標は x=東, y=上, z=南。単位は m, m/s, rad, 秒。機体座標は x=前, y=上, z=右
   大気・推力・抗力は aero.js、機体ごとの数値は aircraft.js
   ================================================================== */
const STEP = 1 / 120, LIMIT = 150, PI = Math.PI, DEG = PI / 180;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const kmh = v => Math.round(v * 3.6);

/* 3要素配列のベクトル */
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const mad = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const flat = (a, f) => norm(mad(a, f, -dot(a, f)));                 // f に垂直な成分(単位)
const spin = (v, k, t) => { const c = Math.cos(t), s = Math.sin(t), x = cross(k, v), d = dot(k, v) * (1 - c); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
const between = (a, b) => Math.acos(clamp(dot(a, b), -1, 1));
const horiz = d => norm([d[0], 0, d[2]]);
const UP = [0, 1, 0];
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * PI * r());
const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

let groundAt = () => 0, HILL = 900;           // 地形の高さと、これより上では弾と地面の当たりを見ない高さ。world.js や peaks.js が差し替える

/* o.fit は部位ごとの残り(1=無傷, 0=使えない) */
function makePlane(type, pos, dir, V) {
  const f = norm(dir), u = flat(UP, f), p = AIRCRAFT[type], R = ROUNDS[p.guns[0].kind]; if (!p.sight) p.sight = { v: R.v, k: R.k };
  return {
    type, p, pos, f, u, cu: u, nose: f, V, M: 0, n: 1, w: 0, aoa: 0, Vs: 60, best: bestAt(p, pos[1]), nAv: 5, nSus: 2, ps: 0, ground: 0, age: 0,
    thr: 1, brk: 0, strain: 0, shake: 0, stall: 0, stallT: 0, stalls: 0, spin: 0, save: 0,
    hp: 100, soft: 1, fire: 0, burned: 0, why: '', fit: { engine: 1, wingL: 1, wingR: 1, tail: 1, pilot: 1 }, took: {},
    guns: p.guns.map(g => ({ g, ammo: g.rounds, t: 0, k: 0, warm: 0 })), ammo: p.ammo, fired: 0, hits: 0, firing: false,
    msl: null, flares: 0, flareT: 0, move: null,
    alive: true, crashed: false, trace: [], sx: 0, sy: 0, assist: 0, ai: { mode: 'merge', t: 0, nx: 0, ny: 0 },
    tgt: null, chaser: null, chaseT: 0, hitBy: null, kills: 0
  };
}
/* 隊の中での立場。team: 0 = 味方, 1 = 相手  slot: 表示と記録の見出し  tag: 誰がしたことか(me 自分 / mate 僚機 / foe 相手) */
const enlist = (o, team, no, skill) => Object.assign(o, { team, no, skill, slot: no === 1 ? team ? 'foe' : 'me' : (team ? 'f' : 'm') + no, tag: team ? 'foe' : no === 1 ? 'me' : 'mate' });

/* ------------------------------------------------------------------
   1ステップ飛ばす
   c.L    : 欲しい揚力ベクトル(G)。機体はロールして引き、これに合わせる
   c.top  : L の代わりにロールの目標にする向き(背面にせず押す時に使う)
   c.roll, c.pull : 直接操縦(-1..1)
   c.easy : 速度を保てるGまでに抑える
   c.fine : 小さな向き直し(rad/s)。ラダーで合わせる分
   c.hang : 揚力を使わずに浮いている。その間は、遅くても失速しない(ストールターン)
   c.aim  : 機動のうち、相手を狙っている段。照準の補助を使ってよい
   c.still: 操縦桿を戻した時。逆に少し当てて、ロールをすぐ止める
   c.brake: 1で減速(スロットルを絞りエアブレーキを開く)。c.thr は推力 0..1
   ------------------------------------------------------------------ */
function fly(o, c, dt, rnd) {
  const p = o.p, h = o.pos[1], rho = density(h), W = p.m * (o.heft || 1) * G0, M = o.M = o.V / soundV(h), S = p.S * (.80 + .10 * (o.fit.wingL + o.fit.wingR));
  const q = .5 * rho * o.V * o.V * S, ias = o.V * Math.sqrt(rho / 1.225) * 3.6, CLm = clMax(p, M) * (o.lift || 1), aero = q * CLm / W;
  const Vs = o.Vs = Math.sqrt(2 * W / (rho * S * clMax(p, .25)));
  // 引けるG:揚力の限界、機体の強度、操縦者の耐G(長く引くと目がくらみ、耐えられるGまで落ちる)
  const body = lerp(p.nMax, Math.min(p.nMax, p.tol - .4), smooth((o.strain - .55) / .45)), nAv = o.nAv = clamp(aero, 0, body);
  o.strain = clamp(o.strain + (o.n > p.tol ? (o.n - p.tol) / 14 : -.11) * dt, 0, 1);
  if ((o.age++ & 7) === 0) { o.nSus = Math.max(1, sustainedG(p, h, o.V, o.fit.engine)); o.best = bestAt(p, h); }
  let f = o.f, u = o.u;
  const r = cross(f, u), yp = mad(UP, f, -f[1]);                    // yp: 重力を打ち消すのに要る揚力(G)

  // ロールと荷重の指令
  const deep = clamp(Math.abs(o.n) / Math.max(.6, aero), 0, 1.2), rate = curve(p.roll, ias) * DEG * (1 - .45 * deep * deep) * clamp(o.V / Vs - .35, .25, 1);
  let wCmd, nCmd;
  if (c.L) {
    const T = c.top || c.L, phi = len(T) > .12 ? Math.atan2(dot(T, r), dot(T, u)) : 0;
    wCmd = clamp(phi * 4.2 - o.w * .12, -rate, rate); nCmd = dot(c.L, u);
    if (!c.top && nCmd < 0) nCmd = 0;                               // 裏返る途中は抜いて回す
  } else {
    const n0 = dot(yp, u), k = c.pull, top = c.easy ? Math.min(nAv, Math.max(1.1, o.nSus)) : nAv;
    wCmd = c.roll * rate; nCmd = k >= 0 ? n0 + (top - n0) * Math.pow(k, 1.25) : n0 + (n0 - p.nMin) * k;
  }
  wCmd += (o.fit.wingL - o.fit.wingR) * -.35;                       // 片翼が傷むとそちらへ傾く
  if (o.stall) { wCmd = wCmd * .2 + o.spin; nCmd = Math.min(nCmd, aero * .7); }
  nCmd = clamp(nCmd, Math.max(p.nMin, -aero * .6), nAv);
  o.w += (wCmd - o.w) * (1 - Math.exp(-dt / (p.rollT * (c.still ? .45 : 1))));
  const on = p.gOn * (.35 + .65 * o.fit.tail) * (Math.abs(nCmd) > Math.abs(o.n) ? 1 : 1.8);
  o.n += clamp((nCmd - o.n) * 9, -on, on) * dt; o.n = Math.min(o.n, Math.max(aero, .1));

  // 推力(エンジンごとに立ち上がりが違う)と抗力
  const want = c.brake ? .06 : c.thr ?? 1, up = p.engine === 'prop' ? 1.6 : p.engine === 'jet' ? .24 : .6;
  o.thr += clamp(want - o.thr, -(p.engine === 'jet' ? .7 : 1.6) * dt, up * dt); o.brk += clamp((c.brake ? 1 : 0) - o.brk, -2.2 * dt, 1.6 * dt);
  const CL = o.n * W / q, T = thrustOf(p, h, o.V, M) * o.thr * o.fit.engine * (o.push || 1);
  const CD = dragCoef(p, M, CL, CLm) + p.brake * o.brk + (p.engine === 'prop' ? .024 * (1 - Math.min(1, o.thr * 3)) : 0) + (o.stall ? .10 : 0) + (o.p.vne < ias ? .05 * (ias / p.vne - 1) * 8 : 0) + .012 * (2 - o.fit.wingL - o.fit.wingR);
  const acc = (T - q * CD) / W - f[1]; o.ps = (acc + f[1]) * o.V; o.V = Math.max(22, o.V + G0 * acc * dt);

  // 進行方向を曲げる
  let turn = mul(sub(mul(u, o.n), yp), G0 / o.V);
  if (c.fine && !o.stall) turn = add(turn, c.fine);
  if (o.stall) turn = mad(turn, yp, -.10);
  const f2 = norm(mad(f, turn, dt));
  o.cu = flat(o.cu, f2); u = spin(flat(u, f2), f2, o.w * dt); f = f2; o.f = f; o.u = u;
  const aim = clamp(CL / CLm, -.6, 1.05) * p.aMax * DEG + (o.stall ? .12 : 0);
  o.aoa += (aim - o.aoa) * (1 - Math.exp(-dt * 9)); o.nose = norm(add(mul(f, Math.cos(o.aoa)), mul(u, Math.sin(o.aoa))));
  o.pos = mad(o.pos, f, o.V * dt); o.shake = smooth((Math.abs(o.n) / Math.max(.6, aero) - .80) / .2) * smooth(ias / 260);

  // 失速
  if (!o.stall && o.V < Vs * (c.hang ? .45 : .97)) { o.stall = 1; o.stallT = 0; o.stalls++; o.spin = p.snap * (rnd() < .5 ? -1 : 1); }
  else if (o.stall) { o.stallT += dt; o.spin *= 1 - .5 * dt; if (o.stallT > 1 && o.V > Vs * 1.14) o.stall = 0; }
  o.ground = groundAt(o.pos[0], o.pos[2]);
  if (o.pos[1] <= o.ground + 1.5) { o.pos[1] = o.ground + 1.5; o.alive = false; o.crashed = true; }
}

/* 旋回中の推力。角速度のいちばん高い速度を超えたら絞って、大回りになるのを防ぐ */
const holdSpeed = (o, V, n) => n < 2.5 ? 1 : clamp(1 - (V / o.best.vs - 1.05) * 7 * smooth((n - 2.5) / 1.5), .05, 1);

/* 機首を向けたい方向 D → 揚力ベクトル。top は使ってよいG、lead は目標の角速度(rad/s) */
function toward(o, D, top, lead) {
  const e = mad(D, o.nose, -dot(D, o.nose)), ang = between(D, o.nose), yp = mad(UP, o.f, -o.f[1]), lim = Math.max(1.05, Math.min(top, o.nAv));
  let w = len(e) > 1e-3 ? mul(flat(e, o.f), ang * 2.6 * o.V / G0) : [0, 0, 0]; if (lead) w = mad(w, mad(lead, o.f, -dot(lead, o.f)), o.V / G0);
  const s = len(w); if (s < 1e-3) return yp; const d = mul(w, 1 / s), b = dot(yp, d);
  return mad(yp, d, Math.min(s, -b + Math.sqrt(Math.max(0, b * b + lim * lim - dot(yp, yp)))));
}
/* 小さなずれを詰める分(rad/s) */
const trim = (o, D, k, cap) => { const e = mad(D, o.nose, -dot(D, o.nose)), l = len(e); return l > 1e-5 ? mul(e, Math.min(k, cap / l)) : [0, 0, 0]; };

/* 地面に突っ込みそうなら引き起こしの揚力を返す。dip: 下げている時、この秒数の後には機首を起こすと見て、先の地形を調べる(低い相手を狙うため) */
function saveFrom(o, hard = .82, more = 0, dip = 9) {
  const f = o.f, n = Math.max(1.25, Math.min(o.nAv, o.p.tol + .6) * hard), cosg = Math.sqrt(1 - f[1] * f[1]), roll = Math.max(0, -o.u[1]) * .9 + .55;
  const need = f[1] < 0 ? o.V * o.V / (G0 * (n - cosg * .5)) * (1 - cosg) * 1.1 - f[1] * o.V * roll + 60 + more : 25 + more * .3;
  let low = o.pos[1] - o.ground < need;
  for (const t of dip < 9 ? [.4, .8, 1.5, 3, 5] : [1.5, 3, 5]) { const q = mad(o.pos, f, o.V * t); if (f[1] < 0 && t > dip) q[1] -= f[1] * o.V * (t - dip); if (q[1] - groundAt(q[0], q[2]) < (t < 1 ? 16 : 40)) low = true; }      // 低い標的を狙う時は、すぐ先の尾根も見る
  return low ? mul(flat(UP, f), Math.max(1.2, o.nAv)) : null;
}

/* ------------------------------------------------------------------
   プレイヤーの操縦。ix: 右+, iy: 機首上げ+(どちらも -1..1)
   auto  : 傾きは機体に任せる。左右を押せばその向きへ旋回する
   direct: 左右はロール、上下は引き/押し
   seat  : direct と同じ操縦に、地面への突っ込みを防ぐ補助を付けた物(操縦席の視点用)
   easy  : 速度を保てるGまでに抑えて引く
   ------------------------------------------------------------------ */
function levelFrame(o, iy, dt) {              // 画面と操縦の「上」。ゆっくり水平に戻る
  const f = o.f, yp = mad(UP, f, -f[1]), c = len(yp); if (c < .12) return;
  const up = mul(yp, 1 / c), r = cross(f, up), a = Math.atan2(dot(o.cu, r), dot(o.cu, up));
  const k = (Math.abs(a) < 1.6 ? 1.7 : .9 * (1 - Math.min(1, Math.abs(iy)))) * c * c;
  o.cu = spin(o.cu, f, -a * (1 - Math.exp(-k * dt)));
}
/* 触って飛ばす時の手助け(k.help、0〜1。指を離している間に使ってよい G の割合)。画面では hands.js が渡す
   指を離せば、力を抜いたまま表적を追う。表적の方へ倒せば、倒した深さで表적へ向かい、行き過ぎずに照準まで運んでそこで止める。ほかへ倒せば、そのとおりに飛ぶ
   o.guide: w 手助けの深さ  lock 照準に着いた時の指の向き(同じ向きに倒したままなら離れない)  free 自分から離れた */
const pureFrom = (w, o, s) => w && o.msl?.n > 0 && o.msl.K.pure && s.tail > 1.3 && !(w.quiet > w.t) ? o.msl.K.pure : 1100;      // 機銃の狙い(相手の少し先)へ移る距離。後ろからしか捉えられないミサイル(halls.js の OLD)が残っていれば、もっと近付いてから
function guide(o, t, s, c, k, ix, iy, m, dt, w) {
  const G = o.guide || (o.guide = { w: 0, lock: null, free: false, of: t }), off = w && k.help >= 1 ? AMMO.away(w, o) : null, run = off ? { D: off, off: 1 } : w && t.p?.surf ? runIn(w, o, t, s) : null, low = t.pos[1] - t.ground < 320, own = run ? null : w?.play?.track?.(o, t, s), D0 = run ? run.D || o.nose : own ? own : low && s.r > Math.max(650, s.vc * 4.2) ? (h => norm([h[0], clamp((t.pos[1] + 40 + clamp((s.r - 500) * .15, 0, 420) - o.pos[1]) / (o.V * 3.5), -.45, .3), h[2]]))(horiz(s.dir)) : s.r > pureFrom(w, o, s) ? s.dir : s.a, e = mad(D0, o.nose, -dot(D0, o.nose)), el = between(D0, o.nose), idle = m < .04; if (G.of !== t) { G.of = t; G.lock = null; G.free = false; }
  const E = len(e) > 1e-3 ? norm(flat(e, o.f)) : o.cu, x = idle ? 0 : ix / m, y = idle ? 0 : iy / m, q = idle ? 1 : dot(add(mul(cross(o.f, o.cu), x), mul(o.cu, y)), E); let W;
  if (idle || k.help >= 1) { G.lock = null; G.free = false; W = 1 - smooth((m - .12) / .30); }      // 따라가기 を押している間は、倒せば自分の操縦、離せばまた追う
  else {
    if (G.lock && (x * G.lock[0] + y * G.lock[1] < .55 || el > .42)) { G.free = el < .42; G.lock = null; } if (G.free && el > .30) G.free = false;
    if (!G.lock && !G.free && el < .09 && q > -.2) G.lock = [x, y]; W = G.lock ? 1 : G.free ? 0 : smooth((q - .30) / .42);
  }
  G.w += clamp(W - G.w, -dt * (k.help >= 1 ? 14 : 7), dt * (idle ? 2.4 : 8)); if (G.w < (c.L ? .02 : .5)) return;      // 操縦席からは、手助けが深くなった時だけ替わる
  let D = D0; const M = w?.play?.chase ? null : missOf(o, t); if (M) D = norm(add(D, mul(M, .9))); const room = o.pos[1] - o.ground, floor = clamp((t.pos[1] - t.ground) * .7, 45, 240) + Math.max(0, -o.f[1]) * o.V * (low ? 1 : 2); if (room < floor * 2) { const lo = lerp(.16, -.5, clamp((room - floor * .6) / (floor * 1.4), 0, 1)); if (D[1] < lo) D = norm([D[0], lo, D[2]]); }
  // 遅くなり過ぎたら、機首を下げて速さを取り戻しながら回る。余っていれば、上へ逃がしながら回る。ミサイルで捉えに行く間は、どちらもしない(機首が相手から外れて、いつまでも捉えられない)
  if (!run && !k.seek && !w?.play?.chase && (el > .35 || s.r > 900)) { const q = o.V / o.best.vs, y = q < .95 ? -Math.min(.42, (.95 - q) * 2.2) * clamp((room - 260) / 400, 0, 1) : q > 1.12 && o.pos[1] - t.pos[1] < 200 ? Math.min(.30, (q - 1.12) * .9) : 0; if (y) D = norm([D[0], Math.min(D[1], y < 0 ? .06 : 9) + y, D[2]]); }
  const top = idle || k.help >= 1 ? Math.min(o.reins || 99, 1 + Math.max(.6, ((o.bold ? reach(o) : thrifty(o)) - 1) * k.help * (o.lift || 1))) : Math.max(1.6, 1 + Math.pow(m, 1.15) * (o.nAv - 1)), L = run?.L || toward(o, D, off ? Math.max(top, o.nAv * .9) : top, !off && (run || s.r < 1500) && el < .6 ? losRate(o, t, s) : null); c.L = c.L ? add(mul(c.L, 1 - G.w), mul(L, G.w)) : L; c.still = 0; if (G.w > .5) { c.top = run && !run.aim ? run.top : null; if (run?.aim) upright(o, c); }
  if (off) { if (k.thr === undefined) { c.thr = 1; c.brake = 0; } return; }      // 弾が切れて離れる間は、全開で逃げる
  if (run && k.thr === undefined) easeIn(o, c);
  if (k.thr !== undefined) { if (o.V < o.Vs * 1.5 && D[1] > 0 && c.L) c.L = mul(c.L, clamp(o.V / (o.Vs * 1.6), .5, 1)); }      // 推力を自分で決めている時は、口を出さない
  else if (o.V < Math.max(o.Vs * 1.5, o.best.vs * .58)) { c.thr = 1; c.brake = 0; if (D[1] > 0 && c.L) c.L = mul(c.L, clamp(o.V / (o.Vs * 1.6), .5, 1)); }      // 遅すぎる時は、追うより速さを取り戻す
  else if (s.tail > 1.8 && s.off < 1 && s.r < 950) { const dv = s.vc - clamp((s.r - 170) * .12, -8, 75); if (dv > 5) c.thr = Math.min(c.thr, clamp(.6 - dv / 26, .05, 1)); if (dv > 17) c.brake = 1; }      // 後ろに付いたら、追い越さない速さに合わせる
}
/* 人どうしの戦いで 따라가기 が使う G(o.bold)。いちばん良く回り続けられる速さか、いちばん急に回れる速さの、どちらか遅い方を超えていれば、余った速さを使って急に回る。速い機体ほど損をしないように */
const reach = o => { const v = Math.min(o.best.vs, o.best.vc); return lerp(o.nSus * 1.02, o.nAv, smooth((o.V - v * .95) / (v * .22))); };
/* 自動の引き金。撃てば当たる相手がいる間だけ引く */
function autoGun(w) {
  const me = w.me, K = me.p.sight; if (!me.alive || !me.ammo || !w.hot || w.over || w.cleared) return false; if (w.net && !w.net.duo) return DUEL.auto(w); for (const L of [w.them, w.wards]) for (const o of L) if (o.alive && o.team) { const r = len(sub(o.pos, me.pos)); if (r > K.v * 1.0 || r > 900) continue; const s = aimAt(me, o, 0); if (s.off < .7 && s.err < (K.gate || 1.3) * 1.15 / s.r + .004) { me.trig = w.t + .16; break; } }
  return me.trig > w.t;
}
function pilot(o, t, k, mode, dt, w) {
  const s = w && t.p?.surf ? bearOn(w, o, t) : aimAt(o, t, 0); if (k.seek) { s.a = s.dir; s.err = s.off; }      // k.seek: ミサイルで捉えに行く。機銃の狙い(相手の少し先)ではなく、相手そのものへ機首を向ける
  const c = { fire: k.fire, brake: k.brake, easy: k.easy, msl: k.msl, flare: k.flare, thr: k.thr ?? holdSpeed(o, o.V, o.n) };
  // 押し続けるほど深く効く。離す・逆に入れる時は速く戻る
  const ease = (v, x) => { const q = (Math.abs(x) < Math.abs(v) || x * v < 0 ? 8 : k.quick || 2.4) * dt; return v + clamp(x - v, -q, q); };
  const ix = o.sx = ease(o.sx, k.x), iy = o.sy = ease(o.sy, k.y), m = Math.min(1, Math.hypot(ix, iy));
  o.save = 0; let own = false;
  if (o.move) {                               // 戦闘機動。新しく方向キーが入ったら操縦者に返す
    const m = o.move, h = m.held, q = k.quick ? .5 : .3; if (Math.abs(k.x) < q) h.x = 0; if (Math.abs(k.y) < q) h.y = 0;      // 触っている時は、指が少し触れただけでは止めない
    const push = (Math.abs(k.x) > q && Math.sign(k.x) !== Math.sign(h.x)) || (Math.abs(k.y) > q && Math.sign(k.y) !== Math.sign(h.y)); m.hand = push ? (m.hand || 0) + dt : 0; own = push && m.hand < (m.id === 'boom' && !m.st ? BOOM.hand : .35);      // 少し触れただけなら止めない。離せば続きから飛ぶ。急降下攻撃は、突っ込む間に狙われて避けても続ける。引き起こしの間は、すぐ返す
    if (push && !own || o.stall || !o.alive) { endMove(w, o, m.on || t, o.stall ? 'stall' : 'hand'); own = false; }
    else if (!own) { const q = flyMove(o, m.on || t, m, w, dt); if (m.ev && m.st !== m.st_) { m.st_ = m.st; m.ev.marks.push([m.st, w.t]); } if (!q) endMove(w, o, m.on || t, 'done'); else if (q.chase) { own = true; k = { ...k, help: 1, thr: 1 }; c.thr = 1; } else { c.L = q.L; c.top = q.top; c.fine = q.fine; c.hang = q.hang; c.aim = q.aim; c.thr = q.thr; c.brake = k.thr === undefined && k.brake || q.brake; o.sx = o.sy = 0; } }
  }
  if (o.move && !own) { if (mode === 'auto') levelFrame(o, 0, dt); else o.cu = o.u; const up = o.move.tight ? o.skim(o) : o.move.id !== 'splits' && (o.move.id === 'boom' ? saveFrom(o, .74, 25, 1.4) : saveFrom(o, .88)); if (up && !o.stall) { o.save = 1; c.L = up; c.top = null; c.fine = null; c.brake = 0; } }      // スプリットSは、始める前に高さを確かめてある
  else if (mode !== 'auto') { c.roll = ix * .78; c.still = !k.x; c.pull = iy; o.cu = o.u; if (k.help && t.alive && !o.stall) guide(o, t, s, c, k, ix, iy, m, dt, w); const up = mode === 'seat' && (t.p.surf ? saveFrom(o, .80, -32 + brow(o, t), 1.1) : saveFrom(o, .78)); if (up && !o.stall && !(iy > .5 && o.u[1] > .35)) { o.save = 1; c.L = up; c.brake = 0; } }
  else {
    levelFrame(o, iy, dt);
    const f = o.f, u = o.cu, r = cross(f, u), yp = mad(UP, f, -f[1]), top = k.easy ? Math.min(o.nAv, Math.max(1.1, o.nSus)) : o.nAv;
    if (m < .02) { c.L = yp; if (len(yp) < .12) c.L = mul(o.u, .1); }
    else if (iy < 0 && Math.abs(ix) < .4 * -iy) {                   // 下げは背面にせず押す。急降下の角度で止める
      c.L = mad(yp, u, iy * (1 - o.p.nMin) * (u[1] > 0 ? clamp((f[1] + .95) / .25, 0, 1) : 1)); c.top = u;
    } else {
      const w = norm(add(mul(r, ix), mul(u, iy))), nT = 1 + Math.pow(m, 1.25) * (Math.max(1.02, top) - 1), b = dot(yp, w);
      c.L = mad(yp, w, -b + Math.sqrt(Math.max(0, b * b + nT * nT - dot(yp, yp))));
    }
    if (k.help && t.alive && !o.stall) guide(o, t, s, c, k, ix, iy, m, dt, w);
    const up = o.skim ? o.skim(o) : t.p.surf ? saveFrom(o, .80, -32 + brow(o, t), 1.1) : k.help ? w && w.net && !w.net.duo ? saveFrom(o, .56, 80, 1.3) : saveFrom(o, .70, 20, 1.3) : saveFrom(o); o.save = up && !o.stall ? 1 : 0; if (o.save) { c.L = up; c.top = null; }      // 人どうしの戦いは低い所まで回り合い、輪が閉じて一気に詰めた勢いのまま海へ落ちることがあったので、早めに起こす
  }
  // 照準の補助:照準がほぼ合っていれば、機体の出せるGの範囲で相手を追い続ける。実機の操縦桿のような細かい入力の代わり。機動の間は、相手を狙う段(c.aim)だけ。そうしないと、後ろに付いている時に押した機動が始まらない
  o.hold = 0;
  if (o.assist && (!o.move || own || c.aim) && !(w && w.dry && o === w.me) && t.alive && s.r < (t.p.surf ? 1700 : 1000) && !o.save && !o.stall) {
    const cone = (.055 + 9 / Math.max(120, s.r)) * (o.grip || 1) * (o.edge || 1) * (o.aid ?? 1), e = sub(s.a, mul(o.nose, dot(s.a, o.nose))), against = m > .45 && dot(norm(e), norm(add(mul(cross(o.f, o.cu), ix), mul(o.cu, iy)))) < -.35;
    if (s.err < cone && !against) {
      const a = o.hold = o.assist * smooth((1 - s.err / cone) * 2.2) * (k.fire ? 1 : .8), rate = losRate(o, t, s);
      const D = norm(add(s.a, add(mul(cross(o.nose, o.u), Math.sin(o.age * .031) * .0016 + Math.sin(o.age * .0117) * .0014), mul(o.u, Math.sin(o.age * .023 + 1) * .0014))));
      const L = toward(o, D, o.nAv, rate); if (c.L) { c.L = add(mul(c.L, 1 - a), mul(L, a)); if (a > .5) { c.top = null; if (t.p.surf) upright(o, c); } } else if (a > .35 && (k.fire || m < .35)) c.L = L;      // 直接操縦でも、撃つ間は照準を保つ
      c.fine = mul(trim(o, D, 2.6, .045), a);
    }
  }
  if (w && w.duty && w.duty.kind === 'shadow') stay(w, o, c, k);      // 식별 임무(station.js)
  return c;
}

/* ------------------------------------------------------------------
   射撃
   ------------------------------------------------------------------ */
/* o から t を撃つ時の向き a。弾の減速・落下、相手の旋回まで入れて解く。lag は反応の遅れ(秒) */
function aimAt(o, t, lag, still) {
  const tr = t.trace, s = lag && tr.length ? tr[Math.max(0, tr.length - 1 - Math.round(lag / STEP))] : t, R = o.p.sight;
  const tk = t.tk || 1, tv = mul(s.f, s.V * tk), P = add(sub(mad(s.pos, tv, lag), o.pos), [0, t.p.surf ? t.p.tall * .4 : 0, 0]), r = len(P) || 1, dir = mul(P, 1 / r), own = mul(o.f, o.V);
  const ta = still ? [0, G0, 0] : add(mul(s.u, s.n * G0 * tk * tk), [0, 0, 0]), k = R.k * density(o.pos[1]) / 1.225, vb = R.v + o.V * .9;
  let T = r / R.v, q = P;
  for (let i = 0; i < 4; i++) { const L = Math.log(1 + k * vb * T) / (k * vb); q = mad(add(P, mul(sub(tv, own), T)), ta, .5 * T * T); q = add(q, mul(own, T - L)); T = Math.min(4, (Math.exp(k * vb * len(q) / R.v) - 1) / (k * vb)); }
  const a = norm(q);
  return { r, dir, a, T, dh: P[1], tv, off: between(o.nose, dir), err: between(o.nose, a), tail: between(s.nose, mul(dir, -1)), vc: dot(sub(own, tv), dir) };
}
/* 照準方向の角速度(rad/s) */
const losRate = (o, t, s) => { const v = sub(mul(t.f, t.V * (t.tk || 1)), mul(o.f, o.V)); return mul(mad(v, s.dir, -dot(v, s.dir)), 1 / Math.max(60, s.r)); };

function shoot(w, o, trigger, dt) {
  trigger = trigger && w.hot && !o.stall && o.alive && !w.over; if (o === w.me) trigger = AMMO.pull(w, o, trigger, dt); o.firing = !!(trigger && o.ammo > 0);
  const x = w.net && o.firing && !w.net.duo ? DUEL.bore(w, o) : o.nose, z = cross(o.nose, o.u), y = cross(z, x), wide = o.tight ?? 1; let left = 0; if (o.tk) dt *= o.tk;
  if (o.firing) { if (!o.run || w.t - o.run.t1 > .5) { o.run = { t: w.t, t1: w.t, k: 'gun', by: o.tag, who: o, n: 0, hits: 0, dmg: 0 }; w.events.push(o.run); } o.run.t1 = w.t; }
  for (const G of o.guns) {
    const g = G.g, R = ROUNDS[g.kind], pair = g.n > 1; left += G.ammo;
    G.warm = clamp(G.warm + (o.firing ? 1 : -2) * dt / (g.kind === 'm61' ? .4 : .04), 0, 1);
    if (!o.firing || !G.ammo) { G.t = Math.min(G.t, .9); continue; }
    G.t += dt * g.rps * g.n * G.warm;
    while (G.t >= 1 && G.ammo > 0) {
      G.t--; G.ammo--; left--; o.fired++; o.run.n++; G.k++;
      const i = G.k % g.n, side = pair ? (i & 1 ? 1 : -1) : 1, row = pair ? (i >> 1) : 0, at = [g.at[0], g.at[1] + (g.kind === 'm3' ? row * .26 - .26 : 0), pair ? side * (Math.abs(g.at[2]) + (g.kind === 'm2' ? row * .22 : 0)) : g.at[2]];
      const m = add(o.pos, add(mul(x, at[0]), add(mul(y, at[1]), mul(z, at[2])))), c = 1 / (g.conv || 500);
      const d = norm(add(x, add(mul(z, -at[2] * c + gauss(w.rnd) * R.sig * wide), mul(y, -at[1] * c + gauss(w.rnd) * R.sig * wide))));
      const b = { by: o, run: o.run, R, pos: mad(m, d, w.rnd() * R.v * dt), v: add(mul(o.f, o.V), mul(d, R.v)), age: 0, lit: G.k % R.every === 0, id: G.k }; w.shots.push(b); if (b.lit) w.tape.shots.push({ t: w.now, by: o.tag, p: b.pos, v: b.v, R, end: 2.6, rec: b });
      if (G.k % 2 === 0 || g.n * g.rps < 30) w.fx.push({ k: 'flash', of: o, at, big: R.w });
    }
  }
  o.ammo = left;
}

/* 線分 a→b を半平面 n·p≦d の集まりで切る。残れば入口の割合、無ければ 2 */
function clip(a, b, P) {
  let t0 = 0, t1 = 1;
  for (const [x, y, z, d] of P) {
    const p = x * a[0] + y * a[1] + z * a[2] - d, q = x * b[0] + y * b[1] + z * b[2] - d;
    if (p > 0 && q > 0) return 2; if (p > 0) t0 = Math.max(t0, p / (p - q)); else if (q > 0) t1 = Math.min(t1, p / (p - q)); if (t0 > t1) return 2;
  }
  return t0;
}
const FAT = .14;                                // 弾の太さと機体の厚みの余裕(m)
function hullOf(p) {                            // 翼と尾翼を半平面の集まりにしておく
  if (p.solid) return p.solid; const h = p.hull, [l, ls, t, ts, b, y] = h.wing, S = p.solid = [];
  const slab = (y, th) => [[0, 1, 0, y + th], [0, -1, 0, -y + th]];
  for (const g of [1, -1]) S.push([g > 0 ? 'wingR' : 'wingL', [...slab(y, .12 + FAT), [0, 0, g, b], [0, 0, -g, 0], [1, 0, -ls * g, l + FAT], [-1, 0, ts * g, -t + FAT]]]);
  const [f0, f1, y0, y1, fz] = h.fin, sweep = (f1 - f0) * .45 / (y1 - y0);
  for (const g of fz ? [1, -1] : [1]) S.push(['tail', [[0, 0, 1, g * fz + .1 + FAT], [0, 0, -1, -g * fz + .1 + FAT], [0, 1, 0, y1], [0, -1, 0, -y0], [1, sweep, 0, f1 + sweep * y0 + FAT], [-1, 0, 0, -f0 + FAT]]]);
  const [s0, s1, sb, sy] = h.stab; S.push(['tail', [...slab(sy, .08 + FAT), [0, 0, 1, sb], [0, 0, -1, sb], [1, 0, 0, s1], [-1, 0, 0, -s0]]]);
  return S;
}
/* 弾の線分がどこに当たったか。[割合, 部位] または null */
function strike(p, a, b) {
  if (p.cut) return strikeBox(p, a, b);       // 地上と海の標的(ground.js)
  let best = null; const h = p.hull;
  for (const B of [h.body, h.body2]) if (B) {
    const cx = (B[0] + B[1]) / 2, ax = (B[1] - B[0]) / 2 * 1.04, ay = B[3] + FAT, az = B[4] + FAT, p0 = [(a[0] - cx) / ax, (a[1] - B[2]) / ay, a[2] / az], d = [(b[0] - a[0]) / ax, (b[1] - a[1]) / ay, (b[2] - a[2]) / az];
    // 胴体は中央が太いまま長いので、x 方向だけ4乗に近い形として近似する
    let t = -1; for (let i = 0; i <= 12; i++) { const q = mad(p0, d, i / 12), x2 = q[0] * q[0]; if (x2 * x2 + q[1] * q[1] + q[2] * q[2] < 1) { t = i / 12; break; } }
    if (t >= 0 && (!best || t < best[0])) { const x = lerp(a[0], b[0], t); best = [t, x > h.eng[0] && x < h.eng[1] ? 'engine' : x > h.pit[0] && x < h.pit[1] ? 'pilot' : x < h.eng[0] && h.eng[0] > 0 && x < h.pit[0] - 2 ? 'tail' : 'body']; }
  }
  for (const [zone, P] of hullOf(p)) { const t = clip(a, b, P); if (t < 2 && (!best || t < best[0])) best = [t, zone]; }
  return best;
}

/* 被弾。部位ごとに壊れ方が違う。hp は機体全体の残り */
/* punch(撃つ力)と guard(受ける傷)は、数でも、相手を見て答える関数でもよい。비행 일지 では、保存できる数を使う */
const scale_ = (v, x) => typeof v === 'function' ? v(x) : v ?? 1;
function wound(w, o, by, R, zone) {
  if (w.net && R.raw === undefined && w.net.on.hit(w, o, by, R, zone)) return;      // 人どうしの戦いでは、撃った側が数えて送る(versus.js)
  const d = R.raw ?? R.dmg * o.p.hard * o.soft * (.65 + .7 * w.rnd()) * scale_(by.punch, o) * scale_(o.guard, by) * (w.rush ? JUKE.bite(w, by, o) : 1), F = o.fit, he = R.he, part = (k, room) => { F[k] = Math.max(0, F[k] - d / (room * (o.hardy || 1))); return F[k] <= 0; };
  o.hp -= d * (zone === 'tail' || zone[0] === 'w' ? .8 : 1); o.took[zone] = (o.took[zone] || 0) + 1; let out = '';
  if (zone === 'engine') { part('engine', 62); if (w.rnd() < (he ? .10 * he : .022)) o.fire = Math.max(o.fire, 1); }
  else if (zone === 'pilot') { if (w.rnd() < (he ? .55 : .30) && part('pilot', 15)) out = 'pilot'; }
  else if (zone === 'body') { if (w.rnd() < (he ? .09 * he : .02)) o.fire = Math.max(o.fire, 1); }
  else if (zone === 'tail') { if (part('tail', 62)) out = 'tail'; }
  else if (part(zone, 58)) out = 'wing';
  if (!out && o.hp <= 0) out = o.fire ? 'fire' : F.engine <= .15 ? 'engine' : 'blast';
  if (out && o.alive) { o.hp = 0; o.why = out; } o.hitBy = { by, how: 'gun', t: w.t };
}
const gone = o => o.hp <= 0;

function moveShots(w, dt) {
  for (let i = w.shots.length - 1; i >= 0; i--) {
    const b = w.shots[i], was = b.pos, sp = len(b.v), k = b.R.k * density(was[1]) / 1.225 * sp * dt;
    b.v = [b.v[0] * (1 - k), b.v[1] * (1 - k) - G0 * dt, b.v[2] * (1 - k)]; b.pos = mad(was, b.v, dt); b.age += dt;
    let end = b.age > 2.6 || sp < 240; if (end && b.R.puff) w.fx.push({ k: 'flakpuff', pos: b.pos, big: .55 });
    for (const t of w.prey[b.by.team]) {
      if (end || gone(t) || b.by.net || t.safe > w.t && (t.sure || b.id % 4)) continue; const d = sub(b.pos, t.pos), R = t.p.len;
      if (dot(d, d) < R * R * (byHand(w) ? 25 : 1) + 400) {                                                                      // 相手から見た動きで判定する
        const move = mul(t.f, t.V * (t.tk ? dt * t.tk : dt)), x = t.nose, z = cross(x, t.u), y = cross(z, x), big = byHand(w) ? DUEL.bulk(w, t) : 1, loc = q => [dot(q, x), dot(q, y), dot(q, z)], fit = q => big > 1 ? mul(loc(q), 1 / big) : loc(q), hit = strike(t.p, fit(sub(was, sub(t.pos, move))), fit(d));
        if (hit) { const hp = t.hp; end = true; b.by.hits++; b.pos = mad(t.pos, d, 1); (t.p.surf ? scathe : t.ward ? dent : wound)(w, t, b.by, b.R, hit[1]); b.run.hits++; b.run.dmg += hp - t.hp; w.hitLog.push({ t: w.t, by: b.by.tag, zone: hit[1], who: b.by, on: t }); w.tape.bangs.push({ t: w.now, p: add(was, mul(sub(b.pos, was), hit[0])), on: t.slot, he: b.R.he }); w.fx.push({ k: 'hit', pos: add(was, mul(sub(b.pos, was), hit[0])), on: t, by: b.by, he: b.R.he, zone: hit[1], at: mad(loc(sub(was, sub(t.pos, move))), sub(loc(d), loc(sub(was, sub(t.pos, move)))), hit[0]) }); }
      }
    }
    if (!end && b.pos[1] < HILL && b.pos[1] < groundAt(b.pos[0], b.pos[2])) { end = true; w.fx.push({ k: 'splash', pos: b.pos, big: b.R.w }); }
    if (end) { w.shots.splice(i, 1); if (b.lit) b.done = b.age; }
  }
}

/* ------------------------------------------------------------------
   1試合。q = { me, foe, skill, seed, at, start, alt, arms, us, them }  arms: ミサイルを積むか  us, them: 味方と相手の機数
   w.me は自分の機体、w.foe はいま狙っている相手。w.us / w.them / w.all に全機が入る。2機だけの時は team = false で、隊の決まりごと(team.js)は動かない
   start: 'front' 正面からすれ違い / 'behind' 自分が後ろ / 'ahead' 相手が後ろ
   far: レーダーミサイルを撃ち合う、遠い始まり(halls.js の afar)。正面から、この距離(m)だけ離れて、始めから撃ってよい。w.bvr に残る。高さは、ふたりの間の山も越える所まで上げる
   apart: 正面から始める時の遠さ。ふたりともまっすぐ飛べば、この秒数の後に出会う。書かなければ 6.8 秒(連続出撃など、すぐ戦いに入る物)。자유 대전 は人どうしの戦いと同じ 12 秒で、出会うまでに高さや速さを稼げる
   even: 모의전。新米の相手の機体も、ベテランの機体と同じ丈夫さにする(書かなければ、新米は 15% もろい。台本のある任務と訓練が使う)
   duty: 任務の決まり(missions.js)。付けると機数によらず隊の決まりで動き、守る機体や止める機体(w.wards)が加わる
   w.prey[team] は、team の弾とミサイルが当たる相手
   ------------------------------------------------------------------ */
const crest = (x, z, R) => { let h = 0; for (let d = -R; d <= R; d += 500) h = Math.max(h, groundAt(x, z + d)); return h; };      // (x, z) から南北へ R m ずつの間で、いちばん高い地面
function newFight(q) {
  const apart = q.apart || 6.8, rnd = seeded(q.seed || 1), side = rnd() < .5 ? -1 : 1, [x, z] = q.at || [0, 0], alt = Math.max((q.alt || 3000) + Math.max(0, groundAt(x, z)), q.far ? crest(x, z, q.far / 2) + 500 : 0), A = AIRCRAFT[q.me], B = AIRCRAFT[q.foe];
  const know = { me: perfAt(A, alt, 4, A.tol), foe: perfAt(B, alt, 4, B.tol) }, v0 = k => Math.min(k.vmax * .82, k.vc * 1.06), va = v0(know.me), vb = v0(know.foe), start = q.start || 'front';
  let me, foe;
  if (start === 'front') { const d = q.far ? q.far / 2 : (va + vb) * apart / 2; me = makePlane(q.me, [x, alt, z + d], [0, 0, -1], va); foe = makePlane(q.foe, [x + side * 230, alt + 60 + rnd() * 60, z - d], [0, 0, 1], vb); }
  else {                                                            // 後ろの機体の位置。自分が後ろなら 850m・40度、相手が後ろなら避ける間がある距離で57度ずれた所。前の機体が相手の時は気付いて旋回し始めている
    const late = start === 'ahead', v = Math.min(va, vb), a = side * (late ? 1.0 : .70), r = !late ? 850 : B.engine === 'prop' ? 1300 : B.tol > 7 ? 1700 : 1500, f = [0, 0, -1], p0 = [x, alt, z], p1 = add(p0, [Math.sin(a) * r, 80, Math.cos(a) * r]), g = norm([-Math.sin(a) * .75, -.04, -1]), back = start === 'behind';
    me = makePlane(q.me, back ? p1 : p0, back ? g : f, v * (back ? 1.05 : 1)); foe = makePlane(q.foe, back ? p0 : p1, back ? f : g, v * (back ? 1 : 1.05)); if (back) { foe.u = spin(foe.u, foe.f, side * 1.15); foe.n = 3; }
    foe.ai.mode = 'fight';
  }
  const w = {                                 // hot: 最初のすれ違いが済み、射撃できる状態
    t: 0, now: 0, skill: q.skill, start, meet: apart, rnd, know, hot: start !== 'front' || !!q.far, bvr: q.far || 0, gap: 1e9, over: null, shots: [], missiles: [], ords: [], puffs: [], flares: [], serial: 0, fx: [], hitLog: [], events: [], log: [], logT: 0, tape: newTape(), edge: { me: 0, foe: 0 }, me, foe,
    all: [enlist(me, 0, 1, q.skill), enlist(foe, 1, 1, q.skill)], us: [me], them: [foe], team: false, limit: q.far ? LIMIT * 2 : LIMIT, kills: []
  };
  w.prey = [w.them, w.us]; w.wards = []; if ((q.us || 1) + (q.them || 1) > 2 || q.duty) muster(w, q); if (q.duty) commission(w, q);
  for (const o of w.all) arm(o, q.arms); if (w.duty?.kind === 'strike') for (const o of w.us) rig(o, w.duty.rack); me.assist = q.assist === false ? 0 : 1; for (const o of w.them) o.soft = q.skill === 'vet' || q.even ? 1 : 1.15; briefPilot(w); if (q.duty) fallIn(w, q); return w;
}

const paceOf = (o, dt) => o.tk ? dt * o.tk : dt;      // 함께 출격で、相手の端末の時計が遅れている間、その人が飛ばす敵を同じだけ遅くする(duo.js)
const HOLD_ON = { fire: false };              // 任務で守る機体・止める機体は、戦わずに飛び続ける
function stepFight(w, c, dt) {
  if (w.net) w.net.on.step(w, dt);                // ほかの人の機体を今の時刻へ進め、自分の輪を見る(versus.js)
  if (w.play) w.play.step(w, dt); else if (w.team) command_(w, dt);      // 誰が誰を狙うか、誰が追われているか。비행 일지 では、その장の筋書き(w.play。chap.js や raw.js)が決める
  if (w.rush) JUKE.step(w, dt);                 // 追う、追われる(juke.js と hunt.js)
  AMMO.step(w, dt);                             // 弾切れの後(ammo.js)
  const { me, foe, all } = w;
  for (const o of all) { o.trace.push({ pos: o.pos, f: o.f, u: o.u, n: o.n, nose: o.nose, V: o.V }); if (o.trace.length > 480) o.trace.splice(0, 390); }
  const idle = o => ({ L: mad(UP, o.f, -o.f[1]), fire: false, thr: .7 });
  for (const o of all) o.cmd = w.play && o !== me ? w.play.mind(w, o, dt) : o.net ? DUEL.cmd(w, o) : o.ward ? HOLD_ON : o === me ? (w.over || me.home) && me.alive && !c.free ? idle(me) : c : !o.alive || w.over || w.back || !me.alive && !w.team ? idle(o) : o.lull ? lulled(w, o) : w.rush && JUKE.mind(w, o, paceOf(o, dt)) || (w.team ? wingPilot(o, w, paceOf(o, dt)) : foePilot(o, me, w, paceOf(o, dt)));
  for (const o of all) { if (o.alive) o.rail ? w.play.ride(o, w, dt) : o.flung ? DUEL.flung(o, w, dt) : o.net && !o.pup ? DUEL.drive(o, w, dt) : o.ward ? (o.p.surf ? haul : ferry)(o, w, paceOf(o, dt)) : o.pup && JUKE.move(o, w, dt) || fly(o, o.cmd, paceOf(o, dt), w.rnd); else if (!o.crashed) tumble(o, dt); }
  const gap = w.team ? gapOf(w) : len(sub(me.pos, foe.pos));
  if (!w.hot && w.duty?.kind !== 'shadow') { if (faceoff(w) ? DUEL.met(w) : gap > w.gap + .5 && (gap < 1500 || !(w.meet > 7)) || w.t > (w.meet || 6.8) + 5.2) {      // 遠くから始めた時は、向きを変えて間が開いただけでは、すれ違いと見なさない
      w.hot = true; w.pass = w.t; } w.gap = gap; }
  if (w.bvr && !w.met && gap < 1500) w.met = w.t;      // 遠くから始めた戦いで、初めて近くで出会った時
  if (!w.over && !w.play && !w.school && (!w.net || w.net.duo)) for (const a of w.us) for (const b of w.them) if (a.alive && b.alive && !b.pup && !a.net && !b.net && len(sub(a.pos, b.pos)) < (a.p.b + b.p.b) * .30) { if (w.run && ram(w, a, b)) continue; a.hp = b.hp = 0; a.why = b.why = 'crash'; a.hitBy = { by: b, how: 'crash', t: w.t }; b.hitBy = { by: a, how: 'crash', t: w.t }; w.fx.push({ k: 'boom', pos: b.pos }); }
  if (w.wards.length && !w.over && !w.wards[0].p.surf) bump(w);
  for (const o of all) shoot(w, o, o.cmd.fire, dt); for (const o of w.wards) if (o.aa) flak(w, o, dt); if (w.puffs.length) puffUp(w); for (const o of w.us) if (o.ord) { if (o !== me && !o.net) wingLoose(w, o, o.cmd); loose(w, o, dt); } moveShots(w, dt); rocketry(w, dt); if (w.ords.length) plunge(w, dt); record(w, dt);
  for (const o of all) if (o.fire && o.alive && !o.net) { if (o.ward) { if (!o.p.surf) smolder(w, o, dt); else if ((o.hp -= 1.1 * dt) <= 0) { o.hp = 0; o.why = 'fire'; } continue; } o.burned += dt; o.hp -= 4.2 * dt; if (o.V * 3.6 > 620 && w.rnd() < .05 * dt) o.fire = 0; if (o.hp <= 0) { o.hp = 0; o.why = o.why || 'fire'; } }
  if (w.over) return;
  w.t += dt; w.logT -= dt;
  if (w.logT <= 0) {
    w.logT += .1; const s = aimAt(me, foe, 0); if (s.r < 1600) { if (s.off < .9 && s.tail > 1.5) w.edge.me += .1; else if (s.tail < .9 && s.off > 1.5) w.edge.foe += .1; }
    w.log.push({ t: w.t, d: s.r, off: s.off, tail: s.tail, er: s.err, vc: s.vc, fire: me.firing, mvs: me.best.vs, evs2: foe.best.vs, V: me.V, h: me.pos[1], n: me.n, st: me.stall, vs: me.Vs, eV: foe.V, eh: foe.pos[1], en: foe.n, est: foe.stall, evs: foe.Vs, who: w.team ? me.slot : '', tgt: w.team ? foe.slot : '', dg: me.chaser ? 1 : 0, p: [me.pos[0], me.pos[1], me.pos[2]], e: [foe.pos[0], foe.pos[1], foe.pos[2]] });
  }
  for (const o of all) if (gone(o)) { o.alive = false; if (o.p.surf) o.crashed = true; }
  if (w.play) return w.play.count(w); if (w.endless) return w.endless(w); if (w.team) return countUp(w);      // endless: 終わりを、場面の側で決める戦い(school.js)
  if (!me.alive || !foe.alive || w.t >= w.limit) w.over = { win: me.alive && !foe.alive, lose: !me.alive && foe.alive, both: !me.alive && !foe.alive, t: w.t, pts: (me.hp - foe.hp) * .3 + w.edge.me - w.edge.foe };   // pts: 時間切れの判定点
}

/* ------------------------------------------------------------------
   記録。戦闘リビューで再生するため、全機の状態を毎秒20回残す
   1行 = [位置3, 機首3, 上3, 速度, G, 推力, 残り耐久, 状態(1=失速 2=射撃 4=火災 8=墜落 16=生存), ロール率, 進行方向3]
   ------------------------------------------------------------------ */
const TAPE = 1 / 20;
const newTape = () => ({ t: 0, me: [], foe: [], shots: [], flares: [], missiles: [], ords: [], bangs: [] });
function record(w, dt) {
  const T = w.tape; w.now += dt; if (w.play) { T.shots.length = T.bangs.length = 0; return; } T.t -= dt; if (T.t > 0 || (w.over && w.now > w.over.t + 8)) return; T.t += TAPE;      // 決着から8秒で止める
  for (const o of w.all) { (T[o.slot] || (T[o.slot] = [])).push([...o.pos, ...o.nose, ...o.u, o.V, o.n, o.thr * o.fit.engine, o.hp, (o.stall ? 1 : 0) | (o.firing ? 2 : 0) | (o.fire ? 4 : 0) | (o.crashed ? 8 : 0) | (o.alive ? 16 : 0), o.w, ...o.f]); }
}

function tumble(o, dt) {                      // 撃墜された機体の落下
  o.V += clamp((95 - o.V) * .12, -28, 8) * dt; o.fall = (o.fall || 0) + dt; o.spin = o.spin || 1.6;
  o.f = norm(mad(o.f, UP, -G0 / Math.max(60, o.V) * dt)); o.w += (o.spin * Math.min(2.2, 1 + o.fall) - o.w) * dt; o.u = spin(flat(o.u, o.f), o.f, o.w * dt); o.nose = o.f; o.cu = flat(o.cu, o.f);
  o.pos = mad(o.pos, o.f, o.V * dt); o.ground = groundAt(o.pos[0], o.pos[2]); o.n = 0;
  if (o.pos[1] <= o.ground + 1.5) { o.pos[1] = o.ground + 1.5; o.crashed = true; }
}
