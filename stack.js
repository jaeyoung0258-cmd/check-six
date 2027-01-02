'use strict';
/* ==================================================================
   2편(1970年代)の任務10。1976년 8월 22일 밤 8시 반、동해안。온 나라가 불을 껐는데 정유공장 굴뚝 불만 못 끈다。그 불을 보고 MiG-19 셋이 온다
     어둠은 둘 다 숨긴다。먼저 불을 켠 쪽이 보인다
   미그가 보이는 때(sight)   불빛을 등진 까만 그림자  뒤에서 본 배기구의 빨간 점  쏘는 불꽃  몸에 붙은 불  켠 애프터버너
   우리가 보이는 때(aware)   켠 애프터버너  쏘는 불꽃  불빛을 등진 그림자  뒤에서 본 배기구
   미그가 하는 일(q.leg)
     wait  먼바다에서 돈다。차례가 오면 in
     in    물에 붙어 들어온다。레이더에 물만 나온다
     run   솟아올랐다가 탱크로 내리꽂으며 쏜다。솟을 때 레이더에 잡힌다
     out   어둠 속으로 꺾어 빠져나간다。다른 쪽에서 또 온다
     hunt  우리한테 온다。우리 불을 보고 오는 놈은 저도 불을 켜서 보인다。끄고 오는 놈은 노래가 끊겨야 안다
     home  많이 맞았거나 탄이 떨어지면 북쪽으로 간다
   다 진짜 기체의 힘 안에서 난다。레일은 쓰지 않는다
   ================================================================== */
const STACK = ((hint, ask) => {
const { wait, till, put, from, far, dirOf, form } = WAR, { hush, film, show, ease, SAFE, TOUGH } = TOUR2, { brain, begin, drill, stalk, creep } = BANDIT, D2 = PI / 180, ss = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1)), KV = SKILL.vet;
const ID = DIMOUT.ID, MID = [5500, 0, 4615], DARK = .9, RUNS = 6, FLAME = () => REFINERY.FIRE, TK = () => REFINERY.TANKS;      // DARK 애프터버너를 안 켜고 낼 수 있는 힘  RUNS 한 대가 싣고 온 탄으로 쏠 수 있는 횟수
const JOIN = 11.2, AZ = [[22, 74], [108, 152]];      // 들어오는 쪽(도)。바다이고、굴뚝 불 속을 지나지 않는 데

const PACE = { in: 236, near: 230, run: 222, out: 268, cut: 4.5, ip: 4100, far: 0 };      // 미그의 속도와、꺾어서 빠져나가는 초、돌아 들어오는 자리까지의 거리

/* ---------- 말 ---------- */
Object.assign(LINES.WHO, { W: ['공장', '#ffc48a'] });
const SAY = {
  o1: ['R', '지금부터 등화관제입니다. 집집마다 불을 꺼 주십시오.'], o2: ['B', '끝집! 불 꺼요!'], o3: ['L', '저 집은요?'],
  j1: ['G', '정유공장이다. 남는 가스를 태우는 불이라 못 끈다.'], j2: ['L', '끄면요?'], j3: ['G', '터진다.'], j4: ['L', '그럼 쟤들도 저것만 보고 오겠네요.'], j5: ['C', '셋 내려온다. 불은 안 켰다.'],
  a1: ['L', '저기요! 불 앞에 까만 거!'], a2: ['G', '봤다.'], a3: ['G', '애프터버너는 안 켠다. 켜면 우리도 보인다.'], a4: ['L', '노래는요?'], a5: ['G', '작게.'],
  ir1: ['L', '미사일이 굴뚝만 봐요!'], ir2: ['G', '그럼 기관포다.'], st1: ['L', '굴뚝을 맞혔어요.'], st2: ['G', '안 본 걸로 한다.'],
  b1: ['L', '꺾었어요! 안 보여요!'], b2: ['L', '또 놓쳤어요.'],
  n1: ['L', '남은 둘이 안 보여요.'], n2: ['G', '우리가 먼저 켜기를 기다린다.'], n3: ['L', '물에 붙었나 봐요. 레이더에 물만 나와요.'], n5: ['C', '공장 지붕에 사람들을 올렸다. 소리가 나면 부른다.'], n4: ['G', '저 불만 보고 있으면 된다. 저놈들도 저리로 간다.'],
  r1: ['L', '솟았어요! 탱크로 가요!'], r2: ['L', '탱크요! 또 가요!'], k1: ['G', '우리가 켠다. 우리부터 보라고.'], k2: ['L', '쟤도 켰어요! 이리 와요!'], k3: ['L', '또 물었어요! 이리 와요!'], k4: ['L', '우리를 놓쳤어요. 도로 껐어요.'],
  t1: ['L', '탱크 하나 붙었어요!'], t2: ['G', '덕분에 잘 보이는군.'], t3: ['L', '두 개째요!'], t4: ['L', '세 개째요!'], t5: ['L', '두 개밖에 안 남았어요!'], t6: ['L', '탱크 하나 남았어요!'],
  l1: ['L', '하나 남았는데 어디 있는지 모르겠어요.'], l2: ['G', '노래나 해라. 뒤는 그걸로 본다.'], x1: ['L', '빨간 점 둘이요. 배기구예요.'], f1: ['L', '몸에 불 붙었어요! 이제 못 숨어요!'], h1: ['L', '북쪽으로 달아나요.'],
  w1: ['L', '밑에서 모자 흔들어요.'], w2: ['G', '안전모다.'], c1: ['C', '잘했다. 다들 돌아와서'], c2: ['L', '지직거려요. 아무것도 안 들려요.'], c3: ['G', '저쪽에서 막는 거다.'], c4: ['L', '다 끝났는데 왜 막아요?'], c5: ['G', '안 끝난 거다.'],
  air10: ['R', '조금 전 동해안에서 들린 소리는 정유공장 굴뚝을 턴 소리로 밝혀졌습니다.'], wing10: ['L', '먼지에 날개가 있던데요.'], soot10: ['L', '한 번은 진짜 굴뚝이었어요.'], none10: ['R', '조금 전 동해안에서 보인 불빛은 오징어잡이 배로 밝혀졌습니다.'], boat10: ['L', '배가 아주 빠르던데요.']
};
const X = {}, V3 = WAR.S, say = (id, o) => TOUR2.say(SAY[id] || id, o), up_ = o => o.alive && !o.sunk, flat2 = d => Math.hypot(d[0], d[2]);

/* ---------- 보이는가 ---------- */
/* 눈 e 에서 p 를 볼 때、그 뒤쪽 안개가 얼마나 밝은가。화면을 그리는 식(dimout.js)과 같은 식이라、까맣게 보이는 만큼만 보인다 */
function shade(e, p, size) {
  const d = sub(p, e), r = len(d) || 1, V = mul(d, 1 / r), T = V[1] < -.002 ? Math.max(r, e[1] / -V[1]) : 1e6; let k = DIMOUT.halo(e, V, T) - DIMOUT.halo(e, V, r);
  if (V[1] < -.002) { const q = sub(FLAME(), e), a = between(horiz(V), horiz(q)); if (a < .10 && r < flat2(q)) k += .15 * (1 - a / .10); } return k * size / r * 1000;      // 물에 비친 불빛
}
const burning = () => X.lit > .1;      // 우리 애프터버너
/* 미그가 보이는가 */
function sight(o, r) {
  const me = fight.me; if (r < 350 || o.fire && r < 9000 || o.firing && r < 6500 || o.thr > .92 && r < 7000) return 1; const V = mul(sub(o.pos, me.pos), 1 / r); if (dot(o.f, V) > .34 && r < 2300) return 2; return shade(me.pos, o.pos, o.p.len) > .10 && r < 5200 ? 3 : 0;
}
/* 우리가 보이는가 */
function aware(o) {
  const me = fight.me, d = sub(me.pos, o.pos), r = len(d) || 1, V = mul(d, 1 / r), off = between(o.nose, V); if (!me.alive || off > 2 && r > 500) return 0; if (burning() && r < 7500) return 3; if (me.firing && r < 3200 || r < 520) return 2; if (dot(me.f, V) > .5 && r < 1900) return 1; return shade(o.pos, me.pos, me.p.len) > .30 && r < 2600 ? 1 : 0;
}
/* 뒷자리 레이더。앞쪽 60도、물이나 땅에 붙은 것은 못 잡는다 */
const swept = (o, r) => r < 16000 && o.pos[1] - Math.max(0, o.ground) > (o.ground > 3 ? 230 : 140) && between(fight.me.nose, norm(sub(o.pos, fight.me.pos))) < 1.05;
/* 레이더는 1초 남짓마다 한 번 훑는다。그 사이에는 마지막에 본 자리만 안다 */
function scan(w, dt) { for (const o of w.a) { if (!up_(o)) { o.echo = null; continue; } o.scanT = (o.scanT ?? 0) - dt; if (o.scanT <= 0) { o.scanT = 1.15; if (swept(o, far(o, w.me))) o.echo = { p: o.pos.slice(), v: mul(o.f, o.V), t: X.t }; } if (o.echo && X.t - o.echo.t > (o.echo.ear ? 5.5 : 3.4)) o.echo = null; } hear(w, dt); }
/* 물에 붙은 놈은 공장 사람들이 소리로 듣고 알려 준다。어림잡은 자리다 */
const EAST_ = [['북쪽', 0], ['북동쪽', 45], ['동쪽', 90], ['남동쪽', 135], ['남쪽', 180], ['남서쪽', 225], ['서쪽', 270], ['북서쪽', 315]];
function hear(w, dt) {
  X.earT -= dt; if (X.earT > 0 || X.t < 12 || COMM.busy() || LOOKOUT.busy) return; const L = w.a.filter(o => up_(o) && o.hide && !o.echo && o.q.leg !== 'wait' && flat2(sub(o.pos, MID)) < 5600); if (!L.length) return; const o = L.reduce((a, b) => flat2(sub(a.pos, MID)) < flat2(sub(b.pos, MID)) ? a : b), d = sub(o.pos, MID), k = Math.round((Math.atan2(d[0], -d[2]) / D2 + 360) / 45) % 8;
  o.echo = { p: add(o.pos, [rand(-220, 220), 0, rand(-220, 220)]), v: mul(o.f, o.V), t: X.t, ear: 1 }; X.earT = 8.5; X.ears++; say(['W', `${EAST_[k][0]}에서 소리 난다!`], { keep: 1.5 });
}

/* ---------- 미그의 조종 ---------- */
const KEEP = { n: 1, side: 1, runs: 1, saw: 1, sees: 1, flee: 1, eye: 1, gone: 1 }, go = (o, leg, more) => { const q = o.q; for (const k in q) if (!KEEP[k]) delete q[k]; Object.assign(q, { leg, t: 0, n: q.n + 1, lit: 0, lost: 0, shot: 0, step: 1 }, more); o.trigger = false; const b = brain(o); b.burst = b.aim = b.cool = b.near = b.press = 0; b.run = 0; o.ai.plan = null; setMark(o, fight.me); o.sly = leg === 'hunt' ? 0 : 1; (X.log ||= []).push([+X.t.toFixed(1), fight.a.indexOf(o), leg, Math.round(far(o, fight.me))]); };
/* 불을 켜기 전에는 힘을 다 못 쓴다 */
const dark = (o, c) => { if (o.q.lit) { if (!c.brake) c.thr = Math.max(.94, c.thr ?? 1); } else c.thr = Math.min(DARK, c.thr ?? 1); return c; };
const thr_ = (o, V) => ({ thr: clamp(.62 + (V - o.V) / 30, .05, 1), brake: o.V > V + 26 ? 1 : 0 });
function steer(o, D, top, V, more) { const up = saveFrom(o, .9, -34, 1.6); return dark(o, up && !o.stall ? { L: up, ...thr_(o, V), fire: false } : { L: toward(o, norm(D), top), ...thr_(o, V), fire: false, ...more }); }
/* 앞에 놓인 땅 가운데 가장 높은 데에서 h m 위를 따라 d 쪽으로 */
const ridge_ = o => { const f = horiz(o.f); let y = 0; for (const t of [0, .8, 1.7, 2.8, 4.2]) y = Math.max(y, groundAt(o.pos[0] + f[0] * o.V * t, o.pos[2] + f[2] * o.V * t)); return y; };
const along = (o, d, h, top, V, more) => steer(o, add(d, [0, clamp((ridge_(o) + h - o.pos[1]) / 420 - o.f[1] * .9, -.34, .30), 0]), top, V, more);
/* 뒤로 도는 길。옆으로 눕혀 수평으로 돈다 */
const round = (o, d, side) => { const f = horiz(o.f); if (between(f, d) < 1.35) return d; const c = Math.cos(1.3), k = Math.sin(1.3) * (side || 1); return [f[0] * c - f[2] * k, 0, f[0] * k + f[2] * c]; }, sideTo = (o, d) => { const f = horiz(o.f); return f[0] * d[2] - f[2] * d[0] > 0 ? 1 : -1; };
/* 쏠 탱크와、들어올 쪽。셋 가운데 우리한테서 가장 먼 쪽으로 */
const whole = () => TK().filter(q => !q.lost);
function plan(w) { const L = whole(), T = L.length ? L[w.rnd() * L.length | 0].i : -1, me = horiz(sub(w.me.pos, MID)), pick = () => { const [a, b] = AZ[w.rnd() < .5 ? 0 : 1]; return lerp(a, b, w.rnd()); }, A = [pick(), pick(), pick()]; return { T, az: A.reduce((a, b) => (between(dirOf(b), me) - between(dirOf(a), me)) * PACE.far > 0 ? b : a), ip: PACE.ip }; }
/* 겨눌 자리 */
const mark = q => ({ pos: [q.p[0], q.y + 11, q.p[2]], f: [0, 0, 1], nose: [0, 0, 1], u: UP, V: 0, n: 1, trace: [], p: { surf: 0, tall: 0 } });
const LEG = {
  wait(w, o, q) { const c = WAIT[w.a.indexOf(o)] || WAIT[1], d = sub(o.pos, c), r = flat2(d), u = horiz(d); return along(o, add(mul(cross(UP, u), q.side), mul(u, clamp((1400 - r) / 900, -1, 1))), c[1], 2.4, 215); },
  /* 물에 붙어 들어온다。먼저 들어올 쪽의 먼 자리까지 가고、거기서 탱크로 돈다 */
  in(w, o, q) {
    const T = TK()[q.T]; if (!T || T.lost) { Object.assign(q, plan(w), { step: q.step }); if (q.T < 0) { go(o, 'home'); return LEG.home(w, o, q); } return along(o, horiz(o.f), 72, 2, 245); }
    if (q.step === 1) { const P = add(T.p, mul(dirOf(q.az), q.ip)), d = sub(P, o.pos), h = flat2(d); if (h < 900 || q.t > 45) { q.step = 2; q.t = 0; } q.turn ||= sideTo(o, d); return along(o, round(o, horiz(d), q.turn), h > 1300 ? 180 : 66, h > 2200 ? 3.6 : 5.8, PACE.in); }
    const d = sub(T.p, o.pos), h = flat2(d), u = horiz(d), a = between(horiz(o.f), u); if (h < 3900 && a < .30) { go(o, 'run', { T: q.T }); return LEG.run(w, o, q, brain(o), 0); } if (h < 2000 && a > .8 || q.t > 30) { go(o, 'out'); return LEG.out(w, o, q); }
    return along(o, round(o, u, q.turn2 ||= sideTo(o, d)), 70, 5.8, PACE.near);
  },
  /* 솟아올라서 탱크를 보고、얕게 내리꽂으며 쏜다 */
  run(w, o, q, b, dt) {
    let T = TK()[q.T]; if (T.lost && !q.shot) { const L = whole().sort((m, n) => flat2(sub(m.p, o.pos)) - flat2(sub(n.p, o.pos))); if (L.length) { q.T = L[0].i; T = L[0]; } }
    const A = mark(T), d = sub(A.pos, o.pos), h = flat2(d), u = horiz(d), a = between(horiz(o.f), u); q.h = h; if (h < 430 || q.shot >= 1.3 || a > 1.1 || q.t > 34) { if (q.shot > .2) q.runs = (q.runs || 0) + 1; go(o, q.runs >= RUNS ? 'home' : 'out'); return LEG[q.leg](w, o, q); }
    if (h > 1900) return along(o, u, 290, 4, PACE.run);
    const s = aimAt(o, A, 0, true), D = h < 1350 ? wobble(o, s.a, KV.wob * .5, dt, w.rnd) : norm(d), fire = h < 1150 && s.err < .034; if (fire) { q.shot += dt; X.pound.push({ i: q.T, t: s.T, dt, o }); }
    return dark(o, { L: toward(o, D, 6), ...thr_(o, PACE.run + 10), fine: between(D, o.nose) < .14 ? trim(o, D, 2.4, KV.trim) : null, fire });
  },
  /* 불빛을 벗어나 바다 쪽 어둠으로 */
  out(w, o, q) { const D = q.D ||= dirOf(lerp(35, 145, w.rnd())); if (q.t > PACE.cut) return resume(w, o); return along(o, round(o, D, q.turn ||= sideTo(o, D)), q.t < 1.3 ? 170 : 66, 6.4, PACE.out); },
  /* 우리한테 온다。앞에서 오면 옆으로 비껴 지나쳐서 뒤로 돌고、뒤에 붙으면 쏜다。우리를 놓치면 불을 끄고 도로 탱크로 */
  hunt(w, o, q, b, dt) {
    const me = w.me, A = LOOKOUT.aimOn(me, o), on = LOOKOUT.S.th === o, sees = on || aware(o) || q.keen && q.t < 15; q.lost = sees ? 0 : q.lost + dt; if (sees) { q.last = me.pos.slice(); q.lv = mul(me.f, me.V); } else if (q.last) q.last = mad(q.last, q.lv, dt * .6);
    if (q.lit && q.lost > 2.4) { q.lit = 0; if (X.t - X.told4 > 20) { X.told4 = X.t; say('k4', { keep: 2 }); } } if (q.lost > 5.5 || q.t > 36 || q.shots > 3) return resume(w, o);
    if (b.run) { if (A.tail > 1.8 && A.r < 1800 || A.r < 240 && A.vc > 10 || A.r > 3200) { b.run = 0; q.pass = (q.pass || 0) + 1; if (q.pass > 2 || !q.lit) return resume(w, o); } else { const c = dark(o, creep(w, o, dt)); if (c.fire) q.shots = (q.shots || 0) + dt; return c; } }
    else if (A.tail < 1.15 && (A.r < 2600 && A.nose < 1 || A.r < 1700 && A.nose < .5)) b.run = 1;
    const P = q.last || me.pos; if (A.tail > 1.45) { const d = sub(P, o.pos), R = cross(horiz(d), UP); q.turn ||= w.rnd() < .5 ? 1 : -1; return steer(o, add(sub(add(P, add(mul(me.f, 260), mul(R, 260 * q.turn))), o.pos), [0, 60, 0]), 6.4, 330); }
    if (A.nose > .9 || !sees) return steer(o, sub(add(mad(P, mul(me.f, me.V), A.r > 3000 ? 2 : -.6), [0, 90, 0]), o.pos), 6.6, 330); return dark(o, stalk(w, o));
  },
  /* 북쪽으로 간다 */
  home(w, o, q) { const r = far(o, w.me); if (q.t > 24 && !WAR.VIEW.sees(o) || r > 5200 && q.t > 8 || q.t > 50) { q.gone = 1; X.gone++; WAR.park(o); return { L: UP, thr: 0, fire: false }; } const D = dirOf(28); return along(o, round(o, D, q.turn ||= sideTo(o, D)), 62, q.flee ? 2.6 : 5.5, q.flee ? 232 : 300); }
};
const WAIT = [[12500, 330, 3800], [12300, 340, 2200], [12900, 400, 6300]];
/* 다음에 할 일。마지막 하나는 탱크와 우리를 번갈아 노린다 */
function resume(w, o) { const q = o.q; if (q.flee || q.runs >= RUNS) { go(o, 'home'); return LEG.home(w, o, q); } const last = w.a.filter(e => up_(e) && !e.q.flee).length === 1; if (last && X.n >= 3 && !(q.eye % 2) && far(o, w.me) < 4200) { q.eye = (q.eye || 0) + 1; go(o, 'hunt', { keen: 1 }); return LEG.hunt(w, o, q, brain(o), 0); } if (last && q.eye % 2) q.eye++; go(o, 'in', plan(w)); return LEG.in(w, o, q); }
/* 등 뒤에서 온 탄이 옆을 지나가거나、바로 뒤에 붙으면 안다。어두워서 그전에는 모른다 */
function spooked(w, o, b, dt) { const me = w.me, A = LOOKOUT.aimOn(o, me); b.near = me.firing && A.r < 1100 && A.nose < .05 + 14 / A.r ? (b.near || 0) + dt : Math.max(0, (b.near || 0) - dt); b.press = A.r < 330 && A.tail < 1 && A.nose < .4 ? (b.press || 0) + dt : Math.max(0, (b.press || 0) - dt); return b.near > .30 || b.press > 1.3; }
/* 우리 불을 보고 온다。한 번에 하나만 */
function lured(w, o, q, dt) { if (!burning() || q.flee || q.leg === 'hunt' || q.leg === 'run' && q.h < 900 || q.leg === 'wait' && X.n < 2 || w.a.some(e => up_(e) && e.q.leg === 'hunt')) { q.seen = 0; return false; } q.seen = aware(o) === 3 ? (q.seen || 0) + dt : 0; return q.seen > .7; }
function think(w, o, dt) {
  const q = o.q, b = brain(o), me = w.me; q.t += dt;
  if (!q.flee && o.hp < 46) { q.flee = 1; b.m = null; b.deck = b.rest = 0; o.ai.plan = null; go(o, 'home'); X.hurt_ = o; }
  const m = inbound(w, o); if (m) { if (q.saw !== m.m.id) { q.saw = m.m.id; q.sees = w.rnd() < .5; } const d = q.sees ? dodge(o, w, dt, true, {}) : null; if (d) { b.m = null; b.rest = 0; return dark(o, { L: d.L, thr: 1, fire: false }); } }
  const c = drill(w, o, b, dt); if (c) { q.hid = 1; return dark(o, c); } if (q.hid) { q.hid = 0; b.rest = clamp(b.rest, 2, 2.8); } if (b.rest > 0) { b.rest -= dt; return along(o, horiz(o.f), 175, 2, 236); }
  if (q.leg !== 'wait' && !(q.leg === 'hunt' && LOOKOUT.S.th === o) && spooked(w, o, b, dt) && !(q.flee && w.rnd() < .7)) { if (q.leg === 'run' || q.leg === 'hunt' || q.leg === 'out') { const s = q.leg; go(o, 'in', plan(w)); q.was = s; } X.breaks++; q.lit = 0; begin(w, o, b); X.broke = { o, t: X.t }; const e = drill(w, o, b, 0); if (e) return dark(o, e); }
  if (lured(w, o, q, dt)) { if (q.leg === 'wait') X.n = Math.max(X.n, w.a.indexOf(o) + 1); X.baits++; go(o, 'hunt', { lit: 1 }); X.bait = { o, t: X.t }; }
  return LEG[q.leg](w, o, q, b, dt);
}
/* 뒤에 붙었다가 따돌려졌을 때(lookout.js 에서) */
function shaken(o) { const q = o.q; if (!q || q.leg !== 'hunt') return; brain(o).run = 0; q.pass = (q.pass || 0) + 1; if (q.pass > 1 || !q.lit) { go(o, 'out'); } }

/* ---------- 탱크 ---------- */
/* 쏜 탄이 날아가서 박힌다 */
function pound(w, dt, P) {
  const need = 1.3 + .22 * Math.min(3, P.same || 0); for (const h of X.pound) { h.t -= dt; if (h.t > 0) continue; const T = TK()[h.i]; if (!T || T.lost) continue; X.spark = (X.spark || 0) + h.dt; let p = null; if (X.spark > .05) { X.spark = 0; const d = horiz(sub(h.o.pos, T.p)), a = Math.atan2(d[2], d[0]) + rand(-.5, .5); p = [T.p[0] + Math.cos(a) * 38.4, T.y + rand(2, 17), T.p[2] + Math.sin(a) * 38.4]; } if (REFINERY.hurt(h.i, h.dt / need, p) <= 0) lose(w, h.i); } X.pound = X.pound.filter(h => h.t > 0);
}
function lose(w, i) { REFINERY.burn(i); X.lost++; const n = X.lost, left = 6 - n; say(n === 1 ? 't1' : n === 2 ? 't3' : n === 3 ? 't4' : left === 2 ? 't5' : 't6', { cut: 1, keep: 2 }); if (n === 1) say('t2', { keep: 3 }); }

/* ---------- 차례 ---------- */
function course(w, P, dt, once) {
  const me = w.me, A = w.a, f = w.foe; X.lit = X.ab && me.alive && !P.hold || X.hand ? X.lit + dt : 0; if (X.lit) X.used = 1;
  for (const o of A) { o.ai.pickT = 1.2; o.ai.rest_ = 0; if (!up_(o)) continue; o.ai.mode = 'fight'; o.fire = o.hp > 29 ? 0 : 1; } if (!burning()) me.thr = Math.min(me.thr, DARK); scan(w, dt); pound(w, dt, P);
  /* 다음 놈을 들여보낸다 */
  const next = A.find(o => up_(o) && o.q.leg === 'wait'), first = A[0]; if (X.dueT !== null) X.dueT -= dt;
  if (X.n === 1 && X.dueT === null && (!up_(first) || first.q.flee || X.lost || X.t > 60)) X.dueT = X.lost ? 2 : 5; else if (X.n === 2 && X.dueT === null) X.dueT = 15; else if (X.n === 2 && X.dueT > 5 && !up_(A[1])) X.dueT = 5;
  if (next && X.dueT !== null && X.dueT <= 0) { go(next, 'in', plan(w)); X.n++; X.dueT = null; }
  /* 안 보이는 동안 따라가기가 물 놈。레이더에 잡힌 놈 가운데 탱크로 가는 놈부터 */
  if (!up_(f) || f.hide) { const L = A.filter(o => up_(o) && o.q.leg !== 'wait' && (!o.hide || o.echo)); if (L.length) { const c = o => far(o, me) / 2000 - (o.q.leg === 'run' ? 2 : 0) - (o.hide ? 0 : 3) - (o === f ? .6 : 0), b = L.reduce((a, o) => c(o) < c(a) ? o : a); if (b !== f) setFoe(w, b, 1); } }
  fool(w, once); chatter(w, P, dt, once);
}
/* 미사일은 가장 뜨거운 데로 간다。굴뚝 불이나 불난 탱크가 미그 뒤에 있으면 그리로 */
const hotBehind = (e, t) => { const u = norm(sub(t.pos, e)), p = FLAME(), L = [[p[0] + 6, p[1] + 22, p[2]], ...TK().filter(q => q.lost).map(q => [q.p[0], q.top + 12, q.p[2]])]; return t.thr > .92 ? null : L.find(p => between(u, norm(sub(p, e))) < .15 && len(sub(p, e)) < 9000); };
function fool(w, once) {
  const me = w.me, t = w.foe; X.hot = up_(t) && !t.hide && hotBehind(me.pos, t) ? 1 : 0; if (X.hot && me.msl?.lock > .6 && once('ir')) { say('ir1', { cut: 1, keep: 2 }); say('ir2', { keep: 4 }); }
  for (const m of w.missiles) { if (m.by !== me) continue; if (m.hot === undefined) { const p = hotBehind(me.pos, m.prey); m.hot = p ? p : 0; if (p) { m.tgt = { pos: p, v: [0, 0, 0], t: 0, life: 1e9 }; m.seen_ = 1; X.fooled++; } }
    if (m.hot && (len(sub(m.pos, m.hot)) < 42 || dot(sub(m.hot, m.pos), m.v) < 0)) { m.live = false; m.gone_ = 1; blast(m.pos.slice(), [0, 6, 0], 1.3); GLIM.flash(m.pos, [0, 4, 0], 1); sndBoom(m.pos, 0); X.struck++; if (once('st')) { say('st1', { cut: 1, keep: 4 }); say('st2', { keep: 6 }); } } } if (w.missiles.some(m => m.gone_)) w.missiles = w.missiles.filter(m => !m.gone_);
}
/* 싸우며 하는 말 */
function chatter(w, P, dt, once) {
  const A = w.a, f = w.foe, free = !COMM.busy() && !LOOKOUT.busy, R = A.find(o => up_(o) && o.q.leg === 'run'), H = A.filter(up_);
  if (X.t > .5 && once('a3')) { if (P.same) X.calm = 0; else { say('a3', { keep: 4 }); say('a4', { keep: 6 }); say('a5', { keep: 8 }); } }
  if (!X.sung && (P.same || X.t > 12 || X.t > 3 && COMM.S.cur?.s !== SAY.a5[1] && !COMM.busy())) { X.sung = 1; P.sing = 1; P.quiet = 0; HUMMER.S.vol = .74; }
  if (X.broke && X.t - X.broke.t > .8) { const o = X.broke.o; X.broke = null; if (o.hide || !WAR.VIEW.sees(o)) say(once('b1') ? 'b1' : 'b2', { keep: 1.5 }); }
  if (X.hurt_) { X.hurt_ = null; say(once('f1') ? 'f1' : 'h1', { keep: 2 }); }
  if (X.n === 1 && X.dueT !== null && X.dueT < 4 && once('n1')) { say('n1', { keep: 6 }); say('n2', { keep: 8 }); }
  if (X.n === 2 && up_(A[1]) && A[1].q.leg === 'in' && A[1].hide && A[1].q.t > 4 && free && once('n3')) { say('n3', { keep: 4 }); say('n5', { keep: 6 }); say('n4', { keep: 9 }); X.earT = Math.max(X.earT, 9); }
  if (R && R.q.h < 3900 && R.q.told !== 1) { R.q.told = 1; if (!burning()) { say(once('r1') ? 'r1' : 'r2', { cut: 1, keep: 1.5 }); if (X.n > 1 && far(R, w.me) > 1700 && once('k1')) { say('k1', { keep: 3 }); X.push = X.t; } } }
  if (X.bait) { X.bait = null; say(once('k2') ? 'k2' : 'k3', { cut: 1, keep: 2 }); }
  if (X.n >= 3 && H.length === 1 && H[0].hide && free && once('l1')) { say('l1', { keep: 4 }); say('l2', { keep: 6 }); }
  if (!f.hide && up_(f) && X.seen2 === 2 && free && X.n > 1 && once('x1')) say('x1', { keep: 2 });
}

/* ---------- 내 비행기 ---------- */
/* 단추를 켜거나 손잡이를 끝까지 밀 때만 애프터버너가 붙는다 */
{ const K0 = WAR.keys; WAR.keys = () => { const k = K0(); if (!X.on || V3.shot || fight.play.hold) return k; const hand = GRIP.read(); X.hand = !!hand && hand.thr > .92; if (!hand) k.thr = X.ab ? Math.max(.94, k.thr ?? 1) : Math.min(DARK, k.thr ?? 1); return k; }; }
const JET = '<path d="M4 7.5 h11 l3 2 v5 l-3 2 h-11"/><path d="M21 8 C31 8 38 10 45 12 C38 14 31 16 21 16 C25 13.4 25 10.6 21 8z"/>';
function torch(w, P) { const on = X.ab; if (P.peace || V3.failed || V3.dead || !w.me.alive || X.n < 2 && !X.ab) return WAR.hide('torch'); const b = WAR.btn('torch', on ? '불 끄기' : '불 켜기', { at: 'lume', key: 'KeyT', hot: !on && X.t - (X.push ?? -99) < 7, go: () => { X.ab = X.ab ? 0 : 1; X.flips++; X.push = -99; shot(X.ab ? 240 : 420, .09, X.ab ? .5 : .25, 'lowpass'); try { navigator.vibrate?.(X.ab ? 22 : 10); } catch {} } }); if (b.pic !== on) { b.pic = on; b.querySelector('svg').innerHTML = on ? '<path d="M10 12 h28"/>' + JET : JET; } }
/* 안 보이는 놈은 레이더에 마지막으로 잡힌 자리로 따라간다 */
function trail(w, me, t, s, base) { if (!t.hide || !t.echo) return base(me, t, s); const e = t.echo, p = mad(e.p, e.v, X.t - e.t), d = sub(p, me.pos), r = flat2(d), D = horiz(d), f = horiz(me.f), y = clamp((Math.max(p[1] + 40, 130) - me.pos[1]) / Math.max(700, r * .8), -.2, .2); if (between(f, D) > 1.35) { const c = round(me, D, sideTo(me, D)); return norm([c[0], y, c[2]]); } return norm([D[0], y, D[2]]); }
/* 아무것도 안 보일 때는 굴뚝 불을 보며 돈다。가까워지면 돌아서 나갔다가 다시 본다 */
function drive(w, P, dt) {
  const me = w.me, o = w.foe, blind = P.off(o), k = JETS.S.stick, hand = Math.hypot(...k) > .06, lead = blind && o.echo && GRIP.following(); P.near = 250; P.floor = 172; P.loaf = blind && !lead ? 1 : 0; P.cruise = blind ? lead ? clamp(o.echo ? len(o.echo.v) + (far(o, me) - 700) * .05 : 230, 215, 305) : 214 : 0; if (lead) P.loaf = 1;
  X.idle = !hand && !lead && !me.move ? (X.idle || 0) + dt : 0; if (!(blind && X.idle > .5) || LOOKOUT.busy) return; const d = sub(FLAME(), me.pos), h = flat2(d), u = horiz(d); if (X.off && h > 4200) X.off = 0; else if (!X.off && h < 1500) X.off = 1;
  ease(w, X.off ? horiz(add(mul(u, -1), mul([1, 0, 0], .6))) : u, clamp((330 - me.pos[1]) / 900 - me.f[1] * .5, -.16, .17), 2.6, dt);
}

/* ---------- 화면 ---------- */
/* 배기구의 불。뒤에서만 보인다。켜면 길게 뻗는다 */
function embers(w) {
  const px = pxSize(), eye = view.pos, dot_ = (p, r, k, c, min = 1.5) => { const a = Math.max(r, len(sub(p, eye)) * px * min); fx.puff(p, a, 0, 0, c, k, 1, 1); fx.puff(p, a * 3.4, 0, 0, c, k * .16, 1, 1); };
  for (const o of w.a) { if (!up_(o) || o.unseen) continue; const v = vis(o); if (!v.pos) continue; const d = sub(v.pos, eye), r = len(d) || 1, c_ = dot(v.n, mul(d, 1 / r)), back = ss(-.05, .75, c_), ab = o.thr > .92, j = LOOK[o.type].jets[0]; for (const s of [1, -1]) { const p = local(v, [j[0] - .5, j[1], j[2] * s]); if (ab) { const z = ss(900, 4200, r); dot_(p, .6, .9, [1, .62, .26], lerp(1.5, 2.3, z)); } else if (back > 0) dot_(p, .42, back * .62 * ss(7000, 3200, r), [1, .34, .11]); } if (o.q?.leg === 'wait') continue; if (o.fire || o.hp < 46) { const p = local(v, [-2.5, .1, 0]); dot_(p, .9, .9, [1, .56, .2], 1.9); } }
}
function glowing(w) { const G = REFINERY.glow(), me = w.me; for (const o of w.a) if (up_(o) && !o.unseen && o.thr > .92) { G.push({ p: o.pos, k: .9, c: [1, .5, .2], r: 16 }); break; } return G; }
function paint(w, dt) { REFINERY.step(dt); DIMOUT.S.glow = glowing(w); DIMOUT.paint(); const L = LUMEN.S.lamps; L.length = 0; REFINERY.light(L); REFINERY.paint(); embers(w); }
/* 레이더가 잡은 자리。훑을 때마다 켜졌다가 흐려진다 */
function blips(w) {
  if (V3.shot || V3.black > .5) return; g.save(); g.lineWidth = 1.6; g.textAlign = 'center'; g.font = `600 11px ${NUM}`; g.shadowColor = 'rgba(3,9,20,.9)'; g.shadowBlur = 4;
  for (const o of w.a) { const e = o.echo; if (!e || !o.hide || !up_(o) || o.q.leg === 'wait' && far(o, w.me) > 9000) continue; const a = clamp(1.15 - (X.t - e.t) * .42, 0, 1) * TOUR2.room(); if (a <= 0) continue; const p = spot(e.p); if (!p.on || p.x < 14 || p.x > W - 14 || p.y < 46 || p.y > H - 16) { g.restore(); LOOKOUT.edge({ alive: 1, pos: e.p }, '#a8e8bd', a * .8); g.save(); g.lineWidth = 1.6; g.textAlign = 'center'; g.font = `600 11px ${NUM}`; continue; } g.globalAlpha = a; g.strokeStyle = g.fillStyle = '#a8e8bd'; const s = 9; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(p.x + x * s, p.y + y * s * .4); g.lineTo(p.x + x * s, p.y + y * s); g.lineTo(p.x + x * s * .4, p.y + y * s); g.stroke(); } g.fillText((len(sub(e.p, w.me.pos)) / 1000).toFixed(1), p.x, p.y + 22); }
  g.restore();
}
/* 위 가운데의 눈금。탱크 여섯과 남은 미그 */
function gauge(w) {
  const G = COMM.S.goal; if (!G || V3.shot) return; const a = clamp((G.t - 3.3) / .4, 0, 1); if (a <= 0) return; const low = H < 480, K = low ? 1 : 1.25, y0 = low ? 40 : 50, T = TK(), hit = new Set(X.pound.map(h => h.i)); g.save(); g.globalAlpha *= a * TOUR2.room(); g.shadowColor = 'rgba(3,9,20,.85)'; g.shadowBlur = 4; g.translate(W / 2, y0); g.scale(K, K);
  T.forEach((q, i) => { const x = -52 + i * 17, on = hit.has(i) && w.t % .2 < .1; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, -4, 6, 2, 0, 0, 7); g.moveTo(x - 6, -4); g.lineTo(x - 6, 4); g.ellipse(x, 4, 6, 2, 0, PI, 0, true); g.lineTo(x + 6, -4); if (q.lost) { g.fillStyle = 'rgba(255,106,58,.95)'; g.strokeStyle = 'rgba(255,106,58,.55)'; g.stroke(); g.beginPath(); const s = 1 + .12 * Math.sin(w.t * 9 + i); g.moveTo(x - 3.6, 3); g.quadraticCurveTo(x - 4.6, -3, x, -9 * s); g.quadraticCurveTo(x + 4.8, -2, x + 3.4, 3); g.fill(); } else { g.strokeStyle = on ? '#ff6a52' : '#fff'; g.stroke(); g.fillStyle = on ? 'rgba(255,106,82,.8)' : 'rgba(255,255,255,.78)'; const k = q.hp * 8; g.fillRect(x - 5, 4 - k, 10, k + 1.2); } });
  w.a.forEach((o, i) => { const x = 62 + i * 15, on = up_(o); g.fillStyle = on ? o.hide ? 'rgba(255,90,82,.55)' : '#ff5a52' : 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(x, -7); g.lineTo(x + 1.4, -1.6); g.lineTo(x + 6, 3); g.lineTo(x + 1.4, 1.8); g.lineTo(x + 2.8, 6); g.lineTo(x - 2.8, 6); g.lineTo(x - 1.4, 1.8); g.lineTo(x - 6, 3); g.lineTo(x - 1.4, -1.6); g.closePath(); g.fill(); }); g.restore();
}

/* ---------- 여는 그림 ---------- */
/* 산 위에서 바다 쪽을 내려다본다。산골부터 바다까지 동네 단위로 불이 꺼지고、끝집의 불까지 꺼지면 굴뚝 불 하나만 남는다 */
const V_ = { hide: [], siren: null, n: 0, out: 0 }, EYE = { p: [1760, 660, 5120], f: [.935, -.125, -.355], fov: 36 }, T0 = 3.3, OFF = 12.5, BEATS = [0, .9, 1.3, 2.1, 2.9, 3.7, 4.5, 5.2, 5.9, 6.7];
const HOUSE = [[4008, 3.2, 4244, [1, .58, .26], .62, 0], [4027, 2.8, 4268, [.66, .88, 1], .50, .34], [3986, 5.6, 4226, [1, .68, .34], .80, .66]];      // 창 둘과 마당의 알전구。[x, 높이, z, 색, 밝기, 늦게 꺼지는 초]
CODA.SHOTS.dark10 = {
  sky: 1, cap: '1976년 8월 22일 밤, 동해안', T: 15.4, talk: [[.9, 'o1'], [10.9, 'o2'], [13.7, 'o3']].map(([t, id]) => [t, { who: SAY[id][0], s: SAY[id][1] }]),
  load: async () => { await Promise.all([REALM.load(ID), needKit('f4d'), needKit('mig19s')]); },
  in() { if (REALM.S.on !== ID) REALM.show(ID); REFINERY.raise(); DIMOUT.town(); DIMOUT.out(-1); V_.hide = (fight?.all || []).filter(o => !o.unseen); for (const o of V_.hide) o.unseen = 1; CODA.quiet(0, .2); FOLEY.wind(.05, 1); bits.length = 0; Object.assign(V_, { n: 0, out: 0, siren: SIREN.wail(10.4, .036) }); this.light(0); const P = fight?.play; if (P) P.paint = () => this.lamps(); post.cut(); },
  light(t) { const u = t - T0; DIMOUT.out(u < 0 ? -1 : u); DIMOUT.S.glow = [...REFINERY.glow(), ...DIMOUT.sheen(u < 0 ? -1 : u)]; DIMOUT.paint(); LUMEN.S.lamps.length = 0; REFINERY.light(LUMEN.S.lamps); },
  step(dt) { const t = CODA.S.t, u = t - T0; REFINERY.step(dt); this.light(t); while (V_.n < BEATS.length && u > BEATS[V_.n]) { shot(74 + 5 * V_.n, .20, .30 + .03 * V_.n, 'lowpass'); V_.n++; } if (!V_.out && t > OFF + .62) { V_.out = 1; shot(2300, .025, .30); } },
  lamps() { const t = CODA.S.t; REFINERY.paint(); for (const [x, h, z, c, k, late] of HOUSE) { const a = k * (1 - ss(OFF + late, OFF + late + .07, t)); if (a <= .01) continue; const p = [x, Math.max(0, groundAt(x, z)) + h, z], d = len(sub(p, view.pos)), r = Math.max(.5, d * pxSize() * 1.6); fx.puff(p, r, 0, 0, c, a, 1, 1); fx.puff(p, r * 5, 0, 0, c, a * .11, 1, 1); } },
  cam() { const t = CODA.S.t, f = norm(EYE.f); cam.pit = 0; CX = W / 2; CY = H / 2; view.look = 0; view.shake = 0; view.f = f; view.u = norm(add(UP, mul(cross(f, UP), .004 * Math.sin(t * .5)))); view.fov = wideFov(EYE.fov); aimCamera(add(EYE.p, mul(cross(f, UP), 1.2 * t)), f, view.u, view.fov, true); return true; },
  out() { if (fight?.play) fight.play.paint = null; V_.siren?.stop(); V_.siren = null; for (const o of V_.hide) o.unseen = 0; V_.hide = []; FOLEY.wind(0); REFINERY.strike(); DIMOUT.clear(); LUMEN.clear(); CODA.quiet(1, .2); bits.length = 0; }
};
const level = (d, V, more) => ({ k: 'level', fly(o, w, dt) { if (!o.air) FLYER.take(o); FLYER.pilot(o, norm(typeof d === 'function' ? d(o) : d), V, dt, { g: 3, p: 1, k: 1.2, ...more }); o.thr = .8; } });
/* 망원경으로 당긴 한 장면。불 앞을 지나가는 까만 미그 */
function* spotted(w, P) {
  const o = w.a[0], T = 3.5, F = dirOf(225); P.hold = { thr: .8 }; let t = 0, n = 0; w.me.rail = level(F, 250); put(o, o.pos, dirOf(194), 214, { guard: TOUGH }); o.rail = level(a => dirOf(192 - 5 * t), 214, { g: 2.6, p: .8, roll: -38 * D2 }); const c = add(FLAME(), [5, 20, 0]);
  film(t => { const m = vis(o).pos || o.pos, d = norm(sub(m, c)), R = cross(d, UP), e = add(m, add(mul(d, 470), add(mul(R, lerp(52, -27, t / T)), [0, -4, 0]))); return { p: e, f: norm(sub(c, e)), u: UP, fov: wideFov(6.6), lo: 1 }; }, T + 1); post.cut();
  while (t < T) { const dt = yield; t += dt; V3.black = Math.max(1 - ss(0, .12, t), ss(T - .12, T - .02, t)); if (!n && t > .30) { n = 1; say('a1', { cut: 1, keep: 4 }); say('a2', { keep: 5 }); } } V3.shot = null; V3.black = 0; w.me.rail = w.me.air = o.rail = o.air = null;
}
/* 공장 사무실 지붕에 선 사람들。안전모를 벗어 흔든다 */
const ROOF = { at: [-22, 12.7, 142.6], a: -28.6 }, MEN = [[5.4, -1.75, 0, 2.0], [6.6, .55, 1, 1.7], [9.4, -.35, 1, 2.3], [8.0, 2.35, 0, 1.9], [11.4, 1.3, 0, 1.5]];      // [앞으로, 옆으로, 옷, 흔드는 빠르기]
let crew = null;
function roofers() {
  if (!crew) { const M = SURFKIT.paints()[0], body = [[.030, .036, .060], [.075, .066, .045]].map(c => { const K = SURFKIT.carve(); SQUID.man(K, 0, 0, 0, { c, t: c.map(v => v * .8), cap: [.012, .011, .010], arms: [[.10, .80, -.27]] }); return K.geo(); }), A = SURFKIT.carve(), sk = [.30, .20, .14], hat = [.62, .56, .34]; A.rod([0, 0, 0], [.03, .30, .07], .066, .052, 6, [.04, .042, .05]); A.rod([.03, .30, .07], [.06, .62, .03], .052, .042, 6, [.04, .042, .05]); A.rod([.06, .62, .03], [.07, .70, .03], .046, .03, 5, sk, sk); A.rod([.08, .69, .03], [.10, .77, .03], .16, .135, 10, hat, hat); A.rod([.10, .77, .03], [.11, .84, .03], .135, .05, 10, hat, hat); const arm = A.geo(); crew = new THREE.Group(); crew.userData.land = 1; crew.men = MEN.map(([a, b, k]) => { const G = new THREE.Group(), q = new THREE.Group(), c = Math.cos(ROOF.a * D2), s = Math.sin(ROOF.a * D2); G.position.set(a * c - b * s, 0, a * s + b * c); G.rotation.y = -ROOF.a * D2; q.position.set(0, 1.36, .19); G.add(new THREE.Mesh(body[k], M)); q.add(new THREE.Mesh(arm, M)); G.add(q); crew.add(G); return q; }); }
  const O = REFINERY.O; crew.position.set(O[0] + ROOF.at[0], ROOF.at[1], O[2] + ROOF.at[2]); scene.add(crew); return crew;
}
const waving = t => crew.men.forEach((q, i) => { const k = ss(.3 + .5 * i, 1.1 + .5 * i, t); q.rotation.x = lerp(2.5, .10 + .62 * Math.sin(t * 2 * PI * MEN[i][3] * .8 + i * 1.9), k); });
/* 무전을 막는 소리。톱질하듯 떠는 높은 소리와 잡음 */
function jam(T, v = .10) { if (!ac || !prefs.loud) return null; const t = ac.currentTime, a = gain(0, bus.fx), s = loop(bus.noise, filt('bandpass', 1900, .7, a)), o = ac.createOscillator(), m = ac.createOscillator(), b = gain(.5, filt('bandpass', 1500, 1.1, a)), d = gain(260, o.frequency); o.type = 'sawtooth'; m.type = 'square'; o.frequency.value = 720; m.frequency.value = 9.5; m.connect(d); o.connect(b); a.gain.linearRampToValueAtTime(v, t + .05); for (let i = 1; i < T * 5; i++) a.gain.linearRampToValueAtTime(v * (.55 + .6 * Math.random()), t + i * .2); a.gain.linearRampToValueAtTime(0, t + T); o.start(t); m.start(t); for (const q of [s, o, m]) q.stop?.(t + T + .05); o.onended = () => a.disconnect(); return { stop() { a.gain.cancelScheduledValues(ac.currentTime); a.gain.setTargetAtTime(0, ac.currentTime, .05); } }; }
function* waved(w, P) {
  const me = w.me, O = REFINERY.O, e0 = add(O, ROOF.at), c = Math.cos(ROOF.a * D2), s = Math.sin(ROOF.a * D2), D = [-c, 0, -s], A = add(e0, [0, 27, 0]), V = 142, TA = 4.1, T = 9.1; let t = 0, n = 0, by = 0;
  yield* TOUR.fade(1, .5); P.hold = { thr: .7 }; P.over = null; P.each = null; P.sing = 0; P.quiet = 1; HUMMER.rest(); V3.tags = []; COMM.goal(null); bits.length = 0; if (w.missiles) w.missiles.length = 0; WRECK.reset(); for (const o of w.a) { o.unseen = 1; WAR.park(o); } roofers(); FOLEY.wind(.07, .5);
  const pose = o => { const u = (t - TA) * V, p = add(A, add(mul(D, u), mul([-D[2], 0, D[0]], 26 - .05 * u))); p[1] = A[1] + Math.max(0, -u) * .085; const f = norm([D[0], t < TA ? -.085 : .02, D[2]]); Object.assign(o, { pos: p, f, nose: norm(add(f, [0, .06, 0])), V, n: 1, thr: .8, ground: 0 }); o.u = o.cu = flat(spin(UP, f, .16 * Math.sin(t * .9)), o.nose); }; me.fire = 0; me.rail = { k: 'still', fly: pose }; pose(me); show(w);
  let last = null; film(t_ => { const e = add(e0, [0, 1.66 + .02 * Math.sin(t_ * 1.1), 0]), f0 = norm([c, .215, s]), q = norm(sub(vis(me).pos || me.pos, e)); if (!last || dot(f0, q) > .30 && t_ < TA) last = q; const k = .62 * ss(TA - 2.2, TA - .6, t_) * (1 - ss(TA + .1, TA + 1.9, t_)), f = norm(add(mul(f0, 1 - k), mul(last, k))); waving(t_); return { p: e, f, u: UP, fov: wideFov(43), lo: 1 }; }, T + 1);
  while (t < T) { const dt = yield; t += dt; V3.black = Math.max(1 - ss(0, .5, t), ss(T - .4, T - .03, t)); if (!by && t > TA - .75) { by = 1; SCENE.passBy(me); } if (!n && t > TA + .9) { n = 1; say('w1', { cut: 1, keep: 6 }); say('w2', { keep: 8 }); } }
  /* 돌아가는 길。앞은 캄캄하고 뒤에 굴뚝 불만 남는다 */
  scene.remove(crew); const B = dirOf(236), p0 = add(O, add(mul(B, 2300), [0, 430, 0])); V3.shot = null; put(me, p0, B, 205); me.rail = level([B[0], .04, B[2]], 205); show(w); t = 0; n = 0; const Q = [[.7, 'c1'], [2.1, 'c2'], [0, 'c3'], [.5, 'c4'], [.5, 'c5']]; let j = 0, U = 0; FOLEY.wind(.05, .5);
  film(t_ => { const v = vis(me).pos || me.pos, R = cross(B, UP), e = add(v, add(mul(B, 27 - .5 * t_), add(mul(R, 11 - .35 * t_), [0, 1.2, 0]))), a = add(v, [0, .4, 0]), q = norm(sub(a, e)), z = norm(sub(add(FLAME(), [0, 20, 0]), e)); return { p: e, f: norm(add(mul(q, .62), mul(z, .38))), u: UP, fov: wideFov(38), lo: 1 }; }, 40); post.cut();
  let j_ = null; const talk = (function* () { yield* wait(.8); say('c1', { cut: 1, keep: 9 }); yield* wait(INTERCOM.len(...SAY.c1) * .62); j_ = jam(7.5, .11); yield* wait(1.5); for (const id of ['c2', 'c3']) say(id, { keep: 20 }); yield* hush(12); yield* wait(.35); for (const id of ['c4', 'c5']) say(id, { keep: 20 }); yield* hush(12); yield* wait(.9); })(); talk.next(0);
  while (true) { const dt = yield; t += dt; V3.black = 1 - ss(0, .5, t); if (talk.next(dt).done) break; } yield* TOUR.fade(1, .6); j_?.stop(); FOLEY.wind(0); V3.shot = null; me.rail = null; me.air = null;
}

/* ---------- 임무 10 ---------- */
const N10 = {
  me: 'f4d', foe: 'mig19s', types: [], realm: ID, vox: INTERCOM.packs, reins: 6.5, free: false, nodive: true,
  cast(w) { w.lead = WAR.join(w, 'f4d', 0, { guard: SAFE }); w.a = [w.foe, ...Array.from({ length: 2 }, () => WAR.join(w, 'mig19s', 1))]; w.a.forEach((o, i) => { o.habit = ['turn', 'stop', 'up'][i]; }); },
  parts: [function* (w, P) {
    const me = w.me, L = w.lead, again = P.same, got = {}, once = k => got[k] ? 0 : got[k] = 1; Object.assign(X, { on: 1, once, t: 0, n: 1, dueT: null, ab: 0, hand: 0, lit: 0, used: 0, flips: 0, baits: 0, breaks: 0, fooled: 0, struck: 0, sung: 0, lost: 0, gone: 0, pound: [], spark: 0, broke: null, bait: null, hurt_: null, push: -99, told4: -99, idle: 0, off: 0, hot: 0, earT: 0, ears: 0, log: [] }); w.free_ = tidy; window.ENDED = '';
    const load = far_ => {
      const F = dirOf(225), R = cross(F, UP), a0 = add(MID, mul(dirOf(45), 9500)); put(w.a[0], [a0[0], 260, a0[2]], F, 214, { guard: TOUGH }); put(me, add(w.a[0].pos, add(mul(F, -1750), add(mul(R, 130), [0, 60, 0]))), F, 262); WAR.park(L); L.unseen = 1;
      for (const [i, o] of w.a.entries()) { if (i) put(o, add(WAIT[i], [1400, 0, 0]), dirOf(0), 215, { guard: TOUGH }); o.q = { n: 0, leg: '', t: 0, side: i % 2 ? 1 : -1, runs: 0, eye: 0 }; o.b_ = null; o.echo = null; o.scanT = .3 * i; o.msl = null; stores(o.slot, -1); o.fire = 0; if (i) go(o, 'wait'); else go(o, 'in', { T: 1, az: 45, step: 2 }); showPlane(o.slot, o, 0, true); if (far_) { o.unseen = 1; o.pos = [60000 + 400 * i, 300, -60000]; o.rail = { k: 'far', fly() {} }; } } if (far_) me.pos = add(me.pos, mul(F, -262 * 3)); show(w); moveCamera(0, true); post.cut();
    };
    P.mute = 1; P.sing = 0; P.quiet = 1; V3.tags = []; REFINERY.raise(); DIMOUT.town(); DIMOUT.out(999); { let t0 = w.t; P.paint = () => { const dt = clamp(w.t - t0, 0, .1); t0 = w.t; paint(w, dt); }; }
    if (again) { load(); Object.assign(V3, { black: 0, lift: 1 }); } else { yield* RISE.go(w, P, { title: { no: '임무 10', name: '등화관제', when: '1976년 8월 22일 밤 8시 반, 동해안' }, score: 0, place: () => load(1), say: [[.3, 'j1'], [.1, 'j2'], [.1, 'j3'], [.1, 'j4'], [.1, 'j5']].map(([t, id]) => [t, { who: SAY[id][0], s: SAY[id][1] }]), join: { T: JOIN, cam: [[-30, -17, -2.4], [-46, -4, 3], [-25, 3, 4.6]], fov: [30, 34, 45], lead: 90, to: .86 } }); load(); yield* spotted(w, P); moveCamera(0, true); post.cut(); } me.rail = null; me.air = null;
    TOUR2.sortie(w, P, on => { BANDIT.take(w, { on, line: -1e9, home: dirOf(0), gap: [1e9, 1e9], calm: 1e9 }); P.think = think; P.shaken = shaken; return dt => {}; }, { kg: 3600, msl: 2 }, { smoke() {}, lost() {}, relief() {}, trick() {} });
    P.mute = 0; P.hold = null; V3.tags = []; P.sight = (o, r) => X.seen2 = sight(o, r); P.sweep = (o, r) => swept(o, r); P.linger = [1.6, .9, 1.4]; P.chase = () => !P.mute && !P.hold && !me.rail && me.alive && up_(w.foe) && (!w.foe.hide || !!w.foe.echo); const base = P.track; P.track = (m, t, s) => trail(w, m, t, s, base);
    const step = P.each; P.each = dt => { X.t += dt; step(dt); if (P.peace) return; course(w, P, dt, once); drive(w, P, dt); torch(w, P); }; P.over = () => { gauge(w); blips(w); if (!V3.shot && X.t > 2) { const p = spot(FLAME()); if (!p.on || p.x < 0 || p.x > W) LOOKOUT.edge({ alive: 1, pos: FLAME() }, '#ffb35c', .55); } };
    setFoe(w, w.a[0], 1);
    while (true) {
      yield; if (!COMM.S.goal && X.t > .8) COMM.goal('정유공장을 지킨다'); if (X.lost >= 6) { window.ENDED = 'ward'; WAR.fail('정유공장이 다 탔다', null, { tip: '불을 켜면 미그가 탱크를 두고 나한테 온다', cam: lossCam() }); while (true) yield; }
      if (!w.a.some(up_)) break;
    }
    window.ENDED = 'clear'; WAR.hide('torch'); X.ab = 0; yield* TOUR2.won(w, P); yield* wait(3.2); yield* waved(w, P); yield* TOUR2.report(w, P, 110);
  }]
};
function lossCam() { const c = [5700, 60, 4620], t0 = clock; return () => { const a = 2.3 + (clock - t0) * .05, e = [c[0] + Math.cos(a) * 1500, 330, c[2] + Math.sin(a) * 1500]; return { p: e, f: norm(sub(c, e)), u: UP, fov: wideFov(38) }; }; }
function tidy() { X.on = X.ab = X.hand = 0; X.lit = 0; WAR.hide('torch'); if (crew) scene.remove(crew); FOLEY.wind(0); REFINERY.strike(); DIMOUT.clear(); LUMEN.clear(); }

DOOR.OWN[110] = { cap: '그날 밤 9시 반, 불 꺼진 격납고. 바퀴 덮개 안쪽', torch: 1, say: [['M', '손전등 켜고 그리니까 삐뚤어집니다.'], ['G', '낮에 그린 것도 삐뚤다.']] };
TOUR2.TIP[110] = '불을 켜면 미그가 탱크를 두고 나한테 온다';
TOUR2.add(110, {
  at: ['임무 10', '1976년 8월, 동해안', '등화관제'], text: { air10: SAY.air10, wing10: SAY.wing10, soot10: SAY.soot10, none10: SAY.none10, boat10: SAY.boat10 }, line: [{ shots: ['dark10'] }, { fly: N10 }, DOOR.line(110, ['fact110'])],
  paper: { date: '1976년 8월 22일', air: 'air10', num: n => `모두 ${TOUR2.TIMES[n]} 번 털었습니다.`, get joke() { return X.struck ? 'soot10' : 'wing10'; }, none: ['none10', 'boat10'], solo: 1, note: '후방석이 노래를 부름. 작았음.', dare: () => ['애프터버너 한 번도 안 켜기', X.used ? '켬' : '해냄', !X.used], log: () => { const T = TOUR2.T, m = T.got.mig19s || 0; return { n: m, word: '격추', unit: '대', kill: m ? `미그-19 ${m}대` : '', ammo: T.fox ? `미사일 ${T.fox}발${X.struck ? '(굴뚝에 맞음)' : ''}` : '' }; } },
  fact: '1976년 판문점 사건이 있고 나서, 낮에만 하던 민방위 훈련을 밤에도 하게 됐다. 1977년 12월 2일에는 서울이 밤 9시 40분부터 70분 동안 불을 껐다. 불이 새는 집은 민방위 대원이 대문을 두드렸다.'
});
return { PACE, N10, X, SAY, LEG, go, sight, aware, shade, swept, resume, up: up_ };
})(s => say(s, GOLD, 1.8), once);
