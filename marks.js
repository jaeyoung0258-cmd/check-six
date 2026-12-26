'use strict';
/* ==================================================================
   撃墜の印。操縦席の下の外板に、落とした数だけ赤い星を並べる
   置き場所は、機体の形から横向きに当てて決める。機種ごとに一度だけ計算する
   ================================================================== */
const MARK = { r: .105, gap: .235, cols: 8, rows: 3, sill: { p51: .62, yak9p: .56, f86: .66, mig15: .59, f5e: .62, mig21: .60, f16c: .60, mig29: .62 }, back: { p51: .75, f86: .45, mig15: .45, f5e: .9, f16c: .8 } }, markAt = {}; let markMat = null; fromTypes(MARK.sill, t => t.sill); fromTypes(MARK.back, t => t.back);
function markSpots(kit) {
  if (markAt[kit.id]) return markAt[kit.id]; const g = kit.geo.main, P = g.attributes.position.array, I = g.index.array, [ex, ey] = LOOK[kit.id].eye, x0 = ex + (MARK.back[kit.id] ?? .45), y0 = ey - (MARK.sill[kit.id] ?? .5), W_ = MARK.cols * MARK.gap, out = [];
  for (const s of [-1, 1]) {
    const T = []; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; if (Math.max(P[a + 2] * s, P[b + 2] * s, P[c + 2] * s) < .05) continue; const lx = Math.min(P[a], P[b], P[c]), hx = Math.max(P[a], P[b], P[c]), ly = Math.min(P[a + 1], P[b + 1], P[c + 1]), hy = Math.max(P[a + 1], P[b + 1], P[c + 1]); if (hx < x0 - W_ - .2 || lx > x0 + .2 || hy < y0 - .7 || ly > y0 + .2) continue; T.push([a, b, c]); }
    for (let k = 0; k < MARK.cols * MARK.rows; k++) {                                       // 上の段から、前から後ろへ
      const x = x0 - (k % MARK.cols) * MARK.gap, y = y0 - Math.floor(k / MARK.cols) * MARK.gap; let best = null, top = 0;
      for (const [a, b, c] of T) { const d = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]); if (Math.abs(d) < 1e-9) continue; const u = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / d, v = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / d; if (u < 0 || v < 0 || u + v > 1) continue; const z = (u * P[a + 2] + v * P[b + 2] + (1 - u - v) * P[c + 2]) * s; if (z > top && z < 1) { top = z; best = [a, b, c]; } }
      if (!best) { (out[k] = out[k] || []).push(null); continue; } const [a, b, c] = best, e = i => [P[i], P[i + 1], P[i + 2]]; let n = norm(cross(sub(e(b), e(a)), sub(e(c), e(a)))); if (n[2] * s < 0) n = mul(n, -1); (out[k] = out[k] || []).push(n[2] * s > .45 ? { p: [x, y, top * s], n, s } : null);
    }
  }
  return markAt[kit.id] = out;
}
function starSkin() {
  if (markMat) return markMat; const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 64; const star = (R, col) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, r = i % 2 ? R * .40 : R; x.lineTo(32 + r * Math.cos(a), 34 + r * Math.sin(a)); } x.closePath(); x.fill(); }; star(31, '#efe9da'); star(25, '#c2241a');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return markMat = airy(new THREE.MeshStandardMaterial({ map: t, alphaTest: .5, roughness: .62, metalness: 0, side: THREE.DoubleSide }), { key: 'mark' });
}
/* 機体 c に n 個の印を付ける */
function setMarks(c, n) {
  if (!c) return; if (!c.marks && n > 0) {
    const L = markSpots(c.kit), P = [], N = [], U_ = [], I = []; for (const pair of L) for (const q of pair) { const b = P.length / 3, o = q || { p: [0, 0, 0], n: UP, s: 1 }, r = q ? MARK.r : 0, up = flat(UP, o.n), sx = mul(norm(cross(up, o.n)), r), sy = mul(up, r), at = mad(o.p, o.n, .007); for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(...add(at, add(mul(sx, i), mul(sy, j)))); N.push(...o.n); U_.push((i + 1) / 2, (j + 1) / 2); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U_, 2)); g.setIndex(I); c.marks = new THREE.Mesh(g, starSkin()); c.marks.receiveShadow = true; c.root.add(c.marks);
  }
  if (c.marks) { c.marks.geometry.setDrawRange(0, Math.min(n, MARK.cols * MARK.rows) * 12); c.marks.userData.n = n; }
}
/* 遠くからは見えないので、近い時だけ描く。連続出撃ではその出撃の分、ほかの画面では通算 */
function showMarks() { const c = craft.me; if (!c || mode === 'review' || mode === 'drill' || mode === 'demo') { if (c?.marks) c.marks.visible = false; return; } const n = fight ? fight.run ? fight.run.kills : 0 : RUNLOG.kills; if ((c.marks?.userData.n || 0) !== n) setMarks(c, n); if (c.marks) c.marks.visible = n > 0 && c.root.visible && !cam.pit && len(sub(seen.me.pos, view.pos)) < 60; }
