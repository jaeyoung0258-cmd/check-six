'use strict';
/* ==================================================================
   人とつないで遊ぶ画面。待合室(だれがいるか、시대와 맵、기종)、맞대결の判の始まりと終わり・点・相手に掛けた輪、동반 출격の組と組の間・見守り・終わり
   決まりは versus.js(맞대결)と duo.js(동반 출격)、卓の進みは table.js、つなぎ方は wire.js。待合室の空は pick.js、文字と釦は pickui.js
   S.net 人の卓  S.bot 연습 상대との卓  S.T いま見ている方の卓
   ================================================================== */
const MEET = (() => {
const S = { net: null, bot: null, T: null, state: '', share: null, away: false, auto: {}, end: null, seen: '', tip: 0, asked: 0, rounds: 0, picked: null, spec: 0, askAt: 0, askN: 0, head: '', note: '', bad: '', step: 0, touched: 0, lone: 0, open: 0, home: 0, met: 0, here: 0, came: 0, anew: 0, due: 0, door: 0, tied: false, quick: 0, rush: null, seen_: new Map(), pre: new Set(), spy: '', drawn: '', coat: '' };      // step: 画面が見せている段(0 시대와 맵、1 기종)  open: 방 목록に載せる部屋か  home: 방 목록から来たか(戻る先)  met: この部屋で、だれかに会ったか  here 相手が来ている  anew 戦いや結果の画面の間に来た人がいる  due 대기실へ戻る時刻  tied 条件を変えられない(누구나 들어오는 部屋の客、または試合の途中)  quick 席に着いたら、컴퓨터とすぐ始める  spy 見守っている相手の slot  pre 先に読み始めた機体  drawn 待合室に出している人  coat 後ろに飛んでいる相手の塗装
const CALLS = SIGN.names, BOTS = [$t('meet_13'), $t('meet_14')], PALS = [$t('meet_15')];
const MOST = [2, TABLE.SIDE], own = { name: '', no: -1, era: 2, map: 2, size: [1, 2], ride: {}, duo: 0, mode: 0, wing: {}, best: 0, pick: 0 }; try { const d = JSON.parse(localStorage.getItem('dogfight-meet') || '{}'); { const n = SIGN.tidy(d.name); if (!SIGN.odd(n)) own.name = n; } if (CALLS[d.no]) own.name = CALLS[own.no = d.no]; if (Number.isInteger(d.era)) own.era = TABLE.hallOf(d.era); if (MAPS[d.map]) own.map = d.map; if (d.ride && typeof d.ride === 'object') for (const [e, id] of Object.entries(d.ride)) if (TABLE.HALLS[e]?.L.includes(id)) own.ride[e] = id; own.duo = d.duo ? 1 : 0; if (Array.isArray(d.size)) own.size = MOST.map((m, i) => clamp(d.size[i] | 0, 1, m)); if (DUEL.MODES[d.mode]) own.mode = d.mode; own.best = +d.best || 0; own.pick = d.pick ? 1 : 0; if (d.wing && typeof d.wing === 'object') for (const [e, id] of Object.entries(d.wing)) if (TABLE.rides(e).includes(id)) own.wing[e] = id; } catch {}
const keep = () => { try { localStorage.setItem('dogfight-meet', JSON.stringify(own)); } catch {} }; if (!own.name) { own.no = Math.floor(Math.random() * CALLS.length); own.name = CALLS[own.no]; own.pick = 0; keep(); }      // 1度付けた名前は、次に開いた時も同じ。no: 自分で付けていない時の番号(言語を替えると、呼び名もその言語になる)
/* MOST, size: 1つの隊の人数の上限と、前に選んだ数。[링크로만 들어오는 部屋, 누구나 들어오는 部屋] */
const sizeNow = () => own.duo ? 1 : own.size[S.open], planeOf = (e, duo = own.duo) => duo ? own.wing[e] || TABLE.rides(e)[0] : own.ride[e] || TABLE.HALLS[e].L[0], who = () => ({ name: own.name, plane: planeOf(own.era), paint: prefs.paint || '', era: own.era, map: own.map, size: sizeNow(), duo: own.duo, mode: own.mode, guest: P2P.on && P2P.invited ? 1 : 0 }), optsOf = T => { const o = T.options(); o[0] = T.eraNow(o); return o; }, isDuo = () => S.T ? !!S.T.options()[3] : !!own.duo, wide = id => wa(AIRCRAFT[id].name);

/* ---------- 部屋に入る、出る ---------- */
const hooks = { load, place, last: (e, duo) => own[duo ? 'wing' : 'ride'][e], busy: () => mode === 'menu' ? 0 : mode === 'end' && !S.bot ? 2 : 1, begin: launch, pave, spot: R => PLACES[eraOf(R).at], wave, placed, joined, extra: w => w.run ? { v: [Math.round(w.run.score), w.run.kills] } : null, alone, parted, missed, lost, out, over(M) { if (M.m) return overDuo(M); if (mode === 'menu' || mode === 'end') { curtain(false); calmDown(); } S.end = M; if (fight?.net && !fight.over) fight.over = { win: M.L[1] === M.S[S.T.seat()][3], lose: M.L[1] >= 0 && M.L[1] !== M.S[S.T.seat()][3], both: M.L[1] < 0, t: fight.t, pts: 0, left: 1 }; show(); }, change: show };
async function open_() {
  if (S.net) leaveAll(); goPage('meet'); S.state = 'wait'; S.step = S.touched = S.lone = 0; S.with = null; PICKUI.reset(); show(); const ok = await WIRE.open(); if (page !== 'meet') return; if (!ok) { S.state = 'off'; return show(); }
  await sitDown(0);
}
/* 방 목록(rooms.js)から。code があればその部屋へ、無ければ新しい部屋を作る。m: 맞대결の種類(함께 출격 は -1)  open: 목록に載せるか。1つの隊の人数は own.size */
function room(m, open, code) { leaveAll(); own.duo = m < 0 ? 1 : 0; if (m >= 0) own.mode = m; keep(); P2P.code = code || ''; P2P.invited = !!code; S.home = 1; S.open = open ? 1 : 0; return open_(); }
/* 席がいっぱいなら、次の部屋へ */
async function sitDown(k) {
  try { const line = await WIRE.enter(k ? `duel-${k + 1}` : 'duel'); if (page !== 'meet') return line.leave(); line.room?.(P2P.invited ? 2 * TABLE.SIDE : own.duo ? TABLE.CREW : 2 * sizeNow(), !P2P.invited); S.net = TABLE.sit(WIRE.desk(line), who(), hooks); S.net.no = k; if (!S.bot) S.T = S.net; S.state = 'on'; S.net.opt = [own.era, sizeNow(), 0, own.duo, P2P.on && P2P.invited ? 1 : 0, own.map, 0, null, own.mode]; setOpen(S.open); } catch { S.state = 'off'; } show();
}
function leaveAll() { stopSpar(); if (S.net) { S.net.leave(); S.net = null; } S.T = null; S.state = ''; S.end = null; LOBBY.post(null); S.met = S.here = S.came = S.anew = S.quick = 0; S.seen_.clear(); if (S.home) { P2P.code = ''; P2P.invited = false; S.home = 0; } setOpen(0); }      // 목록から入った部屋は、出たら番号ごと忘れる。次に「맞대결」を押した時に、知らない人の部屋へ入らないように

/* ---------- だれでも入れる部屋 ---------- */
/* 목록に載せるかを決めるのは、いちばん先に座った人。その人の机に g で出しておき、後の人は同じ値に合わせておく。先の人が抜けたら、残った人がそのまま受け継ぐ */
const OPEN = 'dogfight-open';      // 頁を読み直しても、開けておいた部屋は開いたまま。中身は「番号 목록に載せるか 목록から来たか」
function setOpen(v) { S.open = v ? 1 : 0; if (S.net) S.net.open = S.open; S.net?.D.put({ g: S.open || null }); try { if (P2P.code && (S.open || S.home)) sessionStorage.setItem(OPEN, `${P2P.code} ${S.open} ${S.home}`); else sessionStorage.removeItem(OPEN); } catch {} }
/* 목록に出す札。載せない時は null */
function card() {
  const T = S.net; if (!S.open || !T?.order || !/^(wait|on)$/.test(P2P.state)) return null; const L = T.roster(), q = L[1]; if (!L[0].me) return null;
  const o = T.options(L), team = TABLE.openEnded(o), M = (q || team) && T.M && T.M.st !== 'over' && (team || T.seat() >= 0) ? T.M : null, v = L[0].v, solo = !S.bot && mode === 'fight' && !!fight?.net; return { c: P2P.code, m: o[3] ? -1 : o[7], e: M?.m ? Math.min(ERAS.length - 1, M.g >> 2) : o[5] ? o[0] : v[0], p: o[5] ? o[4] : v[1], a: TABLE.sizeOf(o), k: Math.min(L.length, TABLE.roomOf(o)), s: M || solo ? 2 : q ? 1 : 0, n: T.who.name, g: q && !team ? q.a[1] : '', w: M && !M.m ? M.w : null };
}
/* 部屋の戸口。목록の札を新しくし、人が来たのを見つける。描く輪とは別に、裏のタブでも1秒に1度は通る */
function door() {
  const t = performance.now(), T = S.net; if (!T?.order || t - S.door < 200) return; S.door = t; const L = T.roster(), q = L.find(q => !q.me), o = T.options(L), team = TABLE.openEnded(o); if (!L[0].me) S.open = T.open = L[0].g; LOBBY.post(card()); T.D.line.room?.(T.solo && T.who.guest ? 2 * TABLE.SIDE : TABLE.roomOf(o), L[0].me);
  if (S.home && P2P.invited) { if (q) S.met = 1; else if (S.met && !S.bot) { P2P.heir(); setOpen(S.open); S.note = $t('rooms_13'); show(); } }      // 목록から来た部屋で、先の人が抜けた。残った人が、この部屋で次の人を待つ
  if (!q) { if (mode === 'end' && o[5] && !team && !S.open && T.D.list.some(p => !met_(p.id))) T.setOpt({ step: 0 }); S.here = S.anew = 0; S.seen_.clear(); return; }      // 結果の画面の間に相手が抜け、別の人がつながった。前の人と決めた所から始まらないように、席に着く前に시대와 맵へ戻しておく。同じ人が戻っただけなら、そのまま。누구나 들어오는 部屋は、host の選んだ物のまま
  const V = S.seen_, alone = ![...V.values()].includes(0); for (const id of V.keys()) if (!L.some(p => p.id === id)) V.delete(id);      // V: 来た人と、初めて見えた時刻。知らせた後は 0
  for (const p of L) { if (p.me || V.get(p.id) === 0) continue; if (!V.has(p.id)) V.set(p.id, t); if (t - V.get(p.id) < 500) continue; V.set(p.id, 0); S.here = 1; if (L[0].me) greet(p.a[1], met_(p.id), team, alone); }
}
const met_ = id => !!S.net.M?.S.some(s => s[0] === id);      // いまの試合を、いっしょにした人か
/* 人が来たら、대기실へ戻る。연습の間と、前の相手が抜けた結果の画面から。知らせを読む間だけ待つ。ひとりで続けている함께 출격は、終わってから */
function fetch_() {
  if (!S.here || !(S.bot ? /^(menu|fight|end)$/.test(mode) : S.anew && mode === 'end')) { S.due = 0; return; } const t = performance.now(), name = S.net.roster().find(q => !q.me)?.a[1] || '';
  if (!S.due) { S.due = t + (mode === 'menu' ? 1300 : 4000); if (mode !== 'menu') UI.notice($t(TABLE.openEnded(S.net.options()) ? 'lobby_26' : 'rooms_14', name), 4); return; } if (t < S.due) return;
  if (mode === 'menu') quit(); else toMenu(); curtain(false); RU.busy = false; RU.R = null; stopSpar(); S.due = S.anew = S.step = 0; S.note = name && $t('pick_32', name); show();
}
/* 待っていた部屋に、人が来た。よそを見ている時は、タブの題でも知らせる */
const TITLE = document.title; function greet(name, same, team, alone) {
  if (!team) S.anew = mode === 'menu' || same ? 0 : 1; else if (mode === 'end' && alone && !same) S.anew = 1; else if (!same && mode === 'fight') tellFeed($t('pick_32', name), GOLD, 4); else if (!same && mode === 'end') UI.notice($t('pick_32', name), 3); S.net.tell();      // いま何をしているかを、来た人の画面にすぐ出す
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
  const q = S.T?.options?.(), n = q ? TABLE.sizeOf(q) : sizeNow(), duo = q ? q[3] : own.duo, kind = q ? q[7] : own.mode; stopSpar(); const H = WIRE.hub(45), T = TABLE.sit(WIRE.desk(H.join()), { ...who(), size: n, guest: 0 }, hooks), e = own.era, L = TABLE.HALLS[e].L, mine = planeOf(e, 0), foe = L.filter(id => AIRCRAFT[id].side !== AIRCRAFT[mine].side)[0] || L[1], seed = () => Math.random() * 1e6 | 0; T.opt = [e, n, 1, duo, 0, own.map, 0, null, kind]; T.vote = [e, own.map]; T.who.plane = planeOf(e, duo);
  S.bot = { T, foe: duo ? TABLE.pal(WIRE.desk(H.join()), { name: PALS[Math.random() * PALS.length | 0], plane: TABLE.rides(e)[0], era: e, duo: 1 }, { wit: .7, fit: .7, seed: seed(), spot: hooks.spot }) : n > 1 ? null : TABLE.spar(WIRE.desk(H.join()), { name: BOTS[Math.random() * BOTS.length | 0], plane: foe, era: e }, TABLE.witOf(seed())) };      // 隊の戦いでは、自分の端末が残りの席を全部受け持つので、向かいに座る人は要らない
  S.T = T; S.bot.go = 1; if (S.net) S.net.setReady(false); show();
}
function stopSpar() { if (!S.bot) return; S.bot.T.leave(); S.bot.foe?.T.leave(); S.bot = null; S.T = S.net; }
/* 컴퓨터とすぐ始める。1대1 は練習。隊の戦いは部屋のまま始めるので、後から来た人も次の判から入れる */
function spar() { S.note = ''; if (TABLE.sizeOf(S.T?.options() || [0, sizeNow(), 0, own.duo]) < 2 || S.state === 'off') return startSpar(); S.quick = 1; show(); }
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
    const T = S.T, q = rival(), L = T?.order ? T.roster() : [], o = T?.order ? T.options(L) : null, keep_ = !!o && (TABLE.openEnded(o) || !!L[0].g); if (o && !o[5] && q && P2P.on && P2P.invited && (!S.touched || L[0].g) && !S.bot && !L[0].me && L[0].v.join() !== T.vote.join()) T.setVote(...L[0].v);      // 呼ばれて来た人は、自分で触るまで、呼んだ人の選んだ物に合わせておく。누구나 들어오는 部屋では、ずっと合わせる
    if (o && o[5] && !q && !keep_) { S.lone = S.lone || performance.now(); if (performance.now() - S.lone > LONE) { S.lone = 0; S.note = S.with ? $t('pick_31', S.with.name) : ''; T.setOpt({ step: 0 }); } } else S.lone = 0;
    /* 初めの呼び名は、くじで付く。先に座っていた人と同じなら、まだだれも使っていない物にする。自分で選んだ名前は変えない */
    if (q && !S.bot && !own.pick && own.no >= 0 && L.slice(0, L.findIndex(p => p.me)).some(p => p.a[1] === own.name)) { const free = CALLS.map((_, i) => i).filter(i => !L.some(p => p.a[1] === CALLS[i])); own.no = free[Math.random() * free.length | 0] ?? own.no; own.name = CALLS[own.no]; keep(); T.setWho({ name: own.name }); show(); }
    if (S.quick && T?.order) { S.quick = 0; T.setReady(true); }
  }
  if (mode === 'menu' && page === 'meet' || mode === 'end') { const v = S.T?.order ? S.T.rush() : null, n = v === null ? null : Math.ceil(v); if (n !== S.rush) { S.rush = n; show(); } }
  if (page === 'meet' && mode === 'menu') { const b = wrong(); if (S.home && P2P.invited && /^(full|gone)$/.test(b)) return home($t(b === 'full' ? 'rooms_11' : 'rooms_12')); const v = b + relayed() + (S.open ? LOBBY.state : '') + !!rival()?.p?.z; if (v !== S.was) { S.was = v; S.bad = b; show(); } }
  if (S.net) { S.net.frame(); if (S.net.order && page === 'meet' && mode === 'menu') { const L = S.net.roster(), i = L.findIndex(q => q.me); if (i >= TABLE.roomOf(S.net.options(L))) { const k = S.net.no + 1; S.net.leave(); S.net = null; S.state = 'wait'; if (k < 6) sitDown(k); } } }
  if (S.bot) { S.bot.T.frame(); if (S.bot.go && S.bot.T.order && (!S.bot.foe || S.bot.T.roster().length > 1)) { S.bot.go = 0; S.bot.T.setReady(true); } S.bot?.foe?.frame(); }
  tend();
}

/* ---------- 1試合 ---------- */
/* 形を読む。途切れても、相手が待ってくれる間は読み直す。needKit の中でも1つにつき2度取り直している */
async function sureKits(L) { for (let i = 0; ; i++) try { return await Promise.all([...new Set(L.filter(Boolean))].map(needKit)); } catch (e) { if (i > 2) throw e; await nap(1200); } }
/* どうしても読めなかった。前の機体の姿のまま戦わせず、待合室へ戻して知らせる */
function lost(M, e) { console.error(e); if (mode === 'menu') quit(); else toMenu(); curtain(false); RU.busy = false; RU.R = null; S.note = NO_KIT + '.'; show(); }
function out(M) { if (mode === 'menu') quit(); else toMenu(); curtain(false); S.note = $t(M.st === 'over' ? 'meet_148' : 'meet_147'); show(); }
/* again: 途中で人が加わって、読み直すだけ。結果を見せている後ろで済ませる */
async function load(M, again) {
  if (again) { await sureKits(M.S.map(q => q[2])); return readyPaints(M.S.filter((q, k) => k !== S.T.seat()).map(q => [q[2], q[4]])); }
  const T = S.T, i = T.seat(), me = M.S[i], foes = M.S.filter(q => q[3] !== me[3]), E = TABLE.HALLS[M.e], stage = mode === 'menu' && page === 'meet' && PICK.S.on; S.end = null; S.away = false; wake(); stingReady(); S.note = ''; const mates = [me, ...M.S.filter(q => q[3] === me[3] && q !== me)]; if (stage) faceOff(M, mates, foes); else curtain(true, { year: E.y, season: `${$t(E.name)}, ${$t('pick_m' + M.p)}`, hour: MAPS[M.p].hour }, foes.length > 1 ? `${$t('meet_139', foes.length)}, ${$t(TABLE.winsOf(M) < 3 ? 'pick_47' : 'pick_37')}` : $t(TABLE.winsOf(M) < 3 ? 'meet_130' : 'meet_16', me[1], foes[0][1]), [me[2], foes[0][2]]); await sureKits(M.S.map(q => q[2])); if (S.T !== T || T.M?.i !== M.i || T.seat() < 0) return;      // 読んでいる間に、どちらかが抜けた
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
  if (fight.net.duo) return finishDuo(); const w = fight, M = S.end, i = S.T.seat(), t = M.S[i][3], team = TABLE.isTeam(M), f = M.S.filter(q => q[3] !== t), [a, b] = [M.w[t], M.w[1 - t]], left = M.L[2] === 'left', win = left ? M.L[1] === t : a > b, kills = team ? M.K[i] : win ? a : 0; mode = 'end'; document.body.classList.remove('cine'); openSheet(false); S.away = false; S.spec = 0; openMoves(false); hint.id = ''; showHint(); if (S.net === S.T) { RUNLOG.kills += kills; BOOK.add(w.me.type, kills ? { k: kills, n: 1 } : { n: 1 }); saveRun(); }
  stampGrade(''); plainCard(); $('verdict').textContent = left ? win ? $t('meet_22') : $t('meet_23') : win ? $t('meet_24') : a === b ? $t('meet_25') : $t('meet_26'); { const n = f.map(q => `${q[1]}(${wide(q[2])})`).join(', '); $('why').textContent = team ? $t('meet_152', a, b) : left ? $t('meet_27', n) : $t('meet_28', n, a, b); } const X = w.rush?.n || {}, m = w.me, row = (k, v) => `<span>${k} <b>${v}</b></span>`;
  if (team) $('tally').replaceChildren(scores(M, t, i)); else $('tally').innerHTML = row($t('meet_29'), `${w.t / 60 | 0}:${String(Math.round(w.t) % 60).padStart(2, '0')}`) + row($t('meet_30'), $t('meet_31', X.slip || 0, X.atk || 0)) + row($t('meet_32'), m.fired ? $t('meet_33', m.hits, m.fired) : $t('meet_34')); $('extras').hidden = true; $('next').hidden = true; $('replay').hidden = true; $('again').textContent = $t('meet_35'); $('again').disabled = false; label($('back'), $t('meet_36'), 'back');
  $('end').classList.remove('fresh'); $('end').classList.toggle('lost', !win && a !== b); $('end').hidden = false; $('pad').hidden = $('hold').hidden = $('eye').hidden = true; drawTrack(); mixSound(); if (!touch) $('again').focus({ preventScroll: true }); if (left && !team) $('again').disabled = S.T.roster().length < 2; REEL.offer(); show();
}
/* 隊の戦いの結果。左に自分の隊、右に相手の隊。ひとりずつ、撃墜した数 */
function scores(M, t, i) {
  const box = document.createElement('div'), put = (a, b, cls) => { const e = document.createElement('span'), n = document.createElement('i'), v = document.createElement('b'); if (cls) e.className = cls; n.textContent = a; v.textContent = b; e.append(n, v); return e; }, L = [t, 1 - t].map(s => M.S.map((q, k) => [q[1], M.K[k], k === i ? 'me' : '', q[3]]).filter(q => q[3] === s)); box.className = 'vs';
  box.append(...[t, 1 - t].map((s, k) => put($t(k ? 'meet_150' : 'meet_149'), $t('squad_1'), k ? 'hd foe' : 'hd')), ...L[0].flatMap((q, k) => [put(...q), put(...L[1][k])])); return box;
}
/* 「다시 붙기」。相手も押せば、次の試合が始まる */
function again() { const T = S.T; if (!T) return; const on = !T.isReady({ r: T.ready }, T.options()); T.setReady(on); }
function quit() { const T = S.T; if (!T) return; T.giveUp(); curtain(false); S.end = S.picked = null; S.spec = 0; openSheet(false); S.away = false; $('again').textContent = $t('meet_37'); $('again').disabled = false; label($('back'), $t('meet_38'), 'plane'); $('pad').hidden = true; calmDown(); setTimeout(show, 0); }

/* ---------- 出来事 ---------- */
function event(e) {
  if (e.what === 'open') { shot(2100, .05, .5); shot(2800, .07, .4); try { navigator.vibrate?.(15); } catch {} return; }
  if (e.what === 'refit') { RUSH.word($t('meet_127'), INK, 1.8, 0); shot(1500, .06, .4); shot(1900, .08, .4); return; }      // 相手が弾を受け取り始めた
  if (e.what === 'gone') { if (!TABLE.isBot(e.o.net)) tellFeed($t('pick_31', e.o.nick), INK, 5); return; }      // 試合の途中で抜けた人
  if (e.what === 'bare') return say($t('meet_137'), GOLD, 3);      // ふたりとも撃つ物がなくなった
  if (e.what === 'missed') { RUSH.word($t('meet_39'), INK, .9, 0); shot(1100, .10, .4); return; }
  if (e.what === 'lost') { RUSH.word($t('meet_40'), INK, 1.1, 0); shot(700, .16, .5); try { navigator.vibrate?.(30); } catch {} return; }      // 따라가기 が、しばらく使えない
  if (e.what === 'swept') { RUSH.word($t('meet_41'), INK, 1.3, 0); stinger('slow', .5); view.shake = 1; try { navigator.vibrate?.([40, 30, 60]); } catch {} trails[fight.me.slot] = []; return; }
}

/* ---------- 戦いの上に描く ---------- */
function draw() {
  if (mode !== 'fight' && mode !== 'end' || !fight?.net || paused) return; if (fight.net.duo) return drawDuo(fight); const w = fight, N = w.net, M = S.T?.M && S.T.M.i === N.M.i ? S.T.M : N.M, me = w.me, slim = slimW(); if (mode === 'end') return; const L = M.L, done = L && L[0] === N.M.n;
  if (!RUSH.cut && !(KC.on && KC.K.full)) { points(w, M, done); if (w.now < DUEL.READY) opening(w, M); if (me.alive && !w.over) target(w); }
  const far = farOff(w); if (far) lines2($t('meet_42', far), W / 2, slim ? 118 : 100, slim ? 15 : 18, { c: GOLD }); else if (S.T && !S.T.D.up() && !w.over) lines2($t('meet_43'), W / 2, slim ? 118 : 100, slim ? 15 : 18, { c: GOLD });
  if (w.over && (overT > 1.2 || done)) verdict_(w, M, done);
}
/* 便りの途切れている人の名前。隊の戦いでは、いま狙っている相手だけを見る。컴퓨터 は、それを動かしている人の線で見る */
function farOff(w) { const o = w.foe, id = TABLE.ownerOf(o.net); return !w.over && o.alive && id && id !== S.T?.D.id && S.T?.D.quiet(id) > 2200 ? w.net.S.find(q => q.id === id)?.name || o.nick : ''; }
/* 左上の点。名前の横に、勝った判の数だけ印を付ける。隊の戦いは、名前の代わりに残っている機体を機影で並べる。白が自分、青が味方で、狙っている相手には下線 */
function points(w, M, done) {
  const wins = TABLE.winsOf(M), N = w.net, t = N.S[N.mine].team, slim = slimW(), low = H < 480, z = slim || low ? 16 : 20, x = SL + (slim ? 16 : 26), y0 = slim || low ? 30 : 38, W_ = done || M.n !== N.M.n ? M.w : N.M.w, name = i => N.S.filter(q => q.team === i).map(q => q.name).join(', '); let y = y0;
  for (const i of [t, 1 - t]) { const c = i === t ? '#fff' : '#ff8a96'; for (let k = 0; k < wins; k++) { board_(x + k * 17 - 1.5, x + k * 17 + 13.5, y, 15, 'rgba(4,16,52,.55)'); board_(x + k * 17, x + k * 17 + 12, y, 12, k < W_[i] ? i === t ? '#fff' : RED : 'rgba(255,255,255,.22)'); } if (w.team) (i === t ? w.us : w.them).forEach((o, k) => { const X = x + wins * 17 + 13 + k * 19; icon(X, y, o === w.me ? '#fff' : o.team ? RED : o.hp < 45 ? GOLD : SKY, !o.alive); if (o === w.foe && o.alive) board_(X - 5, X + 5, y + 12, 1.8, RED); }); else text(name(i), x + wins * 17 + 6, y + .5, z, { a: 'left', f: KR, c, h: .8 }); y += z * 1.55; }
  const left = Math.max(0, Math.ceil(w.limit - w.t)); text(`${left / 60 | 0}:${String(left % 60).padStart(2, '0')}`, w.team ? x + wins * 17 + 8 + w.us.length * 19 : x - 1, w.team ? y0 + z * .78 : y + z * .12, z * 1.35, { a: 'left', c: left <= 15 ? GOLD : INK, h: .8 }); boardBox = w.team ? [0, 0, x + wins * 17 + 8 + w.us.length * 19 + z * 2.9, y - z * .5] : [0, 0, x + wins * 17 + 6 + 60, y + z * 1.1];
}
/* 何番目の判か。名前は対面の場面と左上に出ているので、ここでは繰り返さない。title は、その字が占める所(味方の名前がよける。squad.js) */
const bigAt = () => { const slim = slimW(), low = H < 480; return [H * (low ? .24 : .20), slim ? 46 : low ? 44 : 76]; }, title = () => { const [y, z] = bigAt(); return fight.now < DUEL.READY ? [W / 2, y + z * .5, z * 2.1, z * 2.2] : null; };
function opening(w, M) {
  const N = w.net, slim = slimW(), low = H < 480, u = w.now, a = clamp(Math.min(u / .25, (DUEL.READY - u) / .3), 0, 1), [y, z] = bigAt(), at = Math.min(...M.w) === TABLE.winsOf(M) - 1 ? $t('meet_29') : $t('meet_44', N.M.n);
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
  const N = w.net, t = N.S[N.mine].team, L = M.L, slim = slimW(), low = H < 480, v = done ? L[1] < 0 ? $t('meet_25') : L[1] === t ? $t('meet_24') : $t('meet_26') : w.over.both ? $t('meet_25') : w.over.win ? $t('meet_24') : w.over.lose ? $t('meet_26') : $t(N.bare > 3 || N.idle > 1 ? 'meet_138' : 'meet_50'), z = slim ? 52 : low ? 44 : 84, y = low ? 84 : H * (slim ? .17 : .22); if (KC.on && KC.K.full && overT < 2.2) return;
  big(v, W / 2, y, z, { w: W - 40, d: (done ? L[1] >= 0 && L[1] !== t : w.over.lose) ? REDD : BLU }); if (!done) return; big(`${M.w[t]} : ${M.w[1 - t]}`, W / 2, y + z * 1.02, z * .8, { c: GOLD }); if (M.st === 'go' && M.n > N.M.n) { const s = (S.T.at - WIRE.now()) / 1000; if (s > 0 && s < 9) text($t('meet_51', Math.ceil(s)), W / 2, y + z * 1.72, slim ? 16 : 20, { f: KR, h: .8 }); }
}

/* ---------- 동반 출격 ---------- */
const palName = () => { const N = fight?.net; return (N?.last || N?.mate)?.nick || ''; }, pals = M => M.S.filter(q => q[0] !== S.T.D.id && !TABLE.isBot(q[0]));      // pals: その試合に出ている、ほかの人
/* 次の組の用意が、まだ済んでいない人の名前。自分が選び終えた後に見せる */
const slow = () => { const T = S.T, k = (T?.loaded || '').split(':')[0]; return T?.M ? T.roster().filter(q => !q.me && T.M.S.some(p => p[0] === q.id) && (q.l || '').split(':')[0] !== k).map(q => q.a[1]).join(', ') : ''; };
/* 試合の始まり。幕を下ろして、最初の時代の形を読む */
async function pave(M, R) {
  const P = pals(M), E = eraOf(R); Object.assign(S, { end: null, away: false, picked: null, spec: 0, note: '' }); Object.assign(RU, { R, pick: null, big: null, pops: [], shown: 0, busy: true, wait: 0 }); $('cards').hidden = true;
  curtain(true, { ...E, season: seasonOf(R), hour: hourOf(R) }, $t('meet_54', P.map(q => q[1]).join(', ')), [E.me, R.foe]); wake(); stingReady(); setTimeout(() => { if (RU.R === R) { calmDown(); WX.set('clear'); PICK.S.map = -1; } }, 460); await sureKits([E.me, R.foe, R.foe2, ...P.map(q => q[2])]); if (RU.R !== R) return; await Promise.all([boardEra(R), ...P.map(q => needKit(q[2])), nap(1300)]); await readyPaints(P.map(q => [q[2], q[4]]));
}
/* 次の出撃の世界を舞台に出す。幕は下りている。置き場所はこの後で決まるので、知らせは placed で出す */
function wave(w, M, fresh) { KC.stop(); S.picked = null; S.spec = 0; RU.pick = RU.ride = null; RU.busy = false; RU.wait = 0; $('cards').hidden = true; document.body.classList.remove('picking', 'riding'); begin(w, !fresh); $('meet').hidden = true; if (touch) $('pad').hidden = false; fetchAhead(w.run); }
function placed(w) {
  for (const o of w.all) { o.trace = []; trails[o.slot] = []; soot[o.slot] = []; showPlane(o.slot, o, 0, true); } if (w.net.late) view.open = 0; moveCamera(0, true); post.cut(); w.net.late ? brief(w) : hail(w); if (!w.run.era && w.run.wave === 0 && w.run.no && RU.big) RU.big.d = '';
  for (const m of w.net.mates) if (m.newly) tellFeed($t('lobby_25', m.nick), SKY, 5); for (const id of new Set(w.net.mates.map(m => m.type))) if (!kitNow[id]) needKit(id).then(() => { if (fight === w) fleet([w.us.length, w.them.length]); }).catch(() => {}); setTimeout(() => curtain(false), 60);
}
/* 戦いの途中から入った時の知らせ。hail の代わりに、残っている敵と、どこで仲間が戦っているかだけを言う。隊形を見せる始まりの場面も、エースの名乗りも無し */
function brief(w) {
  const L = [...w.them, ...w.wards].filter(o => o.alive), m = alive_(w).sort((a, b) => len(sub(a.pos, w.me.pos)) - len(sub(b.pos, w.me.pos)))[0]; w.rt.hello = w.rt.hello2 = 1; feed = []; shot(1300, .10, .5); if (L.length) RU.big = { a: wa(rollOf(L)), b: m ? $t('lobby_29', m.nick) : '', t: 3.4, c: INK };
}
/* ほかの人が、戦いの途中で加わった。その席(slot)の機体だけを出す。並べ直す(fleet)と、落ちていく途中の残骸まで消える。形がまだ読めていなければ、自分と同じ形で出しておき、読めた時に fitModels が差し替える */
function joined(w, m) {
  const s = m.slot, id = kitNow[m.type] ? m.type : craft.me.id; if (craft[s]?.id !== id) { scrap(s); craft[s] = build(kitNow[id], id); seen[s] = {}; } setSeat(craft[s], false); craft[s].root.scale.setScalar(1); trails[s] = []; soot[s] = []; paths[s] = []; m.p.sight.gate = 1.3; shelve(m); showPlane(s, m, 0, true); dressAll(); tellFeed($t('lobby_25', m.nick), SKY, 5); shot(1300, .08, .4);
}
/* 札を選び終えたか、敵を残してみなが戻った(runui.js の takeCard と goAgain から)。幕を下ろして、次の相手の形を読む。時代が替わるなら機体も選ぶ。済んだら、用意が出来たと知らせる */
async function picked(R, change) {
  const T = S.T, w = fight, P = S.picked = { change, at: WIRE.now(), seat: 0, sent: 0 }, ok = () => S.picked === P && fight === w && mode === 'fight'; RU.busy = true; cv.focus({ preventScroll: true });
  try {
    if (change) { R.ride = await askRide(R); if (!ok()) return; P.seat = 1; DUO.seedFor(R, T.M); const E = eraOf(R); curtain(true, { ...E, season: seasonOf(R), hour: hourOf(R) }, $t('meet_55', wa(AIRCRAFT[E.me].name)), [E.me, R.foe]); radioVoice('ctl', ERAS[R.era]?.or.length ? 'ride' : 'change'); await nap(420); await sureKits([E.me, foeOf(R), R.foe2]); if (!ok()) return; await Promise.all([boardEra(R), nap(1300)]); }
    else { DUO.seedFor(R, T.M); if (!await turnround(R, w, ok)) return; }
    if (!ok()) return; P.sent = WIRE.now(); T.turn = change; T.next(eraOf(R).me);
  } catch (e) { console.error(e); if (!ok()) return; toMenu(); UI.notice(NO_KIT); curtain(false); }
}
/* ひとりが抜けた。まだほかの人が残っている */
function parted(w, i) { tellFeed($t('pick_31', w.net.by[i].nick), INK, 5); }
/* 途中から加わる支度(pave)の間に、出撃が終わったか、席が埋まった。待合室へ戻る。準備は押したままなので、席が空けばまた呼ばれる */
function missed() { curtain(false); RU.busy = false; RU.R = null; calmDown(); S.note = ''; show(); }
/* ほかの人がみな抜けた。戦いの途中なら、残りの敵を引き取って、ひとりの連続出撃として続ける */
function alone() {
  const w = fight, R = RU.R, P = S.picked; S.picked = null; if (!(mode === 'fight' && w?.net?.duo) || !R) { if (mode !== 'menu' && mode !== 'end') return; curtain(false); RU.busy = false; if (mode === 'end') { RU.R = fight?.run || null; S.end = S.T?.M || S.end; } else RU.R = null; calmDown(); S.note = $t('meet_57'); return show(); }      // 結果の画面から出直す支度の間に抜けた時も、幕を上げて戻す
  const n = palName(); DUO.alone(w); if (w.over || !w.me.alive && !w.me.home) return; Object.assign(R, { duo: false, mates: 0, guest: 1 }); say($t('meet_60', n), GOLD, 4); if (P) nextUp(R, w, P.change, P.seat);
}
/* 毎フレーム。選ぶのを待たせすぎないよう、20秒たてば、強化は最初の物、機体はいま選んでいる物に決める。相手が選んだ機体の形も先に読んでおく */
const CHOOSE = 20;
function tend() {
  const N = fight?.net; if (!N?.duo) return; const t = WIRE.now(); if (RU.pick && !N.lone) { if (!S.askAt) { S.askAt = t; S.askN = 99; S.head = $('cdHead').textContent; } const n = Math.ceil(CHOOSE - (t - S.askAt) / 1000); if (n <= 0) { S.askAt = 0; RU.sure ? RU.sure() : takeCard(RU.pick[0]); } else if (n !== S.askN) { S.askN = n; if (RU.ride) SOLO.count(n); else if (n <= 10) $('cdHead').textContent = `${S.head} ${n}`; } } else S.askAt = 0;
  for (const q of S.T?.roster() || []) { const id = q.me ? '' : /:(\w{2,8})$/.exec(q.l || '')?.[1]; if (id && Object.hasOwn(AIRCRAFT, id) && !kitNow[id] && !S.pre.has(id)) { S.pre.add(id); needKit(id).then(() => readyPaints([[id, q.a[3]]])).catch(() => S.pre.delete(id)); } }      // 次の機体を選んだ人と、途中から来る人(table.js の enter)の型
  if (S.picked) { const n = S.picked.sent && t - S.picked.sent > 900 && slow(); if (n) $('ctWhat').textContent = $t('meet_63', n); }
}
/* 落とされた後は、いっしょに戦っている機体のすぐ後ろから見守る(moveCamera から)。何機か残っていれば、画面に触るか、表的を替えるキーで、次の機体へ移る */
const alive_ = w => w.us.filter(o => o !== w.me && o.alive), mate = () => { const w = fight; if (!w?.net) return null; const L = alive_(w); return L.find(o => o.slot === S.spy) || L[0] || null; };
function peek() { const w = fight; if (mode !== 'fight' || !S.spec || !w.net) return false; const L = alive_(w); if (L.length < 2) return false; S.spy = L[(L.indexOf(mate()) + 1) % L.length].slot; S.spec = 0; shot(1500, .05, .3); return true; }
addEventListener('pointerdown', e => { if (S.spec && !e.target.closest?.('button')) peek(); });
/* 落とされた後の上の字。初めの数秒は知らせ、見守り始めたら、見ている機体の名前と体力だけ */
function watching(y) {
  const m = mate(), slim = slimW(), z = slim ? 16 : 19, home = fight.me.home; if (!m?.alive || fight.back) return; if (!S.spec || home && downT < 6.4) return lines2($t(home ? 'runui_207' : 'hud_3', m.nick), W / 2, y, z, { c: home ? SKY : PINK });
  text(m.nick, W / 2, y - 6, z, { f: KR, c: SKY }); const v = clamp(m.hp / 100, 0, 1); board_(W / 2 - 31.5, W / 2 + 31.5, y + 10, 7, 'rgba(4,16,52,.6)'); if (v > .02) board_(W / 2 - 30, W / 2 - 30 + 60 * v, y + 10, 4, v < .45 ? GOLD : SKY); if (fight.net.idle > 1) text($t('lobby_28', Math.max(0, Math.ceil(fight.limit - fight.t))), W / 2, y + 28, 14, { f: KR, c: GOLD }); else if (alive_(fight).length > 1) text(wayOf($t('meet_151')), W / 2, y + 27, 13, { f: KR, w: 600, h: .7 });      // idle: 人がみな落ちて、残りは 컴퓨터 だけ
}
function cam_(dt) {
  const w = fight, m = mate(); if (w.me.alive || w.over || !m?.alive || downT < 3.2 || KC.on || ACEIN.on) { S.spec = 0; return false; } if (S.spy !== m.slot) { S.spy = m.slot; S.spec = 0; }
  const v = vis(m), L = m.p.len, tall = H > W, k = S.spec ? 1 - Math.exp(-dt * 5) : 1; if (!S.spec) { S.spec = 1; view.f = v.n; post.cut(); $('pad').hidden = true; } view.f = swing(view.f, v.n, k); view.u = flat(add(mul(view.u, 1 - k), mul(norm(add(mul(UP, .55), mul(v.u, .45))), k)), view.f); cam.pit = cam.zoom = 0; CX = W / 2; CY = H * (tall ? .44 : .5); view.look = view.shake = 0; view.fov = wideFov(56);
  const p = mad(mad(v.pos, view.f, -(2.3 * L + 3)), view.u, .38 * L + 1), y = groundAt(p[0], p[2]) + 3; if (p[1] < y) p[1] = y; aimCamera(p, view.f, view.u, view.fov, true); return true;
}
/* いっしょに飛ぶ人の名前・体力・点。左上の機影の列の下に1行ずつ。横にした電話では、そこが親指の釦なので、点の右へ1人ずつ横に並べる。ほかは、待っている時の知らせだけ */
const crewOf = w => w.net.mates.filter(m => !m.gone), rowsH = () => fight?.net?.duo ? Math.max(0, crewOf(fight).length - 1) * 20 : 0;      // rowsH: 2人目からの行の高さ。その分、下の物が下がる
function drawDuo(w) {
  const N = w.net, slim = slimW(), low = H < 480; if (mode === 'end' || RU.pick || ACEIN.on || KC.on && KC.K.full || RUSH.cut || view.open > .5) return; const L = crewOf(w), name = (m, x, y, z) => text(m.nick, x, y, z, { a: 'left', f: KR, w: 700, c: m.alive ? SKY : '#aebbe0', h: .8 }), bar = (m, x, y, n, h) => { const v = clamp(m.hp / 100, 0, 1); board_(x - 1.5, x + n + 1.5, y, h + 3, 'rgba(4,16,52,.6)'); if (v > .02) board_(x, x + n * v, y, h, v < .45 ? GOLD : SKY); }, gain = m => num(m.tally?.[0] || 0), up = m => m.alive && !m.home, gone_ = m => $t(m.home ? 'meet_153' : 'meet_64'), wide_ = (s, z, f = KR, k = 700) => { g.font = `${k} ${z}px ${f}`; return g.measureText(s).width; };
  if (flat_()) {
    const x0 = SL + 152, room = W - SR - (W > 620 ? 252 : 214) - x0, fit = (z, b) => L.map(m => Math.max(wide_(m.nick, z), up(m) ? b + 7 + wide_(gain(m), Math.max(11, z * .8), HUD, 400) : 0) + 13), over = N => N.reduce((a, b) => a + b, -room); let x = x0, z = 13, b = 42, N_ = fit(z, b), k = over(N_);      // 右の「기세」の字まで。収まらなければ字を小さくし(11 より小さい字は text が描かない)、それでも余れば体力の帯を短くする
    if (k > 0) { z = Math.max(11, 13 * room / (room + k)); k = over(N_ = fit(z, b)); if (k > 0) N_ = fit(z, b = Math.max(16, b - k / L.length)); }
    N_.forEach((n, i) => { const m = L[i]; name(m, x, 21, z); if (up(m)) { bar(m, x, 37, b, 5); text(gain(m), x + b + 7, 37.5, z, { a: 'left', c: '#fff', h: .8 }); } else text(gone_(m), x, 37.5, z - .5, { a: 'left', f: KR, w: 700, c: m.home ? SKY : PINK, h: .8 }); x += n; });
  } else {
    const x = SL + (slim ? 16 : 26), z = slim || L.length > 1 ? 13.5 : 15.5, bw = slim ? 54 : 70, n = Math.max(0, ...L.map(m => wide_(m.nick, z))), bx = x + n + 9; L.forEach((m, i) => { const y = rosterY() + (slim ? 25 : 30) + i * 20; const on = up(m); name(m, x, y, z); if (on) bar(m, bx, y, bw, 7); text(on ? gain(m) : gone_(m), on ? bx + bw + 9 : bx, y, z + (on ? 1.5 : 0), { a: 'left', f: on ? NUM : KR, w: 700, c: on ? '#fff' : m.home ? SKY : PINK, h: .8 }); });
  }
  const at = slim ? 150 + rowsH() : low ? 96 : 128, big_ = slim ? 15 : 18; if (w.over || N.lone) return; const far = L.find(m => m.alive && m.still > 2.2); if (S.T && !S.T.D.up()) lines2($t('meet_43'), W / 2, at, big_, { c: GOLD }); else if (far && !w.cleared) lines2($t('meet_42', far.nick), W / 2, at, big_, { c: GOLD });
}
function overDuo(M) { S.end = M; if (mode === 'menu') { curtain(false); calmDown(); RU.busy = false; RU.R = null; } else if (mode === 'fight' && fight?.net?.duo && !fight.over && M.L?.[2] === 'down') fight.over = { win: false, lose: true, both: false, t: fight.t, pts: 0, left: 1 }; show(); }
function finishDuo() {
  const w = fight, R = w.run, N = w.net, his = m => m.tally || [0, 0], sum = Math.round(N.mates.reduce((s, m) => s + his(m)[0], R.score)), was = own.best, fresh = sum > was, E = eraOf(R), done = R.no - (R.came ?? R.from * 4); R.time += w.t; mode = 'end'; document.body.classList.remove('cine', 'picking'); $('cards').hidden = true; openSheet(false); S.away = false; openMoves(false); hint.id = ''; showHint(); if (fresh) { own.best = sum; keep(); } RUNLOG.kills += R.kills; BOOK.run(R); for (const a of R.aces) if (!RUNLOG.aces.includes(a)) RUNLOG.aces.push(a); saveRun();
  stampGrade(w.rush?.grade); runCard(R, sum, fresh, fresh ? was ? $t('meet_66', num(sum - was)) : $t('meet_67') : $t('meet_68', num(was))); $('why').textContent = $t('meet_75', R.era >= ERAS.length ? $t('meet_69', (R.era - ERAS.length) * 4 + R.wave + 1) : $t('meet_74', E.year, [$t('meet_70'), $t('meet_71'), $t('meet_72'), $t('meet_73')][R.wave]));
  const row = (a, b) => `<span>${a} <b>${b}</b></span>`, line_ = (n, s, k) => row(n, $t('meet_76', num(s), k)); $('tally').innerHTML = row($t('meet_77'), $t('meet_78', done)) + line_(N.M.S[N.mine]?.[1] || own.name, R.score, R.kills) + N.mates.map(m => line_(m.nick, ...his(m))).join('') + row($t('meet_79'), lasted(R.time)); const have = {}; for (const id of R.order) if (id !== 'fix' && id !== 'mate') have[id] = (have[id] || 0) + 1; $('extras').innerHTML = Object.entries(have).map(([id, n]) => `<li class="card">${picture(id)}${CARD_TEXT[id][0]}${n > 1 ? ` ${$t('meet_80', n)}` : ''}</li>`).join(''); $('extras').hidden = !R.order.length;
  $('next').hidden = $('replay').hidden = true; $('again').textContent = $t('meet_81'); label($('back'), $t('meet_36'), 'back'); $('end').classList.toggle('fresh', fresh); $('end').classList.remove('lost'); $('end').hidden = false; $('pad').hidden = $('hold').hidden = $('eye').hidden = true; drawTrack(); mixSound(); radioVoice('ctl', fresh && was ? 'record' : 'home'); if (!touch) $('again').focus({ preventScroll: true }); REEL.offer(); show(); if (N.lone) $('again').disabled = true;
}

/* ---------- 対面 ---------- */
/* みんなが준비を押してから飛び始めるまで。pick.js の versus に、両方の隊の名前を載せる */
function faceOff(M, us, them) {
  const E = TABLE.HALLS[M.e], put = (id, L) => { const e = $(id); e.classList.toggle('many', L.length > 1); e.replaceChildren(...L.flatMap(q => { const b = document.createElement('b'), n = document.createElement('span'); b.textContent = q[1]; n.textContent = wide(q[2]); return [b, n]; })); }; put('mtDuA', us); put('mtDuB', them); $('mtDuC').textContent = `${$t(E.name)}  ${$t('pick_m' + M.p)}  ${$t('pick_h' + M.p)}\n${$t(TABLE.winsOf(M) < 3 ? 'pick_47' : 'pick_37')}`; $('meet').classList.add('fight'); PICKUI.call(false); PICK.versus(us[0][2], them[0][2]); stinger('title', .6);
}
/* 待合室の空と字を片付ける。from: 対面の場面から飛び立つ時は、白く抜けてから戦いを見せる */
function calmDown(from) { $('meet').classList.remove('fight', 'dash', 'deal'); if (!PICK.S.on) return; PICK.rest(); if (from && !calm.matches) { const m = $('mist'); m.style.opacity = 1; setTimeout(() => { m.style.transition = 'opacity .5s'; m.style.opacity = 0; setTimeout(() => { m.style.transition = ''; }, 560); }, 50); } }

/* ---------- 待合室 ---------- */
Object.assign(PICKUI.on, {
  vote(e, m) { wake(); const T = S.T; if (S.tied || T && T.order && T.options()[5]) return; S.touched = 1; S.note = ''; const v = T ? T.vote : [own.era, own.map]; own.era = e ?? v[0]; own.map = m ?? v[1]; keep();      // 呼んだ人に合わせていた物を、触っていない方は、そのまま残す
    tick_(); if (T) T.setVote(own.era, own.map); show(); },
  mode(v, m) { wake(); if (S.tied) return; const o = S.T ? S.T.options() : [0, 0, 0, own.duo, 0, 0, null, own.mode]; if (v === (o[3] ? 1 : 0) && (v || m === o[7])) return; own.duo = v; if (!v) own.mode = m; keep(); tick_(); if (S.bot) stopSpar(); S.note = ''; if (S.T) S.T.setOpt({ duo: v, size: Math.max(sizeNow(), Math.ceil(S.T.roster().length / 2)), mode: own.mode }); show(); },      // v 함께 출격か  m 맞대결の種類
  ride(id) { wake(); const T = S.T; if (!T || id === T.who.plane) return; own[isDuo() ? 'wing' : 'ride'][optsOf(T)[0]] = id; keep(); tick_(); T.setWho({ plane: id }); show(); },
  coat(id) { wake(); if (!hasPaint(id)) return shot(300, .08, .3, 'lowpass'); if (!DYED.seen[id] && DYED.got[id]) { DYED.seen[id] = 1; saveDyes(); } if (prefs.paint !== id) { prefs.paint = id; savePrefs(); shot(700, .10, .5); shot(1400, .16, .4); } dyeFoot(); const c = craft.me, n = paintNo(id); (n && c?.kit ? readyCoat(c.kit, n) : Promise.resolve()).then(() => { if (paintNo(prefs.paint) === n) dressAll(); }); for (const T of new Set([S.T, S.net])) T?.setWho({ paint: id }); },      // 塗装を替える。相手の画面の機体も塗り替わる(show の下の方)
  name(v) { const n = SIGN.tidy(v); if (SIGN.odd(n)) return; own.no = CALLS.indexOf(n); own.name = n; own.pick = 1; keep(); if (S.T) S.T.setWho({ name: n }); if (S.net && S.net !== S.T) S.net.setWho({ name: n }); show(); ROOMS.draw(); },
  size(n) { wake(); const T = S.T; if (S.tied || n === (T ? TABLE.sizeOf(T.options()) : sizeNow())) return; own.size[S.open] = n; keep(); tick_(); if (S.bot) stopSpar(); S.note = ''; S.T?.setOpt({ size: n }); show(); },
  side(s) { wake(); tick_(); S.T?.setSide(s); show(); },
  open(v) { wake(); if (v === S.open) return; setOpen(v); const T = S.net, n = T?.order ? TABLE.sizeOf(T.options()) : 1; if (n > MOST[v]) T.setOpt({ size: MOST[v] }); own.size[v] = Math.min(n, MOST[v]); keep(); S.note = ''; tick_(); door(); show(); }
});
const tick_ = () => { shot(900, .05, .45); shot(1700, .04, .22); };
$('mtGo').onclick = () => { wake(); const T = S.T; if (!T) return; const on = !T.isReady({ r: T.ready }, T.options()); S.note = ''; shot(on ? 320 : 700, .10, on ? .9 : .4, on ? 'lowpass' : undefined); if (on) shot(1300, .05, .4); T.setReady(on); }; $('mtSpar').onclick = () => { wake(); spar(); };
/* 左上の矢印。기종からは시대와 맵へ、そこからは表紙へ */
/* 部屋を出る。목록から来た時は、목록へ。say: 入れなかった訳 */
const home = say => { if (S.home === 2) return; const back = S.home; if (back) S.home = 2; swipe(() => { leaveAll(); goPage('cover'); if (back) ROOMS.open(say); }); };
$('mtHome').onclick = () => { if (PICKUI.busy) return; if (!S.step || S.tied) return home(); S.note = ''; S.mine = 1; if (S.bot) { stopSpar(); S.step = 0; } else S.T?.setOpt({ step: 0 }); show(); };
const rival = () => { const T = S.T; if (!T || !T.order) return null; return T.roster().find(q => !q.me) || null; };
/* 変わった所だけ書き直す */
function show() {
  if (mode === 'end' && fight?.net && (S.end || fight.net.duo)) { if (fight.net.lone || !S.end) { $('again').textContent = fight.net.lone ? $t('meet_86') : $t('meet_81'); $('again').disabled = true; return; } const T = S.T, o = T.options(), on = T.isReady({ r: T.ready }, o), L = T.roster(), b = L.find(q => !q.me && T.isReady(q, o)); const none = L.length < 2 && TABLE.sizeOf(o) < 2; $('again').textContent = $t(none ? o[3] ? 'meet_86' : 'meet_87' : on ? 'meet_88' : b ? 'meet_89' : o[3] ? 'meet_81' : 'meet_35') + (S.rush === null ? '' : ` ${S.rush}`); $('again').disabled = none; return; }
  if (page !== 'meet' || mode !== 'menu' || $('meet').hidden || PICKUI.busy) return;
  const T = S.T, on = !!(T && T.order), o = T ? optsOf(T) : [own.era, sizeNow(), 0, own.duo, own.map, 0, null, own.mode], duo = o[3], n = TABLE.sizeOf(o), team = n > 1, crew = TABLE.openEnded(o), L = on ? T.roster().slice(0, TABLE.roomOf(o)) : [], me = L.find(q => q.me), foe = L.find(q => !q.me), M = T?.M, busy = !!M && M.st !== 'over'; if (busy && (T.seat() >= 0 || T.coming)) return;      // 試合の支度が始まったら、舞台は試合の物
  const host = !L.length || L[0].me, open = !!L[0]?.g, wait = on && o[5] && !foe && S.step && S.with && !crew && !open, now = L.map(q => q.id + q.a[1]).join(); let step = on && o[5] && (foe || wait || crew || open) ? 1 : 0; S.tied = open && !host || busy; if (wait && !S.lone) S.lone = performance.now();
  const roll = step && !S.step; if (roll) { S.step = 1; S.note = ''; if (now === S.drawn) return PICKUI.deal(o[6], o[0], o[4], duo, show); step = 0; } else if (!step && S.step) { S.step = 0; if (foe && !S.mine && !S.note) S.note = $t('pick_30', open ? L[0].a[1] : foe.a[1]); } S.mine = 0;
  const solo = duo ? $t('meet_90') : $t('meet_91'), bad = S.bad = wrong(), far = bad ? { off: $t('meet_95'), down: $t('meet_92'), full: $t('lobby_16'), stuck: $t('meet_94'), odd: $t('meet_111'), gone: $t('meet_123') }[bad] : '', seat = q => q && { name: q.a[1], plane: q.me ? T.who.plane : q.a[2], paint: q.me ? '' : q.a[3], vote: q.v, ok: T.isReady(q, o), busy: q.b === 1, off: !!q.z, me: q.me }, A = seat(me) || { name: own.name, plane: planeOf(o[0]), vote: [own.era, own.map], ok: false, me: true }, B = foe ? S.with = seat(foe) : wait ? { ...S.with, ok: false, away: true } : null, vote = T ? T.vote : [own.era, own.map];
  /* 隊ごとの席。편대전 は [隊0, 隊1] の、それぞれ n 席で、空きは null(컴퓨터が座る)。동반 출격 は1つの隊だけで、空きは空いたまま */
  const C = crew && on ? T.sides() : [0], cols = crew ? (duo ? [0] : [0, 1]).map(s => { const Q = (L.length ? L : [null]).map((q, i) => C[i] === s ? q ? seat(q) : A : null).filter(Boolean); return Array.from({ length: duo ? TABLE.CREW : n }, (_, k) => Q[k] || null); }) : null, side = team ? cols[1].some(q => q?.me) ? 1 : 0 : 0, mark = team ? cols[1 - side].find(Boolean)?.plane || TABLE.foeOf(TABLE.HALLS[o[0]].L, A.plane) : B?.plane, left = S.rush;
  const say = [S.note, far || (S.state === 'off' ? $t('meet_96', solo) : !on ? $t('meet_97') : busy ? $t(duo ? T.flown() ? A.ok ? 'lobby_24' : 'lobby_27' : A.ok ? 'lobby_30' : 'lobby_23' : team ? A.ok ? 'meet_146' : 'meet_145' : 'meet_98') : left !== null ? $t('meet_144', left) : step && (foe || team || !open && !duo) ? '' : foe ? S.tied ? $t('meet_143', L[0].a[1]) : crew ? open ? '' : $t('lobby_20') : B.ok && !A.ok ? $t('pick_11', B.name) : A.ok ? $t('pick_12', B.name) : $t('pick_9') : P2P.on ? seek() ? $t('meet_97') : `${S.open ? { on: $t('rooms_8'), down: $t('rooms_10') }[LOBBY.state] || $t('rooms_9') : $t('meet_101')}${team ? ` ${$t('meet_140')}` : ''}` : $t('meet_104', duo ? $t('meet_102') : $t('meet_103'))), foe && relayed() && !S.bot && !step ? $t('meet_126') : ''].filter(Boolean).join(' ');
  PICKUI.draw({ step: step ? 'ride' : 'where', duo: !!duo, mode: o[7], on, busy: busy && !crew || !!wait, era: vote[0], map: vote[1], set: [o[0], o[4]], me: A, foe: B, others: open ? [] : L.filter(q => !q.me).map(seat), mark, say, bad: !!bad, fresh: /^(gone|full)$/.test(bad), off: S.state === 'off', wait: !on && S.state !== 'off', tied: S.tied, lock: open && !host,
    cols, side, spare: crew && L.length < TABLE.roomOf(o), full: L.length > TABLE.CREW, size: n, sizes: duo || S.tied ? null : { most: MOST[S.bot ? 0 : S.open], least: Math.ceil(L.length / 2) }, open: P2P.on && LOBBY.on && on && !S.bot && !bad && host && (crew || !foe) ? S.open : null,
    go: !on ? S.state === 'off' ? $t('meet_112') : $t('meet_113') : step ? A.ok ? $t('meet_114') : $t(foe ? 'meet_115' : 'meet_142') : open && !host ? $t('lobby_21', L[0].a[1]) : A.ok ? $t('pick_3') : $t('pick_2') }); askFace(); S.drawn = now; if (roll) return PICKUI.deal(o[6], o[0], o[4], duo, show);      // 人が入れ替わっていた時は、今いる人を出してから、기종へ
  { const f = team ? cols[1 - side].find(Boolean) : B, c = f?.paint || ''; if (S.coat !== c) { S.coat = c; if (step) readyPaints([[f?.plane || A.plane, c]]).then(() => { if (page === 'meet' && mode === 'menu') dressAll(); }, () => {}); } }      // 後ろに飛んでいる相手(편대전 は向かいの隊の先頭、동반 출격 は仲間)の塗装。選び直せば、すぐ塗り替わる
  if (!PICK.S.on) PICK.enter(); if (step) { const E = duo ? ERAS[o[0]] : TABLE.HALLS[o[0]], m = duo ? ERA_MAP[o[0]] : o[4]; if (PICK.S.map !== m) PICK.world(m); PICK.ride(A.plane, mark || (duo ? '' : TABLE.foeOf(TABLE.HALLS[o[0]].L, A.plane)), duo, duo ? E.arms : E.load || false); PICK.hot(A.ok); } else PICK.where(vote[0], duo ? ERA_MAP[vote[0]] : vote[1], duo);
}
/* リンクを送る釦。部屋の番号が決まるまでは、待っていることを見せる。うまくいっていない時は「다시 해 보기」になる */
function askFace() { if (!P2P.on) return; const b = $('mtAsk'), ok = !!P2P.code && !seek() || !!S.bad; b.disabled = !ok; b.classList.toggle('wait', !ok); if (!S.said) b.textContent = S.bad ? S.bad === 'odd' ? $t('html_123') : $t('meet_124') : ok ? $t('meet_118') : $t('meet_113'); }
/* リンクを送る */
if (P2P.on) {
  P2P.tell = () => { if (S.state !== 'off') show(); }; $('mtAsk').hidden = false; let back = 0;
  $('mtNew').onclick = () => retry(true); $('mtAsk').onclick = async () => { if (S.bad) return retry(); if (!P2P.code) return; const url = P2P.link(), b = $('mtAsk'), said = s => { clearTimeout(back); S.said = 1; b.textContent = s; back = setTimeout(() => { S.said = 0; askFace(); }, 2600); }; if (touch && navigator.share) { try { await navigator.share({ title: 'CHECK SIX', text: isDuo() ? $t('meet_119') : $t('meet_120'), url }); return; } catch (e) { if (e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(url); said($t('meet_121')); } catch { prompt($t('meet_122'), url); } };
  if (P2P.code) { try { const [c, o, h] = (sessionStorage.getItem(OPEN) || '').split(' '); if (c === P2P.code) { S.open = +o; S.home = +h; } } catch {} const t = setInterval(() => { if (!document.body.classList.contains('ready') || mode !== 'menu') return; clearInterval(t); if (page === 'cover') open_(); if (!SLIM && !SIGNUI.once.name) SIGNUI.open(); }, 150); }      // 番地に部屋の番号があれば、すぐ待合室へ。呼ばれた人も、リンクを送りに行った間に頁を読み直された人も
}

return { S, own, MOST, frame, room, spar, pace, picked, cam: cam_, coat: k => k === 'foe' && PICK.S.step === 'ride' ? S.coat || '' : undefined, get duo() { return isDuo(); }, peek, watching, title, rowsH, keys: keys_, hold, ready: ready_, finish, again, quit, event, draw, rival, show, leaveAll, open: open_ };
})();
