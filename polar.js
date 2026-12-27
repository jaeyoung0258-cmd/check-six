'use strict';
/* ==================================================================
   機体の性能。初めに見せる札(card)と、その先の旋回率の曲線(EM 線図)・数字の表(fill)。数値はすべてゲームの飛行モデル(aero.js)で計算した値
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
  const f = (z, bold) => `${bold ? 700 : 400} ${z}px ${HUD}`, ln = (pts, col, wd, dash) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.strokeStyle = col; x.lineWidth = wd; x.setLineDash(dash || []); x.stroke(); x.setLineDash([]); }, tx = (s, a, b, col, al = 'center', z = 9.5, bold) => { x.font = f(z, bold); x.textAlign = al; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(s, a, b); };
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
  const t = A.best.w / B.best.w - 1, c = A.corner.w / B.corner.w - 1, u = A.roc / B.roc - 1, v = Math.round(sp(A.best.v) / 10) * 10; if (A.p.id === B.p.id) return `같은 기체입니다. ${v}${unit()}를 지키는 쪽이 이깁니다.`;
  if (t > .05) return `도는 싸움은 내가 앞섭니다. ${v}${unit()} 언저리를 지키며 계속 도세요.`; if (t < -.05 && u > .08) return '돌면 집니다. 대신 더 잘 오르니, 높이를 벌어 위에서 치고 빠지세요.'; if (t < -.05 && c > .03) return '오래 돌면 밀립니다. 처음 한 번 세게 꺾어 빨리 끝내세요.'; if (t < -.05) return '정면 승부는 불리합니다. 먼저 쏘고, 두 바퀴 넘게 돌지 마세요.';
  return u > .10 ? '도는 힘은 비슷하고 오르는 힘은 내가 앞섭니다. 위쪽을 차지하세요.' : u < -.10 ? '도는 힘은 비슷하지만 적이 더 잘 오릅니다. 낮은 곳에서 붙으세요.' : `거의 비슷합니다. ${v}${unit()}를 지키는 쪽이 이깁니다.`;
}

/* ---------- 表 ---------- */
const N = (v, d = 0) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }), join = s => s.replace(/-/g, '\u2011');
const ROWS = [
  ['지속 선회', q => q.best.w, 1, '°/s', 1, 1], ['순간 선회', q => q.corner.w, 1, '°/s', 1, 1], ['해면 최고속도', q => sp(q.top), 0, null, 1, 1], ['상승률', q => q.roc, 0, 'm/s', 1, 1], ['추중비', q => q.tw, 2, '', 1, 1],
  ['익면하중', q => q.ws, 0, 'kg/m²', -1], ['롤률', q => q.roll, 0, '°/s', 1], ['실속 속도', q => sp(q.stall), 0, null, -1], ['1초 투사량', q => q.kg, 1, 'kg', 1, 1]
];
function guns(id) { const p = AIRCRAFT[id]; return `${join(GRIP.gunOf(id))} <i>${N(p.ammo)}발</i>`; }
function shots_(id) { const L = LOADOUT[id]; if (!L) return '없음'; const M = MISSILES[L.kind]; return `${join(M.name)} ×${L.n} <i>${M.front ? '전방위' : '뒤에서만'}</i>`; }
const lay_ = id => (RACKS[id] || []).map(([k, n]) => `${join(ORDS[k].name)} <i>${ORDS[k].bomb ? '폭탄 ' : '로켓 '}${n}발</i>`).join('<br>') || '없음';
function table(a, b, brief) {
  const A = polar(a), B = b ? polar(b) : null; return `<table><thead><tr><th></th><th>${wa(AIRCRAFT[a].name)}</th>${b ? `<th class="foe">${wa(AIRCRAFT[b].name)}</th>` : ''}</tr></thead><tbody>` + ROWS.filter(r => !brief || r[5]).map(([name, f, d, u, sign]) => { const p = f(A), q = B ? f(B) : p, w = !B || Math.abs(p / q - 1) < .02 ? 0 : (p > q) === (sign > 0) ? 1 : 2, un = u === null ? unit() : u; return `<tr><td>${name}${un ? `<small>${un}</small>` : ''}</td><td${w === 1 ? ' class="up"' : ''}>${N(p, d)}</td>${B ? `<td${w === 2 ? ' class="up"' : ''}>${N(q, d)}</td>` : ''}</tr>`; }).join('')
    + `<tr class="t bkt"><td>내 기록</td><td colspan="2">${BOOK.line(a)}</td></tr><tr class="t"><td>기총</td><td>${guns(a)}</td>${b ? `<td>${guns(b)}</td>` : ''}</tr>${LOADOUT[a] || b && LOADOUT[b] ? `<tr class="t"><td>미사일</td><td>${shots_(a)}</td>${b ? `<td>${shots_(b)}</td>` : ''}</tr>` : ''}<tr class="t"><td>지상 무장</td><td>${lay_(a)}</td>${b ? `<td>${lay_(b)}</td>` : ''}</tr></tbody></table>`;
}
/* 線図の上を横になぞると値を読み、縦になぞると一覧を送る。画面を横に倒している間(PAGE.laid)は、縦の送りをブラウザに任せると向きを取り違えるので、ここで送る */
/* box に、線図・ひと言・表を入れる。中身が変わった時だけ作り直す。brief: 行を減らす */
function fill(box, a, b, brief) {
  const key = [a, b, brief, prefs.unit, BOOK.line(a)].join(); if (!box.canvas) { box.classList.add('spec'); box.innerHTML = '<figure><canvas></canvas><figcaption><span><i></i>속도를 지키며</span><span><i></i>순간</span><em></em></figcaption></figure><p></p><div></div>'; const c = box.canvas = box.querySelector('canvas'), read = e => { const r = PAGE.box(c), P = [box.A, box.B].filter(Boolean), vx = Math.ceil(Math.max(...P.map(q => q.L[q.L.length - 1].v)) / 100) * 100; box.cur = clamp(100 + (PAGE.x(e) - r.left - 25) / (r.width - 33) * (vx - 100), 100, vx); chart(c, box.A, box.B, box.cur); }; let at = null; c.addEventListener('pointerdown', e => { try { c.setPointerCapture(e.pointerId); } catch {} at = { x: PAGE.x(e), y: PAGE.y(e), up: 0 }; read(e); }); c.addEventListener('pointermove', e => { if (PAGE.laid && at && e.pointerType === 'touch') { const y = PAGE.y(e); if (!at.up && Math.hypot(PAGE.x(e) - at.x, y - at.y) > 8) at.up = Math.abs(y - at.y) > Math.abs(PAGE.x(e) - at.x) ? 1 : -1; if (at.up === 1) { let p = c.parentElement; while (p && !/auto|scroll/.test(getComputedStyle(p).overflowY)) p = p.parentElement; if (p) p.scrollTop -= y - at.y; at.y = y; return; } } if (e.pointerType === 'mouse' || e.buttons) read(e); }); c.addEventListener('pointerleave', () => { box.cur = null; chart(c, box.A, box.B); }); box.querySelector('em').textContent = `고도 ${N(ALT)}m`; new ResizeObserver(() => chart(c, box.A, box.B, box.cur)).observe(c); }
  if (box.key !== key) { box.key = key; box.A = polar(a); box.B = b ? polar(b) : null; box.cur = null; const s = b ? advice(box.A, box.B) : ''; box.children[1].textContent = s; box.children[1].hidden = !s; box.lastElementChild.innerHTML = table(a, b, brief); }
  chart(box.canvas, box.A, box.B, box.cur);
}
/* ---------- 一目で分かる札 ----------
   機体を選ぶ画面で初めに見せるのは、こちら。何で戦う機体かのひと言と、5本の棒と、いまの相手への勝ち筋だけ。数字と線図は、札を押した先(open)に置く
   棒の長さは、全部の型を並べた中での位置。上の白が自分、下の赤が相手 */
const ROLE = {
  p51: '탄이 넉넉한 프롭기', yak9p: '가볍게 치솟는 프롭기', il10: '느리지만 끈질긴 공격기', f86: '재빨리 구르는 초기 제트기', mig15: '잘 돌고 한 방이 센 제트기', mig17: '선회로 승부하는 제트기', mig19s: '기관포가 무서운 초음속기', f5a: '가장 가벼운 제트기', f5e: '작고 날랜 제공호', f4d: '탄이 가장 많은 팬텀', f4e: '힘으로 밀어붙이는 팬텀',
  a37: '느려도 끝없이 도는 공격기', mig21: '빠르게 치솟는 요격기', su7: '빠르지만 둔한 공격기', a5: '모난 데 없는 공격기', mig23: '속도로 싸우는 가변익기', su25: '화력에 몰아준 공격기', f16c: '고르게 강한 만능기', f15k: '무장을 가득 실은 대형기', fa50: '가볍고 날랜 국산 전투기', kf21: '빠르게 오래 도는 국산 전투기', f35a: '잘 잡히지 않는 스텔스기', mig29: '돌기도 오르기도 최고인 강적'
};
const HEAT = { pl2: .35, aim9p: .5, r60m: .62, aim9m: .8, r73: .92, aim9x: 1, irist: 1 }, fire = (q, arms) => { const L = arms && LOADOUT[q.p.id], g_ = Math.sqrt(q.kg / 19.5); return arms ? .5 * g_ + (L ? .5 * (HEAT[L.kind] || .5) * Math.min(1, .7 + .075 * L.n) : 0) : g_; };
const BARS = [['선회력', q => (q.best.w - 8) / 9.6], ['순간 선회', q => (q.corner.w - 11) / 15], ['속도', q => q.top / 1540], ['상승력', q => Math.sqrt(q.roc / 345)], ['화력', fire]];
function bars(a, b, arms) {
  const A = polar(a), B = b ? polar(b) : null; return BARS.map(([name, f]) => { const p = clamp(f(A, arms), .04, 1), q = B ? clamp(f(B, arms), .04, 1) : 0, d = B ? p - q : 0, w = !B ? '' : d > .035 ? 'up' : d < -.035 ? 'down' : 'even'; return `<span class="${w}"><b>${name}</b><u style="--a:${p.toFixed(3)};--b:${q.toFixed(3)}"></u>${B ? `<em>${{ up: '우세', down: '열세', even: '비슷' }[w]}</em>` : ''}</span>`; }).join('');
}
const kitOf_ = (id, arms) => [join(GRIP.gunOf(id)), arms && LOADOUT[id] ? `${join(MISSILES[LOADOUT[id].kind].name)} ×${LOADOUT[id].n}` : ''].filter(Boolean).join(', ');
/* box に札を入れる。中身が変わった時だけ書き直し、棒は前の長さから伸び縮みさせる */
function card(box, a, b, o = {}) {
  const arms = o.arms !== false, key = [a, b, arms, prefs.unit, o.say].join(); if (box.key === key) return; const fresh = !box.key; box.key = key; box.classList.add('sum'); if (fresh) { box.innerHTML = '<button type="button"><span class="tx"><b></b><span></span><small></small><i>상세 비교</i></span><span class="lg"></span><span class="bars"></span></button>'; box.firstElementChild.onclick = () => { shot(1500, .04, .3); open(box.ids[0], box.ids[1]); }; } box.ids = [a, b];
  const [tx, lg, br] = box.firstElementChild.children, was = [...br.querySelectorAll('u')].map(u => u.getAttribute('style')); tx.children[0].textContent = ROLE[a] || ''; tx.children[1].textContent = o.say ?? (b ? advice(polar(a), polar(b)) : ''); tx.children[1].hidden = !tx.children[1].textContent; tx.children[2].textContent = kitOf_(a, arms); tx.children[3].textContent = b ? '상세 비교' : '상세 성능';
  lg.innerHTML = `<span><i></i>${wa(AIRCRAFT[a].name)}</span>${b ? `<span class="foe"><i></i>${wa(AIRCRAFT[b].name)}</span>` : ''}`; br.innerHTML = bars(a, b, arms); if (was.length && !calm.matches) { const U = [...br.querySelectorAll('u')], to = U.map(u => u.getAttribute('style')); U.forEach((u, i) => u.setAttribute('style', was[i])); void br.offsetWidth; requestAnimationFrame(() => U.forEach((u, i) => u.setAttribute('style', to[i]))); }
}
/* ---------- くわしい比べ ---------- */
let back_ = null;
function open(a, b) { back_ = document.activeElement; $('spHead').innerHTML = `${wa(AIRCRAFT[a].name)}${b ? ` <span>대</span> <em>${wa(AIRCRAFT[b].name)}</em>` : ''}`; $('spHint').textContent = b ? '굵은 선이 위에 있는 쪽이 그 속도에서 더 잘 돕니다. 초록은 내가, 빨강은 적이 앞서는 속도입니다.' : '굵은 선은 속도를 지키며 돌 수 있는 만큼, 가는 선은 잠깐 세게 꺾을 수 있는 만큼입니다.'; $('specs').hidden = false; $('spBody').scrollTop = 0; fill($('spSpec'), a, b, false); if (!touch) $('spClose').focus({ preventScroll: true }); }
function close() { if ($('specs').hidden) return; $('specs').hidden = true; if (!touch) back_?.focus?.({ preventScroll: true }); back_ = null; }
$('spClose').onclick = close; $('specs').onclick = e => { if (e.target.id === 'specs') close(); }; addEventListener('keydown', e => { if (!$('specs').hidden) { if (e.code === 'Escape') close(); if (e.code !== 'Tab' && e.code !== 'Enter' && e.code !== 'Space') { e.preventDefault(); e.stopImmediatePropagation(); } } }, true); addEventListener('resize', () => { if (!$('specs').hidden) { const B = $('spSpec'); chart(B.canvas, B.A, B.B, B.cur); } });
return { fill, polar, advice, chart, card, bars, open, close, ROLE };
})();
