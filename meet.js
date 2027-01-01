'use strict';
/* ==================================================================
   人とつないで遊ぶ画面。待合室(だれがいるか、시대와 맵、기종)、맞대결の判の始まりと終わり・点・相手に掛けた輪、함께 출격の組と組の間・見守り・終わり
   決まりは versus.js(맞대결)と duo.js(함께 출격)、卓の進みは table.js、つなぎ方は wire.js。待合室の空は pick.js、文字と釦は pickui.js
   S.net 人の卓  S.bot 연습 상대との卓  S.T いま見ている方の卓
   ================================================================== */
const MEET = (() => {
const S = { net: null, bot: null, T: null, state: '', share: null, away: false, auto: {}, end: null, seen: '', tip: 0, asked: 0, rounds: 0, picked: null, spec: 0, askAt: 0, askN: 0, head: '', note: '', bad: '', step: 0, touched: 0, lone: 0, open: 0, home: 0, met: 0, here: 0, came: 0, anew: 0, due: 0, door: 0 };      // step: 画面が見せている段(0 시대와 맵、1 기종)  open: 방 목록に載せる部屋か  home: 방 목록から来たか(戻る先)  met: この部屋で、だれかに会ったか  here 相手が来ている  anew 戦いや結果の画面の間に来た人がいる  due 대기실へ戻る時刻
const CALLS = [$t('meet_1'), $t('meet_2'), $t('meet_3'), $t('meet_4'), $t('meet_5'), $t('meet_6'), $t('meet_7'), $t('meet_8'), $t('meet_9'), $t('meet_10'), $t('meet_11'), $t('meet_12')], BOTS = [$t('meet_13'), $t('meet_14')], PALS = [$t('meet_15')];
const own = { name: '', no: -1, era: 2, map: 2, arms: 1, ride: {}, duo: 0, mode: 0, wing: {}, best: 0, pick: 0 }; try { const d = JSON.parse(localStorage.getItem('dogfight-meet') || '{}'); if (typeof d.name === 'string') own.name = TABLE.clean(d.name, 8); if (CALLS[d.no]) own.name = CALLS[own.no = d.no]; if (Number.isInteger(d.era)) own.era = TABLE.hallOf(d.era); if (MAPS[d.map]) own.map = d.map; if (d.ride && typeof d.ride === 'object') for (const [e, id] of Object.entries(d.ride)) if (TABLE.HALLS[e]?.L.includes(id)) own.ride[e] = id; own.duo = d.duo ? 1 : 0; if (DUEL.MODES[d.mode]) own.mode = d.mode; own.best = +d.best || 0; own.pick = d.pick ? 1 : 0; if (d.wing && typeof d.wing === 'object') for (const [e, id] of Object.entries(d.wing)) if (TABLE.rides(e).includes(id)) own.wing[e] = id; } catch {}
const keep = () => { try { localStorage.setItem('dogfight-meet', JSON.stringify(own)); } catch {} }; if (!own.name) { own.no = Math.floor(Math.random() * CALLS.length); own.name = CALLS[own.no]; keep(); }      // 1度付けた名前は、次に開いた時も同じ。no: 自分で付けていない時の番号(言語を替えると、呼び名もその言語になる)
const planeOf = (e, duo = own.duo) => duo ? own.wing[e] || TABLE.rides(e)[0] : own.ride[e] || TABLE.HALLS[e].L[0], who = () => ({ name: own.name, plane: planeOf(own.era), paint: prefs.paint || '', era: own.era, map: own.map, duo: own.duo, mode: own.mode }), isDuo = () => S.T ? !!S.T.options()[3] : !!own.duo, wide = id => wa(AIRCRAFT[id].name);

/* ---------- 部屋に入る、出る ---------- */
const hooks = { load, place, last: (e, duo) => own[duo ? 'wing' : 'ride'][e], busy: () => mode !== 'menu', begin: launch, pave, spot: R => PLACES[eraOf(R).at], wave, placed, extra: w => w.run ? { v: [Math.round(w.run.score), w.run.kills] } : null, alone, lost, over(M) { if (M.m) return overDuo(M); if (mode === 'menu' || mode === 'end') { curtain(false); calmDown(); } S.end = M; if (fight?.net && !fight.over) fight.over = { win: M.L[1] === M.S[S.T.seat()][3], lose: M.L[1] >= 0 && M.L[1] !== M.S[S.T.seat()][3], both: M.L[1] < 0, t: fight.t, pts: 0, left: 1 }; show(); }, change: show };
async function open_() {
  if (S.net) leaveAll(); goPage('meet'); S.state = 'wait'; S.step = S.touched = S.lone = 0; S.with = null; PICKUI.reset(); show(); const ok = await WIRE.open(); if (page !== 'meet') return; if (!ok) { S.state = 'off'; return show(); }
  await sitDown(0);
}
/* 방 목록(rooms.js)から。code があればその部屋へ、無ければ新しい部屋を作る。m: 맞대결の種類(함께 출격 は -1)  open: 목록に載せるか */
function room(m, open, code) { leaveAll(); own.duo = m < 0 ? 1 : 0; if (m >= 0) own.mode = m; keep(); P2P.code = code || ''; P2P.invited = !!code; S.home = 1; S.open = open ? 1 : 0; return open_(); }
/* 席がいっぱいなら、次の部屋へ */
async function sitDown(k) {
  try { const line = await WIRE.enter(k ? `duel-${k + 1}` : 'duel'); if (page !== 'meet') return line.leave(); S.net = TABLE.sit(WIRE.desk(line), who(), hooks); S.net.no = k; if (!S.bot) S.T = S.net; S.state = 'on'; S.net.opt = [own.era, own.arms, 0, own.duo, P2P.on && P2P.invited ? 1 : 0, own.map, 0, null, own.mode]; setOpen(S.open); } catch { S.state = 'off'; } show();
}
function leaveAll() { stopSpar(); if (S.net) { S.net.leave(); S.net = null; } S.T = null; S.state = ''; S.end = null; LOBBY.post(null); S.met = S.here = S.came = S.anew = 0; if (S.home) { P2P.code = ''; P2P.invited = false; S.home = 0; } setOpen(0); }      // 목록から入った部屋は、出たら番号ごと忘れる。次に「맞대결」を押した時に、知らない人の部屋へ入らないように

/* ---------- だれでも入れる部屋 ---------- */
/* 목록に載せるかを決めるのは、いちばん先に座った人。その人の机に g で出しておき、後の人は同じ値に合わせておく。先の人が抜けたら、残った人がそのまま受け継ぐ */
const OPEN = 'dogfight-open';      // 頁を読み直しても、開けておいた部屋は開いたまま。中身は「番号 목록に載せるか 목록から来たか」
function setOpen(v) { S.open = v ? 1 : 0; S.net?.D.put({ g: S.open || null }); try { if (P2P.code && (S.open || S.home)) sessionStorage.setItem(OPEN, `${P2P.code} ${S.open} ${S.home}`); else sessionStorage.removeItem(OPEN); } catch {} }
/* 목록に出す札。載せない時は null */
function card() {
  const T = S.net; if (!S.open || !T?.order || !/^(wait|on)$/.test(P2P.state)) return null; const L = T.roster(), q = L[1]; if (!L[0].me) return null;
  const o = T.options(L), M = q && T.M && T.M.st !== 'over' && T.seat() >= 0 ? T.M : null, v = L[0].v, solo = !S.bot && mode === 'fight' && !!fight?.net; return { c: P2P.code, m: o[3] ? -1 : o[7], e: o[5] ? o[0] : v[0], p: o[5] ? o[4] : v[1], a: o[1], s: M || solo ? 2 : q ? 1 : 0, n: T.who.name, g: q ? q.a[1] : '', w: M && !M.m ? M.w : null };
}
/* 部屋の戸口。목록の札を新しくし、人が来たのを見つける。描く輪とは別に、裏のタブでも1秒に1度は通る */
function door() {
  const t = performance.now(); if (!S.net?.order || t - S.door < 200) return; S.door = t; const L = S.net.roster(), q = L.find(q => !q.me); if (!L[0].me) S.open = L[0].p?.g ? 1 : 0; LOBBY.post(card());
  if (S.home && P2P.invited) { if (q) S.met = 1; else if (S.met && !S.bot) { P2P.heir(); setOpen(S.open); S.note = $t('rooms_13'); show(); } }      // 목록から来た部屋で、先の人が抜けた。残った人が、この部屋で次の人を待つ
  if (!q) { if (mode === 'end' && S.net.options()[5] && S.net.D.list.some(p => !met_(p.id))) S.net.setOpt({ step: 0 }); S.here = S.came = S.anew = 0; return; }      // 結果の画面の間に相手が抜け、別の人がつながった。前の人と決めた所から始まらないように、席に着く前に시대와 맵へ戻しておく。同じ人が戻っただけなら、そのまま
  if (!S.came) S.came = t; if (!S.here && t - S.came > 500) { S.here = 1; if (L[0].me) greet(q.a[1], met_(q.id)); }
}
const met_ = id => !!S.net.M?.S.some(s => s[0] === id);      // いまの試合を、いっしょにした人か
/* 人が来たら、대기실へ戻る。연습の間と、前の相手が抜けた結果の画面から。知らせを読む間だけ待つ。ひとりで続けている함께 출격は、終わってから */
function fetch_() {
  if (!S.here || !(S.bot ? /^(menu|fight|end)$/.test(mode) : S.anew && mode === 'end')) { S.due = 0; return; } const t = performance.now(), name = S.net.roster().find(q => !q.me)?.a[1] || '';
  if (!S.due) { S.due = t + (mode === 'menu' ? 1300 : 4000); if (mode !== 'menu') UI.notice($t('rooms_14', name), 4); return; } if (t < S.due) return;
  if (mode === 'menu') quit(); else toMenu(); curtain(false); RU.busy = false; RU.R = null; stopSpar(); S.due = S.anew = S.step = 0; S.note = name && $t('pick_32', name); show();
}
/* 待っていた部屋に、人が来た。よそを見ている時は、タブの題でも知らせる */
const TITLE = document.title; function greet(name, same) {
  S.anew = mode === 'menu' || same ? 0 : 1; S.net.tell();      // いま何をしているかを、来た人の画面にすぐ出す
  const ring = () => { shot(1480, .10, .55); setTimeout(() => shot(2220, .16, .6), 130); }; try { navigator.vibrate?.([40, 70, 40]); } catch {} if (!document.hidden) { wake(); return ring(); }
  document.title = $t('pick_32', name); if (ac && prefs.loud) ac.resume().then(() => { ring(); setTimeout(() => { if (document.hidden) ac.suspend().catch(() => {}); }, 1200); }).catch(() => {});
}
document.addEventListener('visibilitychange', () => { S.net?.D.put({ z: document.hidden ? 1 : null }); if (!document.hidden) document.title = TITLE; awake(document.hidden && !!S.net && page === 'meet'); });
/* Chrome は、裏に5分いる頁の時計を、1分に1度まで遅くする。部屋が一覧から出たり入ったりし、来た人も待たされる。開いた RTCDataChannel のある頁は遅くしない決まりなので、裏にいる間だけ、自分から自分への線を1本つないでおく(2027-01-01、Chromium 159 で確かめた) */
let loop = null; async function awake(on) {
  if (!on) { for (const p of loop || []) p.close(); loop = null; return; } if (loop || !window.RTCPeerConnection) return;
  try { const [a, b] = loop = [new RTCPeerConnection(), new RTCPeerConnection()]; for (const [p, q] of [[a, b], [b, a]]) p.onicecandidate = e => q.addIceCandidate(e.candidate).catch(() => {}); a.createDataChannel('wait'); await a.setLocalDescription(); await b.setRemoteDescription(a.localDescription); await b.setLocalDescription(); await a.setRemoteDescription(b.localDescription); } catch {}
}
/* 描く輪(game.js の beat)は、裏のタブでは止まる。部屋で相手を待っている間だけ、ここで卓を進めて、席に居続ける。準備を押した後と試合の間は、これまで通り戻るまで止まる */
setInterval(() => { if (document.hidden && S.net && !S.bot && mode === 'menu' && page === 'meet' && !S.net.ready && (!S.net.M || S.net.M.st === 'over')) { S.net.frame(); door(); } }, 1000);
/* 연습 상대。同じページの中に、もう1人を座らせる */
function startSpar() {
  stopSpar(); const H = WIRE.hub(45), T = TABLE.sit(WIRE.desk(H.join()), who(), hooks), q = S.T?.options?.(), o = [own.era, q ? q[1] : own.arms, 0, q ? q[3] : own.duo], L = TABLE.HALLS[o[0]].L, mine = planeOf(o[0], 0), foe = L.filter(id => AIRCRAFT[id].side !== AIRCRAFT[mine].side)[0] || L[1]; T.opt = [o[0], o[1], 1, o[3], 0, own.map, 0, null, q ? q[7] : own.mode]; T.vote = [own.era, own.map]; T.who.plane = planeOf(o[0], o[3]);
  if (o[3]) S.bot = { T, foe: TABLE.pal(WIRE.desk(H.join()), { name: PALS[Math.random() * PALS.length | 0], plane: TABLE.rides(o[0])[0], era: o[0], duo: 1 }, { wit: .7, fit: .7, seed: Math.random() * 1e6 | 0, spot: hooks.spot }) }; else
  S.bot = { T, foe: TABLE.spar(WIRE.desk(H.join()), { name: BOTS[Math.random() * BOTS.length | 0], plane: foe, era: o[0] }, { wit: .5, fit: .45, seed: Math.random() * 1e6 | 0, hand: { wit: .35, lag: .3, slop: .45, wise: .2, care: .3, seed: Math.random() * 1e6 | 0 } }) };      // hand: 手だけで飛ぶ種類の時の腕前(versus.js の hands)。初めての人でも後ろに回れるくらい
  S.T = T; S.bot.go = 1; if (S.net) S.net.setReady(false); show();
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
/* 기종を選んでいる間に相手の便りが途切れたら、すぐには戻らず、これだけ待つ(ms)。別のアプリを少し見て戻ることがある */
const LONE = 12000;
function frame() {
  door(); fetch_();
  if (page === 'meet' && mode === 'menu') {
    const T = S.T, q = rival(), o = T?.order ? T.options() : null; if (o && !o[5] && q && P2P.on && P2P.invited && !S.touched && !S.bot && q.v.join() !== T.vote.join()) T.setVote(q.v[0], q.v[1]);      // 呼ばれて来た人は、自分で触るまで、呼んだ人の選んだ物に合わせておく
    if (o && o[5] && !q) { S.lone = S.lone || performance.now(); if (performance.now() - S.lone > LONE) { S.lone = 0; S.note = S.with ? $t('pick_31', S.with.name) : ''; T.setOpt({ step: 0 }); } } else S.lone = 0;
    /* 初めの呼び名は、くじで付く。先に座っていた人と同じなら、別の物にする。自分で選んだ名前は変えない */
    if (q && !S.bot && !own.pick && own.no >= 0 && q.a[1] === own.name && T.roster()[1]?.me) { own.no = (own.no + 1 + Math.floor(Math.random() * (CALLS.length - 1))) % CALLS.length; own.name = CALLS[own.no]; keep(); T.setWho({ name: own.name }); show(); }
  }
  if (page === 'meet' && mode === 'menu') { const b = wrong(); if (S.home && P2P.invited && /^(full|gone)$/.test(b)) return home($t(b === 'full' ? 'rooms_11' : 'rooms_12')); const v = b + relayed() + (S.open ? LOBBY.state : '') + !!rival()?.p?.z; if (v !== S.was) { S.was = v; S.bad = b; show(); } }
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
  const T = S.T, i = T.seat(), me = M.S[i], foes = M.S.filter(q => q[3] !== me[3]), E = TABLE.HALLS[M.e], stage = mode === 'menu' && page === 'meet' && PICK.S.on; S.end = null; S.away = false; wake(); stingReady(); S.note = ''; if (stage) faceOff(M, me, foes[0]); else curtain(true, { year: E.y, season: `${$t(E.name)}, ${$t('pick_m' + M.p)}`, hour: MAPS[M.p].hour }, $t(TABLE.winsOf(M) < 3 ? 'meet_130' : 'meet_16', me[1], foes.map(q => q[1]).join(', ')), [me[2], foes[0][2]]); await sureKits(M.S.map(q => q[2])); if (S.T !== T || T.M?.i !== M.i || T.seat() < 0) return;      // 読んでいる間に、どちらかが抜けた
  if (PICK.S.map !== M.p) { if (!stage) await nap(420); PICK.world(M.p); } lend({ me: me[2], foe: foes[0][2], arms: !!M.a, alt: TABLE.altOf(M), skill: 'vet', hour: MAPS[M.p].hour }); await Promise.all([board('me', me[2]), board('foe', foes[0][2]), nap(stage ? 1500 : 1300), ...M.S.map(q => needKit(q[2]))]); await readyPaints(M.S.filter((q, k) => k !== i).map(q => [q[2], q[4]]));
}
/* その맵の中で、雲にも山にも掛からない所を選ぶ。ふたりの始める所から、出会う所まで見る。[x, z, 向き, 高さのずれ] */
function place(M, n) {
  let best = null, top = 1e9; const alt = TABLE.altOf(M), low = Math.min(700, alt * .6), P = MAPS[M.p].spots, up = MAPS[M.p].id === 'storm' ? 0 : 120, R = DUEL.ruleOf(M).gap / 2 || Math.max(...M.S.map(q => DUEL.far(q[2], alt))); for (let i = 0; i < 26 && top > .05; i++) {
    const [x, z] = P[Math.floor(Math.random() * P.length)], th = Math.random() * 2 * PI, y = alt + (i % 3) * up, C = [x, y, z], e = [Math.sin(th), 0, -Math.cos(th)], r = cross(e, UP); let c = 0; for (const s of [-1, -.75, -.5, -.25, 0, .25, .5, .75, 1]) for (const q of [-560, 0, 560]) { const p = add(C, add(mul(e, s * R), mul(r, q))); c += clouds.inside(p); if (y - Math.max(0, groundAt(p[0], p[2])) < low) c += 3; } if (c < top) { top = c; best = [x, z, th, y - alt]; }
  } return best;
}
function launch(w, M) {
  KC.stop(); S.away = false; S.auto = {}; S.rounds = M.n; openSheet(false); const from = PICK.S.vs; begin(w); $('meet').hidden = true; calmDown(from); document.body.classList.remove('picking'); view.open = calm.matches || prefs.view === 'pit' ? 0 : 2.5; setTimeout(() => curtain(false), 60); if (M.n === 1) stinger('title', .5); else shot(900, .16, .4);
}
/* この判を、実際の時計に合わせて進める割合 */
const pace = dt => DUEL.due(fight, S.T ? S.T.time() : 0, lag) / Math.max(1e-4, dt);
function keys_() { const w = fight; if (w.net.duo) return S.away && w.me.alive ? DUEL.brain(w, S.auto, { wit: .4, seed: 5 }, 1 / 60) : view.open > .25 && w.rt?.hush ? { x: 0, y: 0 } : keys(); if (w.t < DUEL.READY) return { x: 0, y: 0 }; return S.away ? DUEL.brain(w, S.auto, { wit: .4, seed: 5, away: 1 }, 1 / 60) : keys(); }
/* 一時停止の代わり。相手は待ってくれないので、その間は機体に任せる */
function openSheet(on) { const st = $('stop'); st.hidden = !on; st.classList.toggle('live', on); $('stFacts').innerHTML = ''; $('anew').hidden = on; const h = st.querySelector('h2'); h.textContent = on ? $t('meet_17') : $t('meet_18'); $('stopSay').hidden = true; $('stopGoal').hidden = !on; if (!on) { SETUP.close(); MANUAL.close(); } if (on) { $('stopGoal').textContent = $t(byHand(fight) ? 'meet_136' : 'meet_21', fight?.net?.duo ? $t('meet_19') : $t('meet_20')); $('goOn').focus({ preventScroll: true }); } }
function hold(on) { held.clear(); if (on && (document.hidden || !document.hasFocus())) return; if (on === S.away) return; S.away = on; if (on) GRIP.rest(true); release(); if (!on) GRIP.rest(false); openSheet(on); }
/* 試合の終わりの画面を出してよいか */
const ready_ = () => !!(S.end && fight?.net && fight.net.M.i === S.end.i);
function finish() {
  if (fight.net.duo) return finishDuo(); const w = fight, M = S.end, i = S.T.seat(), t = M.S[i][3], f = M.S.filter(q => q[3] !== t), [a, b] = [M.w[t], M.w[1 - t]], left = M.L[2] === 'left', win = left ? M.L[1] === t : a > b; mode = 'end'; document.body.classList.remove('cine'); openSheet(false); S.away = false; openMoves(false); hint.id = ''; showHint(); if (S.net === S.T && win) { RUNLOG.kills += a; BOOK.add(w.me.type, { k: a, n: 1 }); saveRun(); } else if (S.net === S.T) { BOOK.add(w.me.type, { n: 1 }); saveRun(); }
  stampGrade(''); plainCard(); $('verdict').textContent = left ? win ? $t('meet_22') : $t('meet_23') : win ? $t('meet_24') : a === b ? $t('meet_25') : $t('meet_26'); { const n = f.map(q => `${q[1]}(${wide(q[2])})`).join(', '); $('why').textContent = left ? $t('meet_27', n) : $t('meet_28', n, a, b); } const X = w.rush?.n || {}, m = w.me, row = (k, v) => `<span>${k} <b>${v}</b></span>`;
  $('tally').innerHTML = row($t('meet_29'), `${w.t / 60 | 0}:${String(Math.round(w.t) % 60).padStart(2, '0')}`) + row($t('meet_30'), $t('meet_31', X.slip || 0, X.atk || 0)) + row($t('meet_32'), m.fired ? $t('meet_33', m.hits, m.fired) : $t('meet_34')); $('extras').hidden = true; $('next').hidden = true; $('replay').hidden = true; $('again').textContent = $t('meet_35'); $('again').disabled = false; label($('back'), $t('meet_36'), 'back');
  $('end').classList.remove('fresh'); $('end').classList.toggle('lost', !win && a !== b); $('end').hidden = false; $('pad').hidden = $('hold').hidden = $('eye').hidden = true; drawTrack(); mixSound(); if (!touch) $('again').focus({ preventScroll: true }); if (left && M.S.length === 2) $('again').disabled = S.T.roster().length < 2; REEL.offer(); show();
}
/* 「다시 붙기」。相手も押せば、次の試合が始まる */
function again() { const T = S.T; if (!T) return; const on = !T.isReady({ r: T.ready }, T.options()); T.setReady(on); }
function quit() { const T = S.T; if (!T) return; T.giveUp(); curtain(false); S.end = S.picked = null; S.spec = 0; openSheet(false); S.away = false; $('again').textContent = $t('meet_37'); $('again').disabled = false; label($('back'), $t('meet_38'), 'plane'); $('pad').hidden = true; calmDown(); setTimeout(show, 0); }

/* ---------- 出来事 ---------- */
function event(e) {
  if (e.what === 'open') { shot(2100, .05, .5); shot(2800, .07, .4); try { navigator.vibrate?.(15); } catch {} return; }
  if (e.what === 'refit') { RUSH.word($t('meet_127'), INK, 1.8, 0); shot(1500, .06, .4); shot(1900, .08, .4); return; }      // 相手が弾を受け取り始めた
  if (e.what === 'bare') return say($t('meet_137'), GOLD, 3);      // ふたりとも撃つ物がなくなった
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
  const wins = TABLE.winsOf(M), N = w.net, t = N.S[N.mine].team, slim = slimW(), low = H < 480, z = slim || low ? 16 : 20, x = SL + (slim ? 16 : 26), y0 = slim || low ? 30 : 38, W_ = done || M.n !== N.M.n ? M.w : N.M.w, name = i => N.S.filter(q => q.team === i).map(q => q.name).join(', '); let y = y0;
  for (const i of [t, 1 - t]) { const c = i === t ? '#fff' : '#ff8a96'; for (let k = 0; k < wins; k++) { board_(x + k * 17 - 1.5, x + k * 17 + 13.5, y, 15, 'rgba(4,16,52,.55)'); board_(x + k * 17, x + k * 17 + 12, y, 12, k < W_[i] ? i === t ? '#fff' : RED : 'rgba(255,255,255,.22)'); } text(name(i), x + wins * 17 + 6, y + .5, z, { a: 'left', f: KR, c, h: .8 }); y += z * 1.55; }
  const left = Math.max(0, Math.ceil(w.limit - w.t)); text(`${left / 60 | 0}:${String(left % 60).padStart(2, '0')}`, x - 1, y + z * .12, z * 1.35, { a: 'left', c: left <= 15 ? GOLD : INK, h: .8 }); boardBox = [0, 0, x + wins * 17 + 6 + 60, y + z * 1.1];
}
/* 何番目の判か。名前は対面の場面と左上に出ているので、ここでは繰り返さない */
function opening(w, M) {
  const N = w.net, t = N.S[N.mine].team, slim = slimW(), low = H < 480, u = w.now, a = clamp(Math.min(u / .25, (DUEL.READY - u) / .3), 0, 1), y = H * (low ? .24 : .20), z = slim ? 46 : low ? 44 : 76, at = Math.min(...M.w) === TABLE.winsOf(M) - 1 ? $t('meet_29') : $t('meet_44', N.M.n);
  g.globalAlpha = a; const k = calm.matches ? 0 : (1 - smooth(u / .3)) * W * .4; big(at, W / 2 - k, y, z, { w: W - 40 }); plate($t('meet_47'), W / 2 + k, y + z * .98 + (slim || low ? 4 : 8), slim || low ? 16 : 19); g.globalAlpha = 1;
}
/* 自分が相手に掛けている輪。閉じれば、短い間だけ弾がよく効く。上から速く突っ込んで掛けた輪(速く閉じて、よく効く)は、閉じる前から黄色 */
function target(w) {
  const L = w.net.lock; if (!L || !L.o.alive || !prefs.hud && !touch) return; const p = spot(vis(L.o).pos); if (!p.on) return; const r0 = clamp(wingOf(L.o) * .62 * focal() / p.z, 20, 70), shade = 'rgba(4,16,52,.5)'; g.lineCap = 'butt';
  if (L.st === 'wind') { const T = L.Tf - L.t0, k = clamp((L.Tf - w.now) / T, 0, 1), r = r0 + 62 * k; for (const [q, c] of [[7, shade], [3.4, DUEL.diving(w) ? GOLD : '#fff']]) for (let i = 0; i < 4; i++) { const m = i * PI / 2 + k * .8; arcAt(p.x, p.y, r, m - .42, m + .42, q, c); } }
  else { const k = clamp(1 - (w.now - L.Tf) / L.B, 0, 1); arcAt(p.x, p.y, r0 + 3, -PI / 2, -PI / 2 + 2 * PI * k, 10, shade); arcAt(p.x, p.y, r0 + 3, -PI / 2, -PI / 2 + 2 * PI * k, 5.5, GOLD); if (!HANDS.on() || !prefs.auto) plate($t('meet_49'), p.x, p.y + r0 + 28 > H - 84 ? p.y - r0 - 26 : p.y + r0 + 28, slimW() ? 16 : 19, { bg: GOLD, c: '#000' }); }
}
/* 判の決着と、次の判までの間 */
function verdict_(w, M, done) {
  const N = w.net, t = N.S[N.mine].team, L = M.L, slim = slimW(), low = H < 480, v = done ? L[1] < 0 ? $t('meet_25') : L[1] === t ? $t('meet_24') : $t('meet_26') : w.over.both ? $t('meet_25') : w.over.win ? $t('meet_24') : w.over.lose ? $t('meet_26') : $t(N.bare > 3 ? 'meet_138' : 'meet_50'), z = slim ? 52 : low ? 44 : 84, y = low ? 84 : H * (slim ? .17 : .22); if (KC.on && KC.K.full && overT < 2.2) return;
  big(v, W / 2, y, z, { w: W - 40, d: (done ? L[1] >= 0 && L[1] !== t : w.over.lose) ? REDD : BLU }); if (!done) return; big(`${M.w[t]} : ${M.w[1 - t]}`, W / 2, y + z * 1.02, z * .8, { c: GOLD }); if (M.st === 'go' && M.n > N.M.n) { const s = ((M.hb === S.T.D.id ? M.r0 : M.r0 - S.T.D.off(M.hb)) - WIRE.now()) / 1000; if (s > 0 && s < 9) text($t('meet_51', Math.ceil(s)), W / 2, y + z * 1.72, slim ? 16 : 20, { f: KR, h: .8 }); }
}

/* ---------- 함께 출격 ---------- */
const palName = () => fight?.net?.mate?.nick || '';
/* 試合の始まり。幕を下ろして、最初の時代の形を読む */
async function pave(M, R) {
  const q = M.S[1 - S.T.seat()], E = eraOf(R); Object.assign(S, { end: null, away: false, picked: null, spec: 0, note: '' }); Object.assign(RU, { R, pick: null, big: null, pops: [], shown: 0, busy: true, wait: 0 }); $('cards').hidden = true;
  curtain(true, { ...E, season: seasonOf(R), hour: hourOf(R) }, $t('meet_54', q[1]), [E.me, R.foe]); wake(); stingReady(); setTimeout(() => { if (RU.R === R) { calmDown(); WX.set('clear'); PICK.S.map = -1; } }, 460); await sureKits([E.me, R.foe, R.foe2, q[2]]); if (RU.R !== R) return; await Promise.all([boardEra(R), needKit(q[2]), nap(1300)]); await readyPaints([[q[2], q[4]]]);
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
    if (change) { R.ride = await askRide(R); if (!ok()) return; P.seat = 1; DUO.seedFor(R, T.M); const E = eraOf(R); curtain(true, { ...E, season: seasonOf(R), hour: hourOf(R) }, $t('meet_55', wa(AIRCRAFT[E.me].name)), [E.me, R.foe]); radioVoice('ctl', ERAS[R.era]?.or.length ? 'ride' : 'change'); await nap(420); await sureKits([E.me, foeOf(R), R.foe2]); if (!ok()) return; await Promise.all([boardEra(R), nap(1300)]); }
    else { DUO.seedFor(R, T.M); await Promise.all([needKit(R.foe), R.foe2 && needKit(R.foe2)]); if (!ok()) return; prefs.foe = R.foe; await board('foe', R.foe); }
    if (!ok()) return; P.sent = WIRE.now(); T.turn = change; T.next(eraOf(R).me);
  } catch (e) { console.error(e); if (!ok()) return; toMenu(); UI.notice(NO_KIT); curtain(false); }
}
/* 相手が抜けた。戦いの途中なら、残りの敵を引き取って、ひとりの連続出撃として続ける */
function alone() {
  const w = fight, R = RU.R, P = S.picked; S.picked = null; if (!(mode === 'fight' && w?.net?.duo) || !R) { if (mode !== 'menu' && mode !== 'end') return; curtain(false); RU.busy = false; if (mode === 'end') { RU.R = fight?.run || null; S.end = S.T?.M || S.end; } else RU.R = null; calmDown(); S.note = $t('meet_57'); return show(); }      // 結果の画面から出直す支度の間に抜けた時も、幕を上げて戻す
  const n = palName(); DUO.alone(w); if (w.over || !w.me.alive) return; Object.assign(R, { duo: false, mates: 0, guest: 1 }); say($t('meet_60', n), GOLD, 4); if (P) nextUp(R, w, P.change, P.seat);
}
/* 毎フレーム。選ぶのを待たせすぎないよう、20秒たてば、強化は最初の物、機体はいま選んでいる物に決める。相手が選んだ機体の形も先に読んでおく */
const CHOOSE = 20;
function tend() {
  const N = fight?.net; if (!N?.duo) return; const t = WIRE.now(); if (RU.pick && !N.lone) { if (!S.askAt) { S.askAt = t; S.askN = 99; S.head = $('cdHead').textContent; } const n = Math.ceil(CHOOSE - (t - S.askAt) / 1000); if (n <= 0) { S.askAt = 0; RU.sure ? RU.sure() : takeCard(RU.pick[0]); } else if (n !== S.askN) { S.askN = n; if (RU.ride) SOLO.count(n); else if (n <= 10) $('cdHead').textContent = `${S.head} ${n}`; } } else S.askAt = 0;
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
function overDuo(M) { S.end = M; if (mode === 'menu') { curtain(false); calmDown(); RU.busy = false; RU.R = null; } else if (mode === 'fight' && fight?.net?.duo && !fight.over && M.L?.[2] === 'down') fight.over = { win: false, lose: true, both: false, t: fight.t, pts: 0, left: 1 }; show(); }
function finishDuo() {
  const w = fight, R = w.run, N = w.net, m = N.mate, his = m.tally || [0, 0], sum = Math.round(R.score + his[0]), was = own.best, fresh = sum > was, E = eraOf(R), done = R.no - R.from * 4; R.time += w.t; mode = 'end'; document.body.classList.remove('cine', 'picking'); $('cards').hidden = true; openSheet(false); S.away = false; openMoves(false); hint.id = ''; showHint(); if (fresh) { own.best = sum; keep(); } RUNLOG.kills += R.kills; BOOK.run(R); for (const a of R.aces) if (!RUNLOG.aces.includes(a)) RUNLOG.aces.push(a); saveRun();
  stampGrade(w.rush?.grade); runCard(R, sum, fresh, fresh ? was ? $t('meet_66', num(sum - was)) : $t('meet_67') : $t('meet_68', num(was))); $('why').textContent = $t('meet_75', R.era >= ERAS.length ? $t('meet_69', (R.era - ERAS.length) * 4 + R.wave + 1) : $t('meet_74', E.year, [$t('meet_70'), $t('meet_71'), $t('meet_72'), $t('meet_73')][R.wave]));
  const row = (a, b) => `<span>${a} <b>${b}</b></span>`, line_ = (n, s, k) => row(n, $t('meet_76', num(s), k)); $('tally').innerHTML = row($t('meet_77'), $t('meet_78', done)) + line_(N.M.S[N.mine]?.[1] || own.name, R.score, R.kills) + line_(m.nick, his[0], his[1]) + row($t('meet_79'), lasted(R.time)); const have = {}; for (const id of R.order) if (id !== 'fix' && id !== 'mate') have[id] = (have[id] || 0) + 1; $('extras').innerHTML = Object.entries(have).map(([id, n]) => `<li class="card">${picture(id)}${CARD_TEXT[id][0]}${n > 1 ? ` ${$t('meet_80', n)}` : ''}</li>`).join(''); $('extras').hidden = !R.order.length;
  $('next').hidden = $('replay').hidden = true; $('again').textContent = $t('meet_81'); label($('back'), $t('meet_36'), 'back'); $('end').classList.toggle('fresh', fresh); $('end').classList.remove('lost'); $('end').hidden = false; $('pad').hidden = $('hold').hidden = $('eye').hidden = true; drawTrack(); mixSound(); radioVoice('ctl', fresh && was ? 'record' : 'home'); if (!touch) $('again').focus({ preventScroll: true }); REEL.offer(); show(); if (N.lone) $('again').disabled = true;
}

/* ---------- 対面 ---------- */
/* ふたりとも준비を押してから飛び始めるまで。pick.js の versus に、ふたりの名前を載せる */
function faceOff(M, me, foe) {
  const E = TABLE.HALLS[M.e], put = (id, q) => { const e = $(id); e.querySelector('b').textContent = q[1]; e.querySelector('span').textContent = wide(q[2]); }; put('mtDuA', me); put('mtDuB', foe); $('mtDuC').textContent = `${$t(E.name)}  ${$t('pick_m' + M.p)}  ${$t('pick_h' + M.p)}\n${$t(TABLE.winsOf(M) < 3 ? 'pick_47' : 'pick_37')}`; $('meet').classList.add('fight'); PICKUI.call(false); PICK.versus(me[2], foe[2]); stinger('title', .6);
}
/* 待合室の空と字を片付ける。from: 対面の場面から飛び立つ時は、白く抜けてから戦いを見せる */
function calmDown(from) { $('meet').classList.remove('fight', 'dash', 'deal'); if (!PICK.S.on) return; PICK.rest(); if (from && !calm.matches) { const m = $('mist'); m.style.opacity = 1; setTimeout(() => { m.style.transition = 'opacity .5s'; m.style.opacity = 0; setTimeout(() => { m.style.transition = ''; }, 560); }, 50); } }

/* ---------- 待合室 ---------- */
Object.assign(PICKUI.on, {
  calls: () => CALLS, mine: () => own.name,
  vote(e, m) { wake(); const T = S.T; if (T && T.order && T.options()[5]) return; S.touched = 1; S.note = ''; const v = T ? T.vote : [own.era, own.map]; own.era = e ?? v[0]; own.map = m ?? v[1]; keep();      // 呼んだ人に合わせていた物を、触っていない方は、そのまま残す
    tick_(); if (T) T.setVote(own.era, own.map); show(); },
  mode(v, m) { wake(); const o = S.T ? S.T.options() : [0, 0, 0, own.duo, 0, 0, null, own.mode]; if (v === (o[3] ? 1 : 0) && (v || m === o[7])) return; own.duo = v; if (!v) own.mode = m; keep(); tick_(); if (S.bot) stopSpar(); S.note = ''; if (S.T) S.T.setOpt({ duo: v, mode: own.mode }); show(); },      // v 함께 출격か  m 맞대결の種類
  ride(id) { wake(); const T = S.T; if (!T || id === T.who.plane) return; own[isDuo() ? 'wing' : 'ride'][T.options()[0]] = id; keep(); tick_(); T.setWho({ plane: id }); show(); },
  name(v, i) { const n = TABLE.clean(v, 8) || own.name; own.no = i >= 0 ? i : n === own.name ? own.no : -1; own.name = n; own.pick = 1; keep(); if (S.T) S.T.setWho({ name: n }); if (S.net && S.net !== S.T) S.net.setWho({ name: n }); show(); ROOMS.draw(); },
  open(v) { wake(); if (v === S.open) return; setOpen(v); S.note = ''; tick_(); door(); show(); }
});
const tick_ = () => { shot(900, .05, .45); shot(1700, .04, .22); };
$('mtGo').onclick = () => { wake(); const T = S.T; if (!T) return; const on = !T.isReady({ r: T.ready }, T.options()); S.note = ''; shot(on ? 320 : 700, .10, on ? .9 : .4, on ? 'lowpass' : undefined); if (on) shot(1300, .05, .4); T.setReady(on); }; $('mtSpar').onclick = () => { wake(); S.note = ''; startSpar(); };
for (const [id, v] of [['cvVs', 0], ['cvDuo', 1]]) $(id).onclick = () => { own.duo = v; keep(); wake(); swipe(open_); };
/* 左上の矢印。기종からは시대와 맵へ、そこからは表紙へ */
/* 部屋を出る。목록から来た時は、목록へ。say: 入れなかった訳 */
const home = say => { if (S.home === 2) return; const back = S.home; if (back) S.home = 2; swipe(() => { leaveAll(); goPage('cover'); if (back) ROOMS.open(say); }); };
$('mtHome').onclick = () => { if (PICKUI.busy) return; if (!S.step) return home(); S.note = ''; S.mine = 1; if (S.bot) { stopSpar(); S.step = 0; } else S.T?.setOpt({ step: 0 }); show(); };
const rival = () => { const T = S.T; if (!T || !T.order) return null; return T.roster().find(q => !q.me) || null; };
/* 変わった所だけ書き直す */
function show() {
  if (mode === 'end' && fight?.net && (S.end || fight.net.duo)) { if (fight.net.lone || !S.end) { $('again').textContent = fight.net.lone ? $t('meet_86') : $t('meet_81'); $('again').disabled = true; return; } const T = S.T, o = T.options(), on = T.isReady({ r: T.ready }, o), L = T.roster(), b = L.find(q => !q.me && T.isReady(q, o)); $('again').textContent = L.length < 2 ? fight.net.duo ? $t('meet_86') : $t('meet_87') : on ? $t('meet_88') : b ? $t('meet_89') : fight.net.duo ? $t('meet_81') : $t('meet_35'); $('again').disabled = L.length < 2; return; }
  if (page !== 'meet' || mode !== 'menu' || $('meet').hidden || PICKUI.busy) return; const T = S.T, on = !!(T && T.order), L = on ? T.roster().slice(0, TABLE.SEATS) : [], o = T ? T.options() : [own.era, own.arms, 0, own.duo, own.map, 0, null, own.mode], duo = o[3], me = L.find(q => q.me), foe = L.find(q => !q.me), M = T?.M, busy = M && M.st !== 'over'; if (busy && T.seat() >= 0) return;      // 試合の支度が始まったら、舞台は試合の物
  const wait = on && o[5] && !foe && S.step && S.with; if (wait && !S.lone) S.lone = performance.now(); const step = on && o[5] && (foe || wait) ? 1 : 0; if (step && !S.step) { S.step = 1; S.note = ''; return PICKUI.deal(o[6], o[0], o[4], duo, show); } if (!step && S.step) { S.step = 0; if (foe && !S.mine && !S.note) S.note = $t('pick_30', foe.a[1]); } S.mine = 0;
  const solo = duo ? $t('meet_90') : $t('meet_91'), bad = S.bad = wrong(), far = bad ? { off: $t('meet_95'), down: $t('meet_92'), full: $t('meet_93'), stuck: $t('meet_94'), odd: $t('meet_111'), gone: $t('meet_123') }[bad] : '', seat = q => q && { name: q.a[1], plane: q.me ? T.who.plane : q.a[2], vote: q.v, ok: T.isReady(q, o), busy: !!q.b, off: !!q.p?.z }, A = seat(me) || { name: own.name, plane: planeOf(o[0]), vote: [own.era, own.map], ok: false }, B = foe ? S.with = seat(foe) : wait ? { ...S.with, ok: false, away: true } : null, vote = T ? T.vote : [own.era, own.map];
  const say = [S.note, far || (S.state === 'off' ? $t('meet_96', solo) : !on ? $t('meet_97') : busy ? $t('meet_98') : step ? '' : foe ? B.ok && !A.ok ? $t('pick_11', B.name) : A.ok ? $t('pick_12', B.name) : duo ? $t('pick_10') : $t('pick_9') : P2P.on ? seek() ? $t('meet_97') : S.open ? { on: $t('rooms_8'), down: $t('rooms_10') }[LOBBY.state] || $t('rooms_9') : $t('meet_101') : $t('meet_104', duo ? $t('meet_102') : $t('meet_103'))), foe && relayed() && !S.bot && !step ? $t('meet_126') : ''].filter(Boolean).join(' ');
  PICKUI.draw({ step: step ? 'ride' : 'where', duo: !!duo, mode: o[7], open: P2P.on && LOBBY.on && on && !S.bot && !bad ? S.open : null, on, busy: busy || !!wait, era: vote[0], map: vote[1], set: [o[0], o[4]], me: A, foe: B, say, bad: !!bad, fresh: /^(gone|full)$/.test(bad), off: S.state === 'off', wait: !on && S.state !== 'off', go: !on ? S.state === 'off' ? $t('meet_112') : $t('meet_113') : step ? A.ok ? $t('meet_114') : $t('meet_115') : A.ok ? $t('pick_3') : $t('pick_2') }); askFace();
  if (!PICK.S.on) PICK.enter(); if (step) { const E = duo ? ERAS[o[0]] : TABLE.HALLS[o[0]], m = duo ? ERA_MAP[o[0]] : o[4]; if (PICK.S.map !== m) PICK.world(m); PICK.ride(A.plane, B.plane, duo, duo ? E.arms : E.load || false); PICK.hot(A.ok); } else PICK.where(vote[0], duo ? ERA_MAP[vote[0]] : vote[1], duo);
}
/* リンクを送る釦。部屋の番号が決まるまでは、待っていることを見せる。うまくいっていない時は「다시 해 보기」になる */
function askFace() { if (!P2P.on) return; const b = $('mtAsk'), ok = !!P2P.code && !seek() || !!S.bad; b.disabled = !ok; b.classList.toggle('wait', !ok); if (!S.said) b.textContent = S.bad ? S.bad === 'odd' ? $t('html_123') : $t('meet_124') : ok ? $t('meet_118') : $t('meet_113'); }
/* リンクを送る */
if (P2P.on) {
  P2P.tell = () => { if (S.state !== 'off') show(); }; $('mtAsk').hidden = false; let back = 0;
  $('mtNew').onclick = () => retry(true); $('mtAsk').onclick = async () => { if (S.bad) return retry(); if (!P2P.code) return; const url = P2P.link(), b = $('mtAsk'), said = s => { clearTimeout(back); S.said = 1; b.textContent = s; back = setTimeout(() => { S.said = 0; askFace(); }, 2600); }; if (touch && navigator.share) { try { await navigator.share({ title: 'CHECK SIX', text: isDuo() ? $t('meet_119') : $t('meet_120'), url }); return; } catch (e) { if (e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(url); said($t('meet_121')); } catch { prompt($t('meet_122'), url); } };
  if (P2P.code) { try { const [c, o, h] = (sessionStorage.getItem(OPEN) || '').split(' '); if (c === P2P.code) { S.open = +o; S.home = +h; } } catch {} const t = setInterval(() => { if (!document.body.classList.contains('ready') || mode !== 'menu') return; clearInterval(t); if (page === 'cover') open_(); }, 150); }      // 番地に部屋の番号があれば、すぐ待合室へ。呼ばれた人も、リンクを送りに行った間に頁を読み直された人も
}

return { S, own, frame, room, spar: startSpar, pace, picked, cam: cam_, coat: k => k === 'foe' && PICK.S.step === 'ride' ? rival()?.a[3] || '' : undefined, get duo() { return isDuo(); }, keys: keys_, hold, ready: ready_, finish, again, quit, event, draw, rival, show, leaveAll, open: open_ };
})();
