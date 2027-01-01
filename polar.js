'use strict';
/* ==================================================================
   機体の性能。くわしい比べに出す旋回率の曲線(EM 線図)・数字の表。数値はすべてゲームの飛行モデル(aero.js)で計算した値
   線図 横は指示対気速度で、戦闘中の速度の目盛りと同じ。縦は1秒に回れる角度
     太い線 速度を保ったまま回れる限り(余剰推力 0)   細い線 一瞬だけ回れる限り(揚力か機体の強度で決まる)   丸 コーナー速度
     自分の太い線が相手より上にある速度では緑に、下では赤に、間を薄く塗る。指でなぞれば、その速度での値が出る
   ================================================================== */
const SPEC = (() => {
const memo = {}, ALT = 3000, MINE = '#f2fff4', FOE = '#ff6a70', kt = () => prefs.unit === 'kt', sp = v => v * (kt() ? .539957 : 1), unit = () => kt() ? 'kt' : 'km/h';
/* 1発の弾の重さ kg。1秒に撃ち出す重さを出すのに使う */
const SHELL = { m2: .043, m3: .043, b20: .096, nr23: .197, nr30: .410, n37: .735, m39: .101, gsh23: .184, m61: .101, gsh30: .390, gau22: .184, mini: .0095 };
function polar(id, h = ALT) {
  if (memo[id]) return memo[id]; const p = AIRCRAFT[id], a = soundV(h), rho = density(h), k = Math.sqrt(rho / 1.225) * 3.6, W = p.m * G0, L = [], sea = perfAt(p, 0, 2), top = Math.min(perfAt(p, h, 3).vmax, p.vne * 1.01 / k); let best = { w: 0 }, corner = { w: 0 };
  for (let V = 40; V <= top; V += 2.5) {
    const q = .5 * rho * V * V * p.S, i = Math.min(p.nMax, clMax(p, V / a) * q / W); if (i < 1.02) continue; const s = Math.min(i, sustainedG(p, h, V)), w = n => n > 1 ? G0 * Math.sqrt(n * n - 1) / V / DEG : 0, o = { v: V * k, i: w(i), s: w(s) }; L.push(o); if (o.s > best.w) best = { w: o.s, v: o.v, n: s }; if (o.i > corner.w) corner = { w: o.i, v: o.v, n: i }; }
  const tw = (p.engine === 'prop' ? thrustOf(p, 0, 90, .27) : p.T * 1000) / W, kg = p.guns.reduce((s, g) => s + g.n * g.rps * (SHELL[g.kind] || 0), 0);
  return memo[id] = { p, L, best, corner, tw, kg, top: Math.min(sea.vmax * 3.6, p.vne * 1.01), roc: sea.roc, stall: sea.stall * 3.6, ws: p.m / p.S, roll: Math.max(...p.roll.map(r => r[1])) };
}
const at = (P, v, key) => { const L = P.L; if (v < L[0].v || v > L[L.length - 1].v) return null; let i = 1; while (i < L.length - 1 && L[i].v < v) i++; const a = L[i - 1], b = L[i], t = (v - a.v) / (b.v - a.v || 1); return a[key] + (b[key] - a[key]) * t; };

/* ---------- 線図 ---------- */
function chart(c, A, B, cur) {
  const w = c.clientWidth, h = c.clientHeight, k = Math.min(3, devicePixelRatio || 1); if (!w || !h) return; c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext('2d'); x.scale(k, k); const P = [A, B].filter(Boolean), l = 25, r = 8, t = 10, b = 21, vx = Math.ceil(Math.max(...P.map(q => q.L[q.L.length - 1].v)) / 100) * 100, wy = Math.ceil(Math.max(...P.map(q => q.corner.w)) / 5 + .25) * 5, v0 = 100, X = v => l + (v - v0) / (vx - v0) * (w - l - r), Y = q => h - b - q / wy * (h - t - b);
  const f = (z, bold) => `${bold ? 700 : 400} ${Math.max(11, z)}px ${HUD}`, ln = (pts, col, wd, dash) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.strokeStyle = col; x.lineWidth = wd; x.setLineDash(dash || []); x.stroke(); x.setLineDash([]); }, tx = (s, a, b, col, al = 'center', z = 9.5, bold) => { x.font = f(z, bold); x.textAlign = al; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(s, a, b); };
  x.lineJoin = 'round'; const step = kt() ? 100 / .539957 : 200; for (let v = step; v <= vx; v += step) if (v > v0 + 20) { ln([[X(v), t], [X(v), h - b]], 'rgba(242,255,244,.09)', 1); if (X(v) < w - 20) tx(Math.round(sp(v)), X(v), h - b + 10, 'rgba(242,255,244,.62)'); } for (let q = 0; q <= wy; q += 5) { ln([[l, Y(q)], [w - r, Y(q)]], q ? 'rgba(242,255,244,.09)' : 'rgba(242,255,244,.4)', 1); if (q) tx(q, l - 6, Y(q), 'rgba(242,255,244,.62)', 'right'); }
  tx('°/s', l + 5, t + 7, 'rgba(242,255,244,.62)', 'left', 9);
  // 同じ G の線
  const ias = Math.sqrt(density(ALT) / 1.225) * 3.6; x.save(); x.beginPath(); x.rect(l, t, w - l - r, h - t - b); x.clip(); for (const n of [3, 5, 7, 9]) { const pts = []; for (let v = v0; v <= vx; v += 12) pts.push([X(v), Y(G0 * Math.sqrt(n * n - 1) / (v / ias) / DEG)]); ln(pts, 'rgba(242,255,244,.16)', 1, [2, 4]); } x.restore();
  for (const n of [3, 5, 7, 9]) { const q = G0 * Math.sqrt(n * n - 1) / (vx / ias) / DEG; if (q < wy * .96) tx(`${n}G`, w - r - 1, Y(q) - 6, 'rgba(242,255,244,.42)', 'right', 8.5); }
  // 優劣の塗り分け
  if (A && B) { const a = Math.max(A.L[0].v, B.L[0].v), e = Math.max(A.L[A.L.length - 1].v, B.L[B.L.length - 1].v); for (let v = a; v < e; v += 6) { const p = at(A, v, 's') || 0, q = at(B, v, 's') || 0; if (Math.abs(p - q) < .05) continue; x.fillStyle = p > q ? 'rgba(111,227,154,.26)' : 'rgba(255,90,100,.24)'; x.fillRect(X(v), Y(Math.max(p, q)), X(v + 6) - X(v) + .4, Y(Math.min(p, q)) - Y(Math.max(p, q))); } }
  for (const [q, col] of [[B, FOE], [A, MINE]]) { if (!q) continue; ln(q.L.map(o => [X(o.v), Y(o.i)]), col, 1.1); ln(q.L.filter(o => o.s > 0).map(o => [X(o.v), Y(o.s)]), col, 2.2); }
  for (const [q, col, up] of [[B, FOE, 0], [A, MINE, 1]]) { if (!q) continue; const a = X(q.corner.v), y = Y(q.corner.w); x.beginPath(); x.arc(a, y, 3.2, 0, 7); x.fillStyle = '#0b1628'; x.fill(); x.strokeStyle = col; x.lineWidth = 1.5; x.stroke(); const o = q === A ? B : A, near = o && Math.abs(o.corner.v - q.corner.v) < (vx - v0) * .16 && Math.abs(o.corner.w - q.corner.w) < wy * .10, left = near && (o.corner.v > q.corner.v || o.corner.v === q.corner.v && up); tx(Math.round(sp(q.corner.v)), a + (left ? -6 : 6), y - 7, col, left ? 'right' : 'left', 10, true); }
  if (cur != null && cur >= v0 && cur <= vx) {
    const a = X(cur); ln([[a, t], [a, h - b]], '#ffc83a', 1); const L = [[A, MINE], [B, FOE]].filter(q => q[0]).map(([q, col]) => [at(q, cur, 's'), at(q, cur, 'i'), col]), side = a > w * .60 ? -1 : 1; x.fillStyle = 'rgba(8,16,32,.88)'; x.fillRect(a + (side > 0 ? 6 : -118), t, 112, 17 + L.length * 14); tx(`${Math.round(sp(cur))}${unit()}`, a + side * 12, t + 9, '#ffc83a', side > 0 ? 'left' : 'right', 10.5, true);
    L.forEach(([s, i, col], j) => { const y = t + 24 + j * 14; tx(s == null ? '—' : `${s.toFixed(1)} / ${i.toFixed(1)}°/s`, a + side * 12, y, col, side > 0 ? 'left' : 'right', 10); }); for (const [s, , col] of L) if (s) { x.beginPath(); x.arc(a, Y(s), 2.6, 0, 7); x.fillStyle = col; x.fill(); }
  }
}

/* ---------- 戦い方のひと言 ---------- */
function advice(A, B) {
  const t = A.best.w / B.best.w - 1, c = A.corner.w / B.corner.w - 1, u = A.roc / B.roc - 1, v = Math.round(sp(A.best.v) / 10) * 10; if (A.p.id === B.p.id) return $t('polar_1', v, unit());
  if (t > .05) return $t('polar_2', v, unit()); if (t < -.05 && u > .08) return $t('polar_3'); if (t < -.05 && c > .03) return $t('polar_4'); if (t < -.05) return $t('polar_5');
  return u > .10 ? $t('polar_6') : u < -.10 ? $t('polar_7') : $t('polar_8', v, unit());
}

/* ---------- 表 ---------- */
const N = (v, d = 0) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }), join = s => s.replace(/-/g, '\u2011');
const ROWS = [
  [$t('polar_9'), q => q.best.w, 1, '°/s', 1, 1], [$t('polar_10'), q => q.corner.w, 1, '°/s', 1, 1], [$t('polar_11'), q => sp(q.top), 0, null, 1, 1], [$t('polar_12'), q => q.roc, 0, 'm/s', 1, 1], [$t('polar_13'), q => q.tw, 2, '', 1, 1],
  [$t('polar_14'), q => q.ws, 0, 'kg/m²', -1], [$t('polar_15'), q => q.roll, 0, '°/s', 1], [$t('polar_16'), q => sp(q.stall), 0, null, -1], [$t('polar_17'), q => q.kg, 1, 'kg', 1, 1]
];
function guns(id) { const p = AIRCRAFT[id]; return `${join(GRIP.gunOf(id))} <i>${$t('polar_18', N(p.ammo))}</i>`; }
let arms_ = true; const shots_ = id => racksOf(arms_, id).map(L => { const M = MISSILES[L.kind]; return `${join(M.name)} ×${L.n} <i>${$t(M.radar ? 'polar_69' : M.front ? 'polar_20' : 'polar_21')}</i>`; }).join('<br>') || $t('polar_19');      // arms_: いま見せている積み方(missile.js の loadBy)
const lay_ = id => (RACKS[id] || []).map(([k, n]) => `${join(ORDS[k].name)} <i>${$t('polar_24', ORDS[k].bomb ? $t('polar_22') : $t('polar_23'), n)}</i>`).join('<br>') || $t('polar_19');
function table(a, b, brief) {
  const A = polar(a), B = b ? polar(b) : null; return `<table><thead><tr><th></th><th>${wa(AIRCRAFT[a].name)}</th>${b ? `<th class="foe">${wa(AIRCRAFT[b].name)}</th>` : ''}</tr></thead><tbody>` + ROWS.filter(r => !brief || r[5]).map(([name, f, d, u, sign]) => { const p = f(A), q = B ? f(B) : p, w = !B || Math.abs(p / q - 1) < .02 ? 0 : (p > q) === (sign > 0) ? 1 : 2, un = u === null ? unit() : u; return `<tr><td>${name}${un ? `<small>${un}</small>` : ''}</td><td${w === 1 ? ' class="up"' : ''}>${N(p, d)}</td>${B ? `<td${w === 2 ? ' class="up"' : ''}>${N(q, d)}</td>` : ''}</tr>`; }).join('')
    + `<tr class="t bkt"><td>${$t('polar_26')}</td><td colspan="2">${BOOK.line(a)}</td></tr><tr class="t"><td>${$t('polar_27')}</td><td>${guns(a)}</td>${b ? `<td>${guns(b)}</td>` : ''}</tr>${loadBy(arms_, a) || b && loadBy(arms_, b) ? `<tr class="t"><td>${$t('polar_25')}</td><td>${shots_(a)}</td>${b ? `<td>${shots_(b)}</td>` : ''}</tr>` : ''}${LITE ? '' : `<tr class="t"><td>${$t('polar_28')}</td><td>${lay_(a)}</td>${b ? `<td>${lay_(b)}</td>` : ''}</tr>`}</tbody></table>`;
}
/* 線図の上を横になぞると値を読み、縦になぞると一覧を送る。画面を横に倒している間(PAGE.laid)は、縦の送りをブラウザに任せると向きを取り違えるので、ここで送る */
/* box に、線図・ひと言・表を入れる。中身が変わった時だけ作り直す。brief: 行を減らす */
function fill(box, a, b, brief) {
  const key = [a, b, brief, prefs.unit, BOOK.line(a), shots_(a), b && shots_(b)].join(); if (!box.canvas) { box.classList.add('spec'); box.innerHTML = `<figure><canvas></canvas><figcaption><span><i></i>${$t('polar_29')}</span><span><i></i>${$t('polar_30')}</span><em></em></figcaption></figure><p></p><div></div>`; const c = box.canvas = box.querySelector('canvas'), read = e => { const r = PAGE.box(c), P = [box.A, box.B].filter(Boolean), vx = Math.ceil(Math.max(...P.map(q => q.L[q.L.length - 1].v)) / 100) * 100; box.cur = clamp(100 + (PAGE.x(e) - r.left - 25) / (r.width - 33) * (vx - 100), 100, vx); chart(c, box.A, box.B, box.cur); }; let at = null; c.addEventListener('pointerdown', e => { try { c.setPointerCapture(e.pointerId); } catch {} at = { x: PAGE.x(e), y: PAGE.y(e), up: 0 }; read(e); }); c.addEventListener('pointermove', e => { if (PAGE.laid && at && e.pointerType === 'touch') { const y = PAGE.y(e); if (!at.up && Math.hypot(PAGE.x(e) - at.x, y - at.y) > 8) at.up = Math.abs(y - at.y) > Math.abs(PAGE.x(e) - at.x) ? 1 : -1; if (at.up === 1) { let p = c.parentElement; while (p && !/auto|scroll/.test(getComputedStyle(p).overflowY)) p = p.parentElement; if (p) p.scrollTop -= y - at.y; at.y = y; return; } } if (e.pointerType === 'mouse' || e.buttons) read(e); }); c.addEventListener('pointerleave', () => { box.cur = null; chart(c, box.A, box.B); }); box.querySelector('em').textContent = $t('polar_31', N(ALT)); new ResizeObserver(() => chart(c, box.A, box.B, box.cur)).observe(c); }
  if (box.key !== key) { box.key = key; box.A = polar(a); box.B = b ? polar(b) : null; box.cur = null; const s = b ? advice(box.A, box.B) : ''; box.children[1].textContent = s; box.children[1].hidden = !s; box.lastElementChild.innerHTML = table(a, b, brief); }
  chart(box.canvas, box.A, box.B, box.cur);
}
/* ---------- くわしい比べ ---------- */
let back_ = null;
/* 見出し。空を背に、左の自分は右を、右の相手は左を向く */
const ride = (id, to) => `<b class="${to === 'l' ? 'foe' : ''}">${SLIM ? '' : `<img src="${sideArt(id, to)}" alt="">`}<i>${wa(AIRCRAFT[id].name)}</i></b>`;
function open(a, b, arms = true) { arms_ = arms; back_ = document.activeElement; $('spHead').innerHTML = `${ride(a, 'r')}${b ? ` <span>${$t('polar_64')}</span> ${ride(b, 'l')}` : ''}`; $('spTop').classList.toggle('bare', SLIM); $('spHint').textContent = b ? $t('polar_65') : $t('polar_66'); $('specs').hidden = false; $('spBody').scrollTop = 0; fill($('spSpec'), a, b, false); if (!touch) $('spClose').focus({ preventScroll: true }); }
function close() { if ($('specs').hidden) return; $('specs').hidden = true; arms_ = true; if (!touch) back_?.focus?.({ preventScroll: true }); back_ = null; }
$('spClose').onclick = close; $('specs').onclick = e => { if (e.target.id === 'specs') close(); }; addEventListener('keydown', e => { if (!$('specs').hidden) { if (e.code === 'Escape') close(); if (e.code !== 'Tab' && e.code !== 'Enter' && e.code !== 'Space') { e.preventDefault(); e.stopImmediatePropagation(); } } }, true); addEventListener('resize', () => { if (!$('specs').hidden) { const B = $('spSpec'); chart(B.canvas, B.A, B.B, B.cur); } });
return { polar, open, close };
})();
