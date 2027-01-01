(o) => { /* fifty/mis.py 의 저절로 나는 조종사에, 미사일과 콧노래를 더한 것 */
  window.BOT = Object.assign({ t: 0, plan: null, flick: null, ring: null, moves: 0, flicks: 0, foxes: 0, seenB: {}, pressed: [], cuts: 0, last: 0 }, o); const real = SCENE.keys, B = BOT;
  SCENE.keys = () => {
    const k = real(), w = fight, P = w.play, me = w.me, e = w.foe, S = GRIP.S; if (!WAR.S.on || SCENE.S.state !== 'tour' || WAR.S.state !== 'fly') return k; const dt = WAR.S.dt || 1 / 60; B.t += dt;
    for (const id in WAR.S.btn) { const b = WAR.S.btn[id]; if (b.hidden) { delete B.seenB[id]; continue; } B.seenB[id] ||= B.t; if (!B.idle && B.t - B.seenB[id] > .9) { delete B.seenB[id]; B.pressed.push([id, +P.T.toFixed(1)]); WAR.press(id); } }
    if (P.hold || WAR.S.shot || B.idle || P.mute) return k; k.quick = 10; k.x = k.y = 0; k.fire = false; const off = P.off(e), r = WAR.rel(me, e), front = !off && r[0] > 20; if (!S.chase) GRIP.follow(2); k.help = GRIP.following() ? 1 : 0;
    if (B.soon && JETS.S.cuts !== B.cuts) { B.cuts = JETS.S.cuts; if (Math.random() < B.pd) B.plan = { at: B.t + .35 + .25 * Math.random(), how: Math.random() < B.pm ? 'move' : 'flick' }; }
    if (P.ring && P.ring !== B.ring) { B.ring = P.ring; const T = P.ring.T, react = B.lag * (.8 + .6 * Math.random()), wait = Math.max(react, Math.min(T - .75, T - .62 - Math.random() * .25)); B.plan = Math.random() < B.pd ? { at: B.t + wait, how: Math.random() < B.pm ? 'move' : 'flick' } : null; }
    if (B.plan && B.t >= B.plan.at) { const q = B.plan; B.plan = null; if (q.how === 'move' && !me.move) { const R = { far: 'break', fast: 'barrel', near: 'scissors' }, good = R[P.shape] || 'break', L = ['break', 'barrel', 'scissors', 'spiral', 'splits'], id = Math.random() < B.pr ? good : L[Math.random() * L.length | 0]; B.moves++; doMove(id); } else { B.flicks++; B.flick = { t: 0, s: Math.random() < .5 ? -1 : 1, T: .75 + .25 * Math.random() }; } }
    if (B.flick) { const q = B.flick; q.t += dt; if (q.t > q.T) B.flick = null; else { k.x = q.s; k.y = .45; k.help = 0; } }
    if (me.msl?.on && cue.ok === 2 && !w.missiles.some(m => m.by === me) && B.t - B.last > 1.2) { B.last = B.t; B.foxes++; askMissile(); once.keep = 0; k.msl = true; }
    if (front && !me.move && !B.flick) { const s = aimAt(me, e, 0), g8 = me.p.sight.gate / s.r + .003; k.fire = s.r < me.p.sight.v && s.err < g8 * B.err; } return k;
  };
}
