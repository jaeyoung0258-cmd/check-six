'use strict';
/* ==================================================================
   ミサイルの見た目:弾体の形、翼への搭載、飛んでいる弾、煙、フレア、画面の印と案内
   寸法は MISSILES の全長・直径・翼幅。フィンの配置は実物の写真に見える並びに合わせた近似
   ================================================================== */
const SHAPE = {                               // body: [前からの割合, 半径の割合, 色]、fins: [前縁の根元, 後縁の根元, 前縁の先, 後縁の先(前からの割合), 翼幅の割合, 色, 傾き]
  aim9p: { body: [[0, 0, 'glass'], [.012, .55, 'glass'], [.03, .82, 'nose'], [.075, 1, 'nose'], [.076, 1, 'skin'], [.30, 1, 'skin'], [.301, 1.01, 'yellow'], [.312, 1.01, 'yellow'], [.313, 1, 'skin'], [.52, 1, 'skin'], [.521, 1.01, 'brown'], [.532, 1.01, 'brown'], [.533, 1, 'skin'], [.985, 1, 'skin'], [1, .72, 'burnt']], fins: [[.085, .185, .150, .182, .62, 'dark'], [.80, .985, .885, .985, 1, 'skin']] },
  pl2: { body: [[0, 0, 'glass'], [.013, .55, 'glass'], [.033, .82, 'nose'], [.08, 1, 'nose'], [.081, 1, 'skin'], [.33, 1, 'skin'], [.331, 1.01, 'dark'], [.341, 1.01, 'dark'], [.342, 1, 'skin'], [.985, 1, 'skin'], [1, .72, 'burnt']], fins: [[.09, .195, .160, .192, .64, 'dark'], [.80, .985, .885, .985, 1, 'skin']] },
  r3s: { body: [[0, 0, 'glass'], [.013, .55, 'glass'], [.033, .82, 'nose'], [.08, 1, 'nose'], [.081, 1, 'skin'], [.34, 1, 'skin'], [.341, 1.01, 'dark'], [.351, 1.01, 'dark'], [.352, 1, 'skin'], [.985, 1, 'skin'], [1, .72, 'burnt']], fins: [[.09, .195, .160, .192, .66, 'dark'], [.80, .985, .885, .985, 1, 'skin']] },
  aim9m: { body: [[0, 0, 'glass'], [.012, .55, 'glass'], [.03, .82, 'nose'], [.08, 1, 'nose'], [.081, 1, 'grey'], [.30, 1, 'grey'], [.301, 1.01, 'yellow'], [.312, 1.01, 'yellow'], [.313, 1, 'grey'], [.52, 1, 'grey'], [.521, 1.01, 'brown'], [.532, 1.01, 'brown'], [.533, 1, 'grey'], [.985, 1, 'grey'], [1, .72, 'burnt']], fins: [[.10, .195, .168, .190, .87, 'dark'], [.79, .985, .885, .985, 1, 'grey']] },
  r60m: { body: [[0, 0, 'glass'], [.018, .52, 'glass'], [.05, .80, 'nose'], [.16, 1, 'nose'], [.161, 1, 'skin'], [.45, 1, 'skin'], [.451, 1.01, 'dark'], [.462, 1.01, 'dark'], [.463, 1, 'skin'], [.985, 1, 'skin'], [1, .72, 'burnt']], fins: [[.055, .10, .075, .098, .52, 'dark'], [.135, .255, .235, .255, .92, 'nose'], [.60, .98, .86, .98, 1, 'skin']] },
  aim9x: { body: [[0, 0, 'glass'], [.013, .55, 'glass'], [.034, .84, 'nose'], [.075, 1, 'nose'], [.076, 1, 'grey'], [.33, 1, 'grey'], [.331, 1.01, 'yellow'], [.341, 1.01, 'yellow'], [.342, 1, 'grey'], [.50, 1, 'grey'], [.501, 1.01, 'brown'], [.511, 1.01, 'brown'], [.512, 1, 'grey'], [.985, 1, 'grey'], [1, .80, 'burnt']], fins: [[.175, .250, .222, .250, .79, 'grey'], [.895, .985, .940, .985, 1, 'grey']] },
  irist: { body: [[0, 0, 'glass'], [.014, .50, 'glass'], [.04, .76, 'nose'], [.10, 1, 'nose'], [.101, 1, 'grey'], [.34, 1, 'grey'], [.341, 1.01, 'yellow'], [.350, 1.01, 'yellow'], [.351, 1, 'grey'], [.99, 1, 'grey'], [1, .82, 'burnt']], fins: [[.30, .86, .38, .86, .42, 'grey'], [.885, .985, .925, .985, 1, 'grey']] },
  r73: { body: [[0, 0, 'glass'], [.014, .50, 'glass'], [.04, .74, 'nose'], [.13, 1, 'nose'], [.131, 1, 'skin'], [.50, 1, 'skin'], [.501, 1.01, 'dark'], [.510, 1.01, 'dark'], [.511, 1, 'skin'], [.99, 1, 'skin'], [1, .80, 'burnt']], fins: [[.06, .10, .075, .098, .55, 'dark'], [.12, .175, .150, .172, .80, 'skin'], [.215, .295, .262, .292, .75, 'skin'], [.86, .985, .915, .985, 1, 'skin']] }
};
/* 無誘導のロケットと爆弾(ground.js の ORDS)。lug: 垂れた尾翼の輪の代わりに、短い幅広の翼 */
Object.assign(SHAPE, {
  hvar: { body: [[0, 0, 'olive'], [.05, .55, 'olive'], [.13, .92, 'olive'], [.20, 1, 'olive'], [.30, 1, 'olive'], [.301, .92, 'olive'], [.985, .92, 'olive'], [1, .6, 'burnt']], fins: [[.80, .985, .82, .985, 1, 'olive']] },
  rs132: { body: [[0, 0, 'skin'], [.06, .5, 'skin'], [.16, .9, 'skin'], [.24, 1, 'skin'], [.62, 1, 'skin'], [.63, .82, 'skin'], [.97, .82, 'skin'], [1, .55, 'burnt']], fins: [[.70, .98, .78, .98, 1, 'dark']] },
  ffar: { body: [[0, 0, 'olive'], [.10, .85, 'olive'], [.16, 1, 'olive'], [.32, 1, 'olive'], [.33, .96, 'grey'], [.985, .96, 'grey'], [1, .7, 'burnt']], fins: [[.93, .99, .95, .99, 1, 'grey']] },
  s5: { body: [[0, 0, 'skin'], [.10, .8, 'skin'], [.16, 1, 'skin'], [.34, 1, 'skin'], [.35, .96, 'grey'], [.985, .96, 'grey'], [1, .7, 'burnt']], fins: [[.90, .99, .93, .99, 1, 'dark']] },
  s8: { body: [[0, 0, 'skin'], [.08, .7, 'skin'], [.14, 1, 'skin'], [.30, 1, 'skin'], [.31, .96, 'grey'], [.985, .96, 'grey'], [1, .7, 'burnt']], fins: [[.90, .99, .93, .99, 1, 'dark']] },
  gp500: { body: [[0, 0, 'olive'], [.03, .34, 'olive'], [.12, .82, 'olive'], [.22, 1, 'olive'], [.55, 1, 'olive'], [.72, .72, 'olive'], [.86, .36, 'olive'], [1, .22, 'olive']], fins: [[.70, .995, .80, .995, 1, 'olive']] },
  fab250: { body: [[0, 0, 'grey'], [.004, .52, 'grey'], [.05, .74, 'grey'], [.07, .86, 'dark'], [.09, .84, 'grey'], [.20, 1, 'grey'], [.60, 1, 'grey'], [.78, .70, 'grey'], [.92, .40, 'grey'], [1, .30, 'grey']], fins: [[.76, .995, .84, .995, 1, 'grey']] },
  fab100: { body: [[0, 0, 'grey'], [.004, .48, 'grey'], [.05, .72, 'grey'], [.18, 1, 'grey'], [.58, 1, 'grey'], [.78, .68, 'grey'], [1, .28, 'grey']], fins: [[.74, .995, .83, .995, 1, 'grey']] }
});
for (const [k, w] of Object.entries({ hvar: .40, rs132: .33, ffar: .17, s5: .20, s8: .24, gp500: .50, fab250: .46, fab100: .38 })) if (ORDS[k]) ORDS[k].span = w;
const TINT = { skin: [.80, .81, .80], grey: [.55, .58, .61], nose: [.30, .32, .33], dark: [.16, .17, .18], glass: [.03, .035, .05], yellow: [.78, .58, .06], brown: [.24, .13, .06], burnt: [.07, .065, .06], rail: [.42, .45, .47], olive: [.13, .15, .08], ram: [.15, .16, .175] };
function shell() {                            // 三角形をためて1つの形にする。色は頂点に付ける
  const P = [], N = [], C = [];
  const tri = (a, b, c, col, na, nb, nc) => { const n = norm(cross(sub(b, a), sub(c, a))); P.push(...a, ...b, ...c); N.push(...(na || n), ...(nb || n), ...(nc || n)); for (let i = 0; i < 3; i++) C.push(...TINT[col]); };
  const quad = (a, b, c, d, col, n) => { tri(a, b, c, col, ...(n ? [n[0], n[1], n[2]] : [])); tri(a, c, d, col, ...(n ? [n[0], n[2], n[3]] : [])); };
  return {
    turn(list, at, seg = 14) {                // 回転体。list: [x, 半径, 色]
      for (let i = 1; i < list.length; i++) { const [x0, r0, c] = list[i - 1], [x1, r1] = list[i], k = (r1 - r0) / Math.max(1e-4, x0 - x1); for (let j = 0; j < seg; j++) { const p = (x, r, a) => [x + at[0], Math.sin(a) * r + at[1], Math.cos(a) * r + at[2]], m = a => norm([k, Math.sin(a), Math.cos(a)]), a = j / seg * 2 * PI, b = (j + 1) / seg * 2 * PI; quad(p(x0, r0, a), p(x0, r0, b), p(x1, r1, b), p(x1, r1, a), list[i][2] === c ? c : list[i][2], [m(a), m(b), m(b), m(a)]); } }
    },
    fin([x0, x1, t0, t1], r0, r1, a, col, at, th = .007) {       // 台形の薄い板
      const u = [0, Math.sin(a), Math.cos(a)], s = [0, Math.cos(a), -Math.sin(a)], p = (x, r, q) => add(at, add([x, 0, 0], add(mul(u, r), mul(s, q)))), c = [[x0, r0], [t0, r1], [t1, r1], [x1, r0]];
      for (const q of [th, -th]) { const v = c.map(([x, r]) => p(x, r, q)); q > 0 ? quad(v[0], v[1], v[2], v[3], col) : quad(v[3], v[2], v[1], v[0], col); }
      for (let i = 0; i < 4; i++) { const [a0, b0] = [c[i], c[(i + 1) % 4]]; quad(p(...a0, th), p(...a0, -th), p(...b0, -th), p(...b0, th), col); }
    },
    box(x0, x1, y0, y1, z0, z1, col) { const v = (i, j, k) => [i ? x1 : x0, j ? y1 : y0, k ? z1 : z0]; for (const q of [[[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]]) quad(...q.map(t => v(...t)), col); },
    done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3)); return g; }
  };
}
const armKit = {};
const armPaint = () => armKit.paint || (armKit.paint = airy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .12, side: THREE.DoubleSide })));
function missileShape(id) {
  if (armKit[id]) return armKit[id]; const K = MISSILES[id] || ORDS[id], D = SHAPE[id], s = shell(), L = K.len, r = K.dia / 2, X = f => L * (.5 - f);
  s.turn(D.body.map(([f, k, c]) => [X(f), r * k, c]), [0, 0, 0]);
  for (const [a, b, c, d, w, col] of D.fins) for (let i = 0; i < 4; i++) s.fin([X(a), X(b), X(c), X(d)], r * .9, K.span / 2 * w, PI / 4 + i * PI / 2, col, [0, 0, 0]);
  for (const [a, b, y0, y1, z0, z1, col] of D.tube || []) for (const q of [1, -1]) s.box(X(b), X(a), y0 * r, y1 * r, Math.min(q * z0, q * z1) * r, Math.max(q * z0, q * z1) * r, col);      // 胴の下の左右に付く筒。高さと横は、胴の半径の何倍か
  return armKit[id] = s.done();
}
/* 機体に吊り下げる。撃てばレールだけが残る */
function hang(id, root, L = LOADOUT[id]) {    // at の左右に1発ずつ。more に続きの場所を書けば、その分も吊る。far は2種類目。bay は胴の中にしまう機体で、外からは見えない
  if (!L) return null; const g = new THREE.Group(), sets = [], spots = [], both = [[], []];
  for (const R of L.far ? [L, L.far] : [L]) { const K = MISSILES[R.kind], r = K.dia / 2, pair = []; sets.push(pair); for (const [x, y, z, drop] of R.bay ? [] : [R.at, ...(R.more || [])]) { spots.push([z, drop]); for (const s of [1, -1]) {
    const q = shell(); if (drop > 0) { q.box(x - K.len * .40, x + K.len * .30, y + r + .015, y + r + .095, s * z - .045, s * z + .045, L.ink || 'rail'); q.box(x - K.len * .32, x + K.len * .16, y + r + .09, y + drop, s * z - .03, s * z + .03, L.ink || 'rail'); }
    else { const w = drop < 0 ? 1 : -1, a = z + w * (r + .015), b = a + w * .10; q.box(x - K.len * .46, x + K.len * .32, y - .05, y + .05, Math.min(s * a, s * b), Math.max(s * a, s * b), L.ink || 'rail'); }
    const rail = new THREE.Mesh(q.done(), armPaint()), m = new THREE.Mesh(missileShape(R.kind), armPaint()); m.position.set(x, y, s * z); for (const o of [rail, m]) o.castShadow = o.receiveShadow = true; g.add(rail, m); pair.push(m); both[s > 0 ? 0 : 1].push(rail, m);
  } } }
  root.add(g); return { L, g, both, spots, show(n) { const N = Array.isArray(n) ? n : [n]; g.visible = !(N[0] < 0); sets.forEach((pair, k) => pair.forEach((m, i) => { m.visible = (N[k] ?? 9) > pair.length - 1 - i; })); } };       // 右から先に撃つ
}
/* どちらの機体が、いま何発吊っているか。n=-1 なら金具ごと隠す。L は積み方で、違う物が付いていれば付け替える(맞대결は時代ごとに違う。halls.js) */
function stores(side, n, L) {
  const c = craft[side]; if (!c) return; if (L === undefined) L = LOADOUT[c.id]; if ((c.arms?.L || null) !== (L || null)) { if (c.arms) { c.arms.g.removeFromParent(); c.arms.g.traverse(m => { if (m.isMesh && !Object.values(armKit).includes(m.geometry)) m.geometry.dispose(); }); } c.arms = L ? hang(c.id, c.root, L) : null; } c.arms?.show(n);
}
const shelve = o => stores(o.slot, leftOn(o), o.msl ? (o.rack ? o.rack[0] : o.msl).L : undefined);      // 飛んでいる機体の、いまの残りに合わせる
const withArms = () => prefs.arms && (armed(prefs.me) || armed(prefs.foe));

/* ---------- 飛んでいる弾と煙 ---------- */
const birds = new Map();
function flyBird(m, pos, dir, k = 1) {               // 弾体。使い終わったら sweepBirds で片づける
  let q = birds.get(m); if (!q) { q = new THREE.Mesh(missileShape(m.K.id), armPaint()); q.castShadow = false; scene.add(q); birds.set(m, q); } q.stay = 1;
  const f = norm(dir), u = flat(Math.abs(f[1]) > .98 ? [1, 0, 0] : UP, f); q.position.fromArray(pos); q.scale.setScalar(k); orient(q, f, u, cross(f, u));
}
function sweepBirds() { for (const [m, q] of birds) { if (!q.stay) { q.removeFromParent(); birds.delete(m); } q.stay = 0; } }
/* 飛んだ跡に残る煙。燃焼中に出した分だけで、時間とともに広がって薄くなる。now は記録の時計 */
function plume(m, now, head) {
  const T = m.track, K = m.K, life = 2.2 + K.smoke * 5, age = now - m.now, dim = airU.uNight.value ? .42 : 1; let next = head ? [...head, Math.min(age, K.burn)] : null;
  for (let i = T.length - 1; i >= 0; i--) {
    const p = T[i]; if (p[3] > age) continue; const old = age - p[3]; if (old > life) break; if (p[3] > K.burn + .05) { next = null; continue; }
    if (next) { const k = 1 - old / life; fx.streak(p, next, .34 + 1.45 * Math.pow(old, .72) + .16 * Math.sin(p[3] * 31), 2, [.95, .955, .96], (.34 + K.smoke * .60) * Math.pow(k, 1.6) * dim); } next = p;
  }
}
function motor(pos, dir, t, K, now) {         // 推進薬が燃えている間の炎
  if (t > K.burn) return; const f = norm(dir), a = mad(pos, f, -K.len / 2), k = Math.min(1, t * 8 + .3), far = len(sub(pos, view.pos)), j = .9 + .2 * Math.sin(now * 97) * Math.sin(now * 61);
  fx.streak(a, mad(a, f, -(K.T * .17 + .8) * k * j), Math.max(.13, far * .0009), 1, [1, .62, .26], .95); fx.puff(a, Math.max(.45, far * .0040) * k * j, 0, 0, [1, .74, .42], .9, 1, 1);
}
function ember(pos, t, life, now, seed) {     // フレア。燃え尽きる前にすぼむ
  const far = len(sub(pos, view.pos)), k = Math.min(1, t * 14) * smooth((life - t) / .9), j = .86 + .14 * Math.sin(now * 53 + seed * 7);
  fx.puff(pos, Math.max(3.2, far * .011) * k * j, 0, 0, [1, .66, .30], .55, 1, 1); fx.puff(pos, Math.max(.55, far * .0032) * k, 0, 0, [1, .97, .88], 1, 1, 1);
}
/* フレアの位置は、投げた時の速さと空気抵抗から決まる。煙もその道筋に沿って残す */
const flareAt = (f, t) => { const V0 = len(f.v), d = mul(f.v, 1 / V0), p = mad(f.p, d, Math.log(1 + .0115 * V0 * t) / .0115); p[1] -= .4 * G0 * t * t; return p; };
function flareSmoke(f, t, life) {
  if (t < 0 || t > life + 2.2) return; const t1 = Math.min(t, life), n = 11; let a = flareAt(f, Math.max(0, t1 - 1.7)); for (let i = 1; i <= n; i++) { const s = Math.max(0, t1 - 1.7 * (1 - i / n)), b = flareAt(f, s), old = t - s; if (s > .02) fx.streak(a, b, .22 + old * .85, 2, [.95, .95, .95], .46 * Math.pow(clamp(1 - old / 2.4, 0, 1), 1.5)); a = b; }
}
function drawMissiles(dt) {                   // 戦闘中の描画
  const w = fight, now = w.now + lag; for (const m of w.missiles) { const p = mad(m.pos, m.v, lag); flyBird(m, p, m.v); motor(p, m.v, m.t, m.K, clock); }
  for (const m of w.tape.missiles) if (now - m.now < m.K.burn + 7.5) plume(m, now, m.live ? mad(mad(m.pos, m.v, lag), norm(m.v), -m.K.len / 2) : null);
  let i = 0; for (const f of w.flares) { const p = mad(f.pos, f.v, lag); if (f.foil) SCOPE.glint(p, f.t, clock, i++); else ember(p, f.t, f.life, clock, i++); }
  for (const f of w.tape.flares) if (!f.foil && now - f.t < 7) flareSmoke(f, now - f.t, 4.2);
  sweepBirds();
}

/* ---------- 画面の印 ---------- */
/* ---------- ミサイルに狙われている知らせ ----------
   락온 → 발사 → まき時 の順に進む。上の字(hud.js)、플레어 の釦(input.js)、自分の機体のまわりの輪(rush.js)、警報(sound.js)が、みなこの段を見る
   st: '' なし  'lock' 捉えられた。用意する  'come' 飛んでくる。曲がりながら待つ  'now' いままく
   radar 飛んでくる物がレーダーミサイルなら、そのミサイル。言葉と輪の意味が替わる(scope.js)
   turn 飛んでくる物が、切り返しで外す頃のミサイルなら、そのミサイル(missile.js の shrug)。まき時の代わりに、切り返す時を知らせる  left 着くまでの残り(秒)
   dir 相手やミサイルのいる向き  k まき時までの進み(0〜1、釦の縁の輪)  flare まいて効くか(持っていて、相手が騙されるミサイルか)  done まき時にまいたばかりか、もう間に合わない */
const ALERT = { of: null, st: '', radar: null, turn: null, left: 9, dir: null, k: 0, flare: false, done: false, hold: 0, id: null, at: 0, rang: -9 };
/* 今まくのはチャフか。まく物を積まない頃の機体には、残りの数を書かない */
const chaffNow = () => !SLIM && (ALERT.st ? !!ALERT.radar : SCOPE.on), decoysOf = o => o.flares || o.msl && fight.events.some(e => e.k === 'flare' && e.who === o) ? `${chaffNow() ? 'CHF' : 'FLR'} ${o.flares}` : '';
const VEER = [.6, 2.5];      // 切り返しを始めるのに良い、着くまでの残りの幅(秒)。効き始めるまでに1秒ほどかかる
/* まき時(着くまでの残りが open 秒になる時)まであと何秒か。撃たれてすぐは遅いので、推力で速くなる分も入れて、先へ少しずつ進めて数える */
function ripeIn(m, o, open = FLARE.open) {
  const P = sub(o.pos, m.pos), n = norm(P), away = dot(mul(o.f, o.V), n), q = { pos: m.pos, v: mul(n, len(m.v)), t: m.t, a: [0, 0, 0] }; let r = len(P), t = 0;
  for (; t < 9; t += .1) { const c = Math.max(40, len(q.v) - away); if (r / c <= open) break; boost(q, m.K, null, .1); r -= c * .1; } return t;
}
function cueAlert(dt) {
  const w = fight, me = w.me, A = ALERT; if (A.of !== w) Object.assign(A, { of: w, st: '', hold: 0, id: null, rang: -9 }); const was = A.st, on = me.alive && !w.over && !w.play, q = on ? inbound(w, me) : null; let st = ''; A.flare = me.flares > 0 && !(q && q.m.tried > 20); A.radar = q && q.m.K.radar ? q.m : null; A.turn = q && q.m.K.balk ? q.m : null; A.left = A.turn ? ripeIn(A.turn, me, 0) : 9;
  A.done = A.turn ? veered(me) > .6 : !!q && (w.t - (q.m.keyT ?? -9) < .7 || q.m.ripe && q.eta < FLARE.late * .5);
  if (q) { A.dir = q.dir; if (A.id !== q.m.id) { A.id = q.m.id; A.at = w.t; A.k = 0; } const g = w.t - A.at + .15; if (dt > 0) A.k = A.turn ? A.left < VEER[1] ? 1 : 0 : q.m.ripe ? 1 : A.radar ? Math.min(.96, SCOPE.side(me, q.m)) : Math.max(A.k, Math.min(.96, g / (g + ripeIn(q.m, me)))); st = A.turn ? A.left < VEER[1] && !A.done ? 'now' : 'come' : A.flare && q.m.ripe && !A.done ? 'now' : 'come'; A.hold = 0; }
  else { A.id = null; A.k = 0; const e = on ? locked(w, me) : null; if (e) { A.dir = e.dir; A.hold = .7; } else A.hold = on ? Math.max(0, A.hold - dt) : 0; if (A.hold > 0) st = 'lock'; }      // 機首の端で付いたり離れたりする間も、字がちらつかないように少し残す
  A.st = st; if (st === was) return; if (st === 'now') { snd('tink2', { v: .8, rate: 1.45 }) || shot(2600, .07, .5); vibe_(55); } else if (st === 'lock' && !was && w.now - A.rang > 3) { A.rang = w.now; vibe_([22, 60, 22]); }      // 撃たれた時の震えは tellArms
}
const vibe_ = q => { try { navigator.vibrate?.(q); } catch {} };
const WHY_MISS = { flare: $t('arms_1'), gimbal: $t('arms_2'), rate: $t('arms_3'), cold: $t('arms_4'), ground: $t('arms_5'), slow: $t('arms_6'), turn: $t('arms_7'), past: $t('arms_8') };
let cue = { ok: 0, why: '', t: 0 };
function aimCue(dt) {                         // 今撃てば当たるかを、毎秒5回だけ見込む。すれ違って撃ってよくなるまでは、釦を黄色くしない
  const { me, foe } = fight, A = me.msl; cue.t -= dt; if (!A || !A.on || !fight.hot) { cue = { ok: 0, why: '', t: 0 }; return; } if (cue.t > 0) return; if (A.K.radar) { cue = SCOPE.cue(A); return; }
  if (A.K.balk) { const N = fight.net, near = N?.lock ? N.rule.pure : 400, good = A.r > near && DUEL.apt(me, foe, A.K), hold = good ? .45 : A.r < near ? 0 : Math.max(0, (cue.hold || 0) - .15); cue = { ok: hold > 0 ? 2 : 0, why: A.r < near ? 'near' : 'rate', t: .15, hold }; return; }      // 後ろからでも、相手が強く回っていれば外れる。その間は撃つ知らせを出さない。機銃の輪が出たら、知らせは輪に譲る
  const a = flyout(me, foe, A.K, 1), b = a.hit ? a : flyout(me, foe, A.K, 0); cue = { ok: A.r < 330 ? 0 : a.hit ? 2 : b.hit ? 1 : 0, why: A.r < 330 ? 'near' : b.why, t: .2 };
}
/* ---------- 미사일 を押した時 ----------
   捉えていなくても、押せば少しの間(input.js の ASK)、押し続ければ離すまで待って、捉えた瞬間に撃つ。따라가기 の間は、相手そのものへ機首を向けて捉えに行く(sim.js の k.seek)
   待っても撃てない時は、待たずに訳を出す */
const holdT = w => w.quiet > w.t && !w.over ? Math.ceil(w.quiet - w.t) : 0;      // 人どうしの戦いの始めの、ミサイルを使えない時間の残り(秒)
const barred = me => !me.msl ? $t('game_30') : !me.msl.n ? $t('arms_11') : holdT(fight) ? $t('arms_46', holdT(fight)) : !fight.hot ? $t('hud_12') : '';
function askArms(dt) {
  if (!(once.msl > 0)) return; const w = fight, { me, foe } = w, surf = onSurf(foe), no = surf || shadowOn() ? '' : barred(me); if (once.keep && !holdsMissile()) once.keep = 0; const wait = once.keep && !surf && !w.over;      // wait 押し続けている
  if (w.over || no && !(wait && me.msl?.n)) { once.msl = once.keep = 0; if (no && !w.over) say(no, GOLD, 1.8); return; }
  if (wait) once.msl = Math.max(once.msl, .35); if ((once.msl -= dt) > 0) return;
  const s = surf ? me.ord ? ordOf(me, foe) ? null : [$t('game_28')] : [$t('game_29')] : armState(me, true); if (s && s[0]) say(s[0], GOLD, 1.6);
}
/* 撃てない・まだ早い時に、次に何をすればよいか */
function armState(me, asked = once.msl > 0) {      // asked: 釦を押した時。ふだんは黙っている訳も出す
  const A = me.msl, mine = fight.missiles.find(m => m.by === me); if (!A) return null; if (A.K.radar) return SCOPE.state(me, asked);
  if (mine && !asked) return [mine.tgt ? $t('arms_9', mine.t.toFixed(1)) : $t('arms_10'), mine.tgt ? INK : GOLD]; if (!A.n) return [$t('arms_11'), '#d5defa'];
  const key = touch ? $t('arms_12') : 'F'; if (A.on) return cue.ok === 2 ? [$t(A.K.balk ? 'arms_49' : 'arms_13', key), GOLD] : cue.ok ? [touch ? $t('arms_14') : $t('arms_15'), GOLD] : [$t(cue.why === 'near' ? 'arms_16' : A.K.balk ? 'arms_50' : 'arms_17'), INK];
  if (A.lock > 0) return [$t('arms_18'), INK]; if (holdT(fight)) return [$t('arms_46', holdT(fight)), INK]; if (fight.t - (A.dazed ?? -9) < 1.2) return [$t('arms_44'), GOLD]; if (!foeNear(A)) return !asked || !fight.foe.alive ? null : [A.off < 1.2 ? $t('arms_20') : $t('arms_48'), INK]; return [once.msl > 0 && A.why === 'off' && GRIP.following() ? $t('arms_47') : A.why === 'aspect' ? $t('arms_19') : A.why === 'far' ? $t('arms_20') : A.why === 'off' ? A.K.cone < 10 ? $t('arms_21') : $t('arms_22') : groundBetween(me.pos, fight.foe.pos) ? $t('arms_45') : $t('arms_18'), '#e8eeff'];
}
const foeNear = A => fight.foe.alive && A.r < 6000 && A.off < 1.2;
function diamond(x, y, r, w, col) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.stroke(); }
function drawSeeker(me, foe) {                // 탐색기의 시야. 좁은 물건은 점선 원, 잡으면 적기에 마름모
  const A = me.msl; if (!A || !A.n || !fight.hot || !foe.alive || holdT(fight)) return; const ask = once.msl > 0, shade = 'rgba(4,16,52,.5)';
  if (!A.on && A.K.cone < 10 && foeNear(A) && A.off < .7) { const c = spot(mad(vis(me).pos, vis(me).n, 1000)), R = focal() * Math.tan(A.K.cone * DEG); if (c.on) { g.setLineDash([9, 9]); arcAt(c.x, c.y, R, 0, 2 * PI, ask ? 5.5 : 4.5, shade); arcAt(c.x, c.y, R, 0, 2 * PI, ask ? 3 : 2, ask ? GOLD : '#fff'); g.setLineDash([]); } }
  const p = spot(vis(foe).pos); if (!p.on || (!A.on && A.lock <= 0)) return; const R = clamp(wingOf(foe) * .8 * focal() / p.z, 24, 120), col = A.on && cue.ok ? GOLD : INK;
  if (!A.on) { arcAt(p.x, p.y, R, -PI / 2, -PI / 2 + 2 * PI * A.lock, 5, shade); arcAt(p.x, p.y, R, -PI / 2, -PI / 2 + 2 * PI * A.lock, 2.2, INK); return; }
  const q = cue.ok === 2 && !calm.matches ? 1 + .10 * Math.sin(clock * 16) : 1; diamond(p.x, p.y, R * 1.12 * q, 4.6, shade); diamond(p.x, p.y, R * 1.12 * q, cue.ok === 2 ? 3 : 2, col); if (cue.ok === 2) { g.fillStyle = 'rgba(255,200,58,.16)'; g.fill(); }
  if (cue.ok && (!touch || cue.ok === 2)) {      // 右、左、下、上の順に、ほかの字に掛からない所へ出す
    const s = touch ? $t('arms_23') : cue.ok === 2 ? $t('arms_24') : 'F', z = cue.ok === 2 ? 18 : 16; g.font = `600 ${z}px ${KR}`; const w = g.measureText(s).width / 2 + 2, r = R * 1.12 + 12, X = tapeX(), t = tapeH(), l = CX - X, k = CX + X;
    const glass = inside() && LOOK[me.type].pit.sight === 'hud' && spot(mad(vis(me).pos, vis(me).n, 1000)), v = focal() * .155;      // 前方表示装置のある操縦席では、緑の数字の列を避ける
    const B = [foeTagBox, sayBox, shootY !== null && [p.x - 34, shootY - 10, p.x + 34, shootY + 10], ...pads_(), ...(glass ? [[glass.x - v * .7 - 62, glass.y - v * .66, glass.x - v * .7 + 5, glass.y + v * .78 + 28], [glass.x + v * .7 - 5, glass.y - v * .66, glass.x + v * .7 + 62, glass.y + v * .78 + 28]] : [[k - 82, CY - 14, k + 6, CY + 14], [k - 10, CY - t - 20, k + 46, CY + t + 8], [k - 62, CY + t + 5, k + 6, CY + t + 26], [l - 6, CY - 14, l + 62, CY + 14], [l - 46, CY - t - 20, l + 10, CY + t + 8], [l + 4, CY + t + 6, l + 72, CY + t + 74]]), [W - 4, 0, W + 99, H]].filter(Boolean);
    const at = [[p.x + r + w, p.y], [p.x - r - w, p.y], [p.x, p.y + r + 4], [p.x, p.y - r - 4]], q = at.find(([x, y]) => !B.some(b => x + w > b[0] && x - w < b[2] && y + 9 > b[1] && y - 9 < b[3])) || at[0]; text(s, ...q, z, { f: KR, c: col });
  }
}
/* 飛んでくるミサイル。方向の三角と、見えていれば赤い丸 */
function drawInbound(me) {
  const q = inbound(fight, me); if (!q || !prefs.hud) return; const s = spot(q.m.pos), a = s.on ? Math.atan2(s.y - CY, s.x - CX) : Math.atan2(-s.vy, s.vx), R = Math.min(gaugeR() * .62, 128), on = calm.matches || Math.sin(clock * (q.eta < 2 ? 38 : 22)) > -.35;
  if (s.on && s.x > 20 && s.x < W - 20 && s.y > 60 && s.y < H - 40) { arcAt(s.x, s.y, 13, 0, 2 * PI, 5, 'rgba(4,16,52,.6)'); arcAt(s.x, s.y, 13, 0, 2 * PI, 2.6, RED); if (Math.hypot(s.x - CX, s.y - CY) < R) return; }
  if (!on) return; g.save(); g.translate(CX + Math.cos(a) * R, CY + Math.sin(a) * R); g.rotate(a); g.fillStyle = '#ff3a1c'; g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); for (const x of [0, 13]) { g.moveTo(x + 10, 0); g.lineTo(x - 8, -17); g.lineTo(x - 2, 0); g.lineTo(x - 8, 17); g.closePath(); } g.stroke(); g.fill(); g.restore();
}
/* 発射・命中・外れを知らせる */
function tellArms(e) {
  const me = fight.me;
  if (e.k === 'fox') {
    const mine = e.of === me, p = e.m.pos; if (!(mine && cam.pit)) bit({ p, v: mul(e.of.f, e.of.V * .9), r: .8, grow: 3, life: .25, col: [1, .8, .5], a: .9, glow: 1 }); whoosh(mine ? 1 : clamp(300 / len(sub(p, view.pos)), .05, .8));
    if (mine) { once.msl = once.keep = 0; view.shake = Math.max(view.shake, .22); cue = { ok: 0, why: '', t: 0 }; } else if (prefs.hud && e.m.prey === me && !e.m.K.radar) { try { navigator.vibrate?.([40, 40, 60]); } catch {} } shelve(e.of); return;
  }
  if (e.k === 'flare') { if (e.of === me && !snd('flare', { v: .8, rate: rand(.94, 1.08) })) { shot(2400, .10, .8); shot(500, .16, .5); } return; }
  const near = clamp(260 / len(sub(e.pos, view.pos)), .08, 1); blast(e.pos, mul(e.on.f, e.on.V * .3), .30); shot(300, .9, 3 * near, 'lowpass'); shot(110, 1.3, 3.6 * near, 'lowpass');
}
/* もう当たらない道に入ったか。このまま進んだ時に、いちばん近づく所で見る */
const offPath = (m, o) => { const P = sub(m.pos, o.pos), V = sub(m.v, mul(o.f, o.V)), t = -dot(P, V) / Math.max(1, dot(V, V)); return t < 0 || len(mad(P, V, t)) > 25; };
/* 外れたミサイルの結果。1発につき1回。自分を狙っていた物は、追うのをやめて当たらない道に入ったら、落ちるのを待たずに知らせる */
function tellMiss() {
  for (const m of fight.tape.missiles) if (!m.told && (!m.live || m.by.team && m.prey === fight.me && m.tgt !== m.prey && m.t > .5 && offPath(m, m.prey))) { m.told = 1; if (!fight.over && m.by_ === 'me' && !m.dmg) say($t('arms_25', m.K.name, WHY_MISS[m.why] || WHY_MISS.past), INK, 3.2); else if (!fight.over && m.by_ === 'me') say($t('arms_26', m.K.name), GOLD, 2.4); else if (!fight.over && m.by.team && m.prey === fight.me && !m.dmg && (!m.K.radar || m.awake)) { say(m.why === 'flare' ? $t('arms_27') : m.why === 'chaff' ? $t('scope_19') : $t('arms_28'), GOLD, 2.2); note.safe = 1; } }
}

/* ---------- 戦闘機動の案内 ---------- */
let hint = { id: '', kase: '', t: 0, since: 0, jobs: null };
const setHint = (id, kase = '') => { if (id !== hint.id) { hint.id = id; hint.kase = kase; hint.since = 0; showHint(); } };
/* 状況に合う機動を探す。先読みは重いので、候補を1つずつ別のフレームで計算する */
function coach(dt) {
  hint.t -= dt; hint.since += dt; if (hint.t > 0) return; const { me } = fight, foe = rival(); hint.t = few ? .16 : .08;
  if (fight.over || me.move || !prefs.tips || byHand(fight) || fight.run && touch || !me.alive || !foe.alive || me.stall || !fight.hot) { hint.jobs = null; return setHint(''); }
  const k = caseNow(fight, me, foe); if (k === 'msl') { hint.jobs = null; return setHint(choices(fight, me, foe, k)[0], k); }
  if (!hint.jobs) { const list = choices(fight, me, foe, k); if (!list.length) return setHint(''); hint.jobs = { list, k, base: foresee(me, foe, '') + EDGE, top: 0, best: '' }; return; }
  const J = hint.jobs, id = J.list.shift(); if (id) { const v = merit(foresee(me, foe, id) - J.base, prior(fight, me, foe, J.k, id), J.k); if (v > J.top) { J.top = v; J.best = id; } } if (!J.list.length) { hint.jobs = null; hint.t = .2; setHint(J.best, J.k); }
}
/* タッチの時は、番号の帯の代わりにボタンで勧める。機動の最中は出さない。やめる時はスティックを倒すか、기동 を軽く押す(grip.js, input.js)。弾く向きの矢印を頭に付ける */
function showHint() {
  const b = $('tip'), me = fight?.me, on = mode === 'fight' && (prefs.tips || fight.drill) && me && !fight.over, id = on && !me.move ? hint.id : ''; b.hidden = !id; if (!id) return;
  const s = `${hint.kase ? `<small>${DRILL[hint.kase].name}</small>` : ''}${MOVE[id].name}`; b.innerHTML = `${wayArt(id)}<span>${s}</span>`; b.dataset.id = id;
}
/* 番号の帯。ふだんは一人の機動で、編隊の訓練の間と Tab を押した後は編隊の機動になる */
let band = 'solo', duo = '', duoT = 0, duoWas = '';
const bandHome = () => fight?.drill?.D.pair ? 'pair' : 'solo', bandList = () => band === 'pair' ? PAIRS : MOVES, canPair = () => mode === 'fight' && fight?.team && !byHand(fight) && fight.me.alive && mates().length > 0;
function setBand(k) { band = k === 'pair' && !canPair() ? 'solo' : k; }
const flipBand = () => { if (!canPair()) return; setBand(band === 'pair' ? 'solo' : 'pair'); shot(1700, .04, .3); };
/* 급강하。ready 相手より十分に上にいて、押せる  lack 足りない時に、あと何 m 上がればよいか  k 足りている割合(0〜1。釦の輪)  on 押し時。釦(grip.js)と番号の帯が金色に光る。ちらつかないよう、on は続けて2回同じ答えが出た時だけ替える */
const dive = { on: false, was: false, t: 0, ready: false, lack: 0, k: 0 }, mayDive = () => mode === 'fight' && !!fight && !fight.over && !byHand(fight) && (!fight.play || !!fight.play.dive?.()) && !fight.drill && fight.me.alive && !shadowOn() && !onSurf(fight.foe) && !(!SLIM && SCOPE.on);
function cueDive(dt) { if ((dive.t -= dt) > 0) return; dive.t = few ? .25 : .15; const { me, foe } = fight, may = mayDive() && foe.alive, lack = may ? boomLack(me, foe) : 0; dive.ready = may && lack < (dive.ready ? BOOM.ease : 0); dive.lack = may && !dive.ready ? Math.max(10, lack) : 0; dive.k = may ? clamp(1 - lack / boomNeed(me, foe), 0, 1) : 0; const v = dive.ready && prefs.tips && boomNow(fight, me, foe); if (v === dive.was) dive.on = v; dive.was = v; }
/* いま合う編隊の機動を1つだけ勧める。2回続けて同じ答えが出た時に見せ、Y かボタンで始める */
function coachPair(dt) {
  duoT -= dt; if (duoT > 0) return; duoT = .3; const id = canPair() && !fight.over && !fight.drill && !fight.me.move && !fight.pair && prefs.tips && fight.hot ? advisePair(fight) : '', now = id && id === duoWas ? id : id && duo === id ? id : ''; duoWas = id; if (now !== duo) { duo = now; showDuo(); if (duo) shot(1250, .05, .35); }
}
function showDuo() { const b = $('duo'); b.hidden = !(duo && mode === 'fight'); if (!b.hidden) { b.innerHTML = `<small>${$t('arms_29')}</small>${MOVE[duo].name}`; b.dataset.id = duo; } }
const STUCK = { mate: $t('arms_30'), speed: $t('arms_31'), height: $t('arms_32'), target: $t('arms_33'), stall: $t('arms_34'), climb: $t('arms_51') };
function doMove(id) {
  if (!fight || fight.over || mode !== 'fight' || !fight.me.alive || shadowOn() || byHand(fight)) return; const { me } = fight, foe = id === 'hiyo' || id === 'loyo' || id === 'boom' ? fight.foe : fight.rush?.hunter?.o || rival(), M = MOVE[id]; if (paused) pause(false); if (me.move && me.move.id === id) { endMove(fight, me, foe, 'hand'); return say($t('arms_36', M.name), INK, 1.2); } if (fight.play?.move && !fight.play.move(id)) return;      // 場面ごとに、使える機動が違う(ace.js)
  if (id === 'boom' && !me.ammo) return say($t(faceoff(fight) && fight.dry && !fight.dry.left ? 'grip_38' : 'arms_35'), GOLD, 2.2); const k = keys(), r = startMove(fight, me, foe, id, k); if (r.ok) { if (touch && RUNLOG.moves < 3) { RUNLOG.moves++; saveRun(); r.m.tell = 1; } note = null; hint.id = ''; hint.jobs = null; shot(1500, .05, .5); if (M.pair) { Object.assign(r.m.ev, { on: fight.pair.e, mate: fight.pair.b }); duo = duoWas = ''; duoT = 1.5; showDuo(); tellFeed($t('arms_37', M.name), INK, 2.6); voice('me', id, { pri: 2, ttl: 1.2 }); } setBand(bandHome()); return showHint(); }
  say(`${M.name}: ${STUCK[r.no]}${r.no === 'speed' && r.need ? ` ${$t('arms_38', U.spd(r.need, me.pos[1]))}` : r.no === 'height' ? ` ${$t('arms_39', U.alt(Math.ceil(r.need / 100) * 100))}` : r.no === 'climb' ? `. ${$t('arms_52', U.more(r.need))}` : ''}`, GOLD, 2.6);
}
/* 画面下の一覧。合う機動を光らせ、実行中は段階を出す */
function drawMoves(me) {
  if (touch || !(prefs.tips || fight.drill) || fight.over || shadowOn() || byHand(fight)) return; const M = me.move, y = H - 24, wide = W >= 1000, L = bandList(), N = L.length, two = band === 'pair', cell = wide ? Math.min(two ? 116 : 104, (W - 60) / N) : Math.min(46, (W - 40) / N), x0 = W / 2 - cell * (N - 1) / 2;
  if (H < 430) return; const cue = dive.on && mayDive(); board_(x0 - cell / 2 - 8, x0 + cell * (N - .5) + 8, y, 34, two ? 'rgba(9,36,96,.86)' : SHADE);
  if (canPair() && !fight.drill?.wait && x0 - cell / 2 > 130) text(two ? $t('arms_40') : $t('arms_41'), x0 - cell / 2 - 16, y, 13, { a: 'right', f: KR, w: 600, c: two ? '#fff' : SKY });
  if (duo && !two && !M) plate(`Y ${MOVE[duo].name}`, W / 2, y - (hint.id && hint.since > .2 ? 70 : 38), wide ? 17 : 15, { bg: '#fff', c: BLU });
  L.forEach((m, i) => { const x = x0 + i * cell, on = M && M.id === m.id, tip = hint.id === m.id && hint.since > .2 || m.id === 'boom' && cue; if (on || tip) board_(x - cell / 2 + 3, x + cell / 2 - 3, y, 28, on ? '#fff' : GOLD);
    const low = m.id === 'boom' && !on && dive.lack > 0 && mayDive(); if (low) { text(`↑${U.more(dive.lack)}`, x, y - 29, 13, { c: '#fff' }); const w = Math.min(64, cell - 16); g.fillStyle = 'rgba(244,251,255,.35)'; g.fillRect(x - w / 2, y - 19.5, w, 2); g.fillStyle = '#fff'; g.fillRect(x - w / 2, y - 19.5, w * dive.k, 2); }      // 급강하 に足りない高さ
    const c = on || tip ? '#000000' : low ? 'rgba(255,255,255,.6)' : '#fff'; if (wide) { const s = `${(i + 1) % 10} `, a = 14.5; g.font = `700 ${a}px ${NUM}`; const w1 = g.measureText(s).width; g.font = `600 ${a}px ${KR}`; const w2 = g.measureText(m.short).width, l = x - (w1 + w2) / 2; text(s, l, y, a, { a: 'left', c, h: 0 }); text(m.short, l + w1, y, a, { a: 'left', c, f: KR, w: 600, h: 0 }); } else text((i + 1) % 10, x, y, 14, { c, h: 0 }); });
  const tip = hint.id && hint.since > .2 ? MOVE[hint.id] : null; if (tip && !M && !fight.drill?.wait) plate(`${hint.kase ? DRILL[hint.kase].name + ': ' : ''}${two ? '' : tip.key % 10 + ' '}${tip.name}`, W / 2, y - 38, wide ? 17 : 15, { c: GOLD }); else if (cue && !M && !duo) plate(`B ${MOVE.boom.name}`, W / 2, y - 38, wide ? 17 : 15, { c: GOLD });
}
const moveNow = me => me.move?.tell && me.move.t < 2.4 ? me.move.id === 'boom' ? $t('arms_43') : $t('arms_42', MOVE[me.move.id].name) : me.move?.pair ? `${MOVE[me.move.id].name}: ${stepOf(me.move.id, me.move.st, me.move.role)}` : me.move ? `${MOVE[me.move.id].name}: ${MOVE[me.move.id].steps[Math.min(me.move.st, MOVE[me.move.id].steps.length - 1)]}` : '';
