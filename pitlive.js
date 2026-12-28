'use strict';
/* ==================================================================
   操縦席の動き。針・操縦桿・手・灯り・頭の揺れを、飛行の状態から毎フレーム決める
   ================================================================== */
const NIGHT = { red: [[.95, .10, .03], [.50, .05, .02]], green: [[.30, .85, .38], [.10, .34, .16]], white: [[.80, .74, .62], [.30, .27, .22]], blue: [[.35, .70, .85], [.10, .22, .30]] };      // 夜の照明 [文字盤, 手元の灯り]
function pitLive(K, part) {
  const { U, pinU, pins, P } = K, now = pins.map(() => [0, 0, 0]), Q = new THREE.Vector3(); let boot = 0, sx = 0, sy = 0, yaw = 0, t = 0, beat = 0;
  const L = { root: null, tex: null, K, part, head: [0, 0, 0, 0], glow: {}, haze: pitHaze() }, sway = [0, 0, 0, 0], rate = [0, 0, 0, 0]; let V0 = 0, w0 = 0, hits = -1, who = null, smoke = 0;
  const set = (k, v) => { const i = K.lamps[k]; if (i) U.uGlow.value[i] = v; };
  L.update = (dt, s, ix, iy) => {
    const me = fight.me, v = vis(me), k = q => 1 - Math.exp(-dt * q); t += dt;
    /* 機動の間は操縦桿の入力が無いので、機体の動きから手の動きを作る */
    const auto = me.move || me.hold > .3, X = auto ? clamp(me.w / 2.2, -1, 1) : clamp(ix + me.w * .10, -1, 1), Y = auto ? clamp((me.n - 1) / 7, -.5, 1) : clamp(iy * .8 + (me.n - 1) * .03, -1, 1), buzz = calm.matches ? 0 : Math.max(me.shake, me.stall ? 1 : 0, me.firing ? .35 : 0);
    sx += (X - sx) * k(13); sy += (Y - sy) * k(11); yaw += (clamp(-X * .5 + (me.w ? 0 : 0), -1, 1) - yaw) * k(6);
    s.gx = L.gx = Math.max((L.gx || 1) - dt * .02, s.g); s.tas = me.V * 3.6; s.room = me.pos[1] - me.ground;
    /* 針。振れ過ぎないよう、少し遅れて追う */
    for (let i = 0; i < pins.length; i++) { const w = pins[i](s), n = now[i], r = boot ? k(9) : 1; if (Math.abs(w[0] - n[0]) > PI) n[0] += Math.sign(w[0] - n[0]) * 2 * PI * Math.round(Math.abs(w[0] - n[0]) / (2 * PI)); for (let j = 0; j < 3; j++) n[j] += (w[j] - n[j]) * (Math.abs(w[j] - n[j]) > .5 && j ? 1 : r); const a = buzz * .012 * Math.sin(t * 61 + i * 2.1); pinU.uPin.value[i].set(n[0] + a, n[1], n[2]); } boot = 1;
    pinU.uAtt.value.set(P.aiOut ? 0 : s.roll, s.pitch);
    /* 日差しと照明 */
    U.uSunB.value.set(SUN.x * v.n[0] + SUN.y * v.n[1] + SUN.z * v.n[2], SUN.x * v.u[0] + SUN.y * v.u[1] + SUN.z * v.u[2], SUN.x * v.r[0] + SUN.y * v.r[1] + SUN.z * v.r[2]); if (few) sunIn.castShadow = false; U.uSoft.value = renderer.shadowMap.enabled && sunIn.castShadow ? 0 : 1;      // スマホでは内装の影を式だけで済ませる
   
    const dim = GLIM.on() ? 1 : prefs.hour === 'late' ? .12 : 0, N = NIGHT[P.night || 'red'], sE = air.sunAt(view.pos[1]), up = Math.max(0, U.uSunB.value.y), wall = P.bounce || [.3, .3, .3], q = .055 * up * sunny, day = (dim > .5 ? .10 : .42) * (typeof KNEE === 'object' ? 1 + 2.6 * KNEE.k : 1);      // 下を向くと、目が足元の暗さに慣れる
    U.uInk.value.setRGB(...N[0]).multiplyScalar(dim * .55); U.uFlood.value.setRGB(...N[1]).multiplyScalar(dim * .20); U.uBounce.value.setRGB((sE[0] * q + day) * wall[0], (sE[1] * q + day * 1.1) * wall[1], (sE[2] * q + day * 1.3) * wall[2]);
    /* 手で動かす物 */
    const jig = buzz * .006, j1 = Math.sin(t * 47) * jig, j2 = Math.sin(t * 53 + 1) * jig, C = P.throw || [.15, .13]; if (part.stick) part.stick.spin(sx * C[1] + j1, 0, sy * C[0] + j2); if (part.trig) { L.tr = (L.tr || 0) + ((me.firing ? 1 : 0) - (L.tr || 0)) * k(26); part.trig.spin(0, 0, -.10 * L.tr, -.0032 * L.tr); }
    const T = P.push || { a: .5, z: 1 }, th = (me.thr - .5) * 2; L.th = (L.th ?? th) + (th - (L.th ?? th)) * k(7); if (part.thr) T.slide ? part.thr.spin(0, 0, 0, L.th * T.slide) : part.thr.spin(0, 0, -L.th * T.a);
    if (part.pedL) { part.pedL.o.position.x = yaw * .022; part.pedR.o.position.x = -yaw * .022; } if (part.brk) { L.bk = (L.bk || 0) + ((me.brk > .1 ? 1 : 0) - (L.bk || 0)) * k(12); part.brk.spin(0, 0, L.bk * (P.brk.a || 0), L.bk * (P.brk.x || 0)); }
    for (const [name, base, joint, end] of K.arms || []) { const p = part[name], h = part[base]; if (!p) continue; Q.set(...end).sub(h.at).applyEuler(h.o.rotation).add(h.at); if (base === 'thr' && T.slide) Q.x += L.th * T.slide; const a = sub(end, joint), b = [Q.x - joint[0], Q.y - joint[1], Q.z - joint[2]], la = len(a), lb = len(b), w = cross(a, b), l = len(w); PV.set(w[0] / (l || 1), w[1] / (l || 1), w[2] / (l || 1)); p.o.quaternion.setFromAxisAngle(PV, Math.atan2(l, dot(a, b))); p.o.scale.setScalar(1); PV.set(...joint).applyQuaternion(p.o.quaternion); const d = (lb - la) / lb; p.o.position.set(joint[0] - PV.x + b[0] * d, joint[1] - PV.y + b[1] * d, joint[2] - PV.z + b[2] * d); }
    for (const f of K.hook) f(part, L, dt, t, buzz, s);
    /* 警告 */
    beat += dt; const on = beat % .5 < .28 ? 1 : 0, fast = beat % .22 < .12 ? 1 : 0, hot = me.fire || me.fit.engine < .35, low = me.ammo / me.p.ammo < .2, msl = me.alive ? inbound(fight, me) : null, hurt = Math.min(me.fit.engine, me.fit.wingL, me.fit.wingR, me.fit.tail) < .7, tail = me.chaser && me.chaseT > .3 || (!fight.team && fight.hot && fight.foe.alive && aimAt(fight.foe, me, 0).off < .3 && aimAt(fight.foe, me, 0).r < 1400);
    const G = dim ? 1.1 : 4.2; set('fire', (me.fire ? .5 + .5 * on : hot ? 1 : 0) * G); set('stall', (me.stall ? fast : me.V < me.Vs * 1.16 ? on : 0) * G); set('caution', (hot || hurt || me.stall ? .3 + .7 * on : 0) * G); set('ammo', (me.ammo === 0 ? 1 : low ? .35 + .65 * on : 0) * G); set('msl', (msl ? fast : 0) * G); set('brk', me.brk > .1 ? .8 * G : 0); set('ok', .35 * G); set('armed', fight.hot && me.ammo ? .6 * G : 0); set('ab', me.p.engine === 'ab' && me.thr > .9 ? .5 * G : 0); set('rwr', tail ? .8 * G : 0);
    /* 迎角の指示灯は、いまの G で失速する速度との余裕から決める。施錠と発射の灯りはミサイルの状態から */
    { const q = me.V / (me.Vs * Math.sqrt(Math.max(1, me.n))), S_ = me.msl; set('aoaH', me.stall ? fast * G : q < 1.10 ? G : 0); set('aoaO', !me.stall && q >= 1.06 && q < 1.34 ? .8 * G : 0); set('aoaL', q >= 1.28 && q < 1.8 && me.n > 1.6 ? .7 * G : 0); set('lock', S_ && S_.on ? .8 * G : 0); for (let i = 1; i < 5; i++) set('m' + i, S_ && S_.n >= i ? .45 * G : 0); set('shoot', S_ && S_.on && cue.ok ? (cue.ok === 2 ? fast : 1) * G : 0); }
    /* 敵のいる向きの灯り(四方) */
    { const e = msl ? msl.m : tail ? me.chaser || fight.foe : null; let a = 9; if (e) { const d = sub(e.pos, me.pos); a = Math.atan2(dot(d, v.r), dot(d, v.n)); } const lit = (c, w) => e && Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c))) < w ? (msl ? fast : 1) * G : 0; set('rFL', lit(-PI / 4, .9)); set('rFR', lit(PI / 4, .9)); set('rBL', lit(-PI * .75, .9)); set('rBR', lit(PI * .75, .9)); L.threat = e ? { az: a, msl: !!msl } : null; }
    for (const q of K.screens) if ((q.t -= dt) <= 0) { q.t = q.every || .08; q.draw(q.c, s, me, L, q); q.tex.needsUpdate = true; if (q.mat) q.mat.color.setScalar(q.gain * (dim > .5 ? q.dusk : 1)); }      // 日暮れには画面を暗く絞る
    /* 頭の揺れ。Gで沈み、加速と横の動きに遅れて付いていく。失速の前は小刻みに震える */
    { const ax = clamp((me.V - (V0 || me.V)) / Math.max(dt, .004) / G0, -1.5, 1.5), aw = clamp((me.w - w0) / Math.max(dt, .004), -9, 9), calm_ = calm.matches; V0 = me.V; w0 = me.w; const goal = [-.010 * ax, -.0032 * clamp(me.n - 1, -2, 8), -.0016 * aw - .004 * me.w, -.012 * me.w], F = [70, 95, 60, 45]; for (let i = 0; i < 4; i++) { const h = Math.min(dt, .033); rate[i] += ((goal[i] - sway[i]) * F[i] - rate[i] * 11) * h; sway[i] = clamp(sway[i] + rate[i] * h, -.045, .045); }
      const prop = me.p.engine === 'prop' ? .00035 * (.4 + me.thr) : .00008, b1 = calm_ ? 0 : prop + buzz * .0030; L.head[0] = calm_ ? 0 : sway[0] + b1 * .6 * Math.sin(t * 83); L.head[1] = calm_ ? 0 : sway[1] + b1 * Math.sin(t * 71 + 1.3); L.head[2] = calm_ ? 0 : sway[2] + b1 * .7 * Math.sin(t * 59 + 2.1); L.head[3] = calm_ ? 0 : sway[3]; }
    /* 被弾の跡と煙 */
    { const c = hulk(me), n = me.took.pilot || 0; if (who !== me || n < hits) { who = me; hits = n; const H = c.clear?.userData.u?.uHit.value; if (H) for (const h of H) h.w = 0; for (let i = 0; i < Math.min(n, PIT_HITS); i++) crackAt(K, c); } else if (n > hits) { crackAt(K, c); hits = n; } const u = c.clear?.userData.u; if (u) { u.uLit.value = sunny; u.uRed.value.copy(U.uFlood.value).multiplyScalar(6); }
      smoke += ((me.fire ? 1 : me.fit.engine < .35 ? .4 : 0) - smoke) * k(.7); const h = L.haze; h.o.visible = smoke > .02; if (h.o.visible) { h.u.uT.value = t; h.u.uA.value = smoke * .30; h.u.uC.value.setRGB(...air.skyAt(view.pos[1]).map((q, i) => q * .10 + sE[i] * .018 * sunny)); } }
    if (part.hose) { const q = buzz * .012; part.hose.spin(Math.sin(t * 37) * q + sway[2] * .5, 0, Math.sin(t * 29 + 1) * q); }
  };
  return L;
}
