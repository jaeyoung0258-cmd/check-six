'use strict';
/* ==================================================================
   編隊戦。誰が誰を狙うか、追われている味方を助けるか、隊形を保つかを決める
   機体の飛ばし方は ai.js のままで、味方の僚機も相手も同じ決まりで動く。僚機だけは自分の命令(w.order)に従う
   画面には依存しない。知らせたいことは w.fx に { k: 'call' } や { k: 'down' } として積む
   任務(w.duty)の決まりは、このファイルの終わりにまとめてある
   ================================================================== */
const SIZES = { '1x1': [1, 1], '2x2': [2, 2], '4x4': [4, 4], '1x2': [1, 2], '2x4': [2, 4] };
/* 隊形。番号ごとに、隊長から見た [右, 上, 後ろ] m */
const SPOT = { 2: [-70, 5, 50], 3: [115, 16, 75], 4: [185, 22, 125] };
const CLOSE = { 2: [-19, 1.5, 13], 3: [21, 2.5, 15], 4: [41, 5, 29] }, FAN = 1.0;      // 始めは翼を寄せて並び、FAN 秒たつと上の間隔へ開く
const ORDER = {
  free: { name: $t('team_1'), say: $t('team_2'), back: $t('team_3') },
  cover: { name: $t('team_4'), say: $t('team_5'), back: $t('team_6') },
  mine: { name: $t('team_7'), say: $t('team_8'), back: $t('team_9') }
};
const alive = L => L.filter(o => o.alive), matesOf = (w, o) => o.team ? w.them : w.us, foesOf = (w, o) => o.team ? w.us : w.them;
const call = (w, k, who, more) => w.fx.push({ k: 'call', what: k, who, t: w.t, ...more });

/* 2機目からを隊形の位置に置く */
function muster(w, q) {
  const n = [q.us || 1, q.them || 1]; Object.assign(w, { team: true, order: 'free', turns: [{ now: 0, t: 0, slot: 'me' }], limit: w.limit + 50 * (Math.max(...n) - 1), pin: 0, orders: [] });
  [w.me, w.foe].forEach((L, side) => {
    const f = horiz(L.f), r = cross(f, UP), k = L.p.engine === 'prop' ? .7 : 1, list = side ? w.them : w.us;
    for (let i = 2; i <= n[side]; i++) { const [x, y, z] = (w.start === 'front' ? CLOSE : SPOT)[i], kind = side && q.duty?.foes?.[i]?.type || L.type, o = makePlane(kind, add(L.pos, add(mul(r, x * k), add([0, y, 0], mul(f, -z * k)))), L.f, L.V); if (kind !== L.type) { o.know = perfAt(o.p, L.pos[1], 4, o.p.tol); w.mixed = w.know.foe; } o.u = L.u; o.n = L.n; o.ai.mode = L.ai.mode; list.push(enlist(o, side, i, q.skill)); w.all.push(o); }
  });
  // 初めの相手は、隊長どうしのほかは横の並び順で決める(経路が交わると味方の前を横切る)。すれ違いは全員が右へよける
  const right = cross(horiz(w.me.f), UP), row = L => L.slice().sort((a, b) => dot(sub(a.pos, w.me.pos), right) - dot(sub(b.pos, w.me.pos), right));
  for (const L of [w.us, w.them]) { const A = row(L.filter(o => o.no > 1)), E = row(foesOf(w, L[0])), F = E.filter(e => e.no > 1), G = F.length ? F : E; L[0].tgt = foesOf(w, L[0])[0]; A.forEach((o, i) => { o.tgt = G[Math.min(G.length - 1, Math.floor(i * G.length / A.length))]; }); }
  for (const o of w.all) Object.assign(o.ai, { pickT: 2 + w.rnd(), pass: 1, side: 1 });
}
/* 隊長。味方は自分が操縦している機体、相手は生き残っている中で番号のいちばん小さい機体 */
function leadOf(w, o) { const L = o.team ? null : w.me.alive ? w.me : null, l = L || matesOf(w, o).find(m => m.alive); return l === o ? null : l || null; }

/* 毎秒10回:後ろを取られている機体を調べ、自分の表的を選ぶ */
function command_(w, dt) { if (w.tick === undefined) ease(w); w.tick = (w.tick || 0) - dt; if (w.tick > 0) return; w.tick += .1; for (const m of w.missiles) if (m.prey && !m.noted) { m.noted = 1; m.prey.foxAt = w.t; } watchSix(w); if (w.duty) runDuty(w); aimNext(w);
  w.foeT = w.foe === w.foe0 ? (w.foeT || 0) + .1 : 0; w.foe0 = w.foe; if (!w.mark || !w.mark.alive || w.foeT > 4) w.mark = w.foe;      // 攻撃を命じた相手。自分の表的が少し揺れただけでは替えない
}
/* 数で劣る時は、撃ってくるミサイルの総数が味方を超えないようにする(積む数は変えない。share は ai.js の spentShare が見る)。odds = 相手の数 ÷ 味方の数
   台本のある任務(w.play, w.duty)だけは、劣る側を丈夫に、多い側をもろくする。모의전 では、機体の丈夫さはいつも同じ */
function ease(w) { const k = w.odds = w.them.length / w.us.length; if (k > 1 && !w.run) { const vet = w.skill === 'vet', told = w.play || w.duty; if (told) for (const o of w.us) o.soft *= vet ? .45 : .85; for (const o of w.them) { if (told) o.soft *= vet ? 2.2 : 1.5; ration(o, 1 / k); } } }
function watchSix(w) {
  for (const p of w.all) {
    let best = null, top = 0; if (p.alive) for (const e of foesOf(w, p)) {
      if (!e.alive) continue; const P = sub(p.pos, e.pos), r = len(P); if (r > 2000 || r < 1) continue; const d = mul(P, 1 / r), aim = between(e.nose, d); if (aim > .62 || between(p.nose, mul(d, -1)) < 1.45) continue;
      const v = 1.7 - aim / .62 - r / 2000 + (e === p.chaser ? .2 : 0); if (v > top) { top = v; best = e; }
    }
    p.chaseT = best ? p.chaseT + .1 : Math.max(0, Math.min(p.chaseT, 1) - .1); p.chaser = best;
  }
}

/* ---------- 誰を狙うか ---------- */
/* o にとっての e の狙いやすさ。近い・正面にいる・味方を追っている相手ほど高く、もう味方が付いている相手は低い */
function appeal(w, o, e) {
  const P = sub(e.pos, o.pos), r = len(P) || 1, d = mul(P, 1 / r), off = between(o.nose, d), mates = matesOf(w, o), lead = leadOf(w, o), share = Math.ceil(alive(mates).length / Math.max(1, alive(foesOf(w, o)).length)); let v = -Math.min(r, 7000) / 1700 - off * .75 + between(e.nose, mul(d, -1)) * .25, n = 0, save = 0;
  for (const m of mates) if (m !== o && m.alive) { if (markOf(w, m) === e) n++; if (m.chaser === e) save = Math.max(save, (m === lead ? 1.2 : .9) * (r < 3000 ? 1 : .4)); }
  v -= n >= share ? 1.3 + (n - share) * .6 : n * .25; v += save * (o.team && o.skill !== 'vet' ? .45 : 1); if (o.chaser === e) v += 1.3; if (e === o.tgt) v += .5;
  if (e.ai.raid) v += 1.1;                    // 守る機体を襲っている相手
  if (!o.team) { if (w.order === 'mine' && e === w.mark && o === guardOf(w)) v += 2.8; if (w.order === 'cover' && w.me.alive && o === guardOf(w)) v += w.me.chaser === e ? 4 : e.tgt === w.me && e !== w.foe && !e.ai.rest_ ? 2 : 0; }
  return v;
}
/* 命令を受けて動く僚機。番号のいちばん小さい1機だけで、残りは空いた相手と戦い続ける(全機を呼ぶと、残りの相手が野放しになる) */
const guardOf = w => w.us.find(o => o !== w.me && o.alive);
/* 狙いを替える。前の相手に合わせていた考えは捨てる */
function setMark(o, e) {
  if (o.tgt === e) return; o.tgt = e; const a = o.ai; if (e && e.ward) { a.leg = 1; a.legT = 0; } Object.assign(a, { plan: null, wait: 0, lock: 0, aimed: 0, hunt: 0, over: 0, shot: 0, blind: 0, lost: 0, side: 0, side2: 0 }); if (!e || a.mode === 'merge' || a.mode === 'fight') return;
  a.t = 0; a.mode = between(o.nose, norm(sub(e.pos, o.pos))) < 1 ? 'dive' : 'run';
}
function pick(w, o) {
  if (o.ai.raid) { const W = nearWard(w, o); if (W) { if (W !== o.tgt) setMark(o, W); o.ai.rest_ = 0; return; } }
  let L = alive(o.team ? foesOf(w, o) : w.prey[0]); if (w.net && o.team) L = L.filter(e => !e.net);      // ふたりで飛ぶ時は、預かっている人だけを狙う(duo.js)
  const guard = !o.team && w.order === 'cover' && w.me.alive && o === guardOf(w);
  if (guard) L = L.filter(e => w.me.chaser === e || o.chaser === e || e.tgt === w.me || len(sub(e.pos, w.me.pos)) < 3200 || (len(sub(e.pos, o.pos)) < 1000 && between(o.nose, norm(sub(e.pos, o.pos))) < .6));
  let best = null, top = -1e9; for (const e of L) { const v = appeal(w, o, e); if (v > top) { top = v; best = e; } } if (best !== o.tgt) setMark(o, best);
  o.ai.rest_ = best && o.team && w.odds > 1 ? stepBack(w, o, best) : 0;
}
/* 多い側は、1機に対して1機ずつかかる。残りは離れて機会を待つ。ベテランは、かかっている味方が3秒追われたら助けに入る */
function stepBack(w, o, e) {
  const a = o.ai, was = a.rest_; a.stood = was ? (a.stood || 0) + 1 : 0; const vet = o.skill === 'vet'; if (alive(w.them).length <= alive(w.us).length || o.chaser || !o.tgt || a.stood > (vet ? 11 : 24) || (vet && w.t > w.limit * .45)) return 0; const mine = appeal(w, o, e); for (const m of w.them) if (m !== o && m.alive && m.tgt === e && !m.ai.rest_) { if (m.chaser === e && vet && m.chaseT > 3) return 0; if (appeal(w, m, e) > mine - (vet ? .35 : .9)) return 1; } return 0;
}
/* 相手のまわりを少し高く大きく回る */
function hover(w, o, t, dt) {
  const R = (o.p.engine === 'prop' ? 900 : 1500) * (.85 + .14 * o.no), P = sub(o.pos, t.pos), r = Math.hypot(P[0], P[2]) || 1, out = [P[0] / r, 0, P[2] / r], side = o.no % 2 ? 1 : -1, K = SKILL[o.skill], s = aimAt(o, t, 0), arms = {}, wide = aloof(o, t, w, dt, false), away = o.msl || w.missiles.length ? dodge(o, w, dt, o.skill === 'vet', arms) : null;
  if (wide) return wide; if (away) return Object.assign(command(o, away, false, s, K, t), arms); const miss = missAny(w, o); if (miss) return command(o, { D: norm(add(o.nose, mul(miss, .7))), top: 99 }, false, s, K, t);
  const D = norm(add(mul(cross(UP, out), side), add(mul(out, clamp((R - r) / R * 1.8, -1.2, 1)), [0, clamp((t.pos[1] + 120 + 150 * o.no - o.pos[1]) / 900, -.35, .35), 0]))); return command(o, { D, top: Math.max(2, o.nSus), thr: 1 }, false, s, K, t);
}

/* ---------- 1機の操縦 ---------- */
function wingPilot(o, w, dt) {
  if (w.duty?.kind === 'shadow') return keep(w, o, w.wards[0], dt, STAND.mate);
  const a = o.ai, vet = o.skill === 'vet', c = o.chaser, lead = leadOf(w, o); a.pickT = (a.pickT || 0) - dt; if (o.late) return closeIn(w, o, dt); if (w.pair) { const q = pairWing(w, o, dt); if (q) return q; }
  // 後ろの相手に気付くまでの間。新米は遅く、時々まったく気付かない
  if (c && c !== o.tgt && !(a.raid && o.chaseT < w.duty.nerve)) { if (a.six !== c) { a.six = c; a.notice = vet ? .5 + w.rnd() * .7 : w.rnd() < .3 ? 5 : 1.4 + w.rnd() * 2; } a.notice -= dt; if (a.notice <= 0) { setMark(o, c); a.pickT = 2.5 + w.rnd(); } } else if (!c) a.six = null;
  if (!o.tgt || !o.tgt.alive || a.pickT <= 0) { pick(w, o); a.pickT = .7 + w.rnd() * .6; }
  if (!o.team) report(w, o, dt); if (w.duty?.kind === 'strike' && o.tgt && onSurf(o.tgt)) return wingStrike(w, o, o.tgt);
  const near = alive(foesOf(w, o)).reduce((m, e) => Math.min(m, len(sub(e.pos, o.pos))), 1e9);
  if (lead && ((!w.hot && near > 1500) || !o.tgt)) return keep(w, o, lead, dt);
  if (!o.tgt) return { L: mad(UP, o.f, -o.f[1]), fire: false, thr: .8 };
  if (!w.hot) { const m = missAny(w, o); if (m) return command(o, { D: norm(add(o.nose, mul(m, .8))), top: 99, thr: 1 }, false, aimAt(o, o.tgt, 0), SKILL[o.skill], o.tgt); }      // 新米はすれ違うまでよけないので、ここで見る
  if (a.rest_ && w.hot && !o.chaser) return w.run ? leash(w, o, hover(w, o, w.me.alive ? w.me : o.tgt, dt)) : hover(w, o, o.tgt, dt);
  if (w.duty && w.hot && !c) { const r = len(sub(o.tgt.pos, o.pos)); if (r > (a.gone ? 2300 : 3300) && !o.slash) { a.gone = 1; if (a.mode === 'run' || a.mode === 'up' || a.mode === 'dive') { a.mode = 'dive'; a.t = 0; } return goTo(w, o, o.tgt, r, dt); } a.gone = 0; }      // 任務では、離れすぎたら戦いに戻る
  const q = foePilot(o, o.tgt, w, dt); if (q.fire && (o.tgt.lull || inTheWay(w, o))) q.fire = false; return w.run && o.team ? leash(w, o, q) : q;
}
/* 隊形の位置へ寄せて飛ぶ。ミサイルが来れば避ける */
function keep(w, o, L, dt, at) {
  const [x, y, z] = at || (w.start === 'front' && w.now < FAN ? CLOSE : SPOT)[o.no] || [120, 10, 80], k = (o.p.engine === 'prop' ? .7 : 1) * (w.hot ? 1.6 : 1), f = L.f, r = cross(horiz(f), UP), P = add(L.pos, add(mul(r, x * k), add([0, y, 0], mul(f, -z * k)))), d = sub(P, o.pos), s = aimAt(o, L, 0), K = SKILL[o.skill], arms = {}, away = o.msl || w.missiles.length ? dodge(o, w, dt, o.skill === 'vet', arms) : null;
  if (away) return Object.assign(command(o, away, false, s, K, L), arms); if (w.missiles.some(m => m.tgt === o && m.awake)) { const q = aloof(o, o.tgt || w.foe, w, dt); if (q) return q; }
  const miss = missAny(w, o); if (miss) return command(o, { D: norm(add(o.nose, mul(miss, .5))), top: 5 }, false, s, K, L);
  const dv = L.V + clamp(dot(d, f) / 4, -45, 70) - o.V, D = norm(sub(add(P, mul(f, L.V * 3)), o.pos)); return command(o, { D, top: Math.max(3, Math.abs(L.n) + 1.5), thr: clamp(L.thr * .8 + dv / 22, .05, 1), brake: dv < -16 ? 1 : 0 }, false, s, K, L);
}
/* 撃つ先に味方がいる */
function inTheWay(w, o) { const far = o.tgt ? len(sub(o.tgt.pos, o.pos)) + 120 : 1500; return matesOf(w, o).some(m => { if (m === o || !m.alive) return false; const P = sub(m.pos, o.pos), r = len(P); return r < far && between(o.nose, mul(P, 1 / (r || 1))) < .02 + 9 / Math.max(30, r); }); }
/* ミサイルは、同じ相手へ隊から1発ずつ。続けざまには撃たない。数で勝る側は、始まってすぐには撃たない。遠くから始めた時は、熱を追う方だけ、初めてすれ違うまでと、その後しばらくは撃たない */
function clearToFire(w, o, t) { if (t.lull) return false; if (t.ward && (w.t < (w.pass || 0) + w.duty.quiet || w.t - (t.foxAt ?? -99) < 11)) return false; const many = o.team && w.odds > 1; if (many && (w.bvr && !o.msl?.K.radar ? !w.met || w.t < w.met + 12 : w.t < (w.pass || 0) + 12)) return false; return !w.missiles.some(m => m.tgt === t && m.by.team === o.team) && w.t - (t.foxAt ?? -99) > (o.skill === 'vet' ? 3.5 : 5) * (many ? 3 : 1) && !inTheWay(w, o); }
/* 2秒以内にぶつかりそうな機体があれば、離れる向き */
function missAny(w, o) { let best = null, top = 1700; for (const t of w.all) if (t !== o && t.alive) { const r = len(sub(t.pos, o.pos)); if (r < top && (t.team !== o.team || r < 500)) { const m = missOf(o, t); if (m) { best = m; top = r; } } } return best; }
/* どの組も離れ始めるまでが、初めのすれ違い */
function gapOf(w) { let m = 1e9; for (const a of w.us) for (const b of w.them) if (a.alive && b.alive) m = Math.min(m, len(sub(a.pos, b.pos))); return m; }

/* 僚機からの知らせ。同じ話を続けない */
function report(w, o, dt) {
  const R = o.told || (o.told = { help: 0, six: 0, on: false }); R.help -= dt; R.six -= dt;
  if (w.hot && !R.on) { R.on = true; if (w.start === 'front') call(w, 'engage', o); }
  if (o.chaser && o.chaseT > 2.2 && R.help <= 0 && len(sub(o.chaser.pos, o.pos)) < 1300) { R.help = 14; R.sos = 1; call(w, 'help', o, { on: o.chaser }); }
  if (R.sos && !o.chaser && o.chaseT <= 0) { R.sos = 0; call(w, 'safe', o); }
  const me = w.me, e = me.chaser; if (me.alive && e && me.chaseT > .5 && R.six <= 0 && len(sub(e.pos, me.pos)) < 1500 && w.us.find(m => m.alive && m !== me) === o) { for (const m of w.us) if (m.told) m.told.six = 9; call(w, 'six', o, { on: e }); }
}

/* ---------- 自分の表的・命令・乗り換え ---------- */
const viewOf = (w, e) => { const P = sub(e.pos, w.me.pos), r = len(P) || 1; return { r, off: between(w.me.nose, mul(P, 1 / r)) }; };
function setFoe(w, e, pin = 0) { if (!e || e === w.foe) return; w.foe = e; w.pin = pin; w.want = 0; if (w.mixed) w.know.foe = e.know || w.mixed; w.fx.push({ k: 'mark', on: e }); }
/* 表的は、機首の近くにいる相手へ自動で移る。T で選んだ直後は動かさない */
function aimNext(w) {
  const A = alive(w.prey[0]), me = w.me; if (!A.length || !me.alive) return; w.pin = Math.max(0, w.pin - .1);
  const cost = e => { const v = viewOf(w, e); return v.off + v.r / 1700 - (e === me.chaser && v.r < 1100 ? .25 : 0) - (e.ai.raid ? .35 : 0); }, b = A.reduce((x, e) => cost(e) < cost(x) ? e : x);
  if (!w.foe.alive) { w.gone = (w.gone || 0) + .1; if (w.gone > .8) { w.gone = 0; setFoe(w, b); } return; }
  if (w.pin > 0 || b === w.foe || cost(b) > cost(w.foe) - .55 || (me.msl && me.msl.lock > .3 && viewOf(w, w.foe).off < .3)) { w.want = 0; return; }
  w.want = w.wanted === b ? (w.want || 0) + .1 : .1; w.wanted = b; if (w.want > .45) setFoe(w, b);
}
/* 次の表的。機首に近い順に、まだ見ていない相手へ回す */
function nextFoe(w) {
  const A = alive(w.prey[0]).sort((a, b) => viewOf(w, a).off - viewOf(w, b).off); if (A.length < 2) return !A.length || A[0] === w.foe ? false : (setFoe(w, A[0], 6), true);
  if (!w.been || w.now - w.beenT > 3) w.been = []; w.beenT = w.now; w.been.push(w.foe); let e = A.find(x => !w.been.includes(x)); if (!e) { w.been = [w.foe]; e = A.find(x => x !== w.foe); } setFoe(w, e, 7); return true;
}
function giveOrder(w, k) { if (!w.team || !w.us.some(o => o !== w.me && o.alive)) return false; w.order = k; w.mark = w.foe; w.orders.push({ t: w.t, k }); for (const o of w.us) if (o !== w.me) o.ai.pickT = 0; return true; }
/* 撃墜されたら、番号のいちばん小さい僚機を引き継ぐ */
function takeOver(w) {
  const old = w.me, n = w.us.find(o => o.alive); if (!n || old.alive || w.over) return null;
  Object.assign(n, { tag: 'me', assist: old.assist, move: null, sx: 0, sy: 0, cu: flat(UP, n.f), hold: 0 }); w.me = n; w.turns.push({ now: w.now, t: w.t, slot: n.slot }); const A = alive(w.prey[0]); w.pin = 0; w.gone = 0;
  const e = n.chaser || (n.tgt && n.tgt.alive ? n.tgt : A.reduce((x, y) => viewOf(w, y).r < viewOf(w, x).r ? y : x, A[0])); if (e) { w.foe = e; w.pin = 3; if (w.mixed) w.know.foe = e.know || w.mixed; } return n;
}

/* ---------- 決着 ---------- */
function countUp(w) {
  for (const o of w.all) if (!o.alive && !o.down) {
    o.down = Math.max(.01, w.t); const h = o.hitBy && w.t - o.hitBy.t < 15 ? o.hitBy : null, by = h ? h.by : o.chaser, how = h ? h.how : 'ground'; if (by && how !== 'crash') by.kills++;
    const k = { t: w.t, now: w.now, of: o, by: how === 'crash' && !h ? null : by, tag: by ? by.tag : '', how, me: o === w.me, d: by ? len(sub(by.pos, o.pos)) : 0, m: h && h.m, why: o.why, chased: o.chaseT }; if (o.ward) { k.ward = true; o.spin = .26 * (o.no % 2 ? 1 : -1); } w.kills.push(k); w.fx.push({ k: 'down', kill: k }); for (const p of w.all) if (p.tgt === o) p.ai.pickT = Math.min(p.ai.pickT || 0, .5 + w.rnd() * .6);
  }
  if (w.duty) return closeDuty(w);
  const a = alive(w.us), b = alive(w.them); if (a.length && b.length && w.t < w.limit) return; const hp = L => L.reduce((s, o) => s + Math.max(0, o.hp), 0) / L.length;
  w.over = { win: !!a.length && !b.length, lose: !a.length && !!b.length, both: !a.length && !b.length, t: w.t, pts: (a.length / w.us.length - b.length / w.them.length) * 40 + (hp(w.us) - hp(w.them)) * .15 };
}
/* 相手の顔ぶれ。型が混ざる時は、型ごとに数える */
const rollOf = L => { const M = {}; for (const o of L) M[o.p.name] = (M[o.p.name] || 0) + 1; return Object.entries(M).map(([k, n]) => $t('team_10', k, n)).join(', '); };
/* 呼び名。自分は w.me なので、乗り換えた後は番号の方の機体が「나」になる */
const whoIs = (w, o) => o.nick ? o.nick : onSurf(o) ? o.p.name : o.ward ? o.p.name + (w.wards.length > 1 ? ` ${$t('team_11', o.no)}` : '') : o.team ? w.them.length > 1 ? $t('team_12', o.no) : $t('team_13') : o === w.me ? $t('team_14') : $t('team_11', o.no);
/* 記録の時刻 now に自分が乗っていた機体の slot */
const seatAt = (w, now) => { let s = 'me'; for (const q of w.turns || []) if (q.now <= now) s = q.slot; return s; };
const seated = (w, now) => w.all.find(o => o.slot === seatAt(w, now));

/* ==================================================================
   任務。duty = { id, kind, T, ward, foes, hunters, soft }
   kind: 'shadow' 撃たずに両横へ並んで確かめる(station.js) / 'guard' 守る機体を T 秒もたせる / 'hold' T 秒持ちこたえる / 'stop' T 秒までに止める機体をすべて落とす / 'clear' T 秒までに全滅させる
   ward: { type, n, right, up, ahead, head, V, climb, top, tough } 隊長(自分)から見た位置 m と、自分の針路からの角度(度・右回り)、速さ m/s、上昇角(度)、上がる高さ(始めからの差 m)、丈夫さの倍率
   foes: { 番号: { far, right, up, V, late, skill, soft, type } } 相手ごとの始まりの位置のずれ。late は後から来る組で、近づくまでは別行動。type は2番機から後ろを別の型にする時(w.mixed は、その時の隊長の型の性能)
   hunters: 守る機体を同時に襲う数  nerve: 襲う側が、追われても離れない秒数  quiet: 守る機体にミサイルを撃ち始めるまでの秒数  slash: 相手は一撃離脱だけで攻め、この距離 m まで離れて向き直る  deck: 相手がこれより下へは降りない高度 m  mates: 僚機の腕(書かなければ相手と同じ)  soft: [味方, 相手] の傷みやすさの倍率
   ================================================================== */
const ROW = [[0, 0, 0], [1.5, -.12, .9], [-1.5, .12, 1.1]];                                  // 守る機体・止める機体の並び。翼幅を単位にした、先頭から見た [右, 上, 後ろ]
function commission(w, q) {
  const d = w.duty = { hunters: 2, nerve: 1.5, quiet: 14, ...q.duty, state: '', why: '' }, me = w.me, f = horiz(me.f), r = cross(f, UP); w.limit = d.T; w.raidT = 0;
  if (d.ward) {
    const W = d.ward, team = d.kind === 'stop' || d.raid ? 1 : 0, h = (W.head || 0) * DEG, g = norm(add(mul(f, Math.cos(h)), mul(r, Math.sin(h)))), gr = cross(g, UP), p0 = add(me.pos, add(mul(r, W.right || 0), add([0, W.up || 0, 0], mul(f, W.ahead || 0))));
    for (let i = 0; i < (W.n || 1); i++) {
      const b = AIRCRAFT[W.type].b, [x, y, z] = ROW[i], o = makePlane(W.type, add(p0, add(mul(gr, x * b), add([0, y * b, 0], mul(g, -z * b)))), g, W.V);
      Object.assign(o, { team, no: i + 1, skill: '', slot: i ? 'ward' + (i + 1) : 'ward', tag: 'ward', ward: true, soft: 1 / (W.tough || 1), thr: .8, nAv: 1.6, nSus: 1.2, route: { head: Math.atan2(g[0], -g[2]), V: W.V, h: o.pos[1] + (W.top || 0), climb: (W.climb || 0) * DEG, ph: 1.3 + w.rnd() * 2 } });
      w.wards.push(o); w.all.push(o);
    }
    w.prey = team ? [[...w.them, ...w.wards], w.us] : [w.them, [...w.us, ...w.wards]];
  }
  for (const [no, F] of Object.entries(d.foes || {})) { const o = w.them[no - 1], b = horiz(o.f), s = cross(b, UP); if (!o) continue; o.pos = add(o.pos, add(mul(b, -(F.far || 0)), add(mul(s, F.right || 0), [0, F.up || 0, 0]))); if (F.V) o.V = F.V; if (F.late) o.late = true; if (F.skill) o.skill = F.skill; }
  if (d.mates) for (const o of w.us) if (o !== me) o.skill = d.mates;
  if (d.kind === 'shadow') beginShadow(w); if (d.kind === 'strike') beginStrike(w);
  if (d.kind === 'stop') { w.hot = true; w.pass = 0; w.foe = w.wards[0]; for (const o of w.us) if (o !== me) { o.tgt = w.wards[Math.min(w.wards.length - 1, o.no - 1)]; o.ai.mode = 'dive'; o.ai.pickT = 6; } }
}
/* 装備と腕が決まった後の調整 */
function fallIn(w) { const d = w.duty, [a, b] = d.soft || [1, 1]; for (const o of w.us) o.soft *= a; for (const o of w.them) { o.soft *= b * (d.foes?.[o.no]?.soft || 1); if (d.foes?.[o.no]?.skill) o.soft *= (o.skill === 'vet' ? 1 : 1.15) / (w.skill === 'vet' ? 1 : 1.15); if (d.msl !== undefined && o.msl) o.msl.n = d.msl; if (d.slash) o.slash = d.slash; if (d.deck) o.deck = d.deck; } }

/* 針路をゆるく蛇行しながら飛ぶ。傷つくほど遅くなり、山が近ければ上へ避ける */
function ferry(o, w, dt) {
  const R = o.route, wv = R.wv || .105, amp = R.amp || .13, t = w.now + R.ph, h = R.head + amp * (Math.sin(t * wv) - Math.sin(R.ph * wv)), hd = amp * wv * Math.cos(t * wv) + (R.turn || 0), V = R.V * (.80 + .20 * o.fit.engine) * (.9 + .1 * o.hp / 100) * (w.run && o.ward && w.me.alive ? 1 - .34 * smooth((len(sub(o.pos, w.me.pos)) - 900) / 1400) : 1);      /* 連続出撃では、遠く離されている間だけ少し緩めて、追い付くだけの時間を短くする */
  if (R.turn) R.head += R.turn * dt;
  o.V += clamp(V - o.V, -3, 3) * dt; let top = R.h; for (const s of R.hug ? [2, 5, 9, 14] : [3, 8]) { const q = mad(o.pos, o.f, o.V * s); top = Math.max(top, groundAt(q[0], q[2]) + (R.hug || 260)); } const want = clamp((top - o.pos[1]) / (o.V * 5), -.10, R.climb || .16), g = clamp(want, o.f[1] - .05 * dt * 2, o.f[1] + .05 * dt * 2), c = Math.sqrt(1 - g * g);
  const f = o.f = [Math.sin(h) * c, g, -Math.cos(h) * c], bank = Math.atan2(o.V * hd, G0); o.u = spin(flat(UP, f), f, bank); o.cu = flat(UP, f); o.n = 1 / Math.cos(bank); o.w = 0; o.aoa = .035; o.nose = norm(mad(f, o.u, .035)); o.thr = .8; o.M = o.V / soundV(o.pos[1]); o.Vs = o.V * .55; o.age++;
  o.pos = mad(o.pos, f, o.V * dt); o.ground = groundAt(o.pos[0], o.pos[2]); if (o.pos[1] <= o.ground + 2) { o.pos[1] = o.ground + 2; o.alive = false; o.crashed = true; }
}
/* 大きな機体の被弾。1発では落ちず、部位の傷みは見た目と速さにだけ効く */
function dent(w, o, by, R, zone) {
  if (w.net && R.raw === undefined && w.net.on.hit(w, o, by, R, zone)) return;
  const d = R.raw ?? R.dmg * o.p.hard * o.soft * (.65 + .7 * w.rnd()), F = o.fit, k = zone === 'body' || zone === 'pilot' ? 'engine' : zone; o.hp -= d; o.took[zone] = (o.took[zone] || 0) + 1; F[k] = Math.max(.35, F[k] - d / 70); if (w.rnd() < .010 * (1 + 2 * R.he)) o.fire = 1; if (o.hp <= 0) { o.hp = 0; o.why = o.fire ? 'fire' : 'blast'; } o.hitBy = { by, how: 'gun', t: w.t };
}
function smolder(w, o, dt) { o.burned += dt; o.hp -= .9 * dt; if (w.rnd() < .10 * dt) o.fire = 0; if (o.hp <= 0) { o.hp = 0; o.why = 'fire'; } }      // 火は消し止めることが多い
/* 大きな機体との接触。戦闘機は落ち、相手も大きく傷む */
function bump(w) {
  for (const o of w.wards) if (o.alive) for (const a of [...w.us, ...w.them]) {
    if (!a.alive || gone(a) || a.net || o.net) continue; const d = sub(a.pos, o.pos); if (dot(d, d) > (o.p.b * .6) ** 2 + 400) continue; const H = o.p.hull, x = dot(d, o.nose), y = dot(d, o.u), z = Math.abs(dot(d, cross(o.nose, o.u))), m = a.p.b * .25; if (Math.abs(y) > H.body[3] + 2.2) continue;
    if (!(z < H.body[4] + m && x > H.body[0] - 3 && x < H.body[1] + 3) && !(z < o.p.b / 2 + 1 && x < H.wing[0] + H.wing[1] * z + 3 && x > H.wing[2] + H.wing[3] * z - 3)) continue;
    if (w.run && (a.bumpT > w.t || ram(w, a, o))) continue; a.hp = 0; a.why = 'crash'; a.hitBy = { by: o, how: 'crash', t: w.t }; o.hp = Math.max(0, o.hp - 45 * o.soft); o.fit.engine = Math.max(.35, o.fit.engine - .3); if (o.hp <= 0) { o.why = 'crash'; o.hitBy = { by: a, how: 'crash', t: w.t }; } w.fx.push({ k: 'boom', pos: a.pos });
  }
}

const nearWard = (w, o) => { let b = null, top = 1e9; for (const e of w.wards) if (e.alive && e.team !== o.team) { const r = len(sub(e.pos, o.pos)); if (r < top) { top = r; b = e; } } return b; };
/* 遠い相手の少し先、少し高い所へ向かう */
function goTo(w, o, t, r, dt) {
  const s = aimAt(o, t, 0), K = SKILL[o.skill], arms = {}, away = o.msl || w.missiles.length ? dodge(o, w, dt, o.skill === 'vet', arms) : null; if (away) return Object.assign(command(o, away, false, s, K, t), arms); const miss = missAny(w, o); if (miss) return command(o, { D: norm(add(o.nose, mul(miss, .7))), top: 99 }, false, s, K, t);
  const T = Math.min(16, r / Math.max(120, o.V)), D = norm(sub(add(mad(t.pos, t.f, t.V * T * .7), [0, Math.min(500, r * .07), 0]), o.pos)); return command(o, { D, top: between(D, o.nose) > .9 ? Math.min(o.nAv, Math.max(4.5, o.nSus + 1.5)) : Math.max(2, o.nSus), thr: 1 }, false, s, K, t);
}
/* 後から来る組は、近づくまで別に動く */
function closeIn(w, o, dt) {
  const L = w.prey[1].filter(e => e.alive); let t = null, top = 1e9; for (const e of L) { const r = len(sub(e.pos, o.pos)); if (r < top) { top = r; t = e; } } if (!t) return { L: mad(UP, o.f, -o.f[1]), fire: false, thr: .8 };
  if (top < 3900) { for (const m of w.them) if (m.late && len(sub(m.pos, o.pos)) < 1500) { m.late = false; m.ai.mode = m.tactic === 'energy' ? 'dive' : 'fight'; m.ai.t = 0; m.ai.pickT = 0; } if (!w.waved || w.t - w.waved > 12) { w.waved = w.t; call(w, 'wave', o); } }
  return goTo(w, o, t, top, dt);
}
/* 守る機体を襲う役を配る。いつも hunters 機までが向かい、追われた機体は外れて、空いている機体が代わる */
function runDuty(w) {
  if (w.run) return runTick(w);                // 連続出撃(run.js)
  if (w.duty.kind === 'shadow') return shadowTick(w);      // 식별(station.js)
  const d = w.duty, W = w.wards.filter(o => o.alive); w.raidT -= .1; if (d.kind !== 'guard' || !W.length) return;
  for (const o of W) {                        // 襲われ始めたら知らせる
    o.told_ = Math.max(0, (o.told_ || 0) - .1); if (o.told_) continue; const e = w.them.find(e => e.alive && e.tgt === o && (P => len(P) < 1700 && between(e.nose, norm(P)) < .5)(sub(o.pos, e.pos))); if (e && w.hot) { o.told_ = 10; call(w, 'ward', o, { on: e }); }
  }
  if (w.raidT > 0) return; w.raidT = .5; const E = w.them.filter(e => e.alive && !e.late);
  for (const e of E) if (e.ai.raid && e.chaser && e.chaseT > d.nerve + 1.5) { e.ai.raid = 0; e.ai.shy = w.t + 5 + 4 * w.rnd(); }
  let n = E.filter(e => e.ai.raid).length; const free = E.filter(e => !e.ai.raid && !e.chaser && !(e.ai.shy > w.t)).sort((a, b) => len(sub(a.pos, nearWard(w, a).pos)) - len(sub(b.pos, nearWard(w, b).pos)));
  while (n < d.hunters && free.length) { const e = free.shift(); e.ai.raid = 1; e.ai.pickT = 0; n++; }
}
/* 任務の決着 */
function closeDuty(w) {
  if (w.run) { if (!w.us.some(o => o.alive) && !homeIn(w)) w.over = { win: false, lose: true, both: false, t: w.t, pts: -50, duty: { ok: false, why: 'dead' } }; return; }
  const d = w.duty, us = alive(w.us).length, them = alive(w.them).length, W = alive(w.wards).length, late = w.t >= w.limit; let ok = null, why = '';
  if (d.kind === 'guard') { if (!W) [ok, why] = [false, 'lost']; else if (!them) [ok, why] = [true, 'saved']; else if (!us) [ok, why] = [false, 'dead']; else if (late) [ok, why] = [true, 'saved']; }
  else if (d.kind === 'stop') { if (!W) [ok, why] = [true, 'stopped']; else if (!us) [ok, why] = [false, 'dead']; else if (late) [ok, why] = [false, 'escaped']; }
  else if (d.kind === 'shadow') [ok, why] = shadowEnd(w, W, us, late); else if (d.kind === 'strike') [ok, why] = strikeEnd(w, us, late);
  else if (d.kind === 'hold') { if (!us) [ok, why] = [false, 'dead']; else if (!them) [ok, why] = [true, 'cleared']; else if (late) [ok, why] = [true, 'held']; }
  else if (!them) [ok, why] = [true, 'cleared']; else if (!us) [ok, why] = [false, 'dead']; else if (late) [ok, why] = [false, 'time'];
  if (ok === null) return; d.state = ok ? 'ok' : 'fail'; d.why = why; w.over = { win: ok, lose: !ok, both: false, t: w.t, pts: ok ? 50 : -50, duty: { ok, why } };
}
