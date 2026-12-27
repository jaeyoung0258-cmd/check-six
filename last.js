'use strict';
/* ==================================================================
   17장  2027年。막내 と初めての비상대기。枠は tale.js
     막내 が先へ出て、その後ろに、どこの物とも分からない1機が付く。遠すぎて、自分にできるのは一言だけ。釦が1つ出る
     押すと막내は左へ切り、相手は前へ抜けて帰っていく。その先は、いつまで飛んでいてもいい。作った人の名前が雲の海から立ち上がる。降りる時は自分で決める
   C.beat: form(並んで飛ぶ) → ahead(막내が先へ) → far(後ろに付かれた) → shake(振り切る) → free(好きなだけ) → land
   ================================================================== */
{
const L_ = LEAVES, { off, far, axes, set, once, go, tell, park } = L_, rnd = (a, b) => a + (b - a) * Math.random(), later = (t, f) => LEAF.later(t, () => { if (SCENE.S.on) f(); }, true), DEG_ = PI / 180;
/* 空に立てる名前。順番に、雲の海から立ち上がる(字は letters.js。足りない字は tools/letters.py で書き足す) */
const NAMES = ['JAEYOUNG', 'CLAUDE', 'GEMINI', 'CRAIG SMITH', 'VSCO', 'COPERNICUS'];
const DAWN = { cover: .86, base: 1250, top: 1880, haze: 30000, lift: 1500, thin: 14, wind: [5, 2] }, NEAR = [30, 2.5, 34], FAR = 2300;
const kid = w => w.us[1];

const BEAT = {
  form(w, C) { if (C.t > 7.5) go(w, 'ahead'); },
  /* 막내 が速度を上げて、2km あまり先へ出る */
  ahead(w, C, me) {
    const m = kid(w); if (!C.k) { C.k = 1; m.rail = { k: 'fly', t: 0, f: horiz(me.f), V: me.V }; } const gap = dot(sub(m.pos, me.pos), horiz(me.f)); if (C.t > 5 && (gap > FAR * .9 || C.t > 14)) go(w, 'far');
  },
  far(w, C, me) {
    const m = kid(w), o = w.them[0]; if (!C.k) { C.k = 1; const f = horiz(m.f); set(o, add(m.pos, add(mul(f, -620), [0, -460, 0])), f, m.V); o.job = 'shade'; o.rail = { k: 'shade', t: 0 }; C.look = 1; w.foe = o; tell(w, 'bring', { o }); tell(w, 'shade', { o }); }
    if (C.look === 1 && C.t > 3.5) { C.look = 0; C.ask = C.T; tell(w, 'seat'); tell(w, 'button', { id: 'leaf_six' }); } if (C.hit && !C.look) { C.hit = 0; C.S.button = Math.round((C.T - C.ask) * 10) / 10; go(w, 'shake'); }
  },
  /* 一言だけ。聞いた막내は左へ切り、相手は前へ抜ける */
  shake(w, C) { const m = kid(w), o = w.them[0]; if (!C.k) { C.k = 1; tell(w, 'six'); } if (C.t > .55 && C.k < 2) { C.k = 2; C.look = 2; C.f2 = horiz(m.f); m.rail = { k: 'break', t: 0, f: m.f, V: m.V }; o.rail = { k: 'by17', t: 0, f: horiz(o.f), V: m.V + 34 }; tell(w, 'cut'); } if (C.t > 3.9) { C.look = 0; go(w, 'free'); } },
  free(w, C, me) {
    const m = kid(w); if (!C.k) { C.k = 1; const f = horiz(me.f), r = cross(f, UP); set(m, add(me.pos, add(mul(f, -240), add(mul(r, 60), [0, -20, 0]))), f, me.V + 30); m.job = 'mate'; m.rail = { k: 'near', t: 0, a: [-240, -20, 60], T: 5 }; park(w.them[0]); w.foe = w.them[0]; tell(w, 'bring', { o: m }); tell(w, 'seat'); tell(w, 'names'); }
    if (C.t > 9 && once(w, 'btn')) tell(w, 'button', { id: 'leaf_land' }); if (C.hit) { C.hit = 0; go(w, 'land'); }
  },
  land(w, C) { if (!C.k) { C.k = 1; C.hush = 1; C.go = 0; tell(w, 'land'); } if (C.go) { C.over = true; C.t = 0; tell(w, 'home'); } }
};

L_.add(17, {
  b: 3, me: 'kf21', foe: 'mig29', gun: false, chase: false, hour: 'dawn', sky: DAWN, vox: [], mateName: 'name_kid',
  lay: [{ at: [3600, 2200], alt: 2650, head: 74, hour: 'dawn', sky: DAWN }, { at: [15200, -1200], alt: 2700, head: 300, hour: 'dawn', sky: DAWN }],
  make(lay) {
    const h = lay.head * DEG_, f = [Math.sin(h), 0, -Math.cos(h)], w = newFight({ me: 'kf21', foe: 'mig29', us: 2, them: 1, skill: 'rookie', start: 'front', alt: lay.alt, arms: false, seed: Math.random() * 1e9 | 0, at: lay.at }), me = w.me, m = w.us[1], o = w.them[0], r = cross(f, UP);
    L_.base(w, { mate: m, S: { dkid: 0, button: 0, together: 0, landed: '' } }); set(me, [lay.at[0], lay.alt, lay.at[1]], f, 215); set(m, add(me.pos, add(mul(f, NEAR[0]), add(mul(r, NEAR[2]), [0, NEAR[1], 0]))), f, 215); m.job = 'mate'; m.rail = { k: 'near', t: 9, a: NEAR, T: 1 }; for (const q of [me, m, o]) q.guard = 0; park(o); o.paint = 'none'; w.foe = o; w.prey = [[], []]; return w;
  },
  step(w, C, me, dt) {
    if (!C.beat) go(w, 'form'); me.hp = 100; me.safe = w.t + .4; me.sure = 1; const m = kid(w); C.ks = (C.ks || 0) + Math.min(4000, far(m, me)) * dt; C.S.dkid = Math.round(C.ks / Math.max(.1, C.T)); C.S.together = Math.round(C.T); { const n = 341 + Math.round(12 + C.T / 6); C.S.landed = String(n / 60 | 0).padStart(2, '0') + String(n % 60).padStart(2, '0'); }
    /* 失敗は無い。低くなり過ぎたら、機首をゆっくり起こす */
    const g_ = Math.max(0, groundAt(me.pos[0], me.pos[2]), groundAt(me.pos[0] + me.f[0] * 500, me.pos[2] + me.f[2] * 500)), h = me.pos[1] - g_; if (h < 260 && me.f[1] < .3) { const y = Math.max(me.f[1], clamp((150 - h) / 220, -.3, .55)); me.f = norm([me.f[0], lerp(me.f[1], y, Math.min(1, dt * 6)), me.f[2]]); } if (h < 12) { me.pos = [me.pos[0], g_ + 12, me.pos[2]]; me.f = norm([me.f[0], .12, me.f[2]]); }
    BEAT[C.beat](w, C, me, dt);
  },
  JOB: { mate: () => ({ L: UP, thr: .7, fire: false }), shade: () => ({ L: UP, thr: .7, fire: false }) },
  RAIL: {
    /* 自機の隣。時々、上を越えて反対側へ移る */
    near(o, w, dt, R) {
      const me = w.me, C = w.chap, [f, r] = axes(me), k = smooth(R.t / R.T), t = R.t, side = C.beat === 'free' ? Math.cos(smooth((t % 26 - 13) / 5) * PI * (Math.floor(t / 26) % 2 ? 1 : 1)) : 1, q = [NEAR[0] + 5 * Math.sin(t * .31), NEAR[1] + 1.6 * Math.sin(t * .47 + 1) + (1 - Math.abs(side)) * 17, NEAR[2] * side], L = [0, 1, 2].map(i => lerp(R.a[i], q[i], k)); L[1] += Math.sin(k * PI) * 3;
      const vz = R.z === undefined ? 0 : (L[2] - R.z) / Math.max(.001, dt); R.z = L[2]; R.b = (R.b || 0) + (clamp(vz * .032, -.9, .9) - (R.b || 0)) * Math.min(1, dt * 3.5); o.pos = add(me.pos, add(mul(f, L[0]), add(mul(r, L[2]), [0, L[1], 0]))); const F = norm(add(me.f, mul(r, clamp(vz / 420, -.2, .2)))); o.f = o.nose = F; o.u = o.cu = flat(spin(norm(add(mul(UP, .35), mul(me.u, .65))), F, R.b), F); Object.assign(o, { V: me.V, n: 1, w: 0, aoa: 0, stall: 0, thr: .66 });
    },
    fly(o, w, dt, R) { const me = w.me, gap = dot(sub(o.pos, me.pos), horiz(me.f)), want = gap < FAR ? 330 : Math.max(170, me.V); R.V += clamp(want - R.V, -40 * dt, 46 * dt); const F = norm(add(spin(R.f, UP, .05 * Math.sin(R.t * .35)), [0, .02 * Math.sin(R.t * .5), 0])); o.pos = mad(o.pos, F, R.V * dt); o.f = o.nose = F; o.u = o.cu = flat(spin(UP, F, -.12 * Math.cos(R.t * .35)), F); Object.assign(o, { V: R.V, n: 1, w: 0, aoa: 0, stall: 0, thr: gap < FAR ? .94 : .62 }); },
    /* 雲の下から上がって来て、막내 の真後ろに付く */
    shade(o, w, dt, R) { const m = kid(w), f = horiz(m.f), r = cross(f, UP), k = smooth(R.t / 4.6), c = Math.min(1, Math.max(0, R.t - 5) / 16), L = [lerp(-620, -135, k ** .8) + 50 * c, lerp(-460, 7, k), lerp(-70, 6, k) + 3 * Math.sin(R.t * .7)], P = add(m.pos, add(mul(f, L[0]), add(mul(r, L[2]), [0, L[1], 0]))), v = mul(sub(P, o.pos), 1 / Math.max(.001, dt)), n = R.t < .05 ? f : norm(v); R.n = R.n ? norm(add(mul(R.n, 1 - Math.min(1, dt * 3)), mul(n, Math.min(1, dt * 3)))) : n; o.pos = P; o.f = o.nose = R.n; o.u = o.cu = flat(spin(UP, R.n, .05 * Math.sin(R.t * .9)), R.n); Object.assign(o, { V: m.V, n: 1, w: 0, aoa: 0, stall: 0, thr: .8 }); },
    /* 左へ切る */
    break(o, w, dt, R) { const a = Math.min(1, R.t / .35) * 1.35, F = norm(add(spin(horiz(R.f), UP, 27 * DEG_ * Math.max(0, R.t - .15) * Math.min(1, R.t / .7)), [0, .16 * smooth(R.t / 1.6), 0])); o.pos = mad(o.pos, F, R.V * dt); o.f = o.nose = F; o.u = o.cu = flat(spin(UP, F, -a), F); Object.assign(o, { V: R.V, n: R.t > .2 ? 7.2 : 2, w: 0, aoa: .12, stall: 0, thr: 1 }); },
    /* 前へ抜けて、右へ切り返して雲へ降りていく */
    by17(o, w, dt, R) { const t = R.t, F = norm(add(spin(R.f, UP, -.30 * Math.max(0, t - 2.2) ** 1.3), [0, -.10 * Math.max(0, t - 2.4), 0])); o.pos = mad(o.pos, F, R.V * dt); o.f = o.nose = F; o.u = o.cu = flat(spin(UP, F, smooth((t - 1.9) / 1) * 1.15), F); Object.assign(o, { V: R.V, n: 1.5, w: 0, aoa: 0, stall: 0, thr: .8 }); }
  },
  /* 引き金の鍵でも釦を押せる */
  keys(w, C, k) { if (C.look) { k.x = 0; k.y = 0; k.quick = 10; k.fire = false; return k; } if (k.fire && !C.held && BTN.on) C.hit = 1; C.held = k.fire; k.fire = false; return k; },
  cam(w, C, dt) {
    const m = kid(w), o = w.them[0]; if (!C.look) return false; const a = vis(m), b = vis(o); if (!a.pos || !b.pos) return false; let p, q, fov; if (C.look === 1) { const f = horiz(m.f), r = cross(f, UP), e = smooth(C.t / 3.5); p = add(a.pos, add(mul(f, 74 - 6 * e), add(mul(r, -13 + 3 * e), [0, 5.2 - e, 0]))); q = add(a.pos, add(mul(f, -60), [0, lerp(-26, .5, smooth(C.t / 2.6)), 0])); fov = lerp(27, 21, e); }
    else { const f = C.f2 || horiz(o.f), r = cross(f, UP), t = C.t - .55, e = smooth(t / 4.3); if (!C.p2) C.p2 = add(b.pos, add(mul(f, -34), add(mul(r, 13), [0, 6.5, 0]))); C.p2 = mad(C.p2, f, (w.them[0].V - 3) * dt); p = C.p2; q = add(mul(a.pos, .5 - .30 * e), mul(b.pos, .5 + .30 * e)); fov = lerp(50, 40, e); }
    const F = norm(sub(q, p)); cam.pit = 0; view.look = 0; view.shake = 0; CX = W / 2; CY = H * .5; view.f = F; view.u = UP; view.fov = wideFov(fov); aimCamera(p, F, UP, view.fov, true); if (C.cutTo !== C.look) { C.cutTo = C.look; post.cut(); } return true;
  },
  /* 遠くにいる막내 と、その後ろの1機。画面の外なら、縁に矢印 */
  hud(w, C) {
    const me = w.me, m = kid(w), o = w.them[0]; if (C.look) return true; const p = spot(vis(m).pos), on = p.on && p.x > 0 && p.x < W && p.y > 0 && p.y < H, d = far(m, me); if (d > 60 && on) text($t('name_kid'), p.x, p.y - clamp(wingOf(m) * .45 * focal() / p.z, 12, 80) - 12, 13, { f: '"Six Text",sans-serif', w: 700 }); if (!on && C.beat !== 'free') SCENE.chevron(edgeOf(p, 40, 50, H - 50), 0, '#fff');
    if (C.beat === 'far' && !off(o)) { const q = spot(vis(o).pos); if (q.on) { const r = 15 + 2 * Math.sin(w.t * 5); arcAt(q.x, q.y, r, 0, 6.3, 3.4, 'rgba(4,14,32,.4)'); arcAt(q.x, q.y, r, 0, 6.3, 1.8, '#ff5a62'); } } return true;
  },
  event(e, w, C) {
    const S = SCENE; switch (e.what) {
      case 'shade': document.documentElement.classList.add('gaze'); post.cut(); S.whine(e.o); return true; case 'seat': document.documentElement.classList.remove('gaze'); C.cutTo = 0; C.p2 = null; S.reseat(); return true;
      case 'button': BTN.show(e.id, () => { C.hit = 1; }); S.sting(); S.buzz(20); return true;
      case 'six': BTN.hide(); C.tune = 1; LEAF.say('say_check'); S.buzz(26); STORE.mark('six'); return true; case 'cut': document.documentElement.classList.add('gaze'); GRIP.drop(); return true;
      case 'names': WORDS.rise(w); return true;
      case 'land': { BTN.hide(); GRIP.drop(); { const me = w.me, m = kid(w), f = horiz(me.f), y = Math.max(2500, me.pos[1]); if (y > me.pos[1] + 5) { set(me, [me.pos[0], y, me.pos[2]], f, 215); set(m, add(me.pos, add(mul(f, 10), add(mul(cross(f, UP), 34), [0, 2, 0]))), f, 215); showPlane(me.slot, me, 0, true); showPlane(m.slot, m, 0, true); trails = {}; post.cut(); } WORDS.clear(); } const ok = () => { C.go = 1; }; if (!S.film('kid', ok)) later(700, ok); return true; } case 'down': return true;
    } return false;
  },
  after(w, C, dt) { WORDS.step(w, dt); }, end() { BTN.hide(); document.documentElement.classList.remove('gaze'); SCENE.over(!!SCENE.S.pic); },
  mood: (w, C) => C.tune ? 'calm' : 'hush', busy: (w, C) => C.beat !== 'ahead' || far(kid(w), w.me) < 1200 || !!C.look, revive(w) { if (w.chap.beat === 'free') WORDS.rise(w); }, back_() {},
  dress(w, C) { if (C.beat === 'free') WORDS.rise(w); if (C.ask && C.beat === 'far') BTN.show('leaf_six', () => { C.hit = 1; }); }, undress() { BTN.hide(); WORDS.clear(); document.documentElement.classList.remove('gaze'); }, red: 0
});

/* ---------- 釦 ---------- */
const BTN = (() => {
  const b = document.createElement('button'); b.id = 'word17'; b.type = 'button'; b.hidden = true; let f = null, on = false; const css = document.createElement('style'); css.textContent = `#word17{position:fixed;right:calc(var(--sr,0px) + 26px);bottom:calc(var(--sb,0px) + 30px);z-index:7;min-width:128px;min-height:128px;border-radius:50%;border:0;padding:0 14px;background:rgba(10,22,44,.34);box-shadow:inset 0 0 0 2.5px #fff;color:#fff;font:400 25px/1.25 Voice,"Six Text",serif;touch-action:none;cursor:pointer;opacity:0;transition:opacity .5s}#word17.on{opacity:1}#word17.ask{animation:ask17 1.25s infinite ease-in-out}#word17.low{min-width:84px;min-height:84px;font:500 16px/1.25 "Six Text",sans-serif;box-shadow:inset 0 0 0 1.6px #ffffffc0;background:rgba(10,22,44,.22)}@keyframes ask17{50%{box-shadow:inset 0 0 0 2.5px #fff,0 0 0 9px #ffffff2e}}body:not(.inair) #word17,.film #word17{opacity:0!important;pointer-events:none}`; document.head.append(css); document.body.append(b);
  b.addEventListener('pointerdown', e => { if (!on) return; e.preventDefault(); e.stopPropagation(); f?.(); }); b.addEventListener('click', e => { if (e.detail === 0 && on) f?.(); });
  return { get on() { return on; }, show(id, g_) { f = g_; on = true; b.textContent = $t(id); b.className = id === 'leaf_six' ? 'ask' : 'low'; b.hidden = false; void b.offsetWidth; b.classList.add('on'); }, hide() { on = false; f = null; b.classList.remove('on', 'ask'); LEAF.later(520, () => { if (!on) b.hidden = true; }, true); } };
})();

/* ---------- 空の名前 ----------
   雲の海から立ち上がり、通り過ぎたら、また先の方へ回る */
const WORDS = (() => {
  let L = [], n = 0; const lay_ = (w, q, d) => { const me = w.me, f = horiz(me.f), r = cross(f, UP), s = n % 2 ? 1 : -1; n++; q.f = f; q.r = r; q.p = add(me.pos, add(mul(f, d), mul(r, s * rnd(40, 330) - q.g.w / 2))); q.y = clamp(me.pos[1] + rnd(-150, 90), 2050, 5200); q.t = 0; };
  const rise = w => { clear(); n = 0; L = NAMES.map((s, i) => { const g = skyWord([s], 118 + (i % 3) * 16, .98, .2, .5); g.visible = false; scene.add(g); const q = { g, wait: i * .9 }; lay_(w, q, 2300 + i * 1500); return q; }); };
  const step = (w, dt) => { for (const q of L) { if (q.wait > 0) { q.wait -= dt; continue; } q.t += dt; const me = w.me, d = sub(q.p, me.pos), z = dot(d, horiz(me.f)), k = 1 - (1 - Math.min(1, q.t / 5)) ** 3; if (z < -900 || Math.hypot(d[0], d[2]) > 12500) { lay_(w, q, rnd(6800, 8600)); continue; } q.g.visible = true; q.g.position.set(q.p[0], lerp(1300, q.y, k), q.p[2]); orient(q.g, q.r, UP, mul(q.f, -1)); } };
  const clear = () => { for (const q of L) scene.remove(q.g); L = []; }; return { rise, step, clear, get list() { return L; } };
})();
L_.NAMES17 = NAMES;
}
