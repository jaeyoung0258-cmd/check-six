'use strict';
/* ==================================================================
   地上と海の標的。船・車・対空砲・鉄橋と、それを攻める無誘導のロケットと爆弾。画面には依存しない
   標的は w.wards の仲間で、p.surf が 'sea' か 'land' の物。飛ばずに、海面か道の上を動き(haul)、撃たれなくても撃ち返す(flak)
   寸法は公表値(m)。機体座標と同じく x=前, y=上, z=右、原点は水面か地面の高さ
   boxes: 被弾判定の箱 [部位, 後ろ, 前, 下, 上, 左, 右]  hard: 機関砲弾の効き目(戦闘機がおよそ 1)  blow: ロケットと爆弾の効き目  skin: 至近弾が効く広さの倍率(装甲ほど小さい)
   aa: 積んでいる対空砲 { kind, n 銃身の数, rps 1本の毎秒の発数, at 銃口, R 撃ち始める距離, sig 狙いの甘さ(rad) }
   ================================================================== */
Object.assign(ROUNDS, {
  kpv: { v: 1000, k: 4.6e-4, dmg: 6.5, sig: .0042, glow: [.55, 1, .45], he: 0, every: 2, w: .13 }, pk: { v: 825, k: 9.5e-4, dmg: 2.2, sig: .0055, glow: [.55, 1, .45], he: 0, every: 3, w: .08 },
  k61: { v: 880, k: 3.4e-4, dmg: 30, sig: .0034, glow: [1, .45, .25], he: 1.6, every: 1, w: .24, puff: 1 }
});
const SURF_TYPES = {
  spy: { name: $t('ground_1'), full: $t('ground_2'), surf: 'sea', len: 29.7, b: 17, wide: 4.7, tall: 5.0, V: 15, hard: .50, blow: .95, skin: 1,
    boxes: [['body', -14.6, 13.6, -.6, 2.4, -2.3, 2.3], ['pilot', -3.4, 3.2, 2.4, 5.2, -1.5, 1.5]], aa: [{ kind: 'kpv', n: 2, rps: 5, at: [-6.6, 3.5, 0], R: 1450, sig: .013 }] },
  semi: { name: $t('ground_3'), full: $t('ground_4'), surf: 'sea', len: 12.8, b: 11, wide: 2.9, tall: 1.2, V: 19, hard: 1.0, blow: 1.9, skin: 1,
    boxes: [['body', -6.3, 6.2, -.8, .65, -1.45, 1.45], ['pilot', -1.8, .9, .65, 1.35, -.7, .7]], aa: [{ kind: 'pk', n: 1, rps: 8, at: [-2.2, 1.5, 0], R: 800, sig: .020 }] },
  chaho: { name: $t('ground_5'), full: $t('ground_6'), surf: 'sea', len: 27.7, b: 17, wide: 6.1, tall: 6.4, V: 17, hard: .46, blow: .85, skin: 1,
    boxes: [['body', -13.6, 13.0, -.7, 2.6, -3.0, 3.0], ['pilot', 1.0, 6.2, 2.6, 5.4, -1.7, 1.7], ['engine', -6.0, -1.6, 2.6, 5.0, -1.7, 1.7]], aa: [{ kind: 'kpv', n: 2, rps: 5, at: [9.4, 3.8, 0], R: 1500, sig: .012 }, { kind: 'kpv', n: 2, rps: 5, at: [-9.8, 3.8, 0], R: 1500, sig: .012 }] },
  lcac: { name: $t('ground_7'), full: $t('ground_8'), surf: 'sea', len: 21.0, b: 15, wide: 9.0, tall: 5.0, V: 23, hard: .85, blow: 1.35, skin: 1,
    boxes: [['body', -10.2, 10.2, .1, 2.5, -4.4, 4.4], ['pilot', 2.6, 6.6, 2.5, 4.4, -1.6, 1.6], ['engine', -9.4, -5.4, 2.5, 5.4, -3.2, 3.2]], aa: [{ kind: 'kpv', n: 2, rps: 4, at: [.4, 4.0, 0], R: 1300, sig: .017 }] },
  truck: { name: $t('ground_9'), full: $t('ground_10'), surf: 'land', len: 5.7, b: 7, wide: 2.2, tall: 2.3, V: 8, hard: 1.7, blow: 2.4, skin: 1, boxes: [['body', -2.8, 2.8, .3, 2.3, -1.15, 1.15]] },
  tanker: { name: $t('ground_9'), full: $t('ground_10'), surf: 'land', len: 6.0, b: 7, wide: 2.2, tall: 2.4, V: 8, hard: 2.6, blow: 3.2, skin: 1, boxes: [['body', -3.0, 2.8, .3, 2.4, -1.15, 1.15]] },
  zpu: { name: $t('ground_11'), full: $t('ground_12'), surf: 'land', len: 6.4, b: 7.5, wide: 2.2, tall: 2.4, V: 8, hard: 1.5, blow: 2.2, skin: 1, boxes: [['body', -3.2, 2.9, .3, 2.3, -1.15, 1.15]], aa: [{ kind: 'kpv', n: 4, rps: 4, at: [-1.9, 2.7, 0], R: 1400, sig: .014 }] },
  t34: { name: NAMES.t34, full: $t('ground_13'), surf: 'land', len: 6.6, b: 8.5, wide: 3.0, tall: 2.7, V: 7, hard: .085, blow: .92, skin: .45, boxes: [['body', -3.1, 3.1, .3, 1.7, -1.5, 1.5], ['pilot', -1.1, 1.5, 1.7, 2.7, -1.1, 1.1]] },
  flak: { name: $t('ground_14'), full: $t('ground_15'), surf: 'land', len: 7.5, b: 9, wide: 5.6, tall: 2.2, V: 0, hard: .95, blow: 1.5, skin: 1.1, boxes: [['body', -2.4, 2.4, 0, 1.9, -1.6, 1.6]], aa: [{ kind: 'k61', n: 1, rps: 2.4, at: [.6, 1.9, 0], R: 2000, sig: .010 }] },
  heavy: { name: $t('ground_16'), full: $t('ground_17'), surf: 'land', len: 8.0, b: 9.5, wide: 5.6, tall: 2.6, V: 0, hard: .95, blow: 1.5, skin: 1.1, boxes: [['body', -2.6, 2.6, 0, 2.2, -1.7, 1.7]], aa: [{ kind: 'k52', n: 1, rps: .30, at: [.6, 2.2, 0], R: 5200, sig: .022 }] },
  span: { name: $t('ground_18'), full: $t('ground_19'), surf: 'land', len: 36, b: 26, wide: 5.4, tall: 9, V: 0, hard: .003, blow: .46, skin: .42, boxes: [['body', -18, 18, -1.6, 7.4, -2.6, 2.6]] }
};
/* 비행 일지 では、車を1.5倍に描く。電話の小さな画面でも、離れた所から形が見えるように。当たる広さも同じだけ広げる */
const STOUT = typeof TALE !== 'undefined' && TALE ? 1.5 : 1; if (STOUT > 1) for (const id of ['truck', 'tanker', 'zpu']) { const a = SURF_TYPES[id]; for (const k of ['len', 'b', 'wide', 'tall']) a[k] *= STOUT; a.big = STOUT; a.boxes = a.boxes.map(([z, ...v]) => [z, ...v.map(x => x * STOUT)]); if (a.aa) a.aa = a.aa.map(q => ({ ...q, at: q.at.map(x => x * STOUT) })); }
/* 飛行の計算には使わないが、機体の値を読む所(照準・表示・記録)が困らないように埋めておく */
for (const [id, a] of Object.entries(SURF_TYPES)) {
  Object.assign(a, { id, ward: 1, side: 'red', year: 0, era: -1, engine: 'prop', m: 9000, S: 20, cruise: a.V * 3.6, ammo: 0, v0: 850, nMax: 2, nMin: -1, tol: 2, gOn: 1, roll: [[0, 1]], rollT: 1, brake: 0, vne: 900, snap: 0, style: '', alt: 0, spec: {}, guns: [{ kind: 'm2', n: 1, rps: 1, rounds: 0, at: [0, 0, 0] }] });
  a.best = Array.from({ length: 14 }, () => ({ vs: Math.max(5, a.V), ws: .05, vc: Math.max(5, a.V) })); const L = a.len / 2, B = a.wide / 2;
  a.hull = { body: [-L, L, a.tall * .4, a.tall * .5, B], wing: [1, 0, -1, 0, B, .5], fin: [-1, 0, .5, 1, 0], stab: [-1, 0, B, .5], eng: [-L, 0], pit: [0, L] };
  // 箱は、弾の線分を半平面で切る式(sim.js の clip)に渡せる形にしておく
  a.cut = a.boxes.map(([zone, x0, x1, y0, y1, z0, z1]) => [zone, [[1, 0, 0, x1 + FAT], [-1, 0, 0, -x0 + FAT], [0, 1, 0, y1 + FAT], [0, -1, 0, -y0 + FAT], [0, 0, 1, z1 + FAT], [0, 0, -1, -z0 + FAT]]]);
}
Object.assign(AIRCRAFT, SURF_TYPES);
const onSurf = o => !!o?.p?.surf, sunkWord = o => o.p.surf === 'sea' ? $t('ground_20') : $t('ground_21');
/* 弾の線分がどの箱に当たったか。strike(sim.js)と同じ形で返す */
function strikeBox(p, a, b) { let best = null; for (const [zone, P] of p.cut) { const t = clip(a, b, P); if (t < 2 && (!best || t < best[0])) best = [t, zone]; } return best; }

/* ---------- ロケットと爆弾 ----------
   m 発射重量 kg  mp 推進薬 kg  T 推力 kN  burn 燃焼秒  S 断面積 m2  dmg 直撃の傷(%)  R 至近弾が効く広さ m  each 1回に撃つ数  gap その間隔(秒)  rest 次に撃てるまで  sig 散らばり(rad)
   公表値: 重量、直径、長さ、最高速度(推進薬と推力はそこから逆算)。推定値: 効き目と散らばり */
const ORDS = {
  hvar: { name: NAMES.hvar, word: $t('ground_22'), m: 63.5, mp: 10.9, T: 24, burn: .92, S: .0127, dmg: 74, R: 8.5, each: 2, gap: .10, rest: .30, sig: .0036, len: 1.83, dia: .127, smoke: .75 },
  ffar: { name: $t('ground_23'), word: $t('ground_22'), m: 9.3, mp: 2.7, T: 3.2, burn: 1.7, S: .0038, dmg: 25, R: 5.2, each: 4, gap: .055, rest: .22, sig: .0052, len: 1.4, dia: .070, smoke: .40 },
  s5: { name: NAMES.s5, word: $t('ground_22'), m: 4.6, mp: 1.0, T: 3.2, burn: .70, S: .00255, dmg: 16, R: 4.2, each: 8, gap: .04, rest: .22, sig: .0058, len: .92, dia: .057, smoke: .32 },
  s8: { name: NAMES.s8, word: $t('ground_22'), m: 11.3, mp: 2.6, T: 8.2, burn: .70, S: .0050, dmg: 34, R: 6.0, each: 4, gap: .06, rest: .22, sig: .0042, len: 1.57, dia: .080, smoke: .42 },
  rs132: { name: NAMES.rs132, word: $t('ground_22'), m: 23, mp: 3.8, T: 11, burn: .72, S: .0137, dmg: 58, R: 7.2, each: 2, gap: .10, rest: .30, sig: .0062, len: .93, dia: .132, smoke: .70 },
  gp500: { name: $t('ground_24'), word: $t('ground_25'), bomb: 1, m: 227, mp: 0, T: 0, burn: .01, S: .034, dmg: 250, R: 21, each: 1, gap: .1, rest: .5, sig: .0020, len: 1.5, dia: .36, smoke: 0 },
  fab250: { name: NAMES.fab250, word: $t('ground_25'), bomb: 1, m: 250, mp: 0, T: 0, burn: .01, S: .036, dmg: 250, R: 21, each: 1, gap: .1, rest: .5, sig: .0024, len: 1.6, dia: .33, smoke: 0 },
  fab100: { name: NAMES.fab100, word: $t('ground_25'), bomb: 1, m: 100, mp: 0, T: 0, burn: .01, S: .020, dmg: 150, R: 15, each: 1, gap: .1, rest: .5, sig: .0024, len: 1.0, dia: .27, smoke: 0 }
};
for (const [k, K] of Object.entries(ORDS)) Object.assign(K, { id: k, CL: 0, g: 0, tvc: 0, tau: .2 });
/* 機体ごとに積む物 [種類, 数, 吊る所 [x, |z|]...]。pod は発射筒1つに入る数。積めない機体は、機関砲だけで攻める */
const RACKS = {
  p51: [['hvar', 6, [.62, 3.05], [.52, 3.50], [.42, 3.95]]], f86: [['hvar', 8, [.2, 2.35], [-.1, 2.8], [-.4, 3.25], [-.7, 3.7]]], il10: [['rs132', 4, [.3, 3.1], [.2, 3.7]]],
  f5a: [['ffar', 38, [-.8, 1.95]]], f5e: [['ffar', 38, [-.8, 2.10]]], a37: [['ffar', 52, [.05, 2.52], [0, 3.12]]], f4d: [['ffar', 38, [-.5, 3.30]]], f4e: [['ffar', 38, [-.5, 3.30]]], f16c: [['ffar', 38, [-1.1, 3.02]]], fa50: [['ffar', 38, [-.9, 2.35]]],
  mig17: [['s5', 32, [-.6, 2.0]]], mig19s: [['s5', 32, [-.3, 1.55]]], su7: [['s5', 64, [-.4, 1.85], [-1.6, 2.75]]], a5: [['s5', 64, [-.2, 1.7], [-1.4, 2.6]]], mig21: [['s5', 32, [-.6, 1.65]]], mig23: [['s5', 32, [.1, 1.62]]], mig29: [['s8', 40, [-1.35, 2.96]]], su25: [['s8', 80, [.3, 2.97], [.2, 3.87]]]
};
/* 試合の始めに積む。list を渡せばその組み合わせ(任務) */
function rig(o, list) { const L = (list || RACKS[o.type] || []).map(([k, n, ...at]) => ({ K: ORDS[k], n, all: n, at })); o.ord = L.length ? { L, q: 0, t: 0, rest: 0, side: 1, fall: null, at: -9 } : null; }
/* いま使う物。橋には爆弾、ほかにはロケットを先に。残っている物から選ぶ */
const ordOf = (o, t) => { const A = o.ord; if (!A) return null; const L = A.L.filter(q => q.n > 0), bomb = t?.type === 'span'; return L.find(q => !!q.K.bomb === bomb) || L[0] || null; };
const ordLeft = o => o.ord ? o.ord.L.reduce((s, q) => s + q.n, 0) : 0;
/* いま撃てばどこへ落ちるか。{ p 落ちる所, T 秒 }。毎秒30回だけ計算し直す。deck: 橋を狙う時の、当たる高さ(水面まで追うと、浅く降りた時に橋を飛び越す) */
function fallOf(w, o, K, deck = 0) {
  const A = o.ord, land = (x, z) => Math.max(deck, groundAt(x, z)); if (A.fall && A.of === K && A.deck === deck && w.now - A.at < 1 / 30) return A.fall; const m = { pos: mad(o.pos, o.u, -.8), v: mul(o.nose, o.V + (K.bomb ? 0 : 4)), t: 0, a: [0, 0, 0] }, dt = 1 / 30; let was = m.pos, hit = null;
  if (K.bomb) m.v = mad(mul(o.f, o.V), o.u, -2); for (let i = 0; i < 420; i++) { was = m.pos; boost(m, K, null, dt); if (m.pos[1] < 900 && m.pos[1] < (was[1] > 900 ? 0 : land(m.pos[0], m.pos[2]))) { const a = was[1] - land(was[0], was[2]), b = land(m.pos[0], m.pos[2]) - m.pos[1], k = clamp(a / Math.max(1e-3, a + b), 0, 1); hit = { p: mad(was, sub(m.pos, was), k), T: m.t - dt * (1 - k) }; break; } }
  A.of = K; A.at = w.now; A.deck = deck; return A.fall = hit;
}
/* 標的を狙う時の、機首の直し方。a 向けたい機首の向き  err いまのずれ  r 距離  K 狙っている武器(機関砲なら null)
   fit ずれを、効く広さで割った値。1 より小さければ当たる。ロケットは浅く降りて撃つので、上下のずれを横の倍に数える。爆弾は、落ちる所から標的までの隙間で見る */
function bearOn(w, o, t) {
  const s = aimAt(o, t, 0), q = ordOf(o, t), low = q?.K.bomb ? 0 : 420; if (!q || s.r < low || s.off > .8) return { ...s, K: null }; const F = fallOf(w, o, q.K, t.type === 'span' ? t.pos[1] + 3.6 : 0); if (!F) return { ...s, K: null };
  const P = sub(mad(add(t.pos, [0, t.p.tall * .4, 0]), t.f, t.V * F.T), o.pos), r = len(P), a = norm(add(o.nose, sub(mul(P, 1 / r), norm(sub(F.p, o.pos))))), e = mul(sub(a, o.nose), r), up = dot(e, flat(UP, o.nose)), across = Math.sqrt(Math.max(0, dot(e, e) - up * up)); return { ...s, a, err: between(o.nose, a), K: q.K, F, miss: len(sub(F.p, add(P, o.pos))), fit: q.K.bomb ? gapTo(t, mad(F.p, t.f, -t.V * F.T)) / (q.K.R * t.p.skin * .55) : Math.hypot(up, across * .5) / (1 + q.K.R * (.02 + .53 * t.p.skin)) };
}
/* 撃つ、落とす。1回押すと each 発が続けて出る。ロケットは押し続ければ次々に出るが、爆弾は押すたびに1発 */
function loose(w, o, dt) {
  const A = o.ord; if (!A) return; A.rest = Math.max(0, A.rest - dt); if (!o.cmd.msl) A.held = 0; const t = markOf(w, o); if (A.q <= 0 && o.cmd.msl && A.rest <= 0 && w.hot && o.alive && !o.stall && !w.over && onSurf(t)) { const q = ordOf(o, t); if (!q || q.K.bomb && A.held) return; A.held = 1; A.now = q; A.q = Math.min(q.n, q.K.each); A.t = 0; A.aim = t; w.events.push({ t: w.t, k: 'loose', by: o.tag, K: q.K, n: A.q }); }
  if (A.q <= 0) return; if (!o.alive) { A.q = 0; return; } A.t -= dt; while (A.t <= 0 && A.q > 0) {
    const q = A.now, K = q.K, side = A.side = -A.side, i = (q.all - q.n >> 1) % q.at.length, [x, z] = q.at[i] || [0, 2.5], y = o.u, r = cross(o.nose, y), e = K.sig * (o === w.me ? 1 : 3); A.q--; A.t += K.gap; q.n--; const n = K.bomb ? o.f : norm(add(o.nose, add(mul(r, gauss(w.rnd) * e), mul(y, gauss(w.rnd) * e))));
    const m = { id: ++w.serial, K, by: o, tgt: A.aim, pos: add(o.pos, add(mul(o.nose, x + (K.bomb ? 0 : 1)), add(mul(y, -.85), mul(r, z * side)))), v: K.bomb ? add(mul(o.f, o.V), add(mul(y, -2), mul(r, gauss(w.rnd) * e * o.V))) : mul(n, o.V + 4), t: 0, a: [0, 0, 0], live: true, now: w.now, track: [], best: 1e9 };
    w.ords.push(m); w.tape.ords.push(m); w.fx.push({ k: 'loose', of: o, m, last: !A.q }); if (K.bomb) o.V += .4; if (!A.q) A.rest = K.rest;
  }
}
/* 落ちるまで飛ばす。標的か地面に当たれば炸裂する */
function plunge(w, dt) {
  for (let i = w.ords.length - 1; i >= 0; i--) {
    const m = w.ords[i], K = m.K, was = m.pos; boost(m, K, null, dt); if (m.track.length < 2 || m.t - m.track[m.track.length - 1][3] > .045) m.track.push([m.pos[0], m.pos[1], m.pos[2], m.t]); let hit = null, on = null;
    for (const t of w.prey[m.by.team]) {
      if (gone(t) || !t.alive) continue; const d1 = sub(m.pos, t.pos), R = t.p.len + 30; if (dot(d1, d1) > R * R) continue; const x = t.nose, z = cross(x, t.u), y = cross(z, x), loc = q => [dot(q, x), dot(q, y), dot(q, z)], h = strike(t.p, loc(sub(sub(was, t.pos), mul(t.f, -t.V * dt))), loc(d1)); if (h && (!hit || h[0] < hit)) { hit = h[0]; on = t; }
    }
    if (on) { m.pos = mad(was, sub(m.pos, was), hit); go(w, m, on); w.ords.splice(i, 1); continue; }
    const y = m.pos[1] < 900 ? Math.max(0, groundAt(m.pos[0], m.pos[2])) : -1; if (m.pos[1] < y) { const a = was[1] - Math.max(0, groundAt(was[0], was[2])), k = clamp(a / Math.max(1e-3, a + y - m.pos[1]), 0, 1); m.pos = mad(was, sub(m.pos, was), k); go(w, m, null); w.ords.splice(i, 1); } else if (m.t > 24) { m.live = false; m.end = w.t; w.ords.splice(i, 1); }
  }
}
/* 炸裂。直撃なら全部、そばなら箱までの距離に応じて傷を与える */
function go(w, m, on) {
  m.live = false; m.end = w.t; m.at = m.pos; const K = m.K, P = m.pos, wet = !on && groundAt(P[0], P[2]) < .3; m.dmg = 0; w.fx.push({ k: 'crump', pos: P, K, on, wet, by: m.by }); w.tape.bangs.push({ t: w.now, p: P, on: on?.slot || '', he: K.bomb ? 9 : 5, blast: 1, K });
  for (const t of w.prey[m.by.team]) {
    if (!t.alive || gone(t)) continue; if (!onSurf(t)) { if (t === on) scathe(w, t, m.by, 0, '', K.dmg * 1.6, m); continue; } const d = t === on ? 0 : Math.max(0, gapTo(t, P)), R = K.R * t.p.skin; if (d > R * 2.4) continue; const D = K.dmg * t.p.blow * (t === on ? 1 : .85 * Math.exp(-(d / R) * (d / R))) * (.88 + .24 * w.rnd()); if (D < 2) continue; m.dmg += D; scathe(w, t, m.by, 0, '', D, m);
  }
  const L = w.prey[m.by.team].filter(t => t.alive && onSurf(t)); m.best = L.length ? Math.min(...L.map(t => gapTo(t, P))) : 0; if (m.by === w.me) w.events.push({ t: w.t, k: 'crump', by: 'me', m, hit: m.dmg > 0 });
}
/* 点 P から標的の箱までの、いちばん短い距離 */
function gapTo(t, P) { const d = sub(P, t.pos), x = t.nose, z = cross(x, t.u), y = cross(z, x), q = [dot(d, x), dot(d, y), dot(d, z)]; let m = 1e9; for (const [, x0, x1, y0, y1, z0, z1] of t.p.boxes) m = Math.min(m, Math.hypot(Math.max(x0 - q[0], 0, q[0] - x1), Math.max(y0 - q[1], 0, q[1] - y1), Math.max(z0 - q[2], 0, q[2] - z1))); return m; }
/* 標的の傷。弾なら R と部位、ロケットなら D。僚機の当てた分は軽くして、手柄は自分の物にする */
function scathe(w, t, by, R, zone, D, m) {
  const mate = !by.team && by !== w.me && !w.net, d = (D ?? R.dmg * t.p.hard * (R.he && t.p.hard < .2 ? 2 : 1) * (.7 + .6 * w.rnd()) * (by.punch ? by.punch(t) : 1)) * (t.soft || 1) * (mate ? .45 : 1); if (!t.alive || gone(t)) return;
  if (!onSurf(t)) { t.hp -= d; t.hitBy = { by, how: 'gun', t: w.t }; if (t.hp <= 0) { t.hp = 0; t.why = 'blast'; } return; }
  t.hp -= d; t.took[zone || 'body'] = (t.took[zone || 'body'] || 0) + 1; t.fit.engine = Math.max(.25, t.hp / 100); t.stir = w.t; if (t.hp < 45 && w.rnd() < d / 60) t.fire = 1; t.hitBy = { by, how: D ? 'ord' : 'gun', t: w.t, m }; if (t.hp <= 0) { t.hp = 0; t.why = D ? 'blast' : 'fire'; }
}

/* ---------- 動き ---------- */
/* 標的を置く。q = { type, at: [x, z], head: 向き(度), V, road: 道の番号, s: 道の始まりからの m, tough: 丈夫さ, aim: 狙いの甘さの倍率 } */
function plant(w, q) {
  const S = AIRCRAFT[q.type], h = (q.head || 0) * DEG, road = q.road !== undefined ? laneOf(q.road) : null, i = w.wards.length + 1, at = road ? road.at(q.s || 0) : null, f = at ? at.f : [Math.sin(h), 0, -Math.cos(h)], p = at ? at.p : [q.at[0], 0, q.at[1]];
  const o = makePlane(q.type, [p[0], S.surf === 'sea' ? 0 : Math.max(0, groundAt(p[0], p[2])) + (q.up || 0), p[2]], f, q.V ?? S.V); Object.assign(o, { team: 1, no: i, skill: '', slot: i > 1 ? 'ward' + i : 'ward', tag: 'ward', ward: true, soft: 1 / (q.tough || 1), thr: .5, nAv: 1, nSus: 1, n: 1, Vs: 0, u: UP, cu: UP, key: q.key ?? 1, V: q.V ?? S.V });
  o.route = { V: q.V ?? S.V, head: Math.atan2(f[0], -f[2]), wv: .16 + .08 * w.rnd(), ph: w.rnd() * 6, amp: q.amp ?? .22, road, s: q.s || 0, k: 0 };
  if (S.aa && !q.mute) o.aa = S.aa.map(A => ({ ...A, sig: A.sig * (q.aim || 1), dir: norm(add(f, [0, .35, 0])), look: w.rnd() * .5, wait: .6 + w.rnd() * 1.4, on: 0, t: 0, k: 0, e: [0, 0], e0: [0, 0], run: null, tgt: null }));
  w.wards.push(o); w.all.push(o); return o;
}
/* 車の通る道。通営から巨済にかけての本物の道(coast.json)の、曲がり角だけを抜き出した [x, z, x, z, ...]
   gate 固城から원문고개を通って通営へ入る道  vale 巨済の谷の道  cape 巨済の南東の海沿い */
const ROADS = {
  gate: [-2085, -14385, -2148, -14276, -2252, -14144, -2287, -13980, -2282, -13938, -2184, -13803, -2173, -13677, -2146, -13554, -2150, -13091, -2167, -13053, -2245, -12954, -2261, -12916, -2265, -12874, -2263, -12747, -2252, -12707, -2214, -12632, -2195, -12465, -2139, -12352, -2113, -12319, -2016, -12238, -1938, -12139, -1672, -11869, -1648, -11834, -1620, -11712, -1595, -11678, -1563, -11650, -1453, -11589, -1424, -11559, -1404, -11522, -1390, -11439, -1373, -11401, -1347, -11368, -1227, -11249, -1125, -11175],
  vale: [7785, -13545, 7684, -13472, 7506, -13295, 7462, -13225, 7436, -13146, 7387, -13078, 7346, -12918, 7285, -12763, 7266, -12598, 7108, -12405, 7009, -12131, 6863, -11879, 6840, -11673, 6785, -11516, 6730, -11403, 6631, -11269, 6585, -11025],
  cape: [14385, -6015, 14384, -5763, 14374, -5723, 14268, -5594, 14194, -5444, 14138, -5383, 13998, -5290, 13959, -5274, 13835, -5258, 13798, -5240, 13552, -5013, 13365, -4918, 13242, -4901, 13203, -4884, 12902, -4593, 12761, -4502, 12700, -4445, 12658, -4373, 12648, -4332, 12675, -4168, 12670, -4000, 12588, -3855, 12585, -3646, 12560, -3567, 12500, -3509, 12290, -3371, 12135, -3312, 12015, -3195]
};
/* 折れ線の道。s m 進んだ所の位置と向き */
const lanes = {};
function laneOf(id) { return lanes[id] || (lanes[id] = laneBy(ROADS[id])); }
function laneBy(L) {
  const P = [], S = [0]; for (let i = 0; i < L.length; i += 2) P.push([L[i], 0, L[i + 1]]); for (let i = 1; i < P.length; i++) S.push(S[i - 1] + len(sub(P[i], P[i - 1]))); const all = S[S.length - 1];
  const pt = s => { s = clamp(s, 0, all); let i = 0; while (i < P.length - 2 && s > S[i + 1]) i++; return mad(P[i], sub(P[i + 1], P[i]), (s - S[i]) / Math.max(1e-3, S[i + 1] - S[i])); }; return { all, at: s => { const a = pt(s - 7), b = pt(s + 7); return { p: pt(s), f: horiz(sub(b, a)) }; } };
}
/* 毎ステップの動き。壊れた物はその場に残る */
function haul(o, w, dt) {
  const R = o.route, shy = w.t - (o.stir ?? -99) < 9; o.age++; o.n = 1; o.w = 0; if (!R.V) return; const want = R.V * (.35 + .65 * o.fit.engine) * (shy && o.p.surf === 'sea' ? 1.08 : 1); o.V += clamp(want - o.V, -2.5, 1.5) * dt;
  if (R.road) { R.s += o.V * dt; if (R.s > R.road.all - 4) { R.s = R.road.all - 4; o.V = R.V = 0; } const q = R.road.at(R.s), e = 1 - Math.exp(-dt * 3); o.f = o.nose = norm(add(mul(o.f, 1 - e), mul(q.f, e))); o.pos = [q.p[0], Math.max(0, groundAt(q.p[0], q.p[2])), q.p[2]]; o.ground = o.pos[1]; return; }
  // 海。ゆるく蛇行し、撃たれると大きくジグザグに逃げる。陸が近ければ離れる
  R.k += dt * (shy ? .75 : R.wv); let h = R.head + (shy ? .62 : R.amp) * Math.sin(R.k + R.ph); if ((R.see = (R.see || 0) - dt) <= 0) { R.see = .5; R.turn = 0; const dry = a => { let k = 0; for (const d of [90, 180, 320, 520]) if (groundAt(o.pos[0] + Math.sin(a) * d, o.pos[2] - Math.cos(a) * d) > .3) k += 600 / d; return k; }; const c = dry(h); if (c) { let best = c, a = 0; for (const t of [.4, -.4, .8, -.8, 1.3, -1.3, 1.9, -1.9, 2.6]) { const v = dry(h + t); if (v < best - .1) { best = v; a = t; } } R.turn = a; } }
  if (R.turn) { h += R.turn; R.head += clamp(R.turn, -.12, .12) * dt * 2; } const now = Math.atan2(o.f[0], -o.f[2]), dh = Math.atan2(Math.sin(h - now), Math.cos(h - now)), rate = clamp(dh * 1.2, -1, 1) * (o.p.len > 20 ? .16 : .26) * Math.min(1, o.V / 8), a = now + rate * dt; o.yaw = rate; o.f = o.nose = [Math.sin(a), 0, -Math.cos(a)]; o.pos = [o.pos[0] + o.f[0] * o.V * dt, 0, o.pos[2] + o.f[2] * o.V * dt]; o.ground = 0;
}
/* 海の広い所を探す。中心のまわり R m までで、前後に room m ずつ水が続く向き。[x, z, 向き(度)] */
function seaLane(x0, z0, R, room, rnd) {
  const wet = (x, z) => groundAt(x, z) < .3; let best = null; for (let i = 0; i < 90; i++) { const a = rnd() * 2 * PI, r = R * Math.sqrt(rnd()), x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r, h = rnd() * 2 * PI; let n = 0; for (let d = -.4; d <= 1.01; d += .1) for (const s of [-160, 0, 160]) if (wet(x + Math.sin(h) * d * room + Math.cos(h) * s, z - Math.cos(h) * d * room + Math.sin(h) * s)) n++; const v = n - r / R * 3; if (!best || v > best[0]) best = [v, x, z, h / DEG]; } return best.slice(1);
}

/* ---------- 対空砲火 ----------
   砲手は、少し前に見た動きが続くと考えて先を撃つ。撃ち始めはずれていて、撃ちながら直してくる。まっすぐ飛び続ければ当たり、進路を変えれば外れる */
const GUNLAG = .32;
function leadOn(A, m, t) {
  const tr = t.trace, s = tr.length ? tr[Math.max(0, tr.length - 1 - Math.round(GUNLAG / STEP))] : t, tv = mul(s.f, s.V), R = ROUNDS[A.kind], P = sub(mad(s.pos, tv, GUNLAG), m); let T = len(P) / (R?.v || 800), q = P; for (let i = 0; i < 3; i++) { q = mad(P, tv, T); const k = (R?.k || 3e-4), v = R?.v || 800; T = Math.min(3.4, (Math.exp(k * len(q)) - 1) / (k * v)); } return { q: add(q, [0, .5 * G0 * T * T, 0]), r: len(P), T };
}
function flak(w, o, dt) {
  if (!o.aa || !o.alive) return; for (const A of o.aa) {
    A.wait -= dt; A.look -= dt; const m = add(o.pos, add(mul(o.f, A.at[0]), [0, A.at[1], 0]));
    if (A.look <= 0) { A.look = .3 + .25 * w.rnd(); let best = null, top = 1e9; if (!w.over && w.hot) for (const t of w.prey[1]) { if (!t.alive || t.ward || t.safe > w.t) continue; const P = sub(t.pos, m), r = len(P), v = r * (t === w.me ? .7 : 1) * (t === A.tgt ? .85 : 1); if (r < A.R * 1.15 && P[1] > -r * .12 && v < top && !groundBetween(m, t.pos)) { top = v; best = t; } } A.tgt = best; }
    const t = A.tgt; if (!t || !t.alive || w.over) { A.on = 0; continue; } const s = leadOn(A, m, t), D = norm(s.q); { const g = between(A.dir, D), k = Math.min(1, 1.5 * dt / Math.max(1e-4, g)); A.dir = norm(add(mul(A.dir, 1 - k), mul(D, k))); }
    if (A.kind === 'k52') { heavyFlak(w, o, A, t, s, dt); continue; }
    if (A.on > 0) {
      A.on -= dt; A.age += dt; const c = Math.exp(-A.age / 1.5), e = Math.sqrt(2 * dt / .7) * A.sig * .8; for (const i of [0, 1]) { A.e[i] += -A.e[i] * dt / .7 + gauss(w.rnd) * e; } A.t += dt * A.rps * A.n; const R = ROUNDS[A.kind];
      while (A.t >= 1) { A.t--; A.k++; const x = A.dir, z = norm(cross(x, UP)), y = cross(z, x), ex = A.e0[0] * c + A.e[0] + gauss(w.rnd) * R.sig, ey = A.e0[1] * c + A.e[1] + gauss(w.rnd) * R.sig, d = norm(add(x, add(mul(z, ex), mul(y, ey)))), side = A.n > 1 ? ((A.k % A.n) - (A.n - 1) / 2) * .34 : 0, b = { by: o, run: A.run, R, pos: add(add(m, mul(d, 1.6)), mul(z, side)), v: add(mul(d, R.v), mul(o.f, o.V)), age: 0, lit: A.k % R.every === 0, id: A.k }; A.run.n++; w.shots.push(b); if (b.lit) w.tape.shots.push({ t: w.now, by: 'foe', p: b.pos, v: b.v, R, end: 2.6, rec: b }); if (A.k % 2 === 0) w.fx.push({ k: 'aagun', of: o, pos: b.pos, dir: d, big: R.w }); }
      if (A.on <= 0) A.wait = .9 + 1.6 * w.rnd();
    } else if (A.wait <= 0 && s.r < A.R && between(A.dir, D) < .10) { A.on = .9 + .9 * w.rnd(); A.age = 0; A.t = 0; A.e = [0, 0]; A.e0 = [gauss(w.rnd) * A.sig * 2.6, gauss(w.rnd) * A.sig * 2.6]; A.run = { t: w.t, t1: w.t, k: 'aa', by: 'ward', who: o, n: 0, hits: 0, dmg: 0 }; if (!w.aaTold && t === w.me) { w.aaTold = 1; call(w, 'aa', o); } }
  }
}
/* 重い高射砲。弾は見えず、決めた時刻に空で破裂する。まっすぐ飛んでいるほど近くで割れる */
function heavyFlak(w, o, A, t, s, dt) {
  if (A.wait > 0 || s.r < 900) return; A.wait = 1 / A.rps * (.8 + .5 * w.rnd()); const T = s.r / 640, tr = t.trace[Math.max(0, t.trace.length - 1 - Math.round(GUNLAG / STEP))] || t, P = mad(tr.pos, tr.f, tr.V * (T + GUNLAG)), e = s.r * A.sig; w.puffs.push({ t: w.t + T, p: [P[0] + gauss(w.rnd) * e, P[1] + gauss(w.rnd) * e, P[2] + gauss(w.rnd) * e], by: o }); w.fx.push({ k: 'aagun', of: o, pos: add(o.pos, [0, 3, 0]), dir: A.dir, big: .8 }); if (!w.aaTold && t === w.me) { w.aaTold = 1; call(w, 'aa', o); }
}
function puffUp(w) {
  for (let i = w.puffs.length - 1; i >= 0; i--) { const q = w.puffs[i]; if (w.t < q.t && !w.over) continue; w.puffs.splice(i, 1); w.fx.push({ k: 'flakpuff', pos: q.p, big: 1 }); for (const o of w.us) if (o.alive && !gone(o)) { const d = len(sub(o.pos, q.p)); if (d < 34) wound(w, o, q.by, { raw: 26 * Math.exp(-(d / 15) * (d / 15)) * (o.soft || 1), he: 1 }, w.rnd() < .5 ? 'body' : w.rnd() < .5 ? 'wingL' : 'wingR'); } }
}

/* ---------- 地上攻撃の任務(duty.kind = 'strike') ----------
   duty: { targets: [plant に渡す物...], need: 落とす数(書かなければ key のある物すべて), from: { at: [x, z], head: 向き(度) } 味方の始まりの位置, clear: 1 なら敵機は出ない, rack: 積む物 } */
function beginStrike(w) {
  const d = w.duty; Object.assign(d, { hurt: 0 }); if (d.clear !== 0) for (const o of w.them) Object.assign(o, { alive: false, crashed: true, sunk: true, popped: 1, down: .01, hp: 0, pos: [0, -9000, 0] });
  if (d.from) { const L = w.me, F = d.from, a = (F.head || 0) * DEG - Math.atan2(L.f[0], -L.f[2]), y = L.pos[1] - Math.max(0, groundAt(L.pos[0], L.pos[2])), P = [F.at[0], Math.max(0, groundAt(F.at[0], F.at[1])) + y, F.at[1]], O = L.pos, turn = v => spin(v, UP, -a); for (const o of w.us) { o.pos = add(P, turn(sub(o.pos, O))); o.f = turn(o.f); o.nose = o.f; o.u = o.cu = turn(o.u); o.trace = []; } }
  for (const q of d.targets) plant(w, q); w.prey = [[...w.them, ...w.wards], w.us]; w.hot = true; w.pass = 0; w.foe = w.wards[0]; d.need = d.need || w.wards.filter(o => o.key).length; for (const o of w.us) if (o !== w.me) { o.tgt = w.wards[(o.no - 1) % w.wards.length]; o.ai.mode = 'dive'; o.ai.pickT = 6; }
}
const struck = w => w.wards.filter(o => !o.alive && o.key).length;
/* 決着。[果たしたか, わけ]。橋は機関砲では落ちないので、だれも爆弾とロケットを持っていなければ終わり */
function strikeEnd(w, us, late) {
  const d = w.duty, n = struck(w); if (n >= d.need) { d.doneAt = d.doneAt ?? w.t; return w.t > d.doneAt + 1.6 ? [true, 'struck'] : [null, '']; } if (!us) return [false, 'dead']; if (d.goal !== undefined && w.wards.some(o => o.alive && o.key && o.route.road && o.route.s > d.goal)) return [false, 'passed']; if (late) return [false, d.goal !== undefined || w.wards.some(o => o.p.surf === 'sea') ? 'passed' : 'time'];
  if (w.wards.some(o => o.type === 'span') && !w.ords.length && !w.us.some(o => o.alive && ordLeft(o) > 0)) { d.spent = d.spent ?? w.t; if (w.t > d.spent + 3) return [false, 'spent']; } return [null, ''];
}
/* 標的のすぐ後ろに山が立っている時に、引き起こしを早める分(m) */
function brow(o, t) { const f = horiz(o.f); let m = 0; for (const d of [120, 280, 480]) m = Math.max(m, groundAt(t.pos[0] + f[0] * d, t.pos[2] + f[2] * d) - Math.max(0, t.pos[1]) - d * .10); return Math.min(150, m * 1.5); }
/* 僚機の攻め方。따라가기 と同じ道筋(runIn)を、自分でたどる */
function wingStrike(w, o, t) {
  if (!o.guide) o.guide = { w: 0, lock: null, free: false, of: t }; const s = bearOn(w, o, t), q = runIn(w, o, t, s), miss = missAny(w, o), D = q.D || o.f, c = { L: miss ? toward(o, norm(add(D, mul(miss, .8))), 6) : q.L || toward(o, D, 5, losRate(o, t, s)), fire: false, thr: 1 }; if (q.aim) upright(o, c); else if (!miss) c.top = q.top; easeIn(o, c);
  if (q.aim && !miss) { c.fine = trim(o, D, 2.4, .03); if (!s.K) { const g = aimAt(o, t, 0); c.fire = g.r < 820 && g.err < 7 / g.r && !inTheWay(w, o); } } const up = saveFrom(o, .74, -10 + brow(o, t), 1.3); if (up && !o.stall) { c.L = up; c.top = null; c.fine = null; c.fire = false; } return c;
}
/* 照準が合えばロケットを放つ */
function wingLoose(w, o, c) { const t = o.tgt; if (!o.ord || !onSurf(t) || (o.ordT = (o.ordT || 0) - STEP) > 0) return; o.ordT = .15; const q = ordOf(o, t); if (!q) return; const r = len(sub(t.pos, o.pos)); if (r < 380 || r > 1500) return; const s = bearOn(w, o, t); if (s.K && s.fit < 1.35) c.msl = true; }

/* ---------- 自分の操縦への手助け(sim.js の guide から) ----------
   따라가기 の間の、機首を向ける先。離れて向き直り、浅く降りながら照準を合わせる。引き起こしは操縦者の役目(地面が迫れば、ふだんと同じ補助が働く) */
/* 低い所では裏返らない。c.L と c.top を直す。下へ向ける時は、背を上にしたまま押す(横のずれは、反対へ少し傾けて押せば一緒に詰まる)。横のずれの方が大きければ、傾けて引く */
function upright(o, c) {
  const U = flat(UP, o.f), y = dot(c.L, U); if (y > .35) { c.top = null; return; } const q = mad(c.L, U, -y), l = len(q), A = norm(mul(c.L, -1)), B = norm(add(mul(U, .3), q)); if (l > .5 && y > -1.2 * l && dot(o.u, B) > dot(o.u, A) - (y > -.4 * l ? 1 : .2)) { c.L = add(mul(U, .3), q); c.top = null; return; } c.top = y < -.05 ? A : U;
}
/* 水平の向き to と上昇角 rise(正弦)へ、傾けて回る。宙返りにも裏返しにもならない。g は使ってよい G */
function wheel(o, to, rise, g) {
  const f = horiz(o.f), r = cross(f, UP), a = Math.atan2(dot(to, r), dot(to, f)), side = Math.min(Math.sqrt(Math.max(.2, g * g - 1)), Math.abs(a) * 2.4 * o.V / G0) * Math.sign(a), U = flat(UP, o.f), n0 = Math.sqrt(1 - o.f[1] * o.f[1]), hard = Math.abs(a) > .3, up = clamp((rise - o.f[1]) * 1.3 * o.V / G0, hard ? .12 - n0 : -1.6, 2.6), L = add(mul(U, n0 + up), mul(r, side)); const c = { L, top: null, aim: 0 }; if (!hard) upright(o, c); return c;
}
/* 降りる速さの目安。速すぎると、狙う間も引き起こす高さも足りなくなる */
const easeIn = (o, c) => { const v = o.p.engine === 'prop' ? 158 : 222; if (o.V > v) c.thr = clamp(1 - (o.V - v) / 30, .1, 1); if (o.V > v + 32) c.brake = 1; };
function runIn(w, o, t, s) {
  const G = o.guide, jet = o.p.engine !== 'prop', far = jet ? 2700 : 1650, P = sub(t.pos, o.pos), h = -P[1], r = Math.hypot(P[0], P[2]), to = horiz(P), face = between(horiz(o.f), to), g = Math.max(2.4, Math.min(thrifty(o), o.p.tol));
  if (!G.out && (r < 230 || face > 1.25 && r < far * .55 || h > r * .70 && r < far * .5)) G.out = 1; if (G.out && r > far * .72) G.out = 0; const H0 = clamp(r * .235, 150, jet ? 600 : 430), rise = y => clamp((y - h) / (o.V * 4.5), -.24, .30);
  if (G.out) return wheel(o, r < 500 ? horiz(o.f) : norm(add(mul(horiz(o.f), 1.4), mul(to, -1))), rise(H0 + 40), g);
  if (r > far * .62 || face > .35 || h < 90 && r > 700) return wheel(o, to, rise(H0), g); return { D: s.a, aim: 1 };
}
