'use strict';
/* ==================================================================
   遠い機体の姿勢と、進む向き
   小さくて形が読めない時や、雲に隠れている時に、その機体の輪郭を実際の姿勢のまま重ねて描き、機首の先に進む向きの矢印を付ける
   輪郭は機体の形(kit.geo)から取る。上・横・前から見た影を小さな格子に塗り、縁をたどって多角形にする。その3枚の板を機体の中に立てれば、遠くではどの向きから見ても本物の影とよく合う
   ================================================================== */
const STANCE = (() => {
const N = 96, cast = {}, veil = new WeakMap();
/* 影の縁を多角形にする。u, v: 使う座標の番号(0 前後 1 上下 2 左右) */
function edge(G, u, v) {
  let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const g of G) { const P = g.attributes.position.array; for (let i = 0; i < P.length; i += 3) { a = Math.min(a, P[i + u]); b = Math.max(b, P[i + u]); c = Math.min(c, P[i + v]); d = Math.max(d, P[i + v]); } }
  /* 三角はどれも升より小さいので、canvas に描かせるより自分で塗る方がずっと速い。薄い翼が途切れないよう、升の半分だけ太らせる */
  const k = (N - 6) / Math.max(b - a, d - c), ox = 3 - a * k, oy = 3 - c * k, m = new Uint8Array(N * N), F = .5;
  for (const g of G) { const P = g.attributes.position.array, I = g.index.array; for (let i = 0; i < I.length; i += 3) {
    const r = I[i] * 3, s = I[i + 1] * 3, t = I[i + 2] * 3, x0 = P[r + u] * k + ox, y0 = P[r + v] * k + oy, x1 = P[s + u] * k + ox, y1 = P[s + v] * k + oy, x2 = P[t + u] * k + ox, y2 = P[t + v] * k + oy, ax = x1 - x0, ay = y1 - y0, bx = x2 - x1, by = y2 - y1, cx = x0 - x2, cy = y0 - y2, w = ax * by - ay * bx < 0 ? -1 : 1, la = -F * Math.sqrt(ax * ax + ay * ay), lb = -F * Math.sqrt(bx * bx + by * by), lc = -F * Math.sqrt(cx * cx + cy * cy);
    const i0 = Math.ceil(Math.min(x0, x1, x2) - .5 - F), i1 = Math.floor(Math.max(x0, x1, x2) - .5 + F), j0 = Math.ceil(Math.min(y0, y1, y2) - .5 - F), j1 = Math.floor(Math.max(y0, y1, y2) - .5 + F);
    for (let y = j0; y <= j1; y++) for (let x = i0; x <= i1; x++) { if (m[y * N + x]) continue; const px = x + .5, py = y + .5; if ((ax * (py - y0) - ay * (px - x0)) * w >= la && (bx * (py - y1) - by * (px - x1)) * w >= lb && (cx * (py - y2) - cy * (px - x2)) * w >= lc) m[y * N + x] = 1; }
  } }
  const on = (i, j) => i >= 0 && j >= 0 && i < N && j < N && m[j * N + i] > 0, E = new Map(), put = (i, j, k_, l) => { const s = j * 199 + i; (E.get(s) || E.set(s, []).get(s)).push([k_, l]); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (on(i, j)) { if (!on(i, j - 1)) put(i, j, i + 1, j); if (!on(i + 1, j)) put(i + 1, j, i + 1, j + 1); if (!on(i, j + 1)) put(i + 1, j + 1, i, j + 1); if (!on(i - 1, j)) put(i, j + 1, i, j); }
  const out = []; for (const [s, L] of E) while (L.length) { const R = [[s % 199, s / 199 | 0]]; let e = L.pop(); while (e) { R.push(e); const n = E.get(e[1] * 199 + e[0]); e = n && n.length ? n.pop() : null; } if (R.length > 20) out.push(thin(R, 0, R.length - 1, 1.2).map(([x, y]) => [(x - 3) / k + a, (y - 3) / k + c])); } return out;
}
/* 折れ線を、e より外れない範囲で間引く */
function thin(P, a, b, e) { let k = -1, m = e; const [x0, y0] = P[a], dx = P[b][0] - x0, dy = P[b][1] - y0, l = Math.hypot(dx, dy); for (let i = a + 1; i < b; i++) { const d = l < .01 ? Math.hypot(P[i][0] - x0, P[i][1] - y0) : Math.abs((P[i][0] - x0) * dy - (P[i][1] - y0) * dx) / l; if (d > m) { m = d; k = i; } } return k < 0 ? [P[a], P[b]] : [...thin(P, a, k, e).slice(0, -1), ...thin(P, k, b, e)]; }
const VIEW = { top: [0, 2, ([x, z]) => [x, 0, z]], side: [0, 1, ([x, y]) => [x, y, 0]], nose: [2, 1, ([z, y]) => [0, y, z]] };
function one_(kit, k) { const [u, v, f] = VIEW[k], C = cast[kit.id] ||= {}; C[k] = edge(Object.entries(kit.geo).filter(([n]) => n !== 'glass' && n !== 'blades').map(q => q[1]), u, v).map(P => P.map(f)); }
function outline(kit) { for (const k in VIEW) if (!cast[kit.id]?.[k]) one_(kit, k); return cast[kit.id]; }
/* 読み終えた型の輪郭を、1回に1枚だけ作る。次の組の機体が現れる瞬間にまとめて作ると、画面が引っ掛かる */
function soon() { for (const id in kitNow) { const kit = kitNow[id]; if (kit?.geo) for (const k in VIEW) if (!cast[id]?.[k]) { one_(kit, k); return true; } } return false; }
/* カメラから機体までの間に、どれだけ雲があるか(0〜1)。1コマごとに少しずつずらして見て、なめらかにつなぐ */
function hidden(o, p, d) {
  const n = 16, j = Math.random(); let s = 0; const Q = WX.S.now, lid = Q.cover > .5 && !Q.low, low = Math.min(CV.B + Q.lift, lid ? Q.base : 1e9) - 60; if (view.pos[1] > low || p[1] > low) for (let i = 0; i < n; i++) { const k = (i + j) / n, y = lerp(view.pos[1], p[1], k); if (lid && y > Q.base && y < Q.top || clouds.inside([lerp(view.pos[0], p[0], k), y, lerp(view.pos[2], p[2], k)]) > .3) s++; }
  const h = veil.get(o) || 0, q = h + ((1 - Math.exp(-s * d / n * .025)) - h) * .10; veil.set(o, q); return q;
}
/* 1機ぶん。main: 狙っている相手 */
function one(o, main) {
  const c = craft[o.slot], v = vis(o); if (!c?.kit || !v.pos) return; const p = spot(v.pos), d = len(sub(v.pos, view.pos)); if (!p.on || p.x < -40 || p.x > W + 40 || p.y < -40 || p.y > H + 40) return;
  const night = prefs.hour === 'night', h = d < 9000 ? hidden(o, v.pos, d) : 1, far = night ? smooth((d - 420) / 380) : smooth((d - 850) / 750), a = Math.max(far * (main ? .95 : .7), h * smooth((d - 160) / 160)) * smooth((14000 - d) / 3000); if (a < .03) return;
  const k = v.k || 1, s = focal() / p.z * k, X = view.r, Y = view.up, Z = view.fwd, of = A => [dot(v.n, A), dot(v.u, A), dot(v.r, A)], ax = of(X), ay = of(Y), az = of(Z).map(q => q * k / p.z), pt = ([x, y, z]) => { const w = 1 / Math.max(.3, 1 + x * az[0] + y * az[1] + z * az[2]); return [CX + (p.x - CX) * w + s * w * (x * ax[0] + y * ax[1] + z * ax[2]), CY + (p.y - CY) * w - s * w * (x * ay[0] + y * ay[1] + z * ay[2])]; };
  const O = outline(c.kit), los = mul(sub(v.pos, view.pos), 1 / d), A = [...O.top, ...O.side, ...(Math.abs(dot(v.n, los)) > .72 ? O.nose : [])].map(P => P.map(pt)), path = () => { g.beginPath(); for (const Q of A) { let t = 0; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) t += Q[j][0] * Q[i][1] - Q[i][0] * Q[j][1]; const R = t < 0 ? [...Q].reverse() : Q; R.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); } };      // 回る向きをそろえて、重なった所が抜けないようにする
  g.save(); g.lineJoin = 'round'; g.globalAlpha = a; path(); g.lineWidth = 3.8; g.strokeStyle = 'rgba(4,12,30,.50)'; g.stroke(); g.lineWidth = main ? 2.3 : 1.8; g.strokeStyle = RED; g.stroke(); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; path(); g.fill(); g.globalCompositeOperation = 'source-over'; if (h > .08) { g.globalAlpha = h * .62 * a; g.fillStyle = 'rgba(120,16,28,1)'; path(); g.fill(); } g.restore();
  /* 進む向き。こちらへ来る時と遠ざかる時は、横への動きが小さいので描かない(札の言葉で伝える) */
  const side = Math.sqrt(Math.max(0, 1 - dot(o.f, los) ** 2)), fx_ = dot(o.f, X), fy = -dot(o.f, Y), m = Math.hypot(fx_, fy); if (side < .30 || m < .1 || !o.alive) return;
  const ux = fx_ / m, uy = fy / m, r0 = Math.max(0, ...A.flat().map(q => (q[0] - p.x) * ux + (q[1] - p.y) * uy)) + (main ? 7 : 5), l = (main ? 9 : 5) + (main ? 15 : 9) * side, x0 = p.x + ux * r0, y0 = p.y + uy * r0, x1 = x0 + ux * l, y1 = y0 + uy * l, q = main ? 5.5 : 4;
  g.save(); g.globalAlpha = a; g.lineCap = 'round'; g.lineJoin = 'round'; for (const [w, col] of [[main ? 4.6 : 3.6, 'rgba(4,12,30,.45)'], [main ? 2 : 1.5, RED]]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.moveTo(x1 - ux * q - uy * q * .8, y1 - uy * q + ux * q * .8); g.lineTo(x1, y1); g.lineTo(x1 - ux * q + uy * q * .8, y1 - uy * q - ux * q * .8); g.stroke(); } g.restore();
}
/* 計器の画面の一番下に描く(中を透かすために、先に描いた物も消えてしまうので) */
function frame(me, foe) { if (view.open > .5) return; for (const o of fight.all) if (o.team !== me.team && o !== foe && o.alive && !o.sunk && !o.p.surf && !o.pup) one(o, false); if (foe.alive && !foe.sunk && !foe.p.surf && !foe.pup && !(typeof shadowOn === 'function' && shadowOn())) one(foe, true); }
/* 相手がこちらへ来るのか、遠ざかるのか。横を向いている時は矢印で分かるので、何も言わない */
const facing = (me, foe, d) => { const c = dot(foe.f, mul(sub(foe.pos, me.pos), 1 / (d || 1))); return c < -.86 ? $t('stance_1') : c > .86 ? $t('stance_2') : ''; };
/* 戦いを始める前に、出てくる型の輪郭を用意しておく */
const ready = () => { for (const s in craft) if (craft[s]?.kit?.geo && !craft[s].surf) outline(craft[s].kit); };
return { outline, frame, facing, ready, soon };
})();
