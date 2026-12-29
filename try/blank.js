'use strict';
/* ==================================================================
   다시 4장。1952年2月3日。덕수 の F-51D に乗って、橋だけを見て降りていく祖父の後ろを守る。枠は tale.js
     祖父は、5장で自分が飛んだ道をそのまま飛ぶ(STORE の帯)。帯が無ければ、用意した道
     後ろから来る相手は、自分を追い越して祖父へ向かう。撃って当てるか、弾を近くへ通せば、切って帰る
     消しゴムも失敗も無い。4回防いだら、最後の1機が自分の後ろに付く。だれも知らせない
   C.beat: go(入る) → raid(1波) → rest(間) → … → last(最後)     C.s 祖父が進んだ距離
   ================================================================== */
{
const L_ = LEAVES, { off, far, axes, set, once, go, tell, rel, park } = L_, rnd = (a, b) => a + (b - a) * Math.random(), later = (t, f) => LEAF.later(t, () => { if (SCENE.S.on) f(); }, true), jot = (k, wait = 0, ...v) => later(wait, () => SCENE.jot(k, ...v));
const V_ = 122, WHITE = { cover: 1, base: 1500, top: 2150, haze: 12000, snow: 0, white: .92, tone: [1, 1.01, 1.03], wind: [4, -2] }, HEAD = 105, DEG_ = PI / 180, FB = [Math.sin(HEAD * DEG_), 0, -Math.cos(HEAD * DEG_)], BR = { at: [7300, -7540], head: HEAD, n: 7, up: 8, live: [2, 3, 4] }, SPANS = [-1, 0, 1].map(i => [7300 + FB[0] * 36 * i, -7540 + FB[2] * 36 * i]);
/* 沖から、海峡の口まで。そこから先は 5장 と同じ海峡 */
const SEA = [[9350, 6300], [9150, 4600], [9020, 3000], [8420, 900], [8010, -120]], WAY = [[8060, -1500], [7960, -3300], [7520, -4800], [7420, -5700], [7560, -6540], [7336, -7540], [7120, -8500], [6900, -9400]];
/* 滑らかにつないで、12m ごとの点にする。[x, y, z, 上の向き3つ] */
const weave = (P, y) => { const L = [], at = i => P[clamp(i, 0, P.length - 1)]; for (let i = 0; i < P.length - 1; i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 12); for (let j = 0; j < n; j++) { const t = j / n, h = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); L.push([h(0), y, h(1)]); } } return L; };
let ROAD = null, own = false;
/* 5장 の帯から、橋を1度抜けるまでの自分の道を取り出す */
function mine(t) {
  const q = t?.P?.find(p => p.slot === 'me'); if (!q) return null; const L = [], D = q.D, n = D.length / 12; for (let i = 0; i < n; i++) { const p = [D[i * 12], D[i * 12 + 1], D[i * 12 + 2]], u = [D[i * 12 + 6], D[i * 12 + 7], D[i * 12 + 8]], b = L[L.length - 1]; if (b && Math.hypot(p[0] - b[0], p[2] - b[2]) > 60) break; L.push([...p, ...u]); if (p[2] < -7680) break; } const z = L[L.length - 1]; return L.length > 150 && z[2] < -7000 && L.every(p => p[1] - Math.max(0, groundAt(p[0], p[2])) > 2) ? L : null;
}
function build(t) {
  const M = mine(t); own = !!M; const A = weave([...SEA, ...(M ? [[M[0][0], M[0][2]], [M[8][0], M[8][2]]] : WAY)], 30); if (M) { while (A.length && A[A.length - 1][2] < M[0][2] + 90) A.pop(); } const Z = M ? [...M, ...weave([[M[M.length - 1][0], M[M.length - 1][2]], [7120, -8500], [6900, -9400]], 40)] : [], L = [...A, ...Z], S = [0];
  /* 用意した道は、水と陸の上を一定の高さで */
  const g = L.map(p => Math.max(0, groundAt(p[0], p[2]))); L.forEach((p, i) => { if (p.length > 3) return; let h = 0; for (let j = Math.max(0, i - 14); j < Math.min(L.length, i + 26); j++) h = Math.max(h, g[j]); p[1] = Math.max(28, h + 24); }); for (let k = 0; k < 24; k++) for (let i = 1; i < L.length - 1; i++) if (L[i].length < 4) L[i][1] = Math.max(g[i] + 12, (L[i - 1][1] + L[i][1] * 2 + L[i + 1][1]) / 4);
  for (let i = 1; i < L.length; i++) S.push(S[i - 1] + len(sub(L[i].slice(0, 3), L[i - 1].slice(0, 3)))); let e = 0; L.forEach((p, i) => { if (!e && p[2] < -6700) e = S[i]; }); return ROAD = { L, S, end: e || S[S.length - 1] - 900 };
}
const spot_ = s => { const { L, S } = ROAD; let a = 0, b = S.length - 1; if (s >= S[b]) a = b - 1; else while (b - a > 1) { const m = a + b >> 1; if (S[m] <= s) a = m; else b = m; } const t = clamp((s - S[a]) / (S[a + 1] - S[a] || 1), 0, 1), p = L[a], q = L[a + 1]; return { p: [0, 1, 2].map(i => lerp(p[i], q[i], t)), u: p.length > 3 && q.length > 3 ? norm([3, 4, 5].map(i => lerp(p[i], q[i], t))) : null }; };
/* 1波ごとの来方。side ±1、up 上からの高さ、d 遅れ(秒) */
const WAVES = n => { const s = Math.random() < .5 ? -1 : 1; return n === 0 ? [{ side: s, up: 60, d: 0 }] : n === 1 ? [{ side: -s, up: 340, d: 0 }] : n === 2 ? [{ side: 1, up: 80, d: 0 }, { side: -1, up: 150, d: 1.5 }] : Math.random() < .35 ? [{ side: s, up: 260, d: 0 }, { side: -s, up: 70, d: 1.2 }] : [{ side: s, up: rnd(50, 380), d: 0 }]; };
const raiders = w => w.them.filter(o => o.job === 'raid' && !off(o));

const BEAT = {
  go(w, C) { if (C.t > 1.2 && once(w, 'a')) tell(w, 'jot', { id: 'mine_44a' }); if (C.t > 3.4) go(w, 'rest'); },
  rest(w, C) { if (!C.k) { C.k = 1; C.wait = !C.n ? .2 : C.S.blocked < C.n / 2 ? rnd(.5, .9) : rnd(1.0, 2.0); } if (C.S.blocked >= 4 || C.s > ROAD.end) { if (C.t > 1.6) go(w, 'last'); return; } if (C.t < C.wait) return; C.plan = WAVES(C.n++); C.sent = 0; go(w, 'raid'); },
  raid(w, C, me, dt) {
    const G = w.us[1]; for (const q of C.plan) if (!q.on && C.t >= q.d) { const o = w.them.slice(0, 2).find(off); if (!o) break; q.on = 1; const [f, r] = axes(G), P = add(G.pos, add(mul(f, -1350), add(mul(r, 230 * q.side), [0, q.up + 40, 0]))); P[1] = Math.max(P[1], groundAt(P[0], P[2]) + 40); set(o, P, f, 200); Object.assign(o, { job: 'raid', hp: 100, hp0: 100, scare: 0, trigger: false, shot: 0, seen_: 0, soft: .6, by: 0 }); o.rail = { k: 'raid', t: 0, a: [-1350, q.up + 40, 230 * q.side], b: [-265, 20, 24 * q.side], T: 3.1, side: q.side, ph: rnd(0, 6) }; w.foe = o; tell(w, 'bring', { o }); C.sent++; }
    for (const o of raiders(w)) {
      const R = o.rail, t = R.t, d = far(o, me); if (!o.by && dot(sub(o.pos, me.pos), me.f) > -60) { o.by = 1; tell(w, 'by', { o }); }
      if (t > R.T * .6) { const a = aimAt(me, o, 0), near = me.firing && d < 700 && a.off < .046, soft_ = C.s > ROAD.end - 3600 && C.S.blocked < 3 ? .2 : Math.max(.4, 1 - .09 * C.n); if (near) o.scare += dt * (a.off < .018 ? 1.8 : 1); if (o.hp < o.hp0 - L_.ease(6, 11, 22) * soft_ || o.scare > L_.ease(.26, .46, .95) * soft_ || d < 48 && a.off < .4 && t > R.T) { leave(w, o); C.S.blocked++; C.S.owe = C.S.blocked; tell(w, 'block', { o }); continue; } }
      const aim = L_.ease(5.8, 4.6, 3.1); if (t > R.T + aim) { o.trigger = true; if (!o.shot) { o.shot = 1; o.gun = .35; } if (o.shot > 0 && (o.gun -= dt) <= 0) { o.shot = -1; CHAP.kit.pierceMate(w, o, G); C.S.grand += 1 + (Math.random() * 2 | 0); tell(w, 'grand'); } if (t > R.T + aim + 1.0) leave(w, o); }
    }
    const L = w.foe, A = raiders(w); if ((!L || off(L) || L.job !== 'raid') && A.length) w.foe = A.reduce((p, q) => far(q, me) < far(p, me) ? q : p); if (C.sent >= C.plan.length && !A.length) go(w, 'rest');
  },
  last(w, C) { if (!C.k) { C.k = 1; C.hush = 1; C.go = 0; for (const o of w.them) if (!off(o) && far(o, w.me) > 300) park(o); tell(w, 'last'); } if (C.go) { C.over = true; C.t = 0; tell(w, 'home'); } }
};
/* 祖父を狙うのをやめて、上へ切って帰る */
function leave(w, o) { o.trigger = false; o.job = 'away'; o.gone = 0; o.way = o.rail?.side || 1; o.rail = null; }

L_.add(44, {
  b: 1, me: 'p51', foe: 'mig15', old: 1, chase: true, hour: 'noon', sky: WHITE, vox: [], mateName: 'name_grand', lay: [{ hour: 'noon', sky: WHITE }],
  prep: () => STORE.get(5).catch(() => null).then(build),
  make() {
    if (!ROAD) build(null); const s0 = 60, A = spot_(s0), f = norm(sub(spot_(s0 + 20).p, A.p)), w = newFight({ me: 'p51', foe: 'mig15', us: 2, them: 3, skill: 'rookie', start: 'front', alt: 200, arms: false, seed: Math.random() * 1e9 | 0, at: [A.p[0], A.p[2]] }), me = w.me, G = w.us[1];
    L_.base(w, { s: s0, n: 0, dry: 0, S: { blocked: 0, grand: 0, dgrand: 0 } }); set(G, A.p, f, V_); G.job = 'road'; G.rail = { k: 'road', t: 0 }; G.guard = 0; const P = add(A.p, add(mul(f, -335), [0, 40, 0])); set(me, P, f, V_ + 4); me.guard = 0; me.soft = 0; for (const o of w.them) { park(o); o.guard = 0; } w.chap.mate = G;
    for (const p of SPANS) plant(w, { type: 'span', at: p, head: HEAD, up: 8, tough: 99 }); w.prey = [[...w.them], []]; w.foe = w.them[0]; return w;
  },
  revive() { if (!ROAD) build(null); }, marks: w => raiders(w), pick: () => true,
  step(w, C, me, dt) {
    const G = w.us[1]; if (!C.beat) go(w, 'go'); me.hp = Math.max(me.hp, 70); me.fire = 0; me.safe = w.t + .4; me.sure = 1; G.hp = Math.max(G.hp, 60); G.fire = 0; if (me.ammo < 200) me.ammo = 200;
    /* 祖父から離れすぎない速さに寄せる */
    const gap = dot(sub(G.pos, me.pos), horiz(G.f)), want = V_ + clamp((gap - 335) * .07, -16, 36); me.V += clamp(want - me.V, -11 * dt, 11 * dt); C.gs = (C.gs || 0) + far(G, me) * dt; C.gt = (C.gt || 0) + dt; C.S.dgrand = Math.round(C.gs / C.gt);
    /* 失敗は無い。地面と水の上に、柔らかい床を置く */
    const gd = Math.max(0, groundAt(me.pos[0], me.pos[2]), groundAt(me.pos[0] + me.f[0] * 260, me.pos[2] + me.f[2] * 260)), h = me.pos[1] - gd; if (h < 60 && me.f[1] < .22) { const need = clamp((30 - h) / 60, -.25, .5), y = Math.max(me.f[1], need); me.f = norm([me.f[0], lerp(me.f[1], y, Math.min(1, dt * 9)), me.f[2]]); } const low = Math.max(0, groundAt(me.pos[0], me.pos[2])) + 7; if (me.pos[1] < low) { me.pos = [me.pos[0], low, me.pos[2]]; me.f = norm([me.f[0], Math.max(.06, me.f[1]), me.f[2]]); }
    BEAT[C.beat](w, C, me, dt);
  },
  JOB: { road: () => ({ L: UP, thr: .7, fire: false }), raid: (w, o) => ({ L: UP, thr: 1, fire: !!o.trigger }),
    away(w, o, me, dt) { o.gone += dt; const f = horiz(o.f), r = cross(f, UP), D = norm(add(f, add(mul(r, o.way * (o.gone < 2 ? .9 : .5)), [0, o.gone < 3 ? .55 : .2, 0]))); if (o.gone > 5 && L_.unseen(w, o.pos) || o.gone > 8.5) { park(o); return { L: UP, thr: 1, fire: false }; } return { L: toward(o, D, 5), thr: 1, fire: false }; } },
  RAIL: {
    /* 祖父の道 */
    road(o, w, dt) { const C = w.chap; C.s += V_ * dt; const a = spot_(C.s), b = spot_(C.s + 16), f = norm(sub(b.p, a.p)), c = norm(sub(spot_(C.s + 60).p, spot_(C.s + 40).p)), bank = clamp(cross(horiz(f), horiz(c))[1] * -9, -1.1, 1.1); o.pos = a.p; o.f = o.nose = f; const u = a.u ? flat(a.u, f) : flat(spin(UP, f, bank), f); o.ru = o.ru ? norm(add(mul(o.ru, 1 - Math.min(1, dt * 4)), mul(u, Math.min(1, dt * 4)))) : u; o.u = o.cu = flat(o.ru, f); Object.assign(o, { V: V_, n: 1, w: 0, aoa: 0, stall: 0, thr: .62 }); },
    /* 自分を追い越し、祖父の後ろへ滑り込む */
    raid(o, w, dt, R) {
      const G = w.us[1], f = horiz(G.f), r = cross(f, UP), k = smooth(R.t / R.T), u = Math.max(0, R.t - R.T), L = [lerp(R.a[0], R.b[0], k ** .85) + Math.min(70, u * 16), lerp(R.a[1], R.b[1], smooth(R.t / (R.T * .92))) + 3 * Math.sin(u * 1.7 + R.ph), lerp(R.a[2], R.b[2], k) + Math.min(1, u) * L_.ease(5, 7, 13) * Math.sin(u * 1.2 + R.ph)], P = add(G.pos, add(mul(f, L[0]), add(mul(r, L[2]), [0, L[1], 0]))); P[1] = Math.max(P[1], Math.max(0, groundAt(P[0], P[2])) + 12);
      const v = mul(sub(P, o.pos), 1 / Math.max(.001, dt)), s = len(v), D = R.t < .05 ? f : norm(v), a = norm(sub(G.pos, P)), w_ = smooth((R.t - R.T * .7) / .9), n = norm(add(mul(D, 1 - w_), mul(a, w_))); R.n = R.n ? norm(add(mul(R.n, 1 - Math.min(1, dt * 7)), mul(n, Math.min(1, dt * 7)))) : n; o.pos = P; o.f = R.n; o.nose = R.n; o.u = o.cu = flat(spin(UP, R.n, clamp(-L[2] / 160, -.6, .6) * (1 - w_) + .16 * Math.sin(u * 1.25 + R.ph + 1.5) * w_), R.n); Object.assign(o, { V: clamp(s, 90, 260), n: 1.2, w: 0, aoa: 0, stall: 0, thr: 1 });
    }
  },
  event(e, w, C) {
    const S = SCENE; switch (e.what) {
      case 'jot': jot(e.id, e.wait || 0, ...e.v || []); return true; case 'by': S.pass(e.o); return true;
      case 'block': S.sting(); S.buzz(18); S.S.slow = Math.max(S.S.slow, .25); STORE.mark('block'); jot('mine_44b', 500, C.S.blocked); return true;
      case 'grand': STORE.mark('grand'); jot('mine_44c', 500, C.S.grand); return true;
      case 'last': { document.documentElement.classList.add('gaze'); GRIP.drop(); const ok = () => { C.go = 1; }; if (!S.film('quiet', ok)) later(900, ok); return true; }
      case 'down': return true;
    } return false;
  },
  end() { document.documentElement.classList.remove('gaze'); SCENE.over(!!SCENE.S.pic); }, mood: () => 'hush', busy: (w, C) => C.beat === 'last' || C.beat === 'go' || raiders(w).length > 0,
  dress(w) { if (GROUND.S.scene) GROUND.S.scene.removeFromParent(); GROUND.S.scene = GROUND.bridge(BR); void w; }, undress() { document.documentElement.classList.remove('gaze'); }, red: 0
});
L_.BLANK = { get road() { return ROAD; }, get own() { return own; }, build };
}
