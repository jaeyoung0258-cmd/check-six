(o) => { /* fifty/mis.py 의 저절로 나는 조종사를 2편에 맞춘 것. 콧노래가 끊기거나 소리치면 꺾고, 잡히면 미사일을 쏘고, 기름이 떨어지면 돌아간다 */
  window.BOT = Object.assign({ t: 0, plan: null, flick: null, st: '', moves: 0, flicks: 0, foxes: 0, seenB: {}, pressed: [], cuts: 0, last: 0, again: 0 }, o); const real = SCENE.keys, B = BOT;
  /* 임무 10 의 불 켜기。미그가 탱크로 가는데 멀면 켜고、하나가 물면 끈다(B.cold 면 안 켠다) */
  const fire_ = (w, B, dt) => { const X = STACK.X, me = w.me, L = w.a.filter(o => o.alive && !o.sunk), R = L.find(o => o.q.leg === 'run' && o.q.h > 1000 && !o.hide | !!o.echo), H = L.find(o => o.q.leg === 'hunt'); B.litT = X.ab ? (B.litT || 0) + dt : 0; const want = X.ab ? !(H && H.q.t > (B.hold10 ?? 3.5) || B.litT > 9) : !!R && WAR.far(R, me) > 1500 && !H; B.ask10 = want !== !!X.ab ? (B.ask10 || 0) + dt : 0; if (B.ask10 > B.lag + .4) { B.ask10 = 0; B.pressed.push(['torch', +w.play.T.toFixed(1)]); WAR.press('torch'); } };
  SCENE.keys = () => {
    const k = real(), w = fight, P = w.play, me = w.me, e = w.foe, S = GRIP.S, R = LOOKOUT.S; if (!WAR.S.on || SCENE.S.state !== 'tour' || WAR.S.state !== 'fly') return k; const dt = WAR.S.dt || 1 / 60; B.t += dt;
    for (const id in WAR.S.btn) { const b = WAR.S.btn[id]; if (b.hidden) { delete B.seenB[id]; continue; } if (id === 'torch') { if (!B.idle && !B.cold) fire_(w, B, dt); continue; } B.seenB[id] ||= B.t; if (!B.idle && B.t - B.seenB[id] > (id === 'lume' && w.ward ? B.dark ?? 8 : B.press ?? 1.2)) { delete B.seenB[id]; B.pressed.push([id, +P.T.toFixed(1)]); WAR.press(id); } }
    if (P.hold || WAR.S.shot || B.idle || P.mute) return k; k.quick = 10; k.x = k.y = 0; k.fire = false; const off = P.off(e), r = WAR.rel(me, e), front = !off && r[0] > 20; /* 지킬 비행기가 있으면, 쫓을 적이 없거나 집에 가는 적뿐일 때 그쪽으로 돌아간다. 밑에서 쏘는 적이 있으면 낮게 */
    if (!off && onSurf(e)) {      // 배를 칠 때는 따라가기로 들어가서, 로켓 표시가 배에 얹히면 한 통. 다 쓰면 기관포. 불붙은 배는 두고 다음 배로
      if (!S.chase) GRIP.follow(2); k.help = GRIP.following() ? 1 : 0; const s = bearOn(w, me, e), n = ordLeft(me); B.rk = (B.rk || 0) - dt; B.sw = (B.sw || 0) - dt; if (e.fire && e.hp < 40 && B.sw <= 0 && P.swap?.()) { B.sw = 3; swapFoe(); return k; }
      if (n && s.K && B.rk <= 0 && s.r < (B.far ?? 1250) && s.r > 430 && s.fit < B.err * .9) { B.rk = B.lag + 1.4; B.foxes++; k.msl = true; } const g_ = aimAt(me, e, 0); k.fire = g_.r < 1050 && g_.err < (e.p.len * .3 / g_.r + .004) * B.err; return k;
    }
    if (w.b && off) {      // 구름 속(임무 5). 보이지 않는 동안은 허락의 말과 콧노래만 듣고 돈다
      if (S.chase) GRIP.follow(0); k.help = 0; const X = SIREN.X; if (!HUMMER.on && X.last) { B.hear = (B.hear || 0) + dt; if (B.hear > B.lag) { k.x = X.last === 'L' ? -.75 : X.last === 'R' ? .75 : 0; k.y = X.last === 'U' ? .5 : X.last === 'D' ? -.5 : 0; } } else B.hear = 0; return k;
    }
    const T = w.ward, back = T && !B.flick && !me.move && (off || e.b_?.leg === 'home' || WAR.far(e, T) > 7000);
    if (back) { if (S.chase) GRIP.follow(0); k.help = 0; const low = w.mole?.b_?.runs > 0, d = sub([T.pos[0] + T.f[0] * 500, low ? 260 : T.pos[1] + 450, T.pos[2] + T.f[2] * 500], me.pos), h = Math.hypot(d[0], d[2]), f = horiz(me.f), a = Math.atan2(f[0] * d[2] - f[2] * d[0], f[0] * d[0] + f[2] * d[2]), y = clamp(d[1] / Math.max(700, h * .6), -.45, .3); k.x = clamp(a * 1.5, -1, 1); k.y = clamp((y - me.f[1]) * 3, -1, 1); return k; }
    if (!S.chase) GRIP.follow(2); k.help = GRIP.following() ? 1 : 0;
    const act = lag => { B.plan = Math.random() < B.pd ? { at: B.t + lag, how: Math.random() < B.pm ? 'move' : 'flick' } : null; };
    if (B.rope && typeof RULE7 !== 'undefined' && w.b?.[0]?.type === 'b52') {      // 임무 8. 소리치면 가까운 줄 속으로 들어가 숨는다
      if (R.st === 'shout' && !B.dive && B.t - (B.dived || -9) > 4) B.dive = { at: B.t + B.lag, t: 0 };
      if (B.dive && B.t >= B.dive.at) { const q = B.dive, L = w.b.filter(b => b.alive).sort((a, b) => Math.abs(RULE7.sideOf(a.pos) - RULE7.sideOf(me.pos)) - Math.abs(RULE7.sideOf(b.pos) - RULE7.sideOf(me.pos))); q.t += dt; if (!L.length || q.t > 7 || RULE7.X.white > 1.4) { B.dive = null; B.dived = B.t; } else { const d = sub(RULE7.rope(L[0], RULE7.behind(L[0], me.pos) - 380), me.pos), h = Math.hypot(d[0], d[2]), f = horiz(me.f), a = Math.atan2(f[0] * d[2] - f[2] * d[0], f[0] * d[0] + f[2] * d[2]); if (S.chase) GRIP.follow(0); k.help = 0; k.x = clamp(a * 2, -1, 1); k.y = clamp((d[1] / h - me.f[1]) * 3.4, -1, 1); return k; } }
      if (off && !B.dive && !B.flick && !B.plan && !me.move) { const d = sub(RULE7.rope(w.b[0], Math.max(700, RULE7.behind(w.b[0], me.pos) - 900), 0, 0, 150), me.pos), h = Math.hypot(d[0], d[2]), f = horiz(me.f), a = Math.atan2(f[0] * d[2] - f[2] * d[0], f[0] * d[0] + f[2] * d[2]); if (S.chase) GRIP.follow(0); k.help = 0; k.x = clamp(a * 1.5, -1, 1); k.y = clamp((d[1] / h - me.f[1]) * 3, -1, 1); if (R.st !== 'shout') return k; k.x = k.y = 0; }
      if (B.rope > 1) { B.st = R.st; B.cuts = R.cuts; } if (B.dive) return k;
    }
    if (typeof MOLE !== 'undefined' && MOLE.X.on && off && !B.flick && !me.move) { B.gone9 ??= { t: 0, low: Math.random() < (B.low9 ?? .5) && MOLE.X.under > 0 }; B.gone9.t += dt; if (B.gone9.low && B.gone9.t > B.lag + 1 && me.pos[1] > 110) { k.y = -clamp((me.pos[1] - 90) / 160 + me.f[1] * 2, .3, 1); return k; } } else B.gone9 = null;
    if (typeof MOLE !== 'undefined' && MOLE.X.on && MOLE.X.alarm !== B.al) { B.al = MOLE.X.alarm; if (B.al > 0) act(B.lag * (.8 + .6 * Math.random())); }      // 임무 9. 밑에서 쏠 때는 노래가 안 그치고 소리만 친다
    if (B.soon && R.cuts !== B.cuts) act(.35 + .25 * Math.random()); B.cuts = R.cuts; if (R.st !== B.st) { if (R.st === 'shout') act(B.lag * (.8 + .6 * Math.random())); B.st = R.st; B.again = B.t; } if (R.st === 'shout' && B.t - B.again > 2.6) { B.again = B.t; act(B.lag); }
    if (B.plan && B.t >= B.plan.at) { const q = B.plan, side = R.th ? Math.sign(WAR.rel(me, R.th)[2]) || 1 : 1; B.plan = null; if (q.how === 'move' && !me.move) { const L = ['break', 'barrel', 'scissors', 'spiral', 'splits'], id = Math.random() < B.pr ? 'break' : L[Math.random() * L.length | 0]; B.moves++; doMove(id); } else { B.flicks++; B.flick = { t: 0, s: side, T: 1.4 + .8 * Math.random() }; } }
    if (B.flick) { const q = B.flick; q.t += dt; if (q.t > q.T) B.flick = null; else { k.x = q.s; k.y = .6; k.help = 0; } }
    B.look = (B.look || 0) - dt; if (B.look <= 0 && !B.plan && !B.flick && !me.move) { B.look = .5; if (!P.D?.nodive && !off && R.st !== 'shout' && boomNow(w, me, e) && Math.random() < (B.pb ?? .25)) { B.booms = (B.booms || 0) + 1; doMove('boom'); } }      // 급강하 단추에 불이 들어오면 누른다(한 번 볼 때마다 pb)
    if (B.dove) return k; if (me.msl?.on && (cue.ok === 2 || cue.ok === 1 && (e.b_?.rest > 0 || e.n < 2.2)) && !w.missiles.some(m => m.by === me && m.tgt === e) && B.t - B.last > 1.2) { B.last = B.t; B.foxes++; askMissile(); once.keep = 0; k.msl = true; }
    if (front && !me.move && !B.flick) { const s = aimAt(me, e, 0), g8 = me.p.sight.gate / s.r + .003; k.fire = s.r < me.p.sight.v && s.err < g8 * B.err; } return k;
  };
}
