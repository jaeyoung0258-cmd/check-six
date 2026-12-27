'use strict';
/* ==================================================================
   編隊の訓練の画面。言葉、見本の場面分け、2機と相手の名札と図、結果の表
   機動の計算と状況は pairs.js、成功率は pairtab.js、訓練の画面そのものは train.js と demo.js
   ================================================================== */
const NOTES = {
  solo: $t('pairui_1'),
  pair: $t('pairui_2')
};
/* なぜその機動か */
Object.assign(WHY_MOVE, {
  face: { '': $t('pairui_3'), cross: $t('pairui_4'), split: $t('pairui_5'), break: $t('pairui_6') },
  free2: { '': $t('pairui_7'), split: $t('pairui_8'), sand: $t('pairui_9'), break: $t('pairui_10') },
  save: { '': $t('pairui_11'), sand: $t('pairui_12'), split: $t('pairui_13'), drag: $t('pairui_14') },
  lure: { '': $t('pairui_15'), sand: $t('pairui_16'), drag: $t('pairui_17'), break: $t('pairui_18') },
  six: { '': $t('pairui_19'), brack: $t('pairui_20'), split: $t('pairui_21'), drag: $t('pairui_22') }
});
for (const k of ['face', 'free2', 'save', 'lure', 'six']) WHO[k] = { rookie: $t('pairui_23'), vet: $t('pairui_24') };
Object.assign(RESULT, { mateshot: $t('pairui_25'), matehurt: $t('pairui_26'), faced: $t('pairui_27'), apart: $t('pairui_28'), matesix: $t('pairui_29'), mesix: $t('pairui_30'), saved: $t('pairui_31'), none: $t('pairui_32') });

/* ---------- 図 ---------- */
/* 相手を中に置き、機首を上にした、上から見た図。始まりと終わりを並べると、2機の位置がどう変わったかが分かる */
function glyphPair(name, l, i) {
  const w = fight, at = s => w.tape[s][Math.min(i, w.tape[s].length - 1)], e = at('foe'), f = horiz([e[15], e[16], e[17]]), r = cross(f, UP), P = w.us.map(o => { const a = at(o.slot), d = sub(a, e), g_ = horiz([a[15], a[16], a[17]]); return { o, x: dot(d, r), y: dot(d, f), a: Math.atan2(dot(g_, r), dot(g_, f)) * 180 / PI, up: !!(a[13] & 16) }; }), far = Math.max(260, ...P.map(p => Math.hypot(p.x, p.y))), gone = !(e[13] & 16);
  const plane = (c, k = 1) => `<path transform="scale(${k})" d="M0-10 2-3 10 3v2.5L2 3.2 1.6 7.5 4.5 10v1.5L0 10.2l-4.5 1.3V10l2.9-2.5L-2 3.2l-8 2.3V3L-2-3Z" fill="${c}"/>`, put = p => { const m = Math.hypot(p.x, p.y) || 1, R = 12 + 26 * Math.sqrt(m / far); return `<g transform="translate(${(50 + p.x / m * R).toFixed(1)} ${(50 - p.y / m * R).toFixed(1)}) rotate(${p.a.toFixed(0)})" opacity="${p.up ? 1 : .4}">${plane(p.o === w.me ? '#ffc61a' : '#7cc0ff', .82)}</g>`; };
  const near = P.filter(p => p.up).map(p => ({ p, q: l.us[p.o.slot] })), hunter = near.filter(x => x.q.mt > 1.95 && x.q.mo < .9).sort((a, b) => a.q.r - b.q.r)[0], prey = near.filter(x => x.q.eo < .75).sort((a, b) => a.q.r - b.q.r)[0], where = x => x.q.eo < PI / 4 ? $t('pairui_33') : x.q.eo > PI * .7 ? $t('pairui_34') : $t('pairui_35');
  const big = gone ? $t('pairui_36') : hunter ? $t('pairui_37', gaOf(w, hunter.p.o), U.dist(hunter.q.r)) : prey && prey.q.mo > 1.4 ? $t('pairui_40', prey.p.o === w.me ? $t('pairui_38') : $t('pairui_39'), U.dist(prey.q.r)) : near.every(x => x.q.mo < .8) ? $t('pairui_41') : near.length ? $t('pairui_42', U.dist(Math.min(...near.map(x => x.q.r)))) : '';
  const W_ = near.map(where), more = gone || !near.length ? '' : near.length > 1 && W_[0] === W_[1] ? $t('pairui_43', W_[0]) : near.map((x, i) => $t('pairui_44', callOf(w, x.p.o), W_[i])).join(', ');
  return `<figure><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 50 41 4a47 47 0 0 1 18 0Z" fill="rgba(255,86,54,${gone ? 0 : .26})"/><g transform="translate(50 50)" opacity="${gone ? .45 : 1}">${plane('#ff3b4e')}</g>${P.map(put).join('')}</svg><figcaption>${name}<strong>${big}</strong>${more ? `<small>${more}</small>` : ''}</figcaption></figure>`;
}
/* 見本の上に重ねる名札と円すい。相手が狙っている機体と、相手を狙っている機体だけに円すいを出す */
function labelPair() {
  const D = DM, w = fight, l = D.trace[Math.min(D.trace.length - 1, Math.round(D.T / TAPE))], u = w.drill.u, box = PAGE.box($('dmView')), fade = r => smooth((2600 * u - r) / (1100 * u)), reach = s => Math.min(planeOf(s).p.sight.v * 1.05, 900 * u), S = sides(); let lead = null;
  if (l.ok) {
    const prey = S.filter(s => s !== 'foe' && l.us[s].up).map(s => ({ s, q: l.us[s], a: fade(l.us[s].r) * smooth((1.30 - l.us[s].eo) / .7) })).sort((a, b) => b.a - a.a)[0], hunt = S.filter(s => s !== 'foe' && l.us[s].up).map(s => ({ s, q: l.us[s], a: fade(l.us[s].r) * smooth((1.15 - l.us[s].mo) / .7) * (l.us[s].mt > 1.1 ? 1 : .35) })).sort((a, b) => b.a - a.a)[0];
    if (prey) gunCone('foe', reach('foe'), '255,86,54', prey.a * (prey.q.miss < .08 && prey.q.r < reach('foe') ? .85 : .48)); if (hunt) gunCone(hunt.s, reach(hunt.s), hunt.s === 'me' ? '255,215,106' : '125,205,255', hunt.a * (hunt.q.aim < .08 && hunt.q.r < reach(hunt.s) ? .85 : .44));
    lead = hunt && prey && hunt.a > prey.a + .1 ? ['us', hunt] : prey ? ['foe', prey] : null; if (lead) { const [k, x] = lead, near = x.q.r < 1500 * u; DM.duel = k === 'us' ? [x.s, 'foe'] : ['foe', x.s]; aimRing(DM.duel[0], k === 'us' ? x.s === 'me' ? '255,225,140' : '150,215,255' : '255,150,125', x.a, near, box); }
  }
  const used = []; for (const s of [...S].sort((a, b) => (b === 'foe') - (a === 'foe'))) {
    const o = RV.o[s], p = spot(seen[s].pos); if (!p.on || p.x < 0 || p.x > W || p.y < box.top - 20 || p.y > box.bottom + 10) continue; const small = box.width < 560, r = Math.max(20, RV.k[s] * o.p.len * .5 * focal() / p.z), x = clamp(p.x, box.left + 60, box.right - 60), hit = y => used.some(q => Math.abs(q[0] - x) < 96 && Math.abs(q[1] - y) < 38), Y = [p.y - r - 24, p.y + r + 14, p.y - r - 64, p.y + r + 54], y = Y.find(y => y > box.top + 8 && y < box.bottom - 26 && !hit(y)) ?? Y[0]; used.push([x, y]);
    text(s === 'me' ? $t('pairui_45') : s === 'foe' ? $t('pairui_46') : $t('pairui_39'), x, y, small ? 15 : 17, { f: KR, c: s === 'me' ? '#ffe39a' : s === 'foe' ? '#ff8a96' : SKY }); text(o.alive ? U.spd(o.V, o.pos[1]) : $t('pairui_47'), x, y + 17, small ? 12.5 : 14, { w: 600, f: KR });
  }
  if (l.ok && lead) { const [k, x] = lead, A = spot(seen[x.s].pos), B = spot(seen.foe.pos), gap = Math.hypot(A.x - B.x, A.y - B.y); if (A.on && B.on && gap > 190) { const y = (A.y + B.y) / 2 + 20; if (y > box.top + 10 && y < box.bottom) text(U.dist(x.q.r), (A.x + B.x) / 2, y, 15, { f: NUM, c: '#dfeaec' }); } }
  if (D.rate > 1.4 && !D.stop) text($t('pairui_48'), CX, box.top + 14, 13, { f: KR, w: 600, c: '#e8eeff' }); else if (D.stop) text($t('pairui_49'), CX, box.top + 14, 15, { f: KR, c: GOLD });
}

/* ---------- 一覧と結果 ---------- */
/* 始まりの姿勢を数字で。相手がどちらの後ろ(前)にいるか、僚機はどちら側にいるか */
function figPair() {
  const w = fight, e = w.tape.foe[0], a = w.tape.me[0], m = w.tape[pairOf(w).slot][0], P = sub(e, a), Q = sub(e, m), f = horiz([a[15], a[16], a[17]]), side = dot(sub(m, a), cross(f, UP)) > 0 ? $t('pairui_50') : $t('pairui_51'), off = between([a[3], a[4], a[5]], norm(P)), near = len(Q) < len(P) * .85 ? $t('pairui_39') : $t('pairui_45'), r = Math.min(len(P), len(Q)); return $t('pairui_53', near === $t('pairui_39') ? $t('pairui_52') : $t('pairui_38'), off > 1.9 ? $t('pairui_34') : off > 1.1 ? $t('pairui_35') : $t('pairui_33'), U.dist(r), U.spd(e[9], e[1]), side, U.dist(len(sub(m, a))), U.spd(a[9], a[1]), U.alt(a[1]));
}
function showPairResult() {
  const M = TR.mine, r = M.res, w = M.w, d = w.drill.D, best = bestMove(d.id, w.skill), L = rankCase(d.id, w.skill), g = TR.ghost, end = q => { const n = Math.min(...['me', 'foe', pairOf(q).slot].map(s => q.tape[s].length)) - 1; return s => q.tape[s][n]; }, start = s => w.tape[s][0], rate = m => { const q = L.find(x => x.m === m); return q && !q.no ? pct(q.ok) : null; }, used = M.used.find(m => MOVE[m].pair) || M.used[0], row = (k, x, y, z) => `<tr><td>${k}</td><td>${x}</td><td>${y}</td>${g ? `<td>${z}</td>` : ''}</tr>`;
  $('dzHead').textContent = r.ok ? r.great ? $t('pairui_54') : $t('pairui_55') : $t('pairui_56'); $('dzHead').className = r.ok ? 'ok' : 'no';
  const how = best ? $t('pairui_59', keyOf(best) ? `[${$t('pairui_57', keyOf(best))} |]` : '', nameOf(best), rate(best) ? $t('pairui_58', rate(best)) : '') : $t('pairui_60', rate('') ? $t('pairui_58', rate('')) : '');
  const cmp = !used ? best ? ` ${$t('pairui_61', how)}` : '' : used === best ? ` ${$t('pairui_65', nameOf(best), rate(best) ? ` ${$t('pairui_64', rate(best))}` : '')}` : ` ${$t('pairui_68', nameOf(used), rate(used) || $t('pairui_66'), rate(used) ? $t('pairui_67') : '', how)}`;
  $('dzSay').textContent = `${RESULT[r.why] || ''}.${cmp}${!r.ok && used && (w.drill.hands || 0) < .8 ? ` ${$t('pairui_71', touch ? $t('pairui_69') : $t('pairui_70'))}` : ''}`;
  const Z = (q, at) => { const e = at('foe'), a = at('me'), m = at(pairOf(q).slot), D_ = (x, y) => U.dist(len(sub(x, y))), gone = !(e[13] & 16); return { me: gone ? $t('pairui_47') : D_(a, e), mate: gone ? $t('pairui_47') : D_(m, e), gap: D_(a, m), V: U.spd(a[9], a[1]) }; }, a = Z(w, start), b = Z(w, end(w)), c = g ? Z(g.w, end(g.w)) : null, hurt = q => q ? pct(Math.min(100, q)) : $t('pairui_72');
  $('dzRows').innerHTML = `<tr><th></th><th>${$t('pairui_74')}</th><th>${$t('pairui_75')}</th>${g ? `<th>${$t('pairui_73', shortOf(g.move))}</th>` : ''}</tr>` + row($t('pairui_76'), a.me, b.me, c?.me) + row($t('pairui_77'), a.mate, b.mate, c?.mate) + row($t('pairui_78'), a.gap, b.gap, c?.gap) + row($t('pairui_79'), a.V, b.V, c?.V) + row($t('pairui_80'), '', hurt(r.hurt), hurt(g?.res.hurt)) + row($t('pairui_81'), '', hurt(r.mate?.hurt), hurt(g?.res.mate?.hurt));
}
