'use strict';
/* ==================================================================
   人とつないで遊ぶ画面。待合室(だれがいるか、機体、条件)、맞대결の判の始まりと終わり・点・相手に掛けた輪、함께 출격の組と組の間・見守り・終わり
   決まりは versus.js(맞대결)と duo.js(함께 출격)、卓の進みは table.js、つなぎ方は wire.js
   S.net 人の卓  S.bot 연습 상대との卓  S.T いま見ている方の卓
   ================================================================== */
const MEET = (() => {
const S = { net: null, bot: null, T: null, state: '', share: null, away: false, auto: {}, end: null, seen: '', tip: 0, asked: 0, rounds: 0, picked: null, spec: 0, askAt: 0, askN: 0, head: '', note: '', bad: '' };
const CALLS = [$t('meet_1'), $t('meet_2'), $t('meet_3'), $t('meet_4'), $t('meet_5'), $t('meet_6'), $t('meet_7'), $t('meet_8'), $t('meet_9'), $t('meet_10'), $t('meet_11'), $t('meet_12')], BOTS = [$t('meet_13'), $t('meet_14')], PALS = [$t('meet_15')];
const own = { name: '', no: -1, era: 2, arms: 1, ride: {}, duo: 0, wing: {}, best: 0 }; try { const d = JSON.parse(localStorage.getItem('dogfight-meet') || '{}'); if (typeof d.name === 'string') own.name = TABLE.clean(d.name, 8); if (CALLS[d.no]) own.name = CALLS[own.no = d.no]; if (TABLE.HALLS[d.era]) own.era = d.era; if (d.ride && typeof d.ride === 'object') for (const [e, id] of Object.entries(d.ride)) if (TABLE.HALLS[e]?.L.includes(id)) own.ride[e] = id; own.arms = d.arms === 0 ? 0 : 1; own.duo = d.duo ? 1 : 0; own.best = +d.best || 0; if (d.wing && typeof d.wing === 'object') for (const [e, id] of Object.entries(d.wing)) if (TABLE.rides(e).includes(id)) own.wing[e] = id; } catch {}
const keep = () => { try { localStorage.setItem('dogfight-meet', JSON.stringify(own)); } catch {} }; if (!own.name) { own.no = Math.floor(Math.random() * CALLS.length); own.name = CALLS[own.no]; keep(); }      // 1度付けた名前は、次に開いた時も同じ。no: 自分で付けていない時の番号(言語を替えると、呼び名もその言語になる)
const planeOf = (e, duo = own.duo) => duo ? own.wing[e] || TABLE.rides(e)[0] : own.ride[e] || TABLE.HALLS[e].L[0], who = () => ({ name: own.name, plane: planeOf(own.era), paint: prefs.paint || '', era: own.era, duo: own.duo }), isDuo = () => S.T ? !!S.T.options()[3] : !!own.duo, wide = id => wa(AIRCRAFT[id].name);

/* ---------- 部屋に入る、出る ---------- */
const hooks = { load, place, busy: () => mode !== 'menu', begin: launch, pave, spot: R => PLACES[eraOf(R).at], wave, placed, extra: w => w.run ? { v: [Math.round(w.run.score), w.run.kills] } : null, alone, lost, over(M) { if (M.m) return overDuo(M); if (mode === 'menu' || mode === 'end') { curtain(false); staged = ''; } S.end = M; if (fight?.net && !fight.over) fight.over = { win: M.L[1] === M.S[S.T.seat()][3], lose: M.L[1] >= 0 && M.L[1] !== M.S[S.T.seat()][3], both: M.L[1] < 0, t: fight.t, pts: 0, left: 1 }; show(); }, change: show };
async function open_() {
  goPage('meet'); S.state = 'wait'; dress_(); show(); const ok = await WIRE.open(); if (page !== 'meet') return; if (!ok) { S.state = 'off'; return show(); }
  await sitDown(0);
}
/* 席がいっぱいなら、次の部屋へ */
async function sitDown(k) {
  try { const line = await WIRE.enter(k ? `duel-${k + 1}` : 'duel'); if (page !== 'meet') return line.leave(); S.net = TABLE.sit(WIRE.desk(line), who(), hooks); S.net.no = k; if (!S.bot) S.T = S.net; S.state = 'on'; S.net.opt = [own.era, own.arms, 0, own.duo, P2P.on && P2P.invited ? 1 : 0]; } catch { S.state = 'off'; } show();
}
function leaveAll() { stopSpar(); if (S.net) { S.net.leave(); S.net = null; } S.T = null; S.state = ''; S.end = null; }
/* 연습 상대。同じページの中に、もう1人を座らせる */
function startSpar() {
  stopSpar(); const H = WIRE.hub(45), T = TABLE.sit(WIRE.desk(H.join()), who(), hooks), o = S.T?.options?.() || [own.era, own.arms, 0, own.duo], L = TABLE.HALLS[o[0]].L, mine = planeOf(o[0], 0), foe = L.filter(id => AIRCRAFT[id].side !== AIRCRAFT[mine].side)[0] || L[1]; T.opt = [o[0], o[1], 1, o[3]]; T.who.plane = planeOf(o[0], o[3]);
  if (o[3]) S.bot = { T, foe: TABLE.pal(WIRE.desk(H.join()), { name: PALS[Math.random() * PALS.length | 0], plane: TABLE.rides(o[0])[0], era: o[0], duo: 1 }, { wit: .7, fit: .7, seed: Math.random() * 1e6 | 0, spot: hooks.spot }) }; else
  S.bot = { T, foe: TABLE.spar(WIRE.desk(H.join()), { name: BOTS[Math.random() * BOTS.length | 0], plane: foe, era: o[0] }, { wit: .5, fit: .45, seed: Math.random() * 1e6 | 0 }) }; S.T = T; S.bot.go = 1; if (S.net) S.net.setReady(false); show();
}
function stopSpar() { if (!S.bot) return; S.bot.T.leave(); S.bot.foe.T.leave(); S.bot = null; S.T = S.net; }
/* うまくいっていない訳。'' なら問題なし。off ファイルが来ない  down どちらの道も使えない  full もう2人いる  stuck 相手はいるのにつながらない  odd 版が違う  gone リンクで来たのに、呼んだ人がいない */
const wrong = () => { if (!P2P.on || S.bot) return ''; if (S.state === 'off') return 'off'; if (!S.net) return ''; if (/^(down|full|stuck)$/.test(P2P.state)) return P2P.state; if (rival()) return ''; return S.net.odd() ? 'odd' : P2P.invited && P2P.state === 'wait' && performance.now() - P2P.at > 5000 ? 'gone' : ''; };
/* リンクで来て、呼んだ人を探している間。この間は、まだ「링크 보내기」を勧めない */
const seek = () => P2P.on && P2P.invited && !S.bot && !rival();
/* 中継を通しているか。会ってすぐは、直接の道がまだ通っていないだけなので、5秒は言わない */
const relayed = () => P2P.via === 'relay' && performance.now() - P2P.at > 5000;
/* もう1度つなぐ。newRoom は、番号も新しくする */
function retry(newRoom) { S.note = ''; if (S.bad === 'odd') return location.reload(); if (newRoom) { leaveAll(); P2P.code = ''; P2P.invited = false; return open_(); } if (S.state === 'off' || !S.net) return open_(); P2P.again(); S.bad = ''; show(); }
function frame() {
  if (page === 'meet' && mode === 'menu') { const b = wrong(), v = b + relayed(); if (v !== S.was) { S.was = v; S.bad = b; show(); } }
  if (S.net) { S.net.frame(); if (S.net.order && page === 'meet' && mode === 'menu') { const L = S.net.roster(), i = L.findIndex(q => q.me); if (i >= TABLE.SEATS) { const k = S.net.no + 1; S.net.leave(); S.net = null; S.state = 'wait'; if (k < 6) sitDown(k); } } }
  if (S.bot) { S.bot.T.frame(); if (S.bot.go && S.bot.T.order && S.bot.T.roster().length > 1) { S.bot.go = 0; S.bot.T.setReady(true); } S.bot?.foe.frame(); }
  tend();
}

/* ---------- 1試合 ---------- */
/* 形を読む。途切れても、相手が待ってくれる間は読み直す。needKit の中でも1つにつき2度取り直している */
async function sureKits(L) { for (let i = 0; ; i++) try { return await Promise.all([...new Set(L.filter(Boolean))].map(needKit)); } catch (e) { if (i > 2) throw e; await nap(1200); } }
/* どうしても読めなかった。前の機体の姿のまま戦わせず、待合室へ戻して知らせる */
function lost(M, e) { console.error(e); if (mode === 'menu') quit(); else toMenu(); curtain(false); RU.busy = false; RU.R = null; S.note = NO_KIT + '.'; show(); }
async function load(M) {
  const T = S.T, i = T.seat(), me = M.S[i], foes = M.S.filter(q => q[3] !== me[3]), E = TABLE.HALLS[M.e]; S.end = null; S.away = false; curtain(true, { year: E.y, season: '' }, $t('meet_16', me[1], foes.map(q => q[1]).join(', ')), [me[2], foes[0][2]]); wake(); stingReady(); S.note = ''; await sureKits(M.S.map(q => q[2])); if (S.T !== T || T.M?.i !== M.i || T.seat() < 0) return;      // 読んでいる間に、どちらかが抜けた
  lend({ me: me[2], foe: foes[0][2], arms: !!M.a, alt: E.alt, skill: 'vet', hour: prefs.hour }); await Promise.all([board('me', me[2]), board('foe', foes[0][2]), nap(1300), ...M.S.map(q => needKit(q[2]))]); await readyPaints(M.S.filter((q, k) => k !== i).map(q => [q[2], q[4]]));
}
/* 海の上か山の近くの、雲に掛からない所を選ぶ。[x, z, 向き, 高さのずれ] */
function place(M, n) {
  let best = null, top = 1e9; const alt = TABLE.HALLS[M.e].alt; for (let i = 0; i < 26 && top > .05; i++) {
    const [x, z] = PLACES[Math.floor(Math.random() * PLACES.length)], th = Math.random() * 2 * PI, y = alt + (i % 3) * 120, C = [x, y, z], e = [Math.sin(th), 0, -Math.cos(th)], r = cross(e, UP); let c = 0; for (const s of [-1100, -750, -400, 0, 400, 750, 1100]) for (const q of [-560, 0, 560]) { const p = add(C, add(mul(e, s), mul(r, q))); c += clouds.inside(p); if (y - Math.max(0, groundAt(p[0], p[2])) < 700) c += 3; } if (c < top) { top = c; best = [x, z, th, y - alt]; }
  } return best;
}
function launch(w, M) {
  KC.stop(); S.away = false; S.auto = {}; S.rounds = M.n; openSheet(false); begin(w); $('meet').hidden = true; document.body.classList.remove('picking'); view.open = calm.matches || prefs.view === 'pit' ? 0 : 2.5; setTimeout(() => curtain(false), 60); if (M.n === 1) stinger('title', .5); else shot(900, .16, .4);
}
/* この判を、実際の時計に合わせて進める割合 */
const pace = dt => DUEL.due(fight, S.T ? S.T.time() : 0, lag) / Math.max(1e-4, dt);
function keys_() { const w = fight; if (w.net.duo) return S.away && w.me.alive ? DUEL.brain(w, S.auto, { wit: .4, seed: 5 }, 1 / 60) : view.open > .25 && w.rt?.hush ? { x: 0, y: 0 } : keys(); if (w.t < DUEL.READY) return { x: 0, y: 0 }; return S.away ? DUEL.brain(w, S.auto, { wit: .4, seed: 5 }, 1 / 60) : keys(); }
/* 一時停止の代わり。相手は待ってくれないので、その間は機体に任せる */
function openSheet(on) { const st = $('stop'); st.hidden = !on; $('anew').hidden = on; const h = st.querySelector('h2'); h.textContent = on ? $t('meet_17') : $t('meet_18'); $('stopSay').hidden = true; $('stopGoal').hidden = !on; if (!on) { SETUP.close(); MANUAL.close(); } if (on) { $('stopGoal').textContent = $t('meet_21', fight?.net?.duo ? $t('meet_19') : $t('meet_20')); $('goOn').focus({ preventScroll: true }); } }
function hold(on) { held.clear(); if (on && (document.hidden || !document.hasFocus())) return; if (on === S.away) return; S.away = on; release(); openSheet(on); }
/* 試合の終わりの画面を出してよいか */
const ready_ = () => !!(S.end && fight?.net && fight.net.M.i === S.end.i);
function finish() {
  if (fight.net.duo) return finishDuo(); const w = fight, M = S.end, i = S.T.seat(), t = M.S[i][3], f = M.S.filter(q => q[3] !== t), [a, b] = [M.w[t], M.w[1 - t]], left = M.L[2] === 'left', win = left ? M.L[1] === t : a > b; mode = 'end'; document.body.classList.remove('cine'); openSheet(false); S.away = false; openMoves(false); hint.id = ''; showHint(); if (S.net === S.T && win) { RUNLOG.kills += a; BOOK.add(w.me.type, { k: a, n: 1 }); saveRun(); } else if (S.net === S.T) { BOOK.add(w.me.type, { n: 1 }); saveRun(); }
  stampGrade(''); plainCard(); $('verdict').textContent = left ? win ? $t('meet_22') : $t('meet_23') : win ? $t('meet_24') : a === b ? $t('meet_25') : $t('meet_26'); { const n = f.map(q => `${q[1]}(${wide(q[2])})`).join(', '); $('why').textContent = left ? $t('meet_27', n) : $t('meet_28', n, a, b); } const X = w.rush?.n || {}, m = w.me, row = (k, v) => `<span>${k} <b>${v}</b></span>`;
  $('tally').innerHTML = row($t('meet_29'), `${w.t / 60 | 0}:${String(Math.round(w.t) % 60).padStart(2, '0')}`) + row($t('meet_30'), $t('meet_31', X.slip || 0, X.atk || 0)) + row($t('meet_32'), m.fired ? $t('meet_33', m.hits, m.fired) : $t('meet_34')); $('extras').hidden = true; $('next').hidden = true; $('replay').hidden = true; $('again').textContent = $t('meet_35'); $('again').disabled = false; label($('back'), $t('meet_36'), 'back');
  $('end').classList.remove('fresh'); $('end').classList.toggle('lost', !win && a !== b); $('end').hidden = false; $('pad').hidden = $('hold').hidden = $('eye').hidden = true; drawTrack(); mixSound(); if (!touch) $('again').focus({ preventScroll: true }); if (left && M.S.length === 2) $('again').disabled = S.T.roster().length < 2; show();
}
/* 「다시 붙기」。相手も押せば、次の試合が始まる */
function again() { const T = S.T; if (!T) return; const on = !T.isReady({ r: T.ready }, T.options()); T.setReady(on); }
function quit() { const T = S.T; if (!T) return; T.giveUp(); curtain(false); S.end = S.picked = null; S.spec = 0; openSheet(false); S.away = false; $('again').textContent = $t('meet_37'); $('again').disabled = false; label($('back'), $t('meet_38'), 'plane'); $('pad').hidden = true; if (S.bot) stopSpar(); staged = ''; setTimeout(show, 0); }

/* ---------- 出来事 ---------- */
function event(e) {
  if (e.what === 'open') { shot(2100, .05, .5); shot(2800, .07, .4); try { navigator.vibrate?.(15); } catch {} return; }
  if (e.what === 'missed') { RUSH.word($t('meet_39'), INK, .9, 0); shot(1100, .10, .4); return; }
  if (e.what === 'lost') { RUSH.word($t('meet_40'), INK, 1.1, 0); shot(700, .16, .5); try { navigator.vibrate?.(30); } catch {} return; }      // 따라가기 が、しばらく使えない
  if (e.what === 'swept') { RUSH.word($t('meet_41'), INK, 1.3, 0); stinger('slow', .5); view.shake = 1; try { navigator.vibrate?.([40, 30, 60]); } catch {} trails[fight.me.slot] = []; return; }
}

/* ---------- 戦いの上に描く ---------- */
function draw() {
  if (mode !== 'fight' && mode !== 'end' || !fight?.net || paused) return; if (fight.net.duo) return drawDuo(fight); const w = fight, N = w.net, M = S.T?.M && S.T.M.i === N.M.i ? S.T.M : N.M, me = w.me, slim = slimW(); if (mode === 'end') return; const L = M.L, done = L && L[0] === N.M.n;
  if (!RUSH.cut && !(KC.on && KC.K.full)) { points(w, M, done); if (w.now < DUEL.READY) opening(w, M); if (me.alive && !w.over) target(w); }
  const far = w.over ? null : w.them.filter(o => o.alive).find(o => S.T.D.quiet(o.net) > 2200); if (far) lines2($t('meet_42', far.nick), W / 2, slim ? 118 : 100, slim ? 15 : 18, { c: GOLD }); else if (S.T && !S.T.D.up() && !w.over) lines2($t('meet_43'), W / 2, slim ? 118 : 100, slim ? 15 : 18, { c: GOLD });
  if (w.over && (overT > 1.2 || done)) verdict_(w, M, done);
}
/* 左上の点。名前の横に、勝った判の数だけ印を付ける */
function points(w, M, done) {
  const N = w.net, t = N.S[N.mine].team, slim = slimW(), low = H < 480, z = slim || low ? 16 : 20, x = SL + (slim ? 16 : 26), y0 = slim || low ? 30 : 38, W_ = done || M.n !== N.M.n ? M.w : N.M.w, name = i => N.S.filter(q => q.team === i).map(q => q.name).join(', '); let y = y0;
  for (const i of [t, 1 - t]) { const c = i === t ? '#fff' : '#ff8a96'; for (let k = 0; k < TABLE.WINS; k++) { board_(x + k * 17 - 1.5, x + k * 17 + 13.5, y, 15, 'rgba(4,16,52,.55)'); board_(x + k * 17, x + k * 17 + 12, y, 12, k < W_[i] ? i === t ? '#fff' : RED : 'rgba(255,255,255,.22)'); } text(name(i), x + TABLE.WINS * 17 + 6, y + .5, z, { a: 'left', f: KR, c, h: .8 }); y += z * 1.55; }
  const left = Math.max(0, Math.ceil(w.limit - w.t)); text(`${left / 60 | 0}:${String(left % 60).padStart(2, '0')}`, x - 1, y + z * .12, z * 1.35, { a: 'left', c: left <= 15 ? GOLD : INK, h: .8 });
}
function opening(w, M) {
  const N = w.net, t = N.S[N.mine].team, slim = slimW(), low = H < 480, u = w.now, a = clamp(Math.min(u / .25, (DUEL.READY - u) / .3), 0, 1), y = low ? H * .30 : H * .26, z = slim ? 46 : low ? 40 : 76, mine = N.S.filter(q => q.team === t).map(q => q.name).join(', '), foe = N.S.filter(q => q.team !== t).map(q => q.name).join(', '), at = M.w[t] === TABLE.WINS - 1 && M.w[1 - t] === TABLE.WINS - 1 ? $t('meet_29') : $t('meet_44', N.M.n), from = /^tail[01]$/.test(N.M.k) ? +N.M.k[4] === t ? $t('meet_45') : $t('meet_46') : $t('meet_47');
  g.globalAlpha = a; text(at, W / 2, y - z * .92, slim ? 18 : 24, { f: KR, c: GOLD, h: .8 }); const k = calm.matches ? 0 : (1 - smooth(u / .3)) * W * .4; big(mine, W / 2 - k, y, z, { w: W - 40 }); text($t('meet_48'), W / 2, y + z * .84, slim ? 17 : 22, { f: KR, h: .8 }); big(foe, W / 2 + k, y + z * 1.66, z, { w: W - 40, d: REDD }); plate(from, W / 2, y + z * 2.36 + (slim || low ? 6 : 10), slim || low ? 15 : 19); g.globalAlpha = 1;
}
/* 自分が相手に掛けている輪。閉じれば、短い間だけ弾がよく効く */
function target(w) {
  const L = w.net.lock; if (!L || !L.o.alive || !prefs.hud && !touch) return; const p = spot(vis(L.o).pos); if (!p.on) return; const r0 = clamp(wingOf(L.o) * .62 * focal() / p.z, 20, 70), shade = 'rgba(4,16,52,.5)'; g.lineCap = 'butt';
  if (L.st === 'wind') { const T = L.Tf - L.t0, k = clamp((L.Tf - w.now) / T, 0, 1), r = r0 + 62 * k; for (const [q, c] of [[7, shade], [3.4, '#fff']]) for (let i = 0; i < 4; i++) { const m = i * PI / 2 + k * .8; arcAt(p.x, p.y, r, m - .42, m + .42, q, c); } }
  else { const k = clamp(1 - (w.now - L.Tf) / L.B, 0, 1); arcAt(p.x, p.y, r0 + 3, -PI / 2, -PI / 2 + 2 * PI * k, 10, shade); arcAt(p.x, p.y, r0 + 3, -PI / 2, -PI / 2 + 2 * PI * k, 5.5, GOLD); if (!HANDS.on() || !prefs.auto) plate($t('meet_49'), p.x, p.y + r0 + 28 > H - 84 ? p.y - r0 - 26 : p.y + r0 + 28, slimW() ? 16 : 19, { bg: GOLD, c: '#000' }); }
}
/* 判の決着と、次の判までの間 */
function verdict_(w, M, done) {
  const N = w.net, t = N.S[N.mine].team, L = M.L, slim = slimW(), low = H < 480, v = done ? L[1] < 0 ? $t('meet_25') : L[1] === t ? $t('meet_24') : $t('meet_26') : w.over.both ? $t('meet_25') : w.over.win ? $t('meet_24') : w.over.lose ? $t('meet_26') : $t('meet_50'), z = slim ? 52 : low ? 44 : 84, y = low ? 84 : H * (slim ? .17 : .22); if (KC.on && KC.K.full && overT < 2.2) return;
  big(v, W / 2, y, z, { w: W - 40, d: (done ? L[1] >= 0 && L[1] !== t : w.over.lose) ? REDD : BLU }); if (!done) return; big(`${M.w[t]} : ${M.w[1 - t]}`, W / 2, y + z * 1.02, z * .8, { c: GOLD }); if (M.st === 'go' && M.n > N.M.n) { const s = ((M.hb === S.T.D.id ? M.r0 : M.r0 - S.T.D.off(M.hb)) - WIRE.now()) / 1000; if (s > 0 && s < 9) text($t('meet_51', Math.ceil(s)), W / 2, y + z * 1.72, slim ? 16 : 20, { f: KR, h: .8 }); }
}

/* ---------- 함께 출격 ---------- */
const palName = () => fight?.net?.mate?.nick || '';
/* 試合の始まり。幕を下ろして、最初の時代の形を読む */
async function pave(M, R) {
  const q = M.S[1 - S.T.seat()], E = eraOf(R); Object.assign(S, { end: null, away: false, picked: null, spec: 0, note: '' }); Object.assign(RU, { R, pick: null, big: null, pops: [], shown: 0, busy: true, wait: 0 }); $('cards').hidden = true;
  curtain(true, { ...E, season: seasonOf(R) }, $t('meet_54', q[1]), [E.me, R.foe]); wake(); stingReady(); await sureKits([E.me, R.foe, R.foe2, q[2]]); if (RU.R !== R) return; await Promise.all([boardEra(R), needKit(q[2]), nap(1300)]); await readyPaints([[q[2], q[4]]]);
}
/* 次の組の世界を舞台に出す。置き場所はこの後で決まるので、知らせは placed で出す */
function wave(w, M, fresh) { KC.stop(); S.picked = null; S.spec = 0; RU.pick = RU.ride = null; RU.busy = false; $('cards').hidden = true; document.body.classList.remove('picking', 'riding'); if (fresh) { begin(w); $('meet').hidden = true; } else joinWave(w); if (touch) $('pad').hidden = false; }
function placed(w, fresh) {
  for (const o of w.all) { o.trace = []; trails[o.slot] = []; soot[o.slot] = []; showPlane(o.slot, o, 0, true); } if (fresh || w.net.apart) { moveCamera(0, true); post.cut(); } hail(w); if (!w.run.era && w.run.wave === 0 && w.run.no && RU.big) RU.big.d = '';
  const id = w.net.mate.type; if (!kitNow[id]) needKit(id).then(() => { if (fight === w) fleet([w.us.length, w.them.length]); }).catch(() => {}); if (fresh) setTimeout(() => curtain(false), 60);
}
/* 札を選び終えた(runui.js の takeCard から)。時代が替わるなら機体も選び、形を読んでから、用意が出来たと知らせる */
async function picked(R, change) {
  const T = S.T, w = fight, P = S.picked = { change, at: WIRE.now(), seat: 0, sent: 0 }, ok = () => S.picked === P && fight === w && mode === 'fight'; RU.busy = true; cv.focus({ preventScroll: true });
  try {
    if (change) { R.ride = await askRide(R); if (!ok()) return; P.seat = 1; DUO.seedFor(R, T.M); const E = eraOf(R); curtain(true, { ...E, season: seasonOf(R) }, $t('meet_55', wa(AIRCRAFT[E.me].name)), [E.me, R.foe]); radioVoice('ctl', ERAS[R.era]?.or.length ? 'ride' : 'change'); await nap(420); await sureKits([E.me, foeOf(R), R.foe2]); if (!ok()) return; await Promise.all([boardEra(R), nap(1300)]); }
    else { DUO.seedFor(R, T.M); await Promise.all([needKit(R.foe), R.foe2 && needKit(R.foe2)]); if (!ok()) return; prefs.foe = R.foe; await board('foe', R.foe); }
    if (!ok()) return; P.sent = WIRE.now(); T.turn = change; T.next(eraOf(R).me);
  } catch (e) { console.error(e); if (!ok()) return; toMenu(); UI.notice(NO_KIT); curtain(false); }
}
/* 相手が抜けた。戦いの途中なら、残りの敵を引き取って、ひとりの連続出撃として続ける */
function alone() {
  const w = fight, R = RU.R, P = S.picked; S.picked = null; if (!(mode === 'fight' && w?.net?.duo) || !R) { if (mode !== 'menu' && mode !== 'end') return; curtain(false); RU.busy = false; if (mode === 'end') { RU.R = fight?.run || null; S.end = S.T?.M || S.end; } else RU.R = null; staged = ''; S.note = $t('meet_57'); return show(); }      // 結果の画面から出直す支度の間に抜けた時も、幕を上げて戻す
  const n = palName(); DUO.alone(w); if (w.over || !w.me.alive) return; Object.assign(R, { duo: false, mates: 0, guest: 1 }); say($t('meet_60', n), GOLD, 4); if (P) nextUp(R, w, P.change, P.seat);
}
/* 毎フレーム。選ぶのを待たせすぎないよう、20秒たてば最初の物に決める。相手が選んだ機体の形も先に読んでおく */
const CHOOSE = 20;
function tend() {
  const N = fight?.net; if (!N?.duo) return; const t = WIRE.now(); if (RU.pick && !N.lone) { if (!S.askAt) { S.askAt = t; S.askN = 99; S.head = $('cdHead').textContent; } const n = Math.ceil(CHOOSE - (t - S.askAt) / 1000); if (n <= 0) { S.askAt = 0; (RU.ride || takeCard)(RU.pick[0]); } else if (n !== S.askN) { S.askN = n; if (n <= 10) $('cdHead').textContent = `${S.head} ${n}`; } } else S.askAt = 0;
  if (S.picked) { const q = S.T?.roster().find(q => !q.me), id = /:(\w{2,8})$/.exec(q?.l || '')?.[1]; if (id && Object.hasOwn(AIRCRAFT, id) && !kitNow[id] && S.pre !== id) { S.pre = id; needKit(id).then(() => readyPaints([[id, q.a[3]]])).catch(() => {}); } if (S.picked.sent && S.picked.change && t - S.picked.sent > 900) $('ctWhat').textContent = $t('meet_63', palName()); }
}
/* 落とされた後は、相手のすぐ後ろから見守る(moveCamera から) */
function cam_(dt) {
  const w = fight, m = w.net.mate; if (!w.net.duo || w.me.alive || w.over || !m.alive || downT < 3.2 || KC.on || ACEIN.on) { S.spec = 0; return false; }
  const v = vis(m), L = m.p.len, tall = H > W, k = S.spec ? 1 - Math.exp(-dt * 5) : 1; if (!S.spec) { S.spec = 1; view.f = v.n; post.cut(); $('pad').hidden = true; } view.f = swing(view.f, v.n, k); view.u = flat(add(mul(view.u, 1 - k), mul(norm(add(mul(UP, .55), mul(v.u, .45))), k)), view.f); cam.pit = cam.zoom = 0; CX = W / 2; CY = H * (tall ? .44 : .5); view.look = view.shake = 0; view.fov = wideFov(56);
  const p = mad(mad(v.pos, view.f, -(2.3 * L + 3)), view.u, .38 * L + 1), y = groundAt(p[0], p[2]) + 3; if (p[1] < y) p[1] = y; aimCamera(p, view.f, view.u, view.fov, true); return true;
}
/* 左上、機影の列の下に相手の名前・体力・点。横にした電話では、列の下が親指のボタンなので、点の右に並べる。ほかは、待っている時の知らせだけ */
function drawDuo(w) {
  const N = w.net, m = N.mate, slim = slimW(), low = H < 480; if (mode === 'end' || RU.pick || ACEIN.on || KC.on && KC.K.full || RUSH.cut || view.open > .5) return; const flat = flat_(), x = SL + (slim ? 16 : flat ? 152 : 26), y = flat ? 27 : rosterY() + (slim ? 25 : 30), z = slim ? 13.5 : 15.5, bw = slim ? 54 : 70;
  if (!N.lone) { g.font = `700 ${z}px ${KR}`; const n = g.measureText(m.nick).width, bx = x + n + 9, v = m.alive ? clamp(m.hp / 100, 0, 1) : 0; text(m.nick, x, y, z, { a: 'left', f: KR, w: 700, c: m.alive ? SKY : '#aebbe0', h: .8 }); if (m.alive) { board_(bx - 1.5, bx + bw + 1.5, y, 10, 'rgba(4,16,52,.6)'); if (v > .02) board_(bx, bx + bw * v, y, 7, v < .45 ? GOLD : SKY); } text(m.alive ? num(m.tally?.[0] || 0) : $t('meet_64'), (m.alive ? bx + bw : x + n) + 9, y, z + (m.alive ? 1.5 : 0), { a: 'left', f: m.alive ? NUM : KR, w: 700, c: m.alive ? '#fff' : PINK, h: .8 }); }
  const at = slim ? 150 : low ? 96 : 128, big_ = slim ? 15 : 18; if (w.over) return; if (S.picked?.sent && WIRE.now() - S.picked.sent > 700) lines2($t('meet_65', m.nick), W / 2, at, big_, { c: GOLD }); else if (!N.lone && S.T && !S.T.D.up()) lines2($t('meet_43'), W / 2, at, big_, { c: GOLD }); else if (!N.lone && m.alive && N.still > 2.2) lines2($t('meet_42', m.nick), W / 2, at, big_, { c: GOLD });
}
function overDuo(M) { S.end = M; if (mode === 'menu') { curtain(false); staged = ''; RU.busy = false; RU.R = null; } else if (mode === 'fight' && fight?.net?.duo && !fight.over && M.L?.[2] === 'down') fight.over = { win: false, lose: true, both: false, t: fight.t, pts: 0, left: 1 }; show(); }
function finishDuo() {
  const w = fight, R = w.run, N = w.net, m = N.mate, his = m.tally || [0, 0], sum = Math.round(R.score + his[0]), was = own.best, fresh = sum > was, E = eraOf(R), done = R.no - R.from * 4; R.time += w.t; mode = 'end'; document.body.classList.remove('cine', 'picking'); $('cards').hidden = true; openSheet(false); S.away = false; openMoves(false); hint.id = ''; showHint(); if (fresh) { own.best = sum; keep(); } RUNLOG.kills += R.kills; BOOK.run(R); for (const a of R.aces) if (!RUNLOG.aces.includes(a)) RUNLOG.aces.push(a); saveRun();
  stampGrade(w.rush?.grade); runCard(R, sum, fresh, fresh ? was ? $t('meet_66', num(sum - was)) : $t('meet_67') : $t('meet_68', num(was))); $('why').textContent = $t('meet_75', R.era >= ERAS.length ? $t('meet_69', (R.era - ERAS.length) * 4 + R.wave + 1) : $t('meet_74', E.year, [$t('meet_70'), $t('meet_71'), $t('meet_72'), $t('meet_73')][R.wave]));
  const row = (a, b) => `<span>${a} <b>${b}</b></span>`, line_ = (n, s, k) => row(n, $t('meet_76', num(s), k)); $('tally').innerHTML = row($t('meet_77'), $t('meet_78', done)) + line_(N.M.S[N.mine]?.[1] || own.name, R.score, R.kills) + line_(m.nick, his[0], his[1]) + row($t('meet_79'), lasted(R.time)); const have = {}; for (const id of R.order) if (id !== 'fix' && id !== 'mate') have[id] = (have[id] || 0) + 1; $('extras').innerHTML = Object.entries(have).map(([id, n]) => `<li class="card">${picture(id)}${CARD_TEXT[id][0]}${n > 1 ? ` ${$t('meet_80', n)}` : ''}</li>`).join(''); $('extras').hidden = !R.order.length;
  $('next').hidden = $('replay').hidden = true; $('again').textContent = $t('meet_81'); label($('back'), $t('meet_36'), 'back'); $('end').classList.toggle('fresh', fresh); $('end').classList.remove('lost'); $('end').hidden = false; $('pad').hidden = $('hold').hidden = $('eye').hidden = true; drawTrack(); mixSound(); radioVoice('ctl', fresh && was ? 'record' : 'home'); if (!touch) $('again').focus({ preventScroll: true }); show(); if (N.lone) $('again').disabled = true;
}

/* ---------- 待合室 ---------- */
const make = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
$('mtEra').append(...TABLE.HALLS.map((E, i) => { const b = make('button', '', String(E.y)); b.type = 'button'; b.dataset.v = i; b.onclick = () => setOpt(i, null); return b; })); $('mtArms').append(...[[1, $t('meet_82')], [0, $t('meet_83')]].map(([v, s]) => { const b = make('button', '', s); b.type = 'button'; b.dataset.v = v; b.onclick = () => setOpt(null, v); return b; }));
$('mtMode').append(...[[0, $t('meet_84')], [1, $t('meet_85')]].map(([v, s]) => { const b = make('button', '', s); b.type = 'button'; b.dataset.v = v; b.onclick = () => setOpt(null, null, v); return b; }));
$('mtBay').lastElementChild.append(...BAY.map(id => { const b = make('button'); b.type = 'button'; b.dataset.id = id; b.innerHTML = `<i style="${thumbAt(id)}"></i>${AIRCRAFT[id].name.replace('-', '&#8209;')}<small>${AIRCRAFT[id].year}</small>`; b.onclick = () => ride(id); return b; }));
function setOpt(e, a, d = null) { if (e !== null) own.era = e; if (a !== null) own.arms = a; if (d !== null) own.duo = d; keep(); if (d !== null && S.bot) stopSpar();      // 연습の相手は、맞대결と함께 출격で別の人。選び直したら、いったん下がってもらう
  const T = S.T; if (T) { const o = T.options(); T.who.plane = planeOf(e ?? o[0], d ?? o[3]); T.setOpt(e, a, d); } S.note = ''; show(); }
function ride(id) { const e = S.T ? S.T.options()[0] : own.era; own[isDuo() ? 'wing' : 'ride'][e] = id; keep(); if (S.T) S.T.setWho({ plane: id }); show(); }
$('mtName').value = own.name; $('mtName').onchange = () => { const n = TABLE.clean($('mtName').value, 8) || own.name; if (n !== own.name) own.no = -1; own.name = n; $('mtName').value = own.name; keep(); if (S.T) S.T.setWho({ name: own.name }); show(); }; $('mtName').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') $('mtName').blur(); };
$('mtGo').onclick = () => { wake(); const T = S.T; if (!T) return; T.setReady(!T.isReady({ r: T.ready }, T.options())); }; $('mtSpar').onclick = () => { wake(); startSpar(); }; for (const [id, v] of [['cvVs', 0], ['cvDuo', 1]]) $(id).onclick = () => { own.duo = v; keep(); wake(); swipe(open_); }; $('mtHome').onclick = () => swipe(() => { leaveAll(); goPage('cover'); });
/* 舞台に、自分と相手の機体を出しておく */
let staged = ''; async function dress_(foe) {
  if (S.T?.M && S.T.M.st !== 'over' && S.T.seat() >= 0) return;      // 試合の支度が始まったら、舞台は試合の物。待合室の見本を並べ直さない
  const T = S.T, o = T ? T.options() : [own.era, own.arms, 0, own.duo], duo = o[3], me = T ? T.who.plane : planeOf(own.era), f = duo ? ERAS[o[0]].foe : foe || TABLE.HALLS[o[0]].L.find(id => id !== me) || me, k = [me, f, o[1], duo, foe, rival()?.a[3]].join(); if (mode !== 'menu' || page !== 'meet') return; if (k === staged && prefs.me === me && prefs.foe === f) return; staged = k; lend({ me, foe: f, arms: duo ? ERAS[o[0]].arms : !!o[1], skill: prefs.skill, alt: prefs.alt, hour: prefs.hour }); await Promise.all([board('me', me), board('foe', f), duo && foe && needKit(foe)]).catch(() => {}); if (staged !== k) return; fleet([duo && foe ? 2 : 1, 1]); dirty = true;
}
const rival = () => { const T = S.T; if (!T || !T.order) return null; return T.roster().find(q => !q.me) || null; };
/* 変わった所だけ書き直す */
function show() {
  if (mode === 'end' && fight?.net && (S.end || fight.net.duo)) { if (fight.net.lone || !S.end) { $('again').textContent = fight.net.lone ? $t('meet_86') : $t('meet_81'); $('again').disabled = true; return; } const T = S.T, o = T.options(), on = T.isReady({ r: T.ready }, o), L = T.roster(), b = L.find(q => !q.me && T.isReady(q, o)); $('again').textContent = L.length < 2 ? fight.net.duo ? $t('meet_86') : $t('meet_87') : on ? $t('meet_88') : b ? $t('meet_89') : fight.net.duo ? $t('meet_81') : $t('meet_35'); $('again').disabled = L.length < 2; return; }
  if (page !== 'meet' || $('meet').hidden) return; const T = S.T, on = !!(T && T.order), L = on ? T.roster().slice(0, TABLE.SEATS) : [], o = T ? T.options() : [own.era, own.arms, 0, own.duo], duo = o[3], E = TABLE.HALLS[o[0]], bay = duo ? TABLE.rides(o[0]) : E.L, foe = L.find(q => !q.me), M = T?.M, busy = M && M.st !== 'over' && T.seat() < 0;
  $('meet').classList.toggle('duo', !!duo); for (const b of $('mtMode').children) b.setAttribute('aria-pressed', +b.dataset.v === duo);
  const solo = duo ? $t('meet_90') : $t('meet_91'), bad = S.bad = wrong(), far = bad ? { off: $t('meet_95'), down: $t('meet_92'), full: $t('meet_93'), stuck: $t('meet_94'), odd: $t('meet_111'), gone: $t('meet_123') }[bad] : '';
  $('mtSay').textContent = (S.note ? S.note + ' ' : '') + (far ? far : S.state === 'off' ? $t('meet_96', solo) : !on ? $t('meet_97') : busy ? $t('meet_98') : foe ? (duo ? $t('meet_99') : $t('meet_100')) + (relayed() && !S.bot ? ' ' + $t('meet_126') : '') : P2P.on ? $t(seek() ? 'meet_97' : 'meet_101') : $t('meet_104', duo ? $t('meet_102') : $t('meet_103')));
  const vs = $('mtVs'); vs.replaceChildren(make('span', 'plate', L.find(q => q.me)?.a[1] || own.name), ...(foe ? [make('span', duo ? 'plate' : 'plate foe', foe.a[1])] : []));
  $('mtWho').replaceChildren(...L.map(q => { const li = make('li', q.me ? 'me' : ''), i = make('i'), s = make('span'), r = T.isReady(q, o); i.style.cssText = thumbAt(q.a[2]); s.append(make('b', '', q.me ? $t('meet_105', q.a[1]) : q.a[1]), make('em', '', wide(q.a[2]))); li.append(i, s, make('u', r ? 'ok' : '', r ? $t('meet_106') : q.b ? $t('meet_107') : $t('meet_108'))); return li; }), ...(on && L.length < 2 ? [(() => { const li = make('li', 'empty'); li.append(make('i'), make('span', '', $t('meet_109'))); return li; })()] : []));
  for (const b of $('mtEra').children) b.setAttribute('aria-pressed', +b.dataset.v === o[0]); for (const b of $('mtArms').children) { b.setAttribute('aria-pressed', +b.dataset.v === (E.arms ? o[1] : 0)); b.disabled = !E.arms; } const me = T ? T.who.plane : planeOf(o[0]); for (const b of $('mtBay').querySelectorAll('button')) { b.hidden = !bay.includes(b.dataset.id); b.setAttribute('aria-pressed', b.dataset.id === me); }
  { const versus = duo ? ERAS[o[0]].foe : foe ? foe.a[2] : ''; { const box = $('mtSpec'), narrow = PAGE.is('(max-width:860px) and (orientation:portrait)'); if ((box.parentElement === $('mtView')) === narrow) narrow ? $('mtBay').after(box) : $('mtView').append(box); SPEC.card(box, me, versus, { arms: duo ? ERAS[o[0]].arms : !!(E.arms && o[1]), say: versus ? undefined : $t('meet_110') }); } if (S.seen !== me) { S.seen = me; BOOK.show(); centre($('mtBay').lastElementChild); } }
  $('mtSay').classList.toggle('bad', !!bad); $('mtNew').hidden = !/^(gone|full)$/.test(bad);
  const r = on && T.isReady({ r: T.ready }, o); $('mtGo').disabled = !on || busy; $('mtGo').textContent = !on ? S.state === 'off' ? $t('meet_112') : $t('meet_113') : r ? $t('meet_114') : $t('meet_115'); $('mtGo').classList.toggle('sub', !!r); $('mtSpar').hidden = !!foe; $('mtSpar').textContent = duo ? $t('meet_116') : $t('meet_117'); $('mtGo').classList.toggle('wait', !on && S.state !== 'off'); $('mtFoot').classList.toggle('alone', !foe); askFace(); dress_(foe?.a[2]);
}
/* リンクを送る釦。部屋の番号が決まるまでは、待っていることを見せる。うまくいっていない時は「다시 해 보기」になる */
function askFace() { if (!P2P.on) return; const b = $('mtAsk'), ok = !!P2P.code && !seek() || !!S.bad; b.disabled = !ok; b.classList.toggle('wait', !ok); if (!S.said) b.textContent = S.bad ? S.bad === 'odd' ? $t('html_123') : $t('meet_124') : ok ? $t('meet_118') : $t('meet_113'); }
/* リンクを送る */
if (P2P.on) {
  P2P.tell = () => { if (S.state !== 'off') show(); }; $('mtFoot').classList.add('ask'); $('mtAsk').hidden = false; let back = 0;
  $('mtNew').onclick = () => retry(true); $('mtAsk').onclick = async () => { if (S.bad) return retry(); if (!P2P.code) return; const url = P2P.link(), b = $('mtAsk'), said = s => { clearTimeout(back); S.said = 1; b.textContent = s; back = setTimeout(() => { S.said = 0; askFace(); }, 2600); }; if (touch && navigator.share) { try { await navigator.share({ title: 'CHECK SIX', text: isDuo() ? $t('meet_119') : $t('meet_120'), url }); return; } catch (e) { if (e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(url); said($t('meet_121')); } catch { prompt($t('meet_122'), url); } };
  if (P2P.code) { const t = setInterval(() => { if (!document.body.classList.contains('ready') || mode !== 'menu') return; clearInterval(t); if (page === 'cover') open_(); }, 150); }      // 番地に部屋の番号があれば、すぐ待合室へ。呼ばれた人も、リンクを送りに行った間に頁を読み直された人も
}

return { S, own, frame, pace, picked, cam: cam_, wing: () => isDuo() ? rival()?.a[2] || '' : '', coat: k => k === (isDuo() ? 'm2' : 'foe') ? rival()?.a[3] || '' : undefined, get duo() { return isDuo(); }, keys: keys_, hold, ready: ready_, finish, again, quit, event, draw, rival, show, leaveAll, open: open_ };
})();
