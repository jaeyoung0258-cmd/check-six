'use strict';
/* ==================================================================
   2편(1970年代)の、高い所から1機ずつ降りてきて撃ち、そのまま上へ抜けていく敵。MiG-21 の戦い方。飛び方はぜんぶ本物の機体の力の中で、急に現れない
     STOOP.take(w, { ward, on, gap, high, far, prey, hunt })   任務の頭で1度。ward 守る機体  gap 次に降りるまでの秒  high, far 待つ高さと遠さ  prey 自機のうしろへ回る間隔  hunt その最初まで
     STOOP.step(w, P, dt)     毎歩。次に誰が降りるか、誰を狙うか
     STOOP.fly(w, o, dt)      lookout.js の mind から。敵の1歩
     STOOP.toll(o)            その1度で守る機体に負わせられる傷の上限。こちらに邪魔されずに撃てた回数(S.easy)が続くほど、次は深く当ててくる
     STOOP.under(w, o, t)     1機が水面に張り付いて寄り、t の腹の下から突き上げて撃つ。撃ち落とすか、t が逃げ切るまで、何度でも来る
   1機の流れ
     perch 高い所を回って待つ → dive 降りて、浅い角度に直してから、近づいて短く撃つ → out 速さを使って上へ抜ける → perch
     降りている間や抜ける時に、自機がうしろから狙うと、撃つのをやめてくせの機動で振り切る(bandit.js と同じ)。弾は積んだ分だけで、撃ち切れば帰る
   on(出来事, 中身)
     stoop 降り始めた   hunt 自機のうしろへ回り始めた   strafe 守る機体に当てた   foiled 撃てずに抜けた   smoke 煙を引いて逃げ始めた   empty 弾が切れて帰り始めた   lost 遠くへ去った   belly 腹の下から撃ち始めた
   ================================================================== */
const STOOP = (() => {
const S = { w: null, ward: null, on: null, wait: 0, gap: [1.5, 4], high: 3100, far: 3900, runs: 0, home: [0, 0, -1], hold: 0, at: null, late: [] }, { brain, begin, drill, pressed, low, stalk, creep, breathe } = BANDIT, K = SKILL.vet;
const LAME = .3;      // 煙を引いた機体の推力。発動機がまともに回らず、速さが落ちていく。追えば10秒ほどで追いつける
const live = w => w.them.filter(o => o.alive && !o.sunk), apart = (a, b) => len(sub(a.pos, b.pos)), sky = o => o.pos[1] - o.ground, go = (o, k) => { const b = brain(o); b.leg = k; b.t = 0; b.run = 0; };
/* 地面だけは避けて、D へ向ける */
function steer(o, D, top, thr, more) { const up = saveFrom(o, .78); return up && !o.stall ? { L: up, thr, fire: false } : { L: toward(o, D, top), thr, fire: false, ...more }; }
const hold = (o, V) => ({ thr: clamp(.6 + (V - o.V) / 30, .05, 1), brake: o.V > V + 28 ? 1 : 0 });

/* うしろへ向き直る時は、真上へ引いて大きな輪を描かず、いまの高さのまま水平に回る。y は高さを直す分 */
function level(o, D, y) { const f = horiz(o.f), d = horiz(D), a = between(f, d); if (a < 1.2) return D; const s = Math.sign(f[0] * d[2] - f[2] * d[0]) || 1, c = Math.cos(1.15), q = Math.sin(1.15) * s; return norm([f[0] * c - f[2] * q, y, f[0] * q + f[2] * c]); }

/* ---------- 段ごとの飛び方 ----------
   うしろに気付いていない間は、ゆるくしか曲がらない。1975年のミサイルは、強く曲がる相手には付いていけないので、そこが狙い目になる */
const LEG = {
  /* 守る機体のまわりを、高く遠く回る */
  perch(w, o, b) {
    const d = sub(o.pos, S.ward.pos), r = Math.hypot(d[0], d[2]), out = horiz(d), t = mul(cross(UP, out), b.side), y = clamp((S.high + (b.lift ||= 500 * (Math.random() - .5)) - o.pos[1]) / 900, -.25, .55) * clamp((o.V - 150) / 70, .1, 1);
    return steer(o, norm(add(add(t, mul(out, clamp((S.far - r) / 1400, -1.3, 1.3))), [0, y, 0])), 2.3, 1, hold(o, 218));
  },
  /* まず、相手のうしろ上 2.3km の点へ急に降りる。そこからは浅く、まっすぐ狙う */
  dive(w, o, b, dt) {
    const t = b.at, tv = mul(t.f, t.V), s = aimAt(o, t, K.lag), flat_ = Math.hypot(t.pos[0] - o.pos[0], t.pos[2] - o.pos[2]);
    if (!b.run) { const P = mad(t.pos, tv, clamp((s.r - 2300) / 300, 0, 9)), Q = add(P, add(mul(horiz(sub(o.pos, P)), 2300), [0, 800, 0])), d = sub(Q, o.pos); if (len(d) < 620 || flat_ < 2500) { b.run = 1; b.burst = b.aim = 0; } else return steer(o, level(o, norm(d), clamp((S.high - o.pos[1]) / 900, -.35, .15)), between(horiz(o.f), horiz(d)) > .6 ? 4.2 : 2.4, 1, hold(o, 305)); }
    b.aim = s.off < .3 ? (b.aim || 0) + dt : 0; const near = s.r < 1150, D0 = near ? s.a : norm(sub(mad(t.pos, tv, (s.r - 700) / (o.V + 60)), o.pos)), sway = K.wob * (1.2 + s.r / 800) * (1 + 1.4 * Math.exp(-b.aim / 1.1)), on = s.r < 930 && s.err < t.p.len * .30 / s.r * 1.2 + sway && b.burst < 1.3, D = near ? wobble(o, D0, sway, dt, w.rnd) : D0;
    if (on) { b.burst += dt; b.shot += dt; } if (s.r < 330 || b.burst >= 1.3 || s.off > 1.1 && s.r < 1600 || b.t > (b.run && s.off < .5 && s.r < 3400 ? 50 : 34) || sky(o) < 70 - o.f[1] * o.V * 1.15) { leave(o, b); return LEG.out(w, o, b); }
    const up = saveFrom(o, .9, -40, 2.2); return { L: up && !near ? up : toward(o, D, near ? 99 : 5, near ? losRate(o, t, s) : null), ...hold(o, near ? 285 : 300), fine: between(D, o.nose) < .14 ? trim(o, D, 2.4, K.trim) : null, fire: on };
  },
  /* 自機のうしろへ回る。待ち場所に入れたら詰めて、短く撃ったら抜ける。曲がり負けても、長く付けなくても抜ける */
  hunt(w, o, b, dt) {
    const me = w.me, q = LOOKOUT.aimOn(me, o), on = LOOKOUT.S.th === o, out = () => { leave(o, b); return LEG.out(w, o, b); }; if (!b.run) { if (q.r < 2600 && q.tail < 1.15 && q.nose < 1 || q.r < 1700 && q.nose < .5) { b.run = 1; b.t = b.fox = 0; b.burst = b.aim = b.cool = 0; b.from = b.shot; } else if (b.t > 24) return out();
      /* 相手が強く回っている間は、うしろの点を追っても届かない。まっすぐ寄って、相手の尾がこちらへ回ってくるのを待つ */
      if (q.nose > .9 || me.n > 3 && q.r > 1700) return steer(o, norm(sub(add(mad(me.pos, mul(me.f, me.V), q.r > 3200 ? 2 : -.8), [0, 160, 0]), o.pos)), q.nose > .7 ? 7 : 5, 1, hold(o, q.r > 2000 ? 345 : me.V + 60)); return stalk(w, o); }
    if (b.shot - b.from > 1.5 || q.tail > 1.8 && q.r < 1800 || q.r < 250 && q.vc > 10 || b.t > (on ? 15 : 12)) return out();
    /* ミサイルがあれば、まずまっすぐ向けて1発。撃ったら抜ける */
    if (b.fox) { if ((b.fox += dt) > .9) return out(); } else if (w.missiles.some(m => m.by === o && m.live)) b.fox = .01;
    if (o.msl?.n > 0 && !b.fox && q.r > 650 && q.r < 2500 && q.tail < .9) { const D = norm(sub(me.pos, o.pos)), c = steer(o, D, 7, 1, { ...hold(o, me.V + 70), fine: between(D, o.nose) < .14 ? trim(o, D, 2, K.trim) : null }); if (o.msl.on && q.tail < .75) c.msl = 1; return c; }
    const c = creep(w, o, dt); if (c.fire) b.shot += dt; return c;
  },
  /* 降りてきた速さで、上へ抜ける。数秒だけ。あとは perch が、守る機体のまわりを回りながら高さを取り戻す */
  out(w, o, b) {
    const me = w.me, f = horiz(o.f), R = cross(f, UP), side = apart(o, me) < 2400 ? Math.sign(dot(sub(o.pos, me.pos), R)) * .22 : 0, y = clamp((o.V - 155) / 120, .10, .85); if (b.t > 4.5 || o.pos[1] > S.high * .9) go(o, 'perch');
    return steer(o, norm(add(add(f, mul(R, side)), [0, y, 0])), b.t < 2.4 ? 5.6 : 2.4, 1);
  },
  /* 帰る */
  home(w, o, b) { if (b.t > 26 && apart(o, w.me) > 4200 || b.t > 60) { WAR.park(o); S.on?.('lost', o); } return steer(o, norm(add(S.home, [0, clamp((1800 - o.pos[1]) / 2400, -.2, .25), 0])), 4, 1); },
  /* 水面に張り付いて来る   1 這って寄る  2 機首を上げて、腹の下から撃つ  3 背面になって水面へ戻り、遠くへ抜けてから向き直る */
  under(w, o, b, dt) {
    const t = b.at, tv = mul(t.f, t.V), h = Math.hypot(t.pos[0] - o.pos[0], t.pos[2] - o.pos[2]), up = t.pos[1] - o.pos[1]; b.step ||= 1;
    if (b.step === 1) {
      const P = mad(t.pos, tv, clamp((h - 700) / 330, 0, 14)), d = horiz(sub(P, o.pos)), off = between(horiz(o.f), d); if (h < clamp(up * .95 + 900, 1000, 1900) && off < .30) { b.step = 2; b.t = b.burst = b.aim = 0; } else if (h < 650 || b.t > 40) { b.step = 3; b.t = 0; }
      return hug(w, o, b, dt, d, h > 2800 ? 285 : 246);
    }
    if (b.step === 2) {
      const s = aimAt(o, t, K.lag), near = s.r < 1150; b.aim = s.off < .3 ? (b.aim || 0) + dt : 0; const sway = K.wob * (1.1 + s.r / 900) * (1 + 1.2 * Math.exp(-b.aim / .8)), on = s.r < 900 && s.err < t.p.len * .30 / s.r * 1.2 + sway && b.burst < 1.2; if (on) { if (!b.burst) S.on?.('belly', { o, n: b.runs = (b.runs || 0) + 1 }); b.burst += dt; b.shot += dt; }
      if (s.r < 340 || b.burst >= 1.2 || s.off > 1 && s.r < 1500 || b.t > 9) leave(o, b); return { L: toward(o, near ? wobble(o, s.a, sway, dt, w.rnd) : norm(sub(mad(t.pos, tv, s.r / 420), o.pos)), near ? 99 : 7, near ? losRate(o, t, s) : null), ...hold(o, 250), fine: between(s.a, o.nose) < .14 ? trim(o, s.a, 2.4, K.trim) : null, fire: on };
    }
    if (b.shot > 4.3) { go(o, 'home'); S.on?.('empty', o); } else if (b.t > 2 && h > 1650 || b.t > 18) { b.step = 1; b.t = b.dose = 0; b.easy = S.easy; } const f = horiz(o.f); return sky(o) > 250 ? steer(o, norm([f[0], -.62, f[2]]), 6, 1, hold(o, 262)) : hug(w, o, b, dt, f, 244);
  }
};
/* 水面を這って d の向きへ。先に島の斜面があれば、何より先に越える */
function hug(w, o, b, dt, d, V) { for (const t of [.7, 1.5, 2.6, 4]) { const q = mad(o.pos, o.f, o.V * t), g_ = groundAt(q[0], q[2]); if (g_ > 2 && q[1] - g_ < 55) return { L: mul(flat(UP, o.f), Math.max(2, o.nAv * .9)), thr: 1, fire: false }; } b.calm = 1; const c = low(w, o, b, dt, d, 62); b.calm = 0; return { ...c, ...hold(o, V) }; }
/* 抜ける。撃って当てたか、撃てなかったかを知らせて、次までの間を置く */
function leave(o, b) { if (b.leg === 'hunt') { go(o, 'out'); S.hunt = S.prey[0] + (S.prey[1] - S.prey[0]) * Math.random(); return; } if (b.leg === 'under') { if (b.step === 2) { S.late.push({ o, t: 1.1 }); S.easy++; } b.step = 3; b.t = 0; return; } if (b.leg !== 'dive') return; S.easy++; go(o, 'out'); S.wait = S.gap[0] + (S.gap[1] - S.gap[0]) * Math.random(); S.late.push({ o, t: 1.1 }); }

/* すぐ脇を曳光弾が抜ければ、どの向きから撃たれても、撃つのをやめて逃げる */
function flinch(w, o, b, dt) { const q = LOOKOUT.aimOn(o, w.me); b.near = w.me.firing && q.r < 1100 && q.nose < .05 + 14 / q.r ? (b.near || 0) + dt : Math.max(0, (b.near || 0) - dt); return b.near > .28; }

/* ---------- 1歩 ---------- */
/* 水面から来る1機は、振り切れば、またすぐ守る機体へ向かう(b.bold の間は、うしろに付かれただけでは逃げない)。そこが、いちばんの狙い目 */
/* ミサイルに気付くかどうか。MiG-21 は、うしろがほとんど見えない。最初の1発は、まず気付かない。振り切ろうとした直後は、うしろを気にしている */
function fly_(w, o, dt) {
  const b = brain(o), me = w.me; b.t = (b.t || 0) + dt; b.leg ||= 'perch'; b.shot ||= 0;
  if (!b.flee && o.hp < 60 && o.hitBy?.by?.team === 0) { leave(o, b); S.easy = 0; b.flee = 1; b.m = null; b.deck = 0; b.t = 0; S.on?.('smoke', o); } if (b.flee) { if (b.t > 20 && apart(o, me) > 4200) { WAR.park(o); S.on?.('lost', o); } const c = low(w, o, b, dt, S.home); c.thr = LAME; c.brake = clamp((o.V - 228) / 40, 0, .6); return c; }
  const m = inbound(w, o); if (m) { if (b.saw !== m.m.id) { b.saw = m.m.id; b.sees = Math.random() < (S.foxes++ ? b.n && b.t < 9 ? .75 : .45 : .2); } const away = b.sees ? dodge(o, w, dt, true, {}) : null; if (away) { leave(o, b); S.easy = 0; b.m = null; return command(o, away, false, aimAt(o, me, K.lag), K, me); } }
  const low_ = b.leg === 'under'; b.bold = Math.max(0, (b.bold || 0) - dt); if (low_ && b.m?.t > 5) { b.m = null; o.ai.plan = null; } if (low_) b.deck = 0;
  const trick = drill(w, o, b, dt); if (trick) return trick; if (b.rest > 0) { b.rest -= dt; const c = breathe(w, o); return low_ ? { ...c, ...hold(o, 262) } : c; }      // くせの機動で速さを使い切った後は、まっすぐ飛んで取り戻す。いちばんの狙い目
  if ((b.leg === 'dive' || b.leg === 'out' || b.leg === 'under' || b.leg === 'hunt' && b.t > 1) && (pressed(w, o, b, dt) && !b.bold || flinch(w, o, b, dt))) { leave(o, b); S.easy = 0; begin(w, o, b); if (low_) b.bold = 12; return fly_(w, o, 0); }
  return LEG[b.leg](w, o, b, dt);
}

/* ---------- 誰が降りるか ---------- */
/* 守る機体へ降りるのは、いつも1機だけ。自機から見て、横の方から降りてくる者を選ぶ(追い付けて、撃てる)。それとは別に、prey 秒ごとに1機が自機のうしろへ回る。1機しか残っていなければ、かわるがわる */
function step(w, P, dt) {
  const me = w.me, W = S.ward; if (W?.alive) { const lost = S.hp - W.hp; if (lost > 0 && W.hitBy?.by?.b_) W.hitBy.by.b_.dose = (W.hitBy.by.b_.dose || 0) + lost; S.hp = W.hp; }
  for (const q of S.late) if ((q.t -= dt) <= 0) { const d = q.o.b_.dose; S.on?.(d > 1 ? 'strafe' : 'foiled', { o: q.o, dose: d }); } S.late = S.late.filter(q => q.t > 0);
  const L = live(w).filter(o => { const b = brain(o); return !b.flee && b.leg !== 'home' && b.leg !== 'under'; }); S.at = L.find(o => o.b_.leg === 'dive') || null; const H = L.find(o => o.b_.leg === 'hunt'); for (const o of L) { const b = o.b_; if (b.shot > 4.4 && b.leg === 'perch') { go(o, 'home'); S.on?.('empty', o); } }
  if (S.hold || P.peace || !W?.alive) return; if (!H) S.hunt -= dt; if (!S.at) S.wait -= dt;
  if (!H && S.hunt <= 0 && me.alive && !LOOKOUT.busy) { let a = null, top = 9; for (const o of L) { const b = o.b_; if (b.m || b.deck > 0 || !(b.leg === 'perch' || b.leg === 'out' && b.t > 4)) continue; const q = LOOKOUT.aimOn(me, o), k = q.tail + q.r / 3000 + q.nose * .7; if (q.r < 4200 && q.tail < 1.6 && k < top) { top = k; a = o; } } if (a) { stealth(w, a); return; } }
  const A = L.filter(o => o.b_.leg === 'perch' && o.b_.t > 1.5 && o.pos[1] > S.high * .6 && !o.b_.m); if (!A.length) return; if (S.at || S.wait > 0 || H && L.length < 2 || LOOKOUT.busy) return;
  const m = horiz(sub(me.pos, W.pos)), score = o => -Math.abs(between(horiz(sub(o.pos, W.pos)), m) - 1.35) + Math.random() * .6 - Math.abs(apart(o, W) - S.far) / 3000; send(w, A.reduce((a, o) => score(o) > score(a) ? o : a), W);
}
function send(w, o, t) { const b = brain(o); go(o, 'dive'); b.at = t; b.dose = 0; b.burst = 0; b.press = 0; b.run = 0; b.easy = S.easy; S.runs++; S.at = o; setMark(o, t); S.on?.('stoop', { o, t, n: S.runs }); }
/* 自機のうしろへ1機をやる。もともとうしろ半分にいて、近い者だけ */
function stealth(w, o) { const b = brain(o); go(o, 'hunt'); b.at = w.me; b.press = 0; o.ai.plan = null; setMark(o, w.me); S.on?.('hunt', { o }); }
/* o.deep: 水面にいる間は、上からは見えない  o.sly: 最初の1度を撃つまで、後ろの席は何も言わない(lookout.js) */
function under(w, o, t) { const b = brain(o); go(o, 'under'); Object.assign(b, { at: t, step: 1, m: null, deck: 0, press: 0, dose: 0, runs: 0, easy: S.easy }); o.deep = o.sly = 1; setMark(o, t); }
/* 自機のうしろに付いたのに振り切られた(lookout.js から) */
function shaken(o) { const b = o.b_; if (S.w !== fight || !b) return; leave(o, b); }
function take(w, { ward, on = null, gap = [1.5, 4], high = 2600, far = 3400, home = [0, 0, -1], wait = 4, prey = [15, 24], hunt = 19 } = {}) { Object.assign(S, { w, ward, on, gap, high, far, home, wait, prey, hunt, runs: 0, hold: 0, at: null, late: [], foxes: 0, easy: 0, hp: ward?.hp ?? 100 }); }
const toll = o => 14 + 8 * Math.min(3, o.b_?.easy || 0);
return { S, toll, take, step, fly: fly_, send, stealth, under, shaken, go };
})();
