'use strict';
/* ==================================================================
   任務の画面。年の順に並べた一覧、説明、出撃、戦闘中の目標の表示、結果
   設定は missions.js(DUTIES)、文章は briefs.js(BRIEF)、判定は team.js の w.duty
   任務の間は機体や時刻の設定を借りて書き換え、離れる時に元へ戻す
   ================================================================== */
const OPS = { id: '', log: {}, own: null, want: 0 }, OPS_LIST = Object.keys(DUTIES), LENT = ['me', 'foe', 'skill', 'start', 'alt', 'arms', 'size', 'hour'], WARDS = ['ward', 'ward2', 'ward3', 'ward4', 'ward5', 'ward6', 'ward7', 'ward8', 'ward9', 'ward10'], heavies = {};
try { const d = JSON.parse(localStorage.getItem('dogfight-ops') || '{}'); for (const k of OPS_LIST) if (Array.isArray(d[k])) OPS.log[k] = d[k].map(Boolean).slice(0, 3); } catch {}
const saveOps = () => { try { localStorage.setItem('dogfight-ops', JSON.stringify(OPS.log)); } catch {} }, doneOps = () => OPS_LIST.filter(k => OPS.log[k]?.[0]).length;
const wardName = d => d.duty.ward ? AIRCRAFT[d.duty.ward.type].name : '';

/* ---------- 借りる、返す ---------- */
function lend(d) {
  if (!OPS.own) OPS.own = Object.fromEntries(LENT.map(k => [k, prefs[k]])); const h = prefs.hour; Object.assign(prefs, { me: d.me, foe: d.foe, skill: d.skill, start: d.start || 'front', alt: d.alt, arms: d.arms, hour: d.hour }); if (h !== prefs.hour) setHour(prefs.hour);
}
function handBack() { if (!OPS.own) return; const h = prefs.hour; Object.assign(prefs, OPS.own); OPS.own = null; if (h !== prefs.hour) setHour(prefs.hour); convoy([]); showPrefs(); Promise.all([board('me', prefs.me), board('foe', prefs.foe)]).then(ready).catch(e => console.error(e)); ready(); }

/* ---------- 一覧 ---------- */
function openOps() { goPage('duty'); pickDuty(OPS.id || OPS_LIST.find(k => !OPS.log[k]?.[0]) || OPS_LIST[0], true); }
async function pickDuty(id, fresh) {
  const d = DUTIES[id], n = ++OPS.want; OPS.id = id; lend(d); listOps(); $('opGo').disabled = true; $('opGo').classList.add('wait'); $('opGo').textContent = $t('duty_1'); if (fresh) $('opSide').firstElementChild.scrollTop = 0; { const li = $('opList').querySelector('.on'); if (li && !fresh) li.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' }); }
  try { await Promise.all([board('me', d.me), board('foe', d.foe), ...kindsOf(d).slice(1).map(needKit), d.duty.ward?.type === 'mig19' && needKit('mig19s').then(k => { heavies.mig19 = k; })]); await new Promise(r => setTimeout(r, 20)); if (n !== OPS.want || page !== 'duty') return; fleet([d.us, d.them]); convoy(crewOf(d)); dirty = true; $('opGo').disabled = false; $('opGo').classList.remove('wait'); $('opGo').textContent = $t('duty_2'); if (!touch && !$('opSide').contains(document.activeElement)) $('opGo').focus({ preventScroll: true }); } catch (e) { console.error(e); if (n === OPS.want) { $('opGo').classList.remove('wait'); $('opGo').textContent = $t('duty_3'); } }
}
/* 相手の型と機数。隊長の型を先に */
const kindsOf = d => [...new Set([d.foe, ...Object.values(d.duty.foes || {}).map(F => F.type).filter(Boolean)])], castText = d => kindsOf(d).map(t => $t('duty_4', wa(AIRCRAFT[t].name), Array.from({ length: d.them }, (_, i) => d.duty.foes?.[i + 1]?.type || d.foe).filter(q => q === t).length)).join(', ');
const crewOf = d => d.duty.ward ? WARDS.slice(0, d.duty.ward.n || 1).map(slot => ({ slot, type: d.duty.ward.type })) : [];
function listOps() {
  $('opDone').innerHTML = `<p><span>${doneOps() ? $t('duty_5') : $t('duty_6')}</span><b>${doneOps()}/${OPS_LIST.length}</b></p><i><u style="width:${doneOps() / OPS_LIST.length * 100}%"></u></i>`; const B = BRIEF[OPS.id]; $('opDate').textContent = `${B.date}, ${B.place}`; $('opName').textContent = B.name;
  $('opList').innerHTML = OPS_LIST.map(id => { const b = BRIEF[id], d = DUTIES[id], L = OPS.log[id] || [], on = id === OPS.id, side = (t, n) => $t('duty_4', wa(AIRCRAFT[t].name), n); return `<li${on ? ' class="on"' : ''}><button type="button" data-op="${id}" aria-expanded="${on}"><i>${b.date.slice(0, 4)}</i><span><b>${b.name}</b><em>${d.duty.kind === 'strike' ? `${side(d.me, d.us)}, ${strikeCast(d)}` : d.duty.kind === 'shadow' ? $t('duty_7', side(d.me, d.us), wa(wardName(d))) : $t('duty_8', side(d.me, d.us), castText(d))}</em></span><span class="pips" role="img" aria-label="${L[0] ? L[1] && L[2] ? $t('duty_9') : $t('duty_10') : $t('duty_11')}">${[0, 1, 2].map(i => `<u${L[i] ? ' class="ok"' : ''}></u>`).join('')}</span></button>${on ? briefHtml(id, b, d, L) : ''}</li>`; }).join('');
  for (const b of all('#opList button[data-op]')) b.onclick = () => { if (b.dataset.op !== OPS.id) pickDuty(b.dataset.op); };
}
const strikeCast = d => { const M = {}; for (const q of d.duty.targets) if (q.key !== 0) M[q.type] = (M[q.type] || 0) + 1; return d.duty.bridge ? $t('duty_12') : Object.entries(M).map(([k, n]) => $t('duty_92', wa(AIRCRAFT[k].name), n, AIRCRAFT[k].surf === 'sea' ? $t('duty_13') : $t('duty_14'))).slice(0, 2).join(', '); }, strikeArms = d => [...new Set((d.duty.rack || RACKS[d.me] || []).map(([k, n]) => $t('duty_15', ORDS[k].name, ORDS[k].word, n))), $t('duty_16')].join(', ');
function briefHtml(id, b, d, L) {
  const T = d.duty.T, m = T ? `${T >= 60 ? $t('duty_17', Math.floor(T / 60)) : ''}${T % 60 ? $t('duty_18', T >= 60 ? ' ' : '', T % 60) : ''}` : '', w = d.duty.ward, set = [[$t('duty_19'), `${wa(AIRCRAFT[d.me].name)}${d.us > 1 ? $t('duty_20', d.us - 1) : ''}`], ...(d.duty.kind === 'strike' ? [[$t('duty_21'), strikeCast(d)], ...(d.duty.targets.some(q => AIRCRAFT[q.type].aa) ? [[$t('duty_22'), [...new Set(d.duty.targets.filter(q => AIRCRAFT[q.type].aa).map(q => wa(AIRCRAFT[q.type].name)))].join(', ')]] : [])] : d.duty.kind === 'shadow' ? [] : [[$t('duty_23'), `${castText(d)}, ${(d.duty.foes?.[1]?.skill || d.skill) === 'vet' ? $t('duty_24') : $t('duty_25')}`]]), ...(w ? [[d.duty.kind === 'shadow' ? $t('duty_26') : d.duty.kind === 'stop' ? $t('duty_27') : $t('duty_28'), $t('duty_4', wa(AIRCRAFT[w.type].name), w.n || 1)]] : []), [$t('duty_29'), U.alt(d.alt)], [$t('duty_30'), d.duty.kind === 'strike' ? strikeArms(d) : d.duty.kind === 'shadow' ? $t('duty_31') : d.arms ? $t('duty_32') : $t('duty_16')], [$t('duty_33'), ['clear', 'stop', 'shadow', 'strike'].includes(d.duty.kind) ? $t('duty_34', m) : $t('duty_35', m)]];
  return wa(`<div class="case"><p>${b.real}</p><p class="goal"><b>${$t('duty_36')}</b> ${b.task}</p><dl>${set.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><ul>${b.extra.map(([t], i) => `<li class="${L[i + 1] ? 'ok' : ''}">${t}</li>`).join('')}</ul><p class="gap">${b.tip}</p><p class="game">${b.game} <span>${$t('duty_37', b.src)}</span></p></div>`);
}
function launchDuty() {
  const d = DUTIES[OPS.id]; if (!d || $('opGo').disabled && mode === 'menu') return; const w = newFight({ us: d.us, them: d.them, me: d.me, foe: d.foe, skill: d.skill, start: d.start || 'front', alt: d.alt, arms: d.arms, assist: prefs.aim > 0, seed: (Math.random() * 1e9) | 0, at: PLACES[(d.at ?? 0) % PLACES.length], duty: d.duty }); w.alt = d.alt; w.op = OPS.id; begin(w); say(BRIEF[OPS.id].task, INK, 6);
}

/* ---------- 大きな機体 ---------- */
/* 護衛される機体や止める機体を、使う分だけ用意する */
function convoy(L) {
  for (const s of WARDS) { const o = L.find(o => o.slot === s), c = craft[s]; if (c && o && c.id !== o.type) scrap(s); if (o && !craft[s] && AIRCRAFT[o.type].surf) { craft[s] = SURFKIT.craftOf(o.type); scene.add(craft[s].root); seen[s] = {}; } if (o && !craft[s]) { craft[s] = build(heavies[o.type] || (heavies[o.type] = heavyKit(o.type)), o.type); seen[s] = {}; } if (craft[s]) { craft[s].root.visible = !!o; craft[s].root.scale.setScalar(1); } }
}
/* 一覧の左の絵。大きな機体のまわりを味方が飛び、奥から敵が来る。大きな機体がいない任務は、2機がすれ違う絵 */
function dutyScene(dt) {
  const d = DUTIES[OPS.id], big = craft.ward?.root.visible ? craft.ward : null, r = PAGE.box($('opView')); if (!craft.me || !craft.foe) return; if (d.duty.kind === 'strike') return GROUND.preview(d, OPS.id, dt, r); GROUND.unview(); if (!big) return menuScene(dt);
  const t = calm.matches ? 2 : clock, B = AIRCRAFT[big.id], S = B.len / 30, tall = r.width < r.height * .85, foeSide = d.duty.kind === 'stop', [bx, , bz] = STAGE[prefs.hour], ha = Math.atan2(SUN.x, -SUN.z) - 2.26, hc = Math.cos(ha), hs = Math.sin(ha), R = v => [v[0] * hc - v[2] * hs, v[1], v[0] * hs + v[2] * hc];
  const E = add([bx, clamp(d.alt * .6 + 700, 1300, 3600), bz], R([420 * Math.sin(t * .04), 0, -t * 9 % 2400])), f = norm(R([-.02, -.09, -1])), fov = wideFov(tall ? 44 : 40); CX = r.left + r.width / 2; CY = r.top + r.height * .56; view.f = f; view.u = UP; view.shake = 0; view.fov = fov; cam.pit = 0; aimCamera(E, f, UP, fov, true);
  const slim = B.len < 20 && !foeSide, D = (slim ? 24 : B.b) * 1.02 * focal() / Math.max(200, r.width * .74) + B.len * .3,      // slim: 守る機体も戦闘機の大きさなので、並んで飛ばす
    at = v => add(E, add(add(mul(view.r, v[0]), mul(view.up, v[1])), mul(view.fwd, -v[2])));
  const pose = (s, p, n, roll) => { const v = seen[s], c = craft[s]; if (!c) return; setSeat(c, false); v.pos = at(p); v.n = norm(add(add(mul(view.r, n[0]), mul(view.up, n[1])), mul(view.fwd, -n[2]))); v.u = spin(flat(UP, v.n), v.n, roll); v.r = cross(v.n, v.u); c.root.visible = true; c.root.scale.setScalar(1); c.root.position.fromArray(v.pos); orient(c.root, v.n, v.u, v.r); c.surfaces(.1, .1 * Math.sin(t), 0, .05); if (c.disc) c.disc.uT.value = t * 23; };
  const n = [-.66, -.02, .75], bob = (i, a = .5) => Math.sin(t * (.4 + i * .07) + i * 1.7) * a, W0 = slim ? [3.2, 1.6 + bob(1, .3), -D] : [B.len * .05, bob(1, .8), -D]; pose('ward', W0, n, bob(2, .02)); WARDS.slice(1).forEach((s, i) => { if (craft[s]?.root.visible) pose(s, [W0[0] + (i ? -1 : 1) * B.b * (i ? 1.0 : 1.05), W0[1] + B.len * (.22 + i * .12) + bob(i + 3, .6), W0[2] - B.b * (.95 + i * .55)], n, bob(i + 4, .02)); });
  const near = D * (tall ? .62 : .50), px = near / focal(), my = slim ? [[-6.5, -4.6, -D * .86], n, .10 + bob(5, .03)] : foeSide ? [[r.width * .30 * px, -r.height * .20 * px, -near], [.70, .10, -.70], -.35] : [[-r.width * (tall ? .16 : .21) * px, -r.height * (tall ? .24 : .19) * px, -near], n, .10 + bob(5, .03)]; pose('me', add(my[0], [0, bob(6, .3), 0]), my[1], my[2]);
  const crew = ['m2', 'm3', 'm4', 'foe', 'f2', 'f3', 'f4']; crew.forEach((s, i) => { const c = craft[s]; if (c && s[0] === 'f' && d.duty.kind === 'shadow') c.root.visible = false; if (!c || !c.root.visible && (s !== 'foe' || d.duty.kind === 'shadow')) return; const enemy = s[0] === 'f', k = enemy ? s === 'foe' ? 0 : +s[1] - 1 : +s[1] - 1; if (!enemy) pose(s, foeSide ? add(my[0], [18 + k * 9, -4 - k * 3, -14 * k]) : add(W0, slim ? [15 + k * 4, 5 + k, -13 - k * 4] : [[-B.b * .62, B.b * .74, -B.b * .98][k - 1], [-6, 7, 12][k - 1] + bob(i, .5), [10, -14, -46][k - 1]]), foeSide ? [.70, .10, -.70] : n, bob(i, .04)); else pose(s, add(W0, slim ? [30 + k * 16, 15 + k * 5 + bob(i, .7), -46 - k * 18] : [B.b * .55 + k * 24 + 26, B.len * .62 + k * 9 + 10 + bob(i, .7), -B.b * 1.6 - k * 26]), [-.60, -.24, .76], .5 + bob(i, .06)); });
  world.update(camera, dt); light(seen.ward.pos); fx.begin(); fx.px.value = pxSize(); fx.eye = view.pos; fx.fwd = view.fwd; for (const s of ['ward', 'ward2', 'ward3', 'me', ...crew]) if (craft[s]?.root.visible) jets({ type: craft[s].id }, seen[s], WARDS.includes(s) ? .8 : .9); moveBits(dt, fx); fx.end();
}

/* ---------- 戦闘中 ---------- */
const TEAL = '#7fe0c4';
/* 目標のひと言。残り時間のすぐ下に出す */
function drawDuty() {
  const w = fight, D = w.duty, L = w.wards || [], up = L.filter(o => o.alive), y = W < 520 ? 59 : 30, b = BRIEF[w.op] || w.sortie; if (!b) return; const x = W / 2; let s = b.short, c = INK;
  if (D.kind === 'guard') { const hp = up.length ? Math.round(up.reduce((a, o) => a + o.hp, 0) / up.length) : 0; s += L.length > 1 ? `  ${$t('duty_38', up.length, L.length)}` : `  ${hp}%`; c = !up.length ? RED : hp < 45 ? '#ff9aa5' : TEAL; } else if (D.kind === 'stop') { s += `  ${$t('duty_39', up.length)}`; c = '#ffc2c9'; } else if (D.kind === 'shadow') { const pc = k => `${Math.round(D.seen[k] / D.need * 100)}%`; s += `  ${$t('duty_40', pc('L'), pc('R'))}`; c = D.away ? TEAL : INK; } else if (D.kind === 'strike') { s += `  ${Math.min(D.need, struck(w))}/${D.need}`; c = '#ffc2c9'; } else if (D.kind === 'clear') s += `  ${$t('duty_39', w.them.filter(o => o.alive).length)}`;
  return [s, c, x, y];
}
/* 守る機体と止める機体の印。画面の外にいる時は、守る機体の方向だけ端に出す。助けを呼んでいる間は drawCry の金色の矢印に任せる */
function drawWards(me) {
  const guard = fight.duty.kind === 'guard', foe = fight.foe, low = H - (touch ? H > W ? 230 : 40 : 60), F = spot(vis(foe).pos), used = F.on ? [[F.x, F.y]] : [], R = gaugeR(), free = (x, y) => { if (used.some(q => Math.abs(q[0] - x) < 96 && Math.abs(q[1] - y) < 64) || Math.abs(Math.abs(x - CX) - R) < 74 && Math.abs(y - 34 - CY) < 60) return false; used.push([x, y]); return true; };      // 相手の札と、速さ・高さの数字に重なる時は名前を出さない
  let edge = !guard;
  for (const o of nearFirst(fight.wards)) {
    if (!o.alive || o === foe) continue; if (o.p.surf) { const p = spot(add(o.pos, [0, o.p.tall, 0])); if (p.on && p.x > 14 && p.x < W - 14 && p.y > 56 && p.y < low) { edge = true; const z = clamp(o.p.b * .5 * focal() / p.z, 0, 40), y = p.y - 7 - z * .4; for (const [w, c] of [[3.6, DIM], [0, RED]]) { g.beginPath(); g.moveTo(p.x, y + 5); g.lineTo(p.x - 4.5, y - 2.5); g.lineTo(p.x + 4.5, y - 2.5); g.closePath(); if (w) { g.lineWidth = w; g.strokeStyle = c; g.stroke(); } else { g.globalAlpha = o.key ? 1 : .6; g.fillStyle = c; g.fill(); g.globalAlpha = 1; } } } continue; } const v = vis(o), p = spot(v.pos), d = len(sub(o.pos, me.pos)), col = o.team ? RED : TEAL, name = o.p.name;
    if (p.on && p.x > 14 && p.x < W - 14 && p.y > 56 && p.y < low) {
      const z = clamp(wingOf(o) * focal() / p.z * .34, 10, 130), y = p.y - z - 9; if (o.team) { corners(p.x, p.y, z, z * .4, 4, 'rgba(4,16,52,.35)'); corners(p.x, p.y, z, z * .4, 2, col); } else { g.beginPath(); g.moveTo(p.x, y + 6); g.lineTo(p.x - 7, y - 1); g.lineTo(p.x, y - 8); g.lineTo(p.x + 7, y - 1); g.closePath(); g.lineWidth = 3; g.strokeStyle = 'rgba(4,16,52,.55)'; g.stroke(); g.fillStyle = col; g.fill(); }
      edge = true; if (!free(p.x, p.y)) continue; text(`${name}  ${U.dist(d)}`, p.x, o.team ? p.y + z + 13 : y - 18, 13.5, { f: KR, c: o.team ? '#ffc2c9' : col }); if (o.hp < 99) { const by = o.team ? p.y + z + 24 : y - 33; g.fillStyle = 'rgba(4,16,52,.6)'; g.fillRect(p.x - 27, by, 54, 6); g.fillStyle = col; g.fillRect(p.x - 26, by + 1, 52 * clamp(o.hp / 100, 0, 1), 4); }
    } else if (!edge && !caller()?.ward) {
      edge = true; const e = edgeOf(p, slimW() ? 20 : 34, 112, low), [x, y] = keepOff(...besideFoe(e.x, e.y, foe, low), 13, 13); g.save(); g.translate(x, y); g.rotate(e.a); g.fillStyle = col; g.strokeStyle = 'rgba(4,16,52,.6)'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(12, 0); g.lineTo(-6, -9); g.lineTo(-6, 9); g.closePath(); g.stroke(); g.fill(); g.restore(); const X = clamp(x - Math.cos(e.a) * 50, 56, W - 56), [tx, ty] = keepOff(X, offGauge(X, clamp(y - Math.sin(e.a) * 32, 104, low)), 36, 17, true); text(name, tx, ty - 8, 14, { f: KR, c: col }); text(U.dist(d), tx, ty + 8, 13, { c: col });
    }
  }
}
/* 出撃の見出し。隊形を見せている間だけ出す */
function drawOpening() { const b = BRIEF[fight.op], s = fight.sortie; if (b) openingWords(b.name, `${b.date}, ${b.place}`); else if (s) openingWords($t('duty_41', s.name), $t('duty_4', wa(AIRCRAFT[s.me].name), s.us)); }

/* ---------- 結果 ---------- */
const lasted = t => { t = Math.round(t); return `${t >= 60 ? $t('duty_17', t / 60 | 0) : ''}${t % 60 || !t ? $t('duty_18', t >= 60 ? ' ' : '', t % 60) : ''}`; };
/* 地上攻撃の結果。[数, 種類] を数えて言う */
const tallyOf = L => { const M = {}; for (const o of L) M[o.p.name] = (M[o.p.name] || 0) + 1; const unit = o => o.p.surf === 'sea' ? $t('duty_13') : o.type === 'span' ? $t('duty_42') : o.type === 'flak' || o.type === 'heavy' ? $t('duty_43') : $t('duty_14'); return Object.entries(M).map(([k, n]) => $t('duty_92', k, n, unit(L.find(o => o.p.name === k)))).join(', '); };
function strikeWhy(w) {
  const d = w.duty, why = w.over.duty?.why, K = w.wards.filter(o => o.key), hit = w.wards.filter(o => !o.alive), left = K.filter(o => o.alive), sea = K.some(o => o.p.surf === 'sea'), span = K.some(o => o.type === 'span'), mine = w.kills.filter(k => k.ward && k.tag === 'me').length, lost = w.us.filter(o => !o.alive).length, s = [];
  if (why === 'struck') s.push(span ? $t('duty_44', struck(w)) : $t('duty_47', lasted(w.t), tallyOf(hit.filter(o => o.key)), sea ? $t('duty_45') : $t('duty_46'))); else s.push(why === 'dead' ? $t('duty_48') : why === 'spent' ? struck(w) ? $t('duty_49', struck(w)) : $t('duty_50') : why === 'passed' ? sea ? $t('duty_51', tallyOf(left)) : $t('duty_54', w.op ? $t('duty_52') : $t('duty_53'), tallyOf(left)) : span ? $t('duty_55') : $t('duty_56', tallyOf(left)));
  const R = w.tape.ords.filter(m => m.by_ === 'me' || m.by === w.me), h = R.filter(m => m.dmg > 0).length; if (R.length) s.push($t('duty_60', R.some(m => m.K.bomb) ? R.some(m => !m.K.bomb) ? $t('duty_57') : $t('duty_58') : $t('duty_59'), R.length, h)); if (mine && w.us.length > 1) s.push($t('duty_61', mine)); const other = hit.filter(o => !o.key); if (other.length) s.push($t('duty_62', tallyOf(other))); if (lost && why !== 'dead') s.push($t('duty_63', lost)); { const b = BRIEF[w.op] || w.sortie; if (!w.over.duty?.ok && b) s.push(b.tip); } return s.join(' ');
}
/* 結果の文。何が決め手だったか、誰が何機落としたか、何機失ったか。失敗した時は次の手がかりを付ける */
function dutyWhy(w) {
  if (w.duty.kind === 'strike') return wa(strikeWhy(w)); if (w.duty.kind === 'shadow') return wa(`${shadowSum(w)[1]}${w.over.duty?.ok ? '' : ` ${BRIEF[w.op].tip}`}`);
  const why = w.over.duty?.why, L = w.wards || [], up = L.filter(o => o.alive), n = L.length, N = L[0]?.p.name, rest = w.them.filter(o => o.alive).length, all_ = $t('duty_64', rollOf(w.them)), got = w.kills.filter(k => k.of.team && k.how !== 'crash'), mine = got.filter(k => k.tag === 'me').length, mate = got.filter(k => k.tag === 'mate').length, lost = w.us.filter(o => !o.alive).length, s = [];
  if (why === 'saved') { s.push(!rest ? $t('duty_65', all_, N) : n > 1 ? $t('duty_68', N, n, up.length === n ? $t('duty_66') : ` ${$t('duty_67', up.length)}`) : $t('duty_69', N)); if (n > 1 && !rest && up.length < n) s.push($t('duty_70', N, up.length)); if (n === 1) { const d = Math.round(100 - L[0].hp); s.push(d < 1 ? $t('duty_71', N) : $t('duty_72', N, d)); } }
  else s.push(why === 'lost' ? n > 1 ? $t('duty_73', N, n) : $t('duty_74', N, lasted(w.over.t)) : why === 'held' ? $t('duty_76', lasted(w.over.t), rest ? $t('duty_75', rollOf(alive(w.them))) : '') : why === 'cleared' ? $t('duty_77', all_) : why === 'stopped' ? $t('duty_78', N, n) : why === 'escaped' ? $t('duty_79', N, up.length) : why === 'time' ? $t('duty_80', rollOf(alive(w.them))) : $t('duty_48'));
  if (mine + mate) s.push($t('duty_83', [mine ? $t('duty_81', mine) : '', mate ? $t('duty_82', mate) : ''].filter(Boolean).join(', '))); if (lost && why !== 'dead') s.push($t('duty_63', lost)); if (!w.over.duty?.ok) s.push(BRIEF[w.op].tip); return wa(s.join(' '));
}
function dutyEnd() {
  if (fight.sortie) { $('replay').hidden = true; $('verdict').textContent = fight.over.duty?.ok ? $t('duty_84') : $t('duty_85'); $('why').textContent = dutyWhy(fight); $('extras').hidden = $('next').hidden = true; $('again').textContent = $t('duty_86'); label($('back'), $t('duty_87')); return; }      // 자유 대전의 지상 공격
  const w = fight, b = BRIEF[w.op], ok = !!w.over.duty?.ok, got = [ok, ...b.extra.map(([, f]) => ok && !!f(w))], was = OPS.log[w.op] || []; if (ok) { OPS.log[w.op] = got.map((v, i) => v || !!was[i]); saveOps(); }
  $('replay').hidden = w.duty.kind === 'shadow' || w.duty.kind === 'strike'; $('verdict').textContent = ok ? got[1] && got[2] ? $t('duty_88') : $t('duty_84') : $t('duty_85'); $('why').textContent = dutyWhy(w); $('extras').innerHTML = b.extra.map(([t], i) => `<li class="${got[i + 1] ? 'ok' : ''}">${t}</li>`).join(''); $('extras').hidden = false; $('again').textContent = $t('duty_89'); label($('back'), $t('duty_90')); const i = OPS_LIST.indexOf(w.op), n = OPS_LIST[i + 1]; $('next').hidden = !ok || !n; $('next').onclick = () => { OPS.id = n; toMenu(); };
}
function plainEnd() { $('replay').hidden = false; $('extras').hidden = $('next').hidden = true; $('again').textContent = $t('duty_91'); label($('back'), $t('duty_87')); }
$('cvDuty').onclick = () => { wake(); swipe(openOps); }; $('opGo').onclick = launchDuty; $('opHome').onclick = () => swipe(() => goPage('cover'));
