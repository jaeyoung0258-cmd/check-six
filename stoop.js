'use strict';
/* ==================================================================
   2편(1970年代)の、高い所から1機ずつ降りてきて撃ち、そのまま上へ抜けていく敵。MiG-21 の戦い方。飛び方はぜんぶ本物の機体の力の中で、急に現れない
     STOOP.take(w, { ward, on, gap, high, far, prey, hunt })   任務の頭で1度。ward 守る機体  gap 次に降りるまでの秒  high, far 待つ高さと遠さ  prey 自機のうしろへ回る間隔  hunt その最初まで
     STOOP.step(w, P, dt)     毎歩。次に誰が降りるか、誰を狙うか
     STOOP.fly(w, o, dt)      lookout.js の mind から。敵の1歩
     STOOP.sneak(w, o)        残った1機が、低く回り込んで、自機の腹の下から上がってくる
   1機の流れ
     perch 高い所を回って待つ → dive 降りて、浅い角度に直してから、近づいて短く撃つ → out 速さを使って上へ抜ける → perch
     降りている間や抜ける時に、自機がうしろから狙うと、撃つのをやめてくせの機動で振り切る(bandit.js と同じ)。弾は積んだ分だけで、撃ち切れば帰る
   on(出来事, 中身)
     stoop 降り始めた   hunt 自機のうしろへ回り始めた   strafe 守る機体に当てた   foiled 撃てずに抜けた   smoke 煙を引いて逃げ始めた   empty 弾が切れて帰り始めた   lost 遠くへ去った   sneak 下から撃った
   ================================================================== */
const STOOP = (() => {
const S = { w: null, ward: null, on: null, wait: 0, gap: [1.5, 4], high: 3100, far: 3900, runs: 0, home: [0, 0, -1], hold: 0, at: null, late: [] }, { brain, begin, drill, pressed, low, stalk, creep } = BANDIT, K = SKILL.vet;
const LAME = .5;      // 煙を引いた機体の推力。後燃器が使えず、追えば追いつける
const live = w => w.them.filter(o => o.alive && !o.sunk), apart = (a, b) => len(sub(a.pos, b.pos)), sky = o => o.pos[1] - o.ground, go = (o, k) => { const b = brain(o); b.leg = k; b.t = 0; b.run = 0; };
/* 地面だけは避けて、D へ向ける */
function steer(o, D, top, thr, more) { const up = saveFrom(o, .78); return up && !o.stall ? { L: up, thr, fire: false } : { L: toward(o, D, top), thr, fire: false, ...more }; }
const hold = (o, V) => ({ thr: clamp(.6 + (V - o.V) / 30, .05, 1), brake: o.V > V + 28 ? 1 : 0 });

/* ---------- 段ごとの飛び方 ---------- */
const LEG = {
  /* 守る機体のまわりを、高く遠く回る */
  perch(w, o, b) {
    const d = sub(o.pos, S.ward.pos), r = Math.hypot(d[0], d[2]), out = horiz(d), t = mul(cross(UP, out), b.side), y = clamp((S.high + (b.lift ||= 500 * (Math.random() - .5)) - o.pos[1]) / 900, -.25, .55) * clamp((o.V - 150) / 70, .1, 1);
    return steer(o, norm(add(add(t, mul(out, clamp((S.far - r) / 1400, -1.3, 1.3))), [0, y, 0])), Math.max(2.4, o.nSus), y > .08 || o.V < 225 ? 1 : hold(o, 262).thr);
  },
  /* まず、相手のうしろ上 2.3km の点へ急に降りる。そこからは浅く、まっすぐ狙う */
  dive(w, o, b, dt) {
    const t = b.at, tv = mul(t.f, t.V), s = aimAt(o, t, K.lag), flat_ = Math.hypot(t.pos[0] - o.pos[0], t.pos[2] - o.pos[2]);
    if (!b.run) { const P = mad(t.pos, tv, clamp((s.r - 2300) / 300, 0, 9)), Q = add(P, add(mul(horiz(sub(o.pos, P)), 2300), [0, 800, 0])), d = sub(Q, o.pos); if (len(d) < 620 || flat_ < 2500) { b.run = 1; b.burst = b.aim = 0; } else return steer(o, norm(d), 4.6, 1, hold(o, 305)); }
    b.aim = s.off < .3 ? (b.aim || 0) + dt : 0; const near = s.r < 1150, D0 = near ? s.a : norm(sub(mad(t.pos, tv, (s.r - 700) / (o.V + 60)), o.pos)), sway = K.wob * (1.2 + s.r / 800) * (1 + 1.4 * Math.exp(-b.aim / 1.1)), on = s.r < 930 && s.err < t.p.len * .30 / s.r * 1.2 + sway && b.burst < 1.3, D = near ? wobble(o, D0, sway, dt, w.rnd) : D0;
    if (on) { b.burst += dt; b.shot += dt; } if (s.r < 330 || b.burst >= 1.3 || s.off > 1.1 && s.r < 1600 || b.t > 34 || sky(o) < 70 - o.f[1] * o.V * 1.15) { leave(o, b); return LEG.out(w, o, b); }
    const up = saveFrom(o, .9, -40, 2.2); return { L: up && !near ? up : toward(o, D, near ? 99 : 5, near ? losRate(o, t, s) : null), ...hold(o, near ? 285 : 300), fine: between(D, o.nose) < .14 ? trim(o, D, 2.4, K.trim) : null, fire: on };
  },
  /* 自機のうしろへ回る。待ち場所に入れたら詰めて、短く撃ったら抜ける。曲がり負けても、長く付けなくても抜ける */
  hunt(w, o, b, dt) {
    const me = w.me, q = LOOKOUT.aimOn(me, o), on = LOOKOUT.S.th === o, out = () => { leave(o, b); return LEG.out(w, o, b); }; if (!b.run) { if (q.r < 2600 && q.tail < 1.15) { b.run = 1; b.t = b.fox = 0; b.burst = b.aim = b.cool = 0; b.from = b.shot; } else if (b.t > 24) return out(); return stalk(w, o); }
    if (b.shot - b.from > 1.5 || q.tail > 1.8 && q.r < 1800 || q.r < 250 && q.vc > 10 || b.t > (on ? 15 : 12)) return out();
    /* ミサイルがあれば、まずまっすぐ向けて1発。撃ったら抜ける */
    if (b.fox) { if ((b.fox += dt) > .9) return out(); } else if (w.missiles.some(m => m.by === o && m.live)) b.fox = .01;
    if (o.msl?.n > 0 && !b.fox && q.r > 650 && q.r < 2500 && q.tail < .9) { const D = norm(sub(me.pos, o.pos)), c = steer(o, D, 7, 1, { ...hold(o, me.V + 70), fine: between(D, o.nose) < .14 ? trim(o, D, 2, K.trim) : null }); if (o.msl.on && q.tail < .75) c.msl = 1; return c; }
    const c = creep(w, o, dt); if (c.fire) b.shot += dt; return c;
  },
  /* 降りてきた速さで、上へ抜ける */
  out(w, o, b) {
    const me = w.me, f = horiz(o.f), R = cross(f, UP), d = sub(o.pos, me.pos), side = apart(o, me) < 2400 ? Math.sign(dot(d, R)) * .22 : 0, y = clamp((o.V - 155) / 120, .10, .85); if (o.pos[1] > S.high * .85 || b.t > 30) go(o, 'perch'); return steer(o, norm(add(add(f, mul(R, side)), [0, y, 0])), 5.6, 1);
  },
  /* 帰る */
  home(w, o, b) { if (b.t > 26 && apart(o, w.me) > 4200 || b.t > 60) { WAR.park(o); S.on?.('lost', o); } return steer(o, norm(add(S.home, [0, clamp((1800 - o.pos[1]) / 2400, -.2, .25), 0])), 4, 1); },
  /* 1 水面まで降りて、自機のうしろへ回る  2 腹の下へ寄って、突き上げて撃つ  3 また下へ抜けて、北へ帰る */
  sneak(w, o, b, dt) {
    const me = w.me, f = horiz(me.f), q = LOOKOUT.aimOn(me, o), y = me.ground + 90; b.step ||= 1;
    if (b.step === 1) { const Q = add(me.pos, mul(f, -2600)); Q[1] = y; const d = sub(Q, o.pos), h = Math.hypot(d[0], d[2]); if (sky(o) < 420 && (h < 1300 || q.tail < 1.0 && q.r < 4200) || b.t > 34) { b.step = 2; b.t = 0; } return skim_(o, d, h > 3000 ? 300 : me.V + 60, clamp((y - o.pos[1]) / 1500, -.55, .2)); }
    if (b.step === 2) {
      const s = aimAt(o, me, K.lag); if (s.r > 950) { const P = mad(me.pos, mul(me.f, me.V), clamp(s.r / 420, 0, 7) * .5); return skim_(o, sub(P, o.pos), me.V + clamp((s.r - 500) / 9, 45, 120), clamp((Math.max(y, me.pos[1] - 620) - o.pos[1]) / 900, -.3, .3)); }
      b.aim = s.off < .3 ? (b.aim || 0) + dt : 0; const sway = K.wob * 1.1, on = s.r < 720 && s.err < me.p.len * .42 / s.r + sway; if (on) b.shot_ = (b.shot_ || 0) + dt; if (b.shot_ > .9 || s.r < 190 || s.off > 1.3 || b.t > 40) { b.step = 3; b.t = 0; S.on?.('sneak', { o, hit: me.hitBy?.by === o, shot: b.shot_ || 0 }); }
      const up = saveFrom(o, .9, -40, 2); return { L: up || toward(o, wobble(o, s.a, sway, dt, w.rnd), 99, losRate(o, me, s)), ...hold(o, me.V + 55), fire: on };
    }
    if (b.t > 9 && apart(o, me) > 3600 || b.t > 40) { WAR.park(o); S.on?.('lost', o); } return skim_(o, b.t < 2.2 ? add(horiz(o.f), mul(S.home, .2)) : S.home, 420, clamp((y - o.pos[1]) / 800, -.6, .2));
  }
};
/* 水面へ寄せながら、d の向きへ */
function skim_(o, d, V, y) { const h = horiz(d), c = Math.sqrt(1 - Math.min(.9, y * y)); return steer(o, norm([h[0] * c, y, h[2] * c]), Math.max(4.2, o.nSus), 1, hold(o, V)); }
/* 抜ける。撃って当てたか、撃てなかったかを知らせて、次までの間を置く */
function leave(o, b) { if (b.leg === 'hunt') { go(o, 'out'); S.hunt = S.prey[0] + (S.prey[1] - S.prey[0]) * Math.random(); return; } if (b.leg !== 'dive') return; go(o, 'out'); S.wait = S.gap[0] + (S.gap[1] - S.gap[0]) * Math.random(); S.late.push({ o, t: 1.1 }); }

/* すぐ脇を曳光弾が抜ければ、どの向きから撃たれても、撃つのをやめて逃げる */
function flinch(w, o, b, dt) { const q = LOOKOUT.aimOn(o, w.me); b.near = w.me.firing && q.r < 1100 && q.nose < .05 + 14 / q.r ? (b.near || 0) + dt : Math.max(0, (b.near || 0) - dt); return b.near > .28; }

/* ---------- 1歩 ---------- */
/* ミサイルに気付くかどうか。MiG-21 は、うしろがほとんど見えない。最初の1発は、まず気付かない。振り切ろうとした直後は、うしろを気にしている */
function fly_(w, o, dt) {
  const b = brain(o), me = w.me; b.t = (b.t || 0) + dt; b.leg ||= 'perch'; b.shot ||= 0;
  if (!b.flee && b.leg !== 'sneak' && o.hp < 60 && o.hitBy?.by?.team === 0) { leave(o, b); b.flee = 1; b.m = null; b.deck = 0; b.t = 0; S.on?.('smoke', o); } if (b.flee) { if (b.t > 20 && apart(o, me) > 4200) { WAR.park(o); S.on?.('lost', o); } const c = low(w, o, b, dt, S.home); c.thr = LAME; return c; }
  const m = inbound(w, o); if (m) { if (b.saw !== m.m.id) { b.saw = m.m.id; b.sees = Math.random() < (S.foxes++ ? b.n && b.t < 9 ? .75 : .45 : .2); } const away = b.sees ? dodge(o, w, dt, true, {}) : null; if (away) { leave(o, b); b.m = null; return command(o, away, false, aimAt(o, me, K.lag), K, me); } }
  const trick = drill(w, o, b, dt); if (trick) return trick;
  if ((b.leg === 'dive' || b.leg === 'out' || b.leg === 'hunt' && b.t > 1) && (pressed(w, o, b, dt) || flinch(w, o, b, dt))) { leave(o, b); begin(w, o, b); return fly_(w, o, 0); }
  return LEG[b.leg](w, o, b, dt);
}

/* ---------- 誰が降りるか ---------- */
/* 守る機体へ降りるのは、いつも1機だけ。自機から見て、守る機体の反対側にいる者から。それとは別に、prey 秒ごとに1機が自機のうしろへ回る。1機しか残っていなければ、かわるがわる */
function step(w, P, dt) {
  const me = w.me, W = S.ward; if (W?.alive) { const lost = S.hp - W.hp; if (lost > 0 && W.hitBy?.by?.b_) W.hitBy.by.b_.dose = (W.hitBy.by.b_.dose || 0) + lost; S.hp = W.hp; }
  for (const q of S.late) if ((q.t -= dt) <= 0) { const d = q.o.b_.dose; S.on?.(d > 1 ? 'strafe' : 'foiled', { o: q.o, dose: d }); } S.late = S.late.filter(q => q.t > 0);
  const L = live(w).filter(o => { const b = brain(o); return !b.flee && b.leg !== 'home' && b.leg !== 'sneak'; }); S.at = L.find(o => o.b_.leg === 'dive') || null; const H = L.find(o => o.b_.leg === 'hunt'); for (const o of L) { const b = o.b_; if (b.shot > 4.4 && b.leg === 'perch') { go(o, 'home'); S.on?.('empty', o); } }
  if (S.hold || P.peace || !W?.alive) return; if (!H) S.hunt -= dt; if (!S.at) S.wait -= dt;
  if (!H && S.hunt <= 0 && me.alive && !LOOKOUT.busy) { let a = null, top = 9; for (const o of L) { const b = o.b_; if (b.m || b.deck > 0 || !(b.leg === 'perch' || b.leg === 'out' && b.t > 4)) continue; const q = LOOKOUT.aimOn(me, o), k = q.tail + q.r / 3000; if (q.r < 5200 && q.tail < 1.5 && k < top) { top = k; a = o; } } if (a) { stealth(w, a); return; } }
  const A = L.filter(o => o.b_.leg === 'perch' && o.b_.t > 1.5 && o.pos[1] > S.high * .6 && !o.b_.m); if (!A.length) return; if (S.at || S.wait > 0 || H && L.length < 2 || LOOKOUT.busy) return;
  const m = horiz(sub(me.pos, W.pos)), score = o => between(horiz(sub(o.pos, W.pos)), m) + Math.random() * .8 - Math.abs(apart(o, W) - S.far) / 4000; send(w, A.reduce((a, o) => score(o) > score(a) ? o : a), W);
}
function send(w, o, t) { const b = brain(o); go(o, 'dive'); b.at = t; b.dose = 0; b.burst = 0; b.press = 0; b.run = 0; S.runs++; S.at = o; setMark(o, t); S.on?.('stoop', { o, t, n: S.runs }); }
/* 自機のうしろへ1機をやる。もともとうしろ半分にいて、近い者だけ */
function stealth(w, o) { const b = brain(o); go(o, 'hunt'); b.at = w.me; b.press = 0; o.ai.plan = null; setMark(o, w.me); S.on?.('hunt', { o }); }
function sneak(w, o) { const b = brain(o); go(o, 'sneak'); b.step = 1; b.m = null; b.deck = 0; o.sly = 1; setMark(o, w.me); }
/* 自機のうしろに付いたのに振り切られた(lookout.js から) */
function shaken(o) { const b = o.b_; if (S.w !== fight || !b) return; leave(o, b); }
function take(w, { ward, on = null, gap = [1.5, 4], high = 3100, far = 3900, home = [0, 0, -1], wait = 4, prey = [20, 32], hunt = 24 } = {}) { Object.assign(S, { w, ward, on, gap, high, far, home, wait, prey, hunt, runs: 0, hold: 0, at: null, late: [], foxes: 0, hp: ward?.hp ?? 100 }); }
return { S, take, step, fly: fly_, send, stealth, sneak, shaken, go };
})();
