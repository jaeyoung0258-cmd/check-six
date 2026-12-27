'use strict';
/* ==================================================================
   2권 아버지 と 3권 나 の、遊びを맨몸판(raw.js)から借りる長(7장、14장)。枠は tale.js
   ================================================================== */
{
const rnd_ = (a, b) => a + (b - a) * Math.random(), L_ = LEAVES, { off, far, once, go, act, tell } = L_, later = (t, f) => LEAF.later(t, () => { if (SCENE.S.on) f(); }, true), jot = (k, wait = 0, ...v) => later(wait, () => SCENE.jot(k, ...v)), radio = (id, wait = 0, who = 'gci') => SCENE.radioOn(id, wait, who);
/* 맨몸판 の1つを、長の形に包む。w.raw が遊びの様子、w.chap が長の様子。撃てば「쐈다.」、負ければ消して12초 전へ */
function lend(no, D) {
  const G = RAW.GAMES[no], more = D.event; return L_.add(no, {
    me: G.me, foe: G.foe, gun: !!G.fire, chase: !!G.chase, hour: G.hour, ...D, G,
    make(lay, n) { const w = G.make(lay); Object.assign(w.raw, { no, t: 0, over: null }); const bare = w.chap; void bare; L_.base(w, { S: { ...D.S } }); w.me.guard = 0; for (const o of w.them) o.guard = 0; D.begin?.(w, w.chap, lay, n); return w; },
    revive(w) { for (const o of w.all) if (typeof o.guard !== 'function' && o.guard !== undefined) o.guard = 0; D.back_?.(w); },
    step(w, C, me, dt) {
      const R = w.raw; if (!C.beat) go(w, 'in'); if (C.beat === 'in') { if (!R.over) { R.t += dt; G.step(w, R, dt); } D.tick?.(w, C, R, me, dt); const O = R.over; if (O) { if (O.win) { R.done = 1; go(w, D.after_ ? 'film' : 'home'); } else if (!C.dead) { C.dead = { t: w.t, why: O.red ? 'fired' : D.lost || 'lost', wet: false }; tell(w, 'dead'); } } return; }
      if (C.beat === 'film') { if (!C.k) { C.k = 1; C.hush = 1; C.go = 0; tell(w, 'film'); } if (C.go) { C.hush = 0; go(w, 'home'); } return; } if (C.beat === 'home' && C.t > (D.rest || 1.6)) { C.over = true; C.t = 0; tell(w, 'home'); }
    },
    mind: (w, o, me, dt) => G.mind(w, o, dt), RAIL: { duel: (o, w, dt) => G.ride(o, w, dt) },
    keys(w, C, k) { if (C.beat !== 'in' || w.raw.over) { k.x = 0; k.y = 0; k.fire = false; k.quick = 10; return k; } if (!G.brake) k.brake = false; return Object.assign(k, G.keys(w, w.raw, k)); },
    pace(w, C, dt) { return C.beat === 'in' && G.pace ? G.pace(w, w.raw, dt) : 0; }, cam(w, C, dt, snap) { return C.beat === 'in' && G.cam ? G.cam(w, w.raw, dt, snap) : false; }, hud(w, C) { if (C.beat === 'in') G.hud(w, w.raw); return true; },
    event(e, w, C) { if (e.what === 'dead' && C.dead?.why === 'fired') { const r = document.getElementById('red_'); REC.stop(); r.className = (D.b === 3 ? 'memo' : 'ink') + ' on'; LEAF.write(r, $t(D.b === 3 ? 'memo_f4' : 'ink_f4'), { ms: 130, wait: 160, keep: true }); LEAF.later(2450, () => { r.className = 'pen'; }, true); return false; } if (more?.(e, w, C)) return true; if (['cut', 'got', 'miss', 'caught', 'slip'].includes(e.what)) { G.event?.(w, w.raw, e); return true; } if (e.what === 'film') { const ok = () => { C.go = 1; }; if (!D.after_ || !SCENE.film(D.after_, ok)) ok(); return true; } if (e.what === 'act') { jot(D.acts[e.id], 500); return true; } if (e.what === 'down') return true; return false; },
    mood: (w, C) => C.beat !== 'in' ? 'calm' : G.mood(w), busy: (w, C) => C.beat !== 'in' || !!G.busy?.(w, w.raw),
    again(w) { w.raw.over = null; }, help: D.help,      // help: 같은 데서 세 번 지우면、2번기 が1機を引き受ける
    end() { SCENE.over(!!SCENE.S.pic); }
  });
}

/* ==================================================================
   7장  1976年8月21日。폭격기 のまわりを回りながら、寄ってくる미그の後ろに付いて、帰らせる
     最後の1機が帰ったら、雲を抜けて降りて、미루나무 が倒れるのを見る(cuts.js の tree)
     途中で自分から降りて、木のそばまで行けば、日誌に1行残る
   ================================================================== */
const TREE = [15100, -6900], FROM = { at: [10760, -1750], alt: 3600, a: .7 };
lend(7, {
  hour: 'late', sky: { lift: -350, thin: 0, wind: [5, 2] }, vox: ['rad_go', 'rad_hold', 'rad_back'], brake: true, mateName: 'name_two', acts: { tree: 'ink_a7' }, after_: 'tree', S: { turned: 0, past: 0, near: 9999, lost: 0 }, lost: 'close',
  lay: [{ ...FROM, hour: 'late' }, { at: [11300, -11600], alt: 3500, a: 2.34, hour: 'noon' }, { at: [18900, -2500], alt: 3700, a: -.72, hour: 'late' }],
  tick(w, C, R, me) {
    const S = C.S; S.turned = R.got; S.lost = R.miss; S.past = R.sixes || 0; for (const o of w.them) if (!off(o)) S.near = Math.min(S.near, Math.round(far(o, me))); if (C.t > .5 && once(w, 'go')) tell(w, 'say2', { id: 'go' }); if (C.t > 4.2 && once(w, 'hold')) tell(w, 'say2', { id: 'hold' }); if (C.t > 7 && once(w, 'n')) tell(w, 'jot', { id: 'ink_7a' });
    if (me.pos[1] - Math.max(0, me.ground) < 520 && Math.hypot(me.pos[0] - TREE[0], me.pos[2] - TREE[1]) < 950) act(w, 'tree');
  },
  event(e, w, C) {
    const S = SCENE, R = w.raw; switch (e.what) {
      case 'say2': radio(e.id); return true; case 'jot': jot(e.id); return true;
      case 'got': STORE.mark('turned'); if (R.got === 1 || R.got % 3 === 0) radio('back', .3); if (R.got === 1) jot('ink_7b', 900); return false;
      case 'miss': STORE.mark('lost'); jot('ink_7c', 400); return false; case 'caught': STORE.mark('past'); if (once(w, 'c1')) jot('ink_7d', 700); return false; case 'slip': if (once(w, 's1')) jot('ink_7e', 700); return false;
    } void S; void C; return false;
  },
  help(w) { const R = w.raw; R.miss = Math.max(0, R.miss - 1); if (R.queue > 0) R.queue--; else { const o = w.them.find(o => o.job === 'come'); if (o) { o.job = 'home'; o.at = 0; } } },
  dress() { airU.uTall.value = 0; if (world.coast) world.coast.part = { br: [1], boat: 1, farm: 1, port: 1, grid: 1, field: 0 }; TREE7.show(); document.documentElement.classList.add('brk'); }, undress() { airU.uTall.value = 1; if (world.coast) world.coast.part = null; TREE7.hide(); document.documentElement.classList.remove('brk'); }
});

/* ---------- 미루나무 ----------
   木が1本、トラックが2台、人が12人 */
const TREE7 = (() => {
  const H = { g: null, tree: null, a: 0 }, bark = [.115, .092, .068], leaf = [.070, .118, .038], R = i => Math.abs(Math.sin(i * 78.233) * 43758.5453 % 1), jit = (c, k) => c.map(v => v * k), Y = (x, z) => Math.max(0, groundAt(x, z));
  function build() {
    const G = new THREE.Group(), M = SURFKIT.paints()[0], y0 = Y(...TREE);
    { /* ポプラ。上を向いた枝葉の房を、幹のまわりに重ねる */
      const K = SURFKIT.carve(), prof = v => (.55 + 2.0 * Math.sin(Math.min(1, v * 1.02 + .04) * PI) ** .75) * (1 - .42 * v); K.rod([0, -.4, 0], [.08, 7, 0], .36, .26, 9, bark, null); K.rod([.08, 7, 0], [.04, 14.6, 0], .26, .07, 7, bark, null);
      const tuft = (x, y, z, h, r, c, ox, oz) => { const n = 6, m = [x + ox * .45, y + h * .42, z + oz * .45], t = [x + ox, y + h, z + oz], a0 = R(x * 9 + y) * 6; for (let i = 0; i < n; i++) { const a = a0 + i / n * 2 * PI, b = a0 + (i + 1) / n * 2 * PI, p = [m[0] + Math.cos(a) * r, m[1] + .2 * Math.sin(a * 2), m[2] + Math.sin(a) * r], q = [m[0] + Math.cos(b) * r, m[1] + .2 * Math.sin(b * 2), m[2] + Math.sin(b) * r], k = .82 + .30 * R(i + y * 3); K.tri(p, t, q, jit(c, k * 1.12)); K.tri([x, y, z], p, q, jit(c, k * .62)); } };
      for (let i = 0; i < 210; i++) { const v = (i + .5) / 210, y = 2.3 + v * 12.6, a = i * 2.39996, q = prof(v), s = i % 3 === 0 ? .45 : .82, x = Math.cos(a) * q * s, z = Math.sin(a) * q * s, k = .74 + .40 * R(i * 3.1) + .16 * v; tuft(x, y, z, 1.9 + 1.0 * R(i), .40 + .24 * R(i * 7), jit(leaf, k), Math.cos(a) * .34, Math.sin(a) * .34); }
      const m = new THREE.Mesh(K.geo(), M); m.castShadow = true; H.tree = new THREE.Group(); H.tree.add(m); H.tree.position.set(TREE[0], y0, TREE[1]); G.add(H.tree);
    }
    const truck = SURFKIT.geoOf('truck'); for (const [x, z, a] of [[9, 8, .4], [15.5, 5.5, .55]]) { const m = new THREE.Mesh(truck, M); m.position.set(TREE[0] + x, Y(TREE[0] + x, TREE[1] + z), TREE[1] + z); m.rotation.y = a; G.add(m); }
    { const K = SURFKIT.carve(); for (const [x, z] of [[-3.4, 5.6], [-4.8, 4.2], [-2.2, 7.4], [4.5, 6.8], [6.2, 9.8], [1.0, 9.5], [-6.6, 6.4], [2.8, 11.6], [11, 11.4], [12.4, 10.2], [-1.2, 11.8], [7.5, 12.6]]) K.man(x, Y(TREE[0] + x, TREE[1] + z) - y0, z, [.105, .115, .060]); const m = new THREE.Mesh(K.geo(), M); m.position.set(TREE[0], y0, TREE[1]); G.add(m); }
    H.g = G; G.userData.land = 1; scene.add(G);
  }
  /* k: 0 立っている 〜 1 倒れた */
  H.lean = k => { if (!H.tree) return; const a = k * 1.52; H.tree.rotation.set(0, .5, 0); H.tree.rotation.order = 'YXZ'; H.tree.rotation.z = a; H.tree.position.y = Y(...TREE) + .25 * k; };
  H.show = () => { if (!H.g) build(); H.g.visible = true; airU.uClear.value.set(TREE[0] + 3, TREE[1] + 5, 60); H.lean(0); }; H.hide = () => { if (!H.g) return; if (H.g.visible) airU.uClear.value.z = 0; H.g.visible = false; }; H.at = TREE; return H;
})();
L_.TREE7 = TREE7;

/* ==================================================================
   14장  2022年10月6日。向かい合って飛び、先に切った方が道を譲る。5人
   ================================================================== */
const TWELVE = [[-900, 186, 1], [1700, 226, -1], [3900, 168, -1], [-1900, 760, 1], [-1500, 820, 1], [-1100, 770, 1], [-700, 840, 1], [900, 1240, -1], [1500, 1290, -1], [2100, 1230, -1], [2700, 1300, -1], [-3400, 1650, 1], [-2700, 1700, 1], [3600, 1900, -1], [4300, 1960, -1]];
/* 飛行機雲。頭から尾へ、太く薄くなる */
const trail_ = (P, d, L, w, a, n = 6) => { for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n; fx.streak(mad(P, d, -30 - L * p), mad(P, d, -30 - L * q), w * (.5 + 1.8 * q), 2, [1, 1, 1], a * (1 - p) ** 1.2); } };
lend(14, {
  b: 3, hour: 'late', sky: { lift: 500, thin: 60, wind: [9, 3] }, vox: ['rad_bingo'], chase: false, acts: { close: 'memo_a14' }, S: { stood: 0, broke: 0, close: 9999, fuel: 0 }, lost: 'push', rest: 4.4, mateName: 'name_two',
  lay: [{ at: [6800, -2600], alt: 6600, a: HOURS.late[0] * PI / 180, hour: 'late', n: 9, mate: true }, { at: [-3000, 3800], alt: 6200, a: 1.1, hour: 'late', n: 9, mate: true }, { at: [9200, 4200], alt: 7000, a: HOURS.noon[0] * PI / 180 + .5, hour: 'noon', n: 9, mate: true }],
  begin(w, C) {
    const R = w.raw; R.st = 'join'; R.wait = 4.2; R.set = 0; R.a = Math.atan2(R.f[0], -R.f[2]); C.t0 = 0;
    /* 3回ごとに向きを変えて、組み直す */
    R.pause = (R, w) => { if (R.r % 3) return false; R.set++; R.st = 'join'; R.wait = 3.4; R.a += R.set === 1 ? 2.5 : 1.7; R.f = norm([Math.sin(R.a), .022, -Math.cos(R.a)]); const m = w.us[1]; RAW.put(w.me, w.me.pos, R.f, 290); w.me.rail = { k: 'duel', t: 0 }; if (m) m.rail = { k: 'duel', t: 0 }; R.cut = 1; return true; };
    R.look = lookOn; R.veil = veil; if (w.us[1]) { w.us[1].rail = { k: 'duel', t: 0 }; w.us[1].guard = 0; }
  },
  tick(w, C, R) {
    const S = C.S, L = R.rec.filter(Boolean); S.stood = L.filter(q => q.he).length; S.broke = L.filter(q => !q.he).length; S.close = L.reduce((a, q) => Math.min(a, q.m), 9999); S.fuel = Math.max(6, Math.round(41 - R.t * .42)); if (C.t > .8 && once(w, 'a')) tell(w, 'jot', { id: 'memo_14a' }); if (S.close < 100) act(w, 'close');
    document.documentElement.classList.toggle('still', R.st === 'join'); if (R.cut) { R.cut = 0; tell(w, 'jot', { id: 'memo_14i', v: [S.fuel] }); C.look = 1; } const n = L.length; if (n !== C.n_) { C.n_ = n; const q = L[n - 1]; if (q) { STORE.mark(q.he ? 'stood' : 'broke', q.m); if (n % 3) tell(w, 'jot', { id: q.he ? 'memo_14b' : 'memo_14c', v: [q.m] }); } }
  },
  event(e) { if (e.what === 'jot') { jot(e.id, 300, ...e.v || []); return true; } if (e.what === 'beat' && e.beat === 'home') { SCENE.radioOn('bingo', .2, 'me'); return false; } return false; },
  /* 空の高い所の飛行機雲と、向かってくる1機の後ろの雲 */
  paint(w, C) {
    const R = w.raw, me = vis(w.me); if (!R || !me.pos) return; const f = R.f, r = cross(f, UP), t = R.t; for (const [x, h, s] of TWELVE) { const P = add(add(add(me.pos, mul(f, 9200)), mul(r, x + s * t * 16)), [0, h, 0]); trail_(P, mul(r, s), 3600, 9, h < 300 ? .34 : .60, 5); if (R.st !== 'run' && R.st !== 'wait') fx.streak(P, mad(P, r, -26 * s), 5.5, 2, [.20, .22, .26], .9); }
    if (R.st !== 'run' && R.st !== 'wait') for (const o of w.us) { const v = vis(o); if (v.pos && o !== w.me) for (const z of [-1.6, 1.6]) trail_(local(v, [-9, .2, z]), v.n, 420, .8, .42, 5); }
    const o = vis(w.foe); if (o.pos && R.st !== 'me' && R.st !== 'join') { C.cx = (C.cx || 0) - 1; if (C.cx <= 0) { C.cx = 2; for (const z of [-1.7, 1.7]) bit({ p: local(o, [-15, .1, z]), v: [0, 0, 0], r: .9, grow: 4.4, life: 1.7, col: [1, 1, 1], a: .16, glow: .85, drag: 0 }); } }
  },
  undress() { document.documentElement.classList.remove('still'); },
  /* 2번기 が先に向かって行き、残りの相手は早めに切る */
  help(w) { const R = w.raw; R.line = Math.max(0, R.line - .8); for (let i = R.r; i < R.N; i++) R.B[i] = Math.max(R.B[i], rnd_(.62, .9)); }, tank(w) { const R = w.raw; if (R.r < R.N) R.B[R.r] = Math.max(R.B[R.r], .92); }
});
/* 組み直す間の見せ方。斜め後ろから、2機と向こうの飛行機雲を写す */
function lookOn(w, R, dt) {
  const v = vis(w.me), f = R.f, r = cross(f, UP), T = R.set ? 3.4 : 4.2, k = smooth(1 - R.wait / T); if (!v.pos) return false; const s = R.set === 1 ? -1 : 1, p = add(v.pos, add(add(mul(f, -27 + 9 * k), mul(r, -9 * s + 5 * k * s)), [0, 4.6 - 1.4 * k, 0])), q = add(v.pos, add(mul(f, 90), add(mul(r, 15), [0, 5 + 3 * k, 0]))), F = norm(sub(q, p)); cam.pit = 0; CX = W / 2; CY = H * .5; view.look = 0; view.f = F; view.u = UP; view.fov = wideFov(56); view.shake = 0; aimCamera(p, F, UP, view.fov, true); if (w.chap.look === 1) { w.chap.look = 2; post.cut(); } return true;
}
/* 最後の3回は、薄い雲の切れ端が間を横切る */
function veil(R) {
  if (R.set !== 2 || R.st !== 'run') return; for (let i = 0; i < 4; i++) { const u = ((R.t * (.16 + .03 * i) + i * .27 + R.ph) % 1) * 1.7 - .35, x = W * u, y = H * (.40 + .16 * Math.sin(i * 2.3 + R.ph)), q = H * (.20 + .07 * i), G = g.createRadialGradient(x, y, 0, x, y, q); G.addColorStop(0, 'rgba(247,250,253,.90)'); G.addColorStop(.45, 'rgba(247,250,253,.62)'); G.addColorStop(1, 'rgba(247,250,253,0)'); g.fillStyle = G; g.save(); g.translate(x, y); g.scale(1.9, .62); g.translate(-x, -y); g.fillRect(x - q, y - q, q * 2, q * 2); g.restore(); }
}
}
