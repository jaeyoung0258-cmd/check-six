'use strict';
/* ==================================================================
   맞대결の卓。集まった人、条件、隊、準備、何判目か、勝ち数。画面には依存しない(tools/test/votes.js と teams.js で、卓を並べて確かめられる)
   1対1から4対4まで。人のいない席は、いる人の端末が分け合って飛ばす機体(컴퓨터)で埋める。동반 출격は4人まで
   それぞれが自分の分を机(wire.js の desk)に載せ、全員が同じ決まりで同じ物を読む
     b 1 別の戦い(혼자 이어서, 연습 상대)の途中、2 結果の画面を見ている
     a [版, 名前, 機体, 塗装, 座った順, 望む隊(0, 1)]   o [時代(halls.js の番号), 1つの隊の人数, 何度目に決めたか, 함께 출격, 링크で来た人, 맵, 段, くじ, 맞대결の種類] いちばん新しい物が卓の条件   r 準備した時の o の時刻(条件が変われば取り消し)
     v [時代, 맵] 自分が選んでいる物   h 残りの人を待たずに始める時刻(host の時計)
     段 0 は시대와 맵を選ぶ所、1 は기종を選ぶ所。링크로만 들어오는 部屋では、どちらも全員が「결정」(r)を押せば次へ進む。0 では、host が全員の v からくじで1つずつ決め、くじの中身 [時代 a, 時代 b, 맵 a, 맵 b] も載せる
       누구나 들어오는 部屋の시대와 맵は、host の選んだ物。最初の人が来たら、そのまま기종へ進む。기종では、半分より多くが準備を押せば、残りを LATE だけ待って始める
     l 用意の済んだ試合   f 飛んでいる姿(versus.js の pack)   F { 席: 自分が受け持つ 컴퓨터 の姿 }   M 試合の進み
   동반 출격(m: 1)も同じ卓を使う。ふたりから4人までで、みな隊0。空いた席はそのまま。n は出撃の番号(run.js の R.leg)、g は通しの組の番号(R.no)、E は置き場所(duo.js の layout)。敵を残して戻れば、n だけが進み、g はそのまま。h はその組の始めにいた、ほかの人の数(敵の数を決める。途中で抜けても、組が終わるまで同じ)。強化を選び終えた人は l に「試合/出撃:機体」を載せ、みんなそろえば host が次の出撃を作る
     途中で抜けた人の席は、次の組から「~席」になる。ひとりになった人は、卓を離れて、ひとりの連続出撃として続ける
     途中から来て準備を押した人は、いまの組の敵がいなくなった時に host が呼び(J に番号を載せる)、札を選んでいる間に次の組の形を読み、次の組から席に着く
   M = { i 試合, z 書き直した回数, hb 書いた人, p 맵, st: load 用意中 / go 飛ぶ / over 終わり, n 何判目, r0: その判の始まり(hb の時計 ms), S 顔ぶれ, w 勝ち数, K 席ごとの撃墜数, L [何判目, 勝った隊(-1 引き分け), 訳], e 時代(halls.js), a 武装を積むか, c 場所, seed, mode 맞대결の種類(versus.js の MODES の番号), j 途中で人が加わって用意をやり直した回数, t 用意を始める時刻 }
     S は [番号, 名前, 機体, 隊, 塗装] の並びで、前の半分が隊0、後ろの半分が隊1。컴퓨터の番号は「受け持つ人の番号~席」。途中で人が抜けた席は「~席」になり、その判では落ちた物として扱う。次の判の初めに 컴퓨터 で埋め直し、途中から来て準備を押した人は 컴퓨터 と入れ替わる
     進みを書くのは host(いちばん先に座った人。隊で戦う間は、その試合に出ている中でいちばん先の人)。入れ替わっても z は続きから数えるので、全員がいちばん大きい z の物を使えば済む
   ================================================================== */
const TABLE = (() => {
const V = 18, SIDE = 4, CREW = 4, LATE = [30000, 15000], known = id => typeof id === 'string' && Object.hasOwn(AIRCRAFT, id);
/* 先に何判取れば終わるか */
const winsOf = M => DUEL.ruleOf(M).wins;
/* 始める高さ。맵が決めていれば、その高さ。遠くから始まる時代は、いつもその時代の高さ */
const altOf = M => HALLS[M.e].rule?.gap ? HALLS[M.e].alt : MAPS[M.p]?.alt || HALLS[M.e].alt;
/* 送られてきた、または前に覚えた時代の番号。無い番号は近い方に合わせる */
const hallOf = v => clamp(v | 0, 0, HALLS.length - 1);
/* ---------- 隊と席 ---------- */
/* 1つの隊の人数と、部屋に入れる人数。동반 출격 は人数を決めず、いつも CREW 人まで入れる */
const sizeOf = o => o[3] ? 1 : o[1], roomOf = o => o[3] ? CREW : 2 * o[1], isTeam = M => !M.m && M.S.length > 2;
/* 席が空いたり埋まったりする部屋か(편대전 と 동반 출격)。1대1 は、相手が抜ければ初めからやり直す */
const openEnded = o => !!o[3] || o[1] > 1;
/* 席の番号から、だれが飛ばしているか。抜けた人の席なら '' */
const ownerOf = id => id.split('~')[0], isBot = id => id.includes('~');
/* 座った順に、望む隊へ入れる。いっぱいなら、もう一方へ。どちらもいっぱいなら -1。どの端末でも同じ答えになる */
function sidesOf(L, n) { const c = [0, 0]; return L.map(n < 2 ? (q, i) => i < 2 ? i : -1 :q => { let s = q.a[5] ? 1 : 0; if (c[s] >= n) s = 1 - s; if (c[s] >= n) return -1; c[s]++; return s; }); }
/* 컴퓨터の席を、いる人(H)の端末に割り当てる。もう受け持っている分はそのまま。受け持ちの少ない人から順に */
function share(S, H) {
  const c = new Map(H.map(id => [id, 0])); for (const q of S) { const o = ownerOf(q[0]); if (isBot(q[0]) && c.has(o)) c.set(o, c.get(o) + 1); }
  return S.map((q, i) => { if (!isBot(q[0]) || c.has(ownerOf(q[0]))) return q; const id = H.reduce((a, b) => c.get(b) < c.get(a) ? b : a); c.set(id, c.get(id) + 1); return [`${id}~${i}`, ...q.slice(1)]; });
}
/* 型 id に向き合わせる型。L 乗れる機体。好敵手(bay.js)がその時代にいなければ、ほかの国の最初の型 */
const foeOf = (L, id) => L.includes(RIVAL[id]) ? RIVAL[id] : L.find(v => AIRCRAFT[v].side !== AIRCRAFT[id].side) || L[0];
/* 顔ぶれ。P 出る人と隊 [[roster の1人分, 隊]…]  L 乗れる機体  n 1つの隊の人数。컴퓨터は、味方の人と同じ機体に乗る。その隊に人がいなければ、向かいの人の好敵手に */
function crewOf(P, L, n) {
  const rode = (q, s) => L.includes(q.a[2]) ? q.a[2] : L[s], of = s => P.filter(q => q[1] === s).slice(0, n).map(q => q[0]), top = [0, 1].map(s => of(s)[0] && rode(of(s)[0], s)), S = [];
  for (const s of [0, 1]) for (let k = 0, Q = of(s); k < n; k++) S.push(Q[k] ? [Q[k].id, Q[k].a[1], rode(Q[k], s), s, Q[k].a[3]] : ['~', '', top[s] || foeOf(L, top[1 - s]), s, '']); return share(S, P.map(q => q[0].id));
}
/* 顔ぶれが S に替わった時の、席ごとの撃墜数。飛ばす人が替わった席は 0 から */
const pilotOf = q => !isBot(q[0]) ? q[0] : ownerOf(q[0]) ? '~' : '', reseat = (M, S) => ({ S, K: S.map((q, i) => pilotOf(q) === pilotOf(M.S[i]) ? M.K?.[i] || 0 : 0) });
/* 用意する形が替わるたびに変わる、試合の名前 */
const keyOf = M => M.j ? `${M.i}.${M.j}` : M.i;
/* 컴퓨터の腕前。初めての人でも後ろに回れるくらい。hand は、手だけで飛ぶ種類の時(versus.js の hands) */
const WIT = { wit: .5, fit: .45, hand: { wit: .35, lag: .3, slop: .45, wise: .2, care: .3 } }, witOf = seed => ({ ...WIT, seed, hand: { ...WIT.hand, seed: seed + 1 } });
/* 人の代わりに、世界を1つ先へ進める。B = { w, m 操縦の覚え書き, lag まだ計算していない端数, q 腕前 }  R その判が始まってからの秒。決着の後も、人の画面と同じように落ちていく所まで進める */
function steer(B, R) {
  const w = B.w; B.lag += DUEL.due(w, R, B.lag); for (let n = 0; B.lag >= STEP && n < 40; n++) { const c = pilot(w.me, w.foe, w.t < DUEL.READY || w.over ? { x: 0, y: 0 } : DUEL.brain(w, B.m, B.q, STEP), 'auto', STEP, w); stepFight(w, c, STEP); B.lag -= STEP; } w.fx.length = 0;
}
/* 컴퓨터 の呼び名。どの端末でも、その画面の言葉で 컴퓨터 1, 2 … と出す。人が抜けた席は、その人の名前のまま */
const named = M => { let k = 0; return M.m ? M : { ...M, S: M.S.map(q => isBot(q[0]) && ownerOf(q[0]) ? [q[0], $t('table_2', ++k), q[2], q[3], ''] : q) }; };
/* 함께 출격で、その時代に乗れる機体 */
const rides = e => ERAS[e] ? [ERAS[e].me, ...ERAS[e].or] : [], listOf = o => o[3] ? rides(o[0]) : HALLS[o[0]].L;
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>&]/g, '').trim().slice(0, n);

/* 1人分。hooks: load(M, 前から出ているか) 形を読む(約束を返す)  begin(w, M) 1判の始まり  over(M) 試合の終わり  change() 何かが変わった  place(M) 場所を選ぶ
   lost(M, 訳) 形を読めなかった   out(M) 線が切れていた間に、自分の席が 컴퓨터 に渡っていた   last(時代, 함께 출격) その時代で前に乗った機体
   동반 출격: pave(M, R) 最初の形を読む  spot(R) 始める場所  wave(w, M, fresh) 次の組の世界を舞台に出す  placed(w, fresh) 置き場所が決まった  extra(w) 一緒に送る物  parted(w, 席) だれかが抜けた  alone(M) ほかの人がみな抜けた  missed(M) 途中から加わる支度をしたが、間に合わなかった */
function sit(D, who, hooks) {
  const T = { D, who, opt: [who.era ?? 2, clamp(who.size || 1, 1, SIDE), 0, who.duo ? 1 : 0, 0, who.map ?? 0, 0, null, who.mode || 0], vote: [who.era ?? 2, who.map ?? 0], ready: 0, R: null, turn: false, lostAt: {}, voidAt: 0, M: null, w: null, start: 0, launched: '', loaded: '', joined: 0, born: WIRE.now(), since: 0, sent: 0, order: 0, overAt: 0, said: '', mine: null, held: null, at: 0, crew: [], side: 0, sided: 0, size: 0, solo: false, open: 0, redo: 0, cutAt: 0, away: {}, busy: 0, coming: '', closed: false }, put = p => D.put(p);
  const card = () => [V, SIGN.show(T.who.name, $t('table_1')), T.who.plane, clean(T.who.paint, 12), T.order, T.side], tell = () => put({ a: card(), o: T.opt, v: T.vote, r: T.ready, l: T.loaded, M: T.mine, x: T.quitOf || null, b: hooks.busy?.() || null, h: T.held });
  /* 座っている人。座った順 */
  function roster() { const L = [{ id: D.id, me: true, a: card(), o: T.opt, v: T.vote, r: T.ready, l: T.loaded, x: T.quitOf || '', g: T.open, h: T.held }], pickOf = q => Array.isArray(q.v) ? [hallOf(q.v[0]), clamp(q.v[1] | 0, 0, MAPS.length - 1)] : [2, 0]; for (const q of D.list) { const a = q.p.a; if (Array.isArray(a) && a[0] === V && a[4] > 0 && known(a[2])) L.push({ id: q.id, me: false, a: [V, SIGN.show(a[1], $t('table_1')), a[2], clean(a[3], 12), +a[4], a[5] ? 1 : 0], o: Array.isArray(q.p.o) ? q.p.o : [0, 0, -1], v: pickOf(q.p), r: q.p.r || 0, l: q.p.l || '', x: q.p.x || '', b: q.p.b | 0, g: q.p.g ? 1 : 0, h: +q.p.h || 0, z: q.p.z ? 1 : 0, M: q.p.M, p: q.p }); } const Q = L.filter(q => q.a[4] > 0).sort((a, b) => a.a[4] - b.a[4] || (a.id < b.id ? -1 : 1)); Q.forEach((q, i) => { const n = q.a[1]; for (let k = 2; Q.slice(0, i).some(p => p.a[1] === q.a[1]); k++) q.a[1] = SIGN.cut(n, SIGN.ROOM - 2) + k; }); return Q; }      // 同じ名前(同じ端末で2つ開いた時など)は、後の人に2, 3…を付ける
  /* 卓の条件。いちばん新しく決めた物。まだ誰も決めていなければ、部屋を開いた人の物、それも並ぶ時は先に座った人の物(o の5つ目は、링크로 온 사람の印)。両方の画面で同じ答えになるように、自分の物を特別に扱わない */
  const rank = q => q.o[2] * 2 + (q.o[4] ? 0 : 1), options = (L = roster()) => { const b = L.length ? L.reduce((a, q) => rank(q) > rank(a) ? q : a).o : T.opt; return [hallOf(b[0]), b[3] ? 1 : clamp(b[1] | 0, 1, SIDE), b[2], b[3] && ERAS[b[0] | 0] ? 1 : 0, clamp(b[5] | 0, 0, MAPS.length - 1), b[6] ? 1 : 0, Array.isArray(b[7]) && b[7].length === 4 ? b[7].map(v => v | 0) : null, clamp(b[8] | 0, 0, DUEL.MODES.length - 1)]; };
  /* 時代。동반 출격 の途中で来た人には、これから入る組の時代 */
  const eraNow = (o = options()) => o[3] && T.M?.m && T.M.st === 'go' && seat(T.M) < 0 ? Math.min(ERAS.length - 1, (T.M.G?.[1] ?? T.M.g) >> 2) : o[0];
  const fits = () => { const o = options(); o[0] = eraNow(o); const L = listOf(o); if (!L.includes(T.who.plane)) { const i = roster().findIndex(q => q.me), id = hooks.last?.(o[0], o[3]); T.who.plane = L.includes(id) ? id : L[o[3] ? 0 : Math.max(0, i) % 2]; if (o[5]) T.ready = 0; } };      // last: その時代で前に乗った機体
  /* 条件と、自分の分を変える */
  function setOpt(q) { const o = options(), d = { era: o[0], size: o[1], duo: o[3], map: o[4], step: o[5], deal: null, mode: o[7], ...q }; T.opt = [d.era, d.duo ? 1 : d.size, Math.max(o[2], ...D.list.map(q => +q.p.o?.[2] || 0)) + 1, d.duo ? 1 : 0, 0, d.map, d.step ? 1 : 0, d.deal, d.mode]; T.ready = 0; if (o[5] && !d.step) T.redo = WIRE.now(); fits(); tell(); hooks.change?.(); }
  /* 시대와 맵を選び直す。決めた後なら、取り消しになる */
  function setVote(era, map) { if (T.vote[0] === era && T.vote[1] === map) return; T.vote = [era, map]; if (!options()[5]) T.ready = 0; tell(); hooks.change?.(); }
  function setWho(q) { Object.assign(T.who, q); if ('plane' in q) T.ready = 0; tell(); hooks.change?.(); }
  /* 隊を移る。自分で選んだ後は、いつもその隊を望む */
  function setSide(v) { if (T.side === v && T.sided) return; T.side = v ? 1 : 0; T.sided = 1; tell(); hooks.change?.(); }
  /* 初めに座る隊。링크で呼んだ友だちどうしは、先に来た人と同じ隊から。だれでも入れる部屋は、人の少ない方から */
  function settle(L, n) {
    if (n > 1 && !(T.size > 1) && !T.sided) { const c = [0, 0], h = L[0].me ? 0 : L[0].a[5]; L.slice(0, L.findIndex(q => q.me)).forEach(q => c[q.a[5]]++); T.side = L[0].g ? c[1] < c[0] ? 1 : 0 : c[h] < n ? h : 1 - h; } T.size = n; tell();
  }
  function setReady(on) { T.ready = on ? options()[2] + 1 : 0; tell(); hooks.change?.(); }
  /* みんなの選んだ物を合わせて、기종へ進む。違っていれば、時代と맵を別々にくじで決める。くじには、当たった物と、外れた物を1つ載せる */
  const lot = (P, i) => { const w = Math.floor(Math.random() * P.length), R = P.map((v, k) => k).filter(k => P[k][i] !== P[w][i]), k = R.length ? R[Math.floor(Math.random() * R.length)] : w; return [P[w][i], P[Math.min(w, k)][i], P[Math.max(w, k)][i]]; };
  function decide(L, o) { const P = L.map(q => q.v), e = lot(P, 0), m = lot(P, 1); setOpt({ era: e[0], map: m[0], step: 1, deal: e[1] === e[2] && (o[3] || m[1] === m[2]) ? null : [e[1], e[2], m[1], m[2]] }); }
  const isReady = (q, o) => q.r === o[2] + 1, odd = () => D.list.some(q => Array.isArray(q.p.a) && q.p.a[0] !== V);      // odd: 違う版の画面を開いている人がいる

  /* ---------- host の仕事 ---------- */
  const publish = M => { T.mine = T.M = { ...M, hb: D.id, z: 1 + Math.max(T.M?.z || 0, ...D.list.map(q => +q.p.M?.z || 0)) }; T.at = M.r0; tell(); };
  /* その試合に出ている人か。進みを書く人: 隊の戦いと 동반 출격 の間は、出ている人のうち、画面を見ているいちばん先の人 */
  const inside = (q, M) => q.x !== M.i && M.S.some(p => p[0] === q.id), boss = L => { const M = T.M, P = M && M.st !== 'over' && (M.m || isTeam(M)) ? L.filter(q => inside(q, M)) : []; return P.find(q => !q.z) || P[0] || L[0]; };
  const newId = () => Math.floor(Math.random() * 1.6e6).toString(36);
  /* 待合室。みんなの準備がそろえば、次へ進む */
  function gather(L, o, t) {
    const Q = L.slice(0, roomOf(o)), R = Q.filter(q => isReady(q, o)), open = L[0].g, go = () => { T.held = null; o[5] ? startMatch(R, o, Q) : decide(R, o); };
    if (open && !o[5]) { T.held = null; if (isReady(L[0], o) || L.length > 1 && !(T.redo && t - T.redo < 30000)) decide([L[0]], o); return; }      // だれでも入れる部屋の시대와 맵は、host の選んだ物。人が来たら、そのまま기종へ。来てから選び直している間は、30秒だけ待つ
    if (roomOf(o) < 3) { T.held = null; if (R.length > 1) go(); return; }
    if (o[3] && R.length < 2) { T.held = null; return; }      // 동반 출격 は、ふたりから
    const W = open ? Q.filter(q => (q.b !== 1 || T.M?.S.some(p => p[0] === q.id)) && !q.z) : Q, all = R.length && W.every(q => isReady(q, o)); if (all) return go(); if (R.length * 2 <= W.length) { T.held = null; return; } T.held = T.held || Math.round(t + LATE[open]); if (t > T.held) go();
  }
  function startMatch(R, o, L) {
    if (o[3]) { const K = rides(o[0]), S = R.map(q => [q.id, q.a[1], K.includes(q.a[2]) ? q.a[2] : K[0], 0, q.a[3]]); return publish({ i: newId(), m: 1, p: 0, st: 'load', n: -1, g: o[0] * 4, r0: 0, S, w: [0, 0], L: null, e: o[0], a: 1, c: [0, 0, 0, 0], k: '', seed: Math.floor(Math.random() * 1e6), t: WIRE.now(), E: null }); }
    const E = HALLS[o[0]], C = sidesOf(L, o[1]), S = crewOf(R.map(q => [q, C[L.indexOf(q)]]), E.L, o[1]);
    publish({ i: newId(), p: o[4], st: 'load', n: 0, r0: 0, S, w: [0, 0], K: S.map(() => 0), L: null, e: o[0], a: E.load ? 1 : 0, c: [0, altOf({ e: o[0], p: o[4] }), 1500, 0], seed: 1, t: Math.round(WIRE.now()), mode: o[7], j: 0 });
  }
  /* 次の判。抜けた人の席は 컴퓨터 で埋め、席を外した人の受け持ちは、いる人へ移す */
  function nextRound(M, wait, here) {
    const n = M.n + 1, P = hooks.place?.(M, n) || [0, 1500, Math.random() * 6.283], H = here.filter(q => !q.z), S = isTeam(M) ? share(M.S.map(q => ownerOf(q[0]) ? q : ['~', '', q[2], q[3], '']), (H.length ? H : here).map(q => q.id)) : M.S;
    publish({ ...M, ...reseat(M, S), st: 'go', n, r0: Math.round(WIRE.now() + wait), c: [Math.round(P[0]), altOf(M) + Math.round(P[3] || 0), Math.round(P[1]), Math.round(P[2] * 1000) / 1000], seed: Math.floor(Math.random() * 1e6) });
  }
  /* 途中から来て準備を押した人を、컴퓨터 の席へ入れる。望む隊から先に。だれも入らなければ null */
  function admit(M, L, o) {
    let S = null; for (const q of L) { if (M.S.some(p => p[0] === q.id) || !isReady(q, o) || q.b === 1 || q.z) continue; const A = S || M.S, i = [q.a[5], 1 - q.a[5]].map(s => A.findIndex(p => isBot(p[0]) && p[3] === s)).find(i => i >= 0); if (i === undefined) break; S = A.slice(); S[i] = [q.id, q.a[1], HALLS[M.e].L.includes(q.a[2]) ? q.a[2] : A[i][2], A[i][3], q.a[3]]; } return S;
  }
  /* 決着。自分の世界で見えている生き死にで決める。時間切れなら、残った数、次に体力。ほとんど同じなら引き分け */
  function judge(M, L, here, o) {
    const w = T.w, side = t => w.net.by.filter((p, i) => M.S[i][3] === t), up = t => side(t).filter(p => p.alive), hp = t => up(t).reduce((s, p) => s + p.hp, 0) / side(t).length, a = up(0).length, b = up(1).length; let win = !a === !b ? -1 : a ? 0 : 1, why = 'down'; if (a && b) { const h = hp(0) - hp(1), d = a - b || (Math.abs(h) < 4 ? 0 : h); win = d ? d > 0 ? 0 : 1 : -1; why = 'time'; }
    const W = M.w.slice(), n = winsOf(M), wait = why === 'time' ? 4200 : 6600; if (win >= 0) W[win]++; const X = { ...M, w: W, L: [M.n, win, why], K: M.S.map((q, i) => (M.K?.[i] || 0) + (w.net.by[i].kills || 0)) }; if (Math.max(...W) >= n || M.n >= n * 3) return publish({ ...X, st: 'over' });
    const S = isTeam(M) && admit(M, L, o); S ? publish({ ...X, ...reseat(X, S), st: 'load', j: (M.j || 0) + 1, t: Math.round(WIRE.now() + wait - 1700) }) : nextRound(X, wait, here);
  }
  function lead(L) {
    const M = T.M, t = WIRE.now(), o = options(L); if (!M || M.st === 'over') { T.voidAt = 0; return gather(L, o, t); } T.held = null;
    if (L.some(q => inside(q, M)) || M.S.some(q => q[0] === D.id)) T.voidAt = 0; else { T.voidAt = T.voidAt || t; if (t - T.voidAt < 6000) return; }      // 後から来た人の画面に、出ている人が1人も見えない。線がつながり始めたばかりかもしれないので、すぐには終わりにしない
    if (M.m) return leadDuo(M, L, t);
    if (M.hb !== D.id) return publish({ ...M, r0: M.st === 'go' ? Math.round(T.at) : 0, t: Math.round(t) });      // 前に書いていた人が抜けた。始まりの時刻を、自分の時計に直して引き継ぐ
    const team = isTeam(M), far = q => { if (!q.z) { delete T.away[q.id]; return false; } return t - (T.away[q.id] = T.away[q.id] || t) > 10000; }, here = L.filter(q => inside(q, M) && !(team && far(q)));      // far: 隊の戦いで、10秒より長く画面を離れている
    if (team ? !here.length : here.length < 2) return publish({ ...M, st: 'over', L: [M.st === 'load' ? 0 : M.n, !team && M.st !== 'load' && here[0] ? M.S.find(q => q[0] === here[0].id)[3] : -1, 'left'] });
    if (team) {      // 抜けた人の席と、その人が受け持っていた 컴퓨터 の席を空ける。ひとりだけ残って、だれも挨拶していない時は、切れたのは自分の線かもしれないので、少し待つ
      const lost = M.S.filter(q => ownerOf(q[0]) && !here.some(p => p.id === ownerOf(q[0]))); T.cutAt = lost.length && here.length < 2 && here[0].me && !L.some(q => !q.me) && !lost.some(q => D.bye(ownerOf(q[0]))) ? T.cutAt || t : 0;
      if (T.cutAt && t - T.cutAt < 8000) return; if (lost.length) return publish({ ...M, S: M.S.map((q, i) => lost.includes(q) ? ['~' + i, ...q.slice(1)] : q) });
    }
    if (M.st === 'load') { if (t >= M.t && here.every(q => q.l === keyOf(M) || team && q.z) || t - M.t > 25000) nextRound(M, 1700, here); return; }
    if (M.st === 'go' && T.w && T.launched === `${M.i}/${M.n}` && T.w.over) { T.overAt = T.overAt || t; if (t - T.overAt > 800) judge(M, L, here, o); }
  }

  /* ---------- 함께 출격 ---------- */
  const readyFor = (l, M, n) => typeof l === 'string' && l.startsWith(`${M.i}/${n}:`), rideIn = l => { const id = /:(\w{2,8})$/.exec(l || '')?.[1]; return known(id) ? id : ''; };
  /* 強化を選び終えたか、敵を残して戻った。type: 次に乗る機体 */
  function next(type) { if (!T.M || !T.R) return; T.loaded = `${T.M.i}/${T.R.leg}:${type}`; T.waitAt = WIRE.now(); tell(); }
  function leadDuo(M, L, t) {
    const at = id => L.find(q => q.id === id), here = L.filter(q => inside(q, M) && (q.me || D.quiet(q.id) < 45000)), on = q => here.some(p => p.id === q[0]), over = why => publish({ ...M, st: 'over', E: null, J: null, L: [M.n, -1, why] });
    if (here.length < 2) {      // 残ったのはひとりだけ。だれも挨拶していない時は、切れたのは自分の線かもしれないので、少し待つ
      T.cutAt = here[0]?.me && !L.some(q => !q.me) && !M.S.some(q => q[0] !== D.id && D.bye(q[0])) ? T.cutAt || t : 0; return T.cutAt && t - T.cutAt < 4000 ? undefined : over('left');
    }
    T.cutAt = 0; if (M.st === 'go' && T.launched !== `${M.i}/${M.n}`) return; if (T.w && T.w.over && M.st === 'go') { T.overAt = T.overAt || t; if (t - T.overAt > 1200) over('down'); return; }
    const n = M.st === 'load' ? 0 : M.n + 1, w = T.w, set = readyFor(T.loaded, M, n), sit = (S, q, free) => { const row = [q.id, q.a[1], rideIn(q.l) || q.a[2], 0, q.a[3]], k = S.findIndex(free); if (k >= 0) S[k] = row; else if (S.length < CREW) S.push(row); }; let J = (M.J || []).filter(id => at(id) && !at(id).z && !M.S.some(p => p[0] === id));
    if (M.st === 'go') {      // 途中から来た人。だれかが戦っている間は今の出撃へ、終わった後は次の出撃へ呼ぶ(G: 支度をする出撃と組の番号)。支度が済んだ人は、戦いの途中でも席に着く。この出撃で1度飛んだ人は、抜けて来直しても、次の出撃まで待つ
      const next = w.cleared || w.back, live = !next && upIn(w).length > 0, free = (p, i) => !ownerOf(p[0]) || !!w.net.by[i]?.gone && w.net.by[i].net === p[0], S = M.S.slice(), G = next ? [n, set ? T.R.no : w.back ? M.g : M.g + 1] : live ? [M.n, M.g] : M.G;
      if (live) J = J.filter(id => { const ok = readyFor(at(id).l, M, M.n); if (ok) sit(S, at(id), free); return !ok; });
      if (live || next && !set) { const o = options(L), room = CREW - J.length - S.filter((p, i) => !free(p, i)).length; J = J.concat(L.filter(q => !S.some(p => p[0] === q.id) && !J.includes(q.id) && !(live && w.net.had.has(q.id)) && isReady(q, o) && q.b !== 1 && !q.z).slice(0, Math.max(0, room)).map(q => q.id)); }
      const key = (S, J, G) => `${S.map(q => q[0])}|${J || ''}|${J?.length ? G : ''}`; if (key(S, J, G) !== key(M.S, M.J, M.G)) return publish({ ...M, S, J: J.length ? J : null, G: J.length ? G : null });
    }
    if (!set || t - T.waitAt < 5000 && J.some(id => !readyFor(at(id).l, M, n))) return; const late = M.S.filter(q => on(q) && q[0] !== D.id && !readyFor(at(q[0]).l, M, n)); if (late.length && t - T.waitAt < (late.every(q => at(q[0]).z) ? 10000 : 32000)) return;      // 途中から来た人は後からでも入れるので、少しだけ待つ。画面を離れている人だけが残った時は、早めに先へ進む
    const S = M.S.map((q, i) => { if (!on(q)) return ['~' + i, ...q.slice(1)]; const l = q[0] === D.id ? T.loaded : at(q[0]).l, id = readyFor(l, M, n) ? rideIn(l) : ''; return [q[0], q[1], id || q[2], 0, q[4]]; }), X = { ...M, st: 'go', n, g: T.R.no, hb: D.id, S, E: null, J: null, G: null }; for (const id of J) if (readyFor(at(id).l, M, n)) sit(S, at(id), p => !ownerOf(p[0])); J = J.filter(id => !S.some(p => p[0] === id)); if (J.length) { X.J = J; X.G = [n, X.g]; } X.h = M.st === 'go' && M.g === X.g && M.h || Math.max(1, S.filter(q => ownerOf(q[0])).length - 1); T.M = X; publish({ ...X, E: launchDuo(X, null) });
  }
  /* 次の出撃の世界を作って舞台に出す。E が無ければ自分が置き場所を決める側。ほかの人がもう3秒より長く飛んでいれば(途中から来た、支度が遅れた)、始まりの所ではなく、今の戦いの中へ入る */
  function launchDuo(M, E) {
    const R = T.R, fresh = T.turn || !T.w, left = E ? E.l : fresh ? null : T.w.left, w = DUO.build(R, M, fresh ? null : T.w, hooks.spot?.(R) || [0, 1500], seat(M), left);
    T.turn = false; T.launched = `${M.i}/${M.n}`; T.overAt = 0; T.w = w; w.net.host = !E; hooks.wave?.(w, M, fresh); if (E) { const P = w.net.mates.flatMap(m => { const q = D.list.find(q => q.id === m.net), f = q?.p.f; return f?.r === w.net.key && Array.isArray(f.s) && DUEL.posed(f.s) ? [[m.seat, f, (WIRE.now() - q.p.q[0] + D.off(q.id)) / 1000]] : []; }); DUO.settle(w, E); if (P.length && (!E.u?.[w.net.mine] || P.some(q => q[1].s[0] > 3000))) DUO.dropIn(w, P, E); } else E = DUO.layout(w, left); hooks.placed?.(w, fresh); return E;
  }
  /* 進みを書く人と、自分の出撃がずれた時(画面を閉じていた、便りが途切れた)。そちらの番号に合わせる。組まで違えば、形を読み直してから出る */
  function align(M) {
    const R = T.R, ride = M.S[seat(M)][2]; R.leg = M.n; if (R.no === M.g) { T.loaded = `${M.i}/${M.n}:${ride}`; return tell(); }
    const e = R.era; R.no = M.g; R.era = M.g >> 2; R.wave = M.g % 4; if (R.era !== e) { R.ride = ERAS[R.era]?.or.includes(ride) ? ride : ''; T.turn = true; } T.loaded = ''; DUO.seedFor(R, M); tell(); Promise.resolve(hooks.pave?.(M, R)).then(() => { if (T.M?.i === M.i && T.R === R) next(eraOf(R).me); }, e => { if (T.M?.i === M.i && T.R === R) hooks.lost?.(M, e); });
  }
  /* 卓を離れる。ほかの人がみな抜けたか、自分が離れている間に席が空いた */
  function part(M) { if (T.w) DUO.alone(T.w); T.quitOf = M.i; T.outOf = `${M.i}/${M.n}`; T.w = null; T.R = null; T.loading = ''; hooks.alone?.(M); tell(); }
  /* g 番目の組、n 番目の出撃から飛び始める支度。乗る型は先に知らせ、ほかの人が形を読んでおけるようにする。seed: 人ごとに違う数  ride: 乗る機体。時代の途中や後ろから始める人には、そこまでの分の札を配っておく */
  function enter(M, n, g, seed, ride) {
    T.loading = M.i; T.ready = 0; T.doneFor = ''; T.w = null; T.turn = true; T.lostAt = {}; const e = g >> 2, R = T.R = newRun(((M.seed | 0) * 31 + seed * 977 + 7) | 0, e); R.no = R.came = g; R.leg = n; R.wave = g % 4; R.ride = ride; T.loaded = `${M.i}/-:${eraOf(R).me}`; const L = Object.keys(CARDS).filter(k => !UNDEALT.includes(k)); for (let j = M.e * 2 + g - M.e * 4; j > 0 && L.length; j--) { const id = L.splice(Math.floor(R.rnd() * L.length), 1)[0]; R.cards[id] = 1; R.order.push(id); }
    DUO.seedFor(R, M); Promise.resolve(hooks.pave?.(M, R)).then(() => { if (T.M?.i === M.i && T.R === R) next(eraOf(R).me); }, e => { if (T.M?.i === M.i && T.R === R) hooks.lost?.(M, e); });
  }
  /* 途中から来た人。呼ばれたら、言われた出撃(M.G)の支度をする。支度の間にその出撃が終われば、次の出撃の支度に替える。呼ばれなくなったら待合室へ戻る */
  function comeDuo(M) {
    const G = M.st === 'go' && (M.J || []).includes(D.id) && M.G, k = G ? `${M.i}/${G}` : ''; if (k && T.coming === k) return; if (k) { T.coming = k; enter(M, G[0], G[1], T.order + 40, T.who.plane); return tell(); }
    if (!T.coming) return; T.coming = T.loading = T.loaded = ''; land(); T.ready = M.st === 'over' ? 0 : options()[2] + 1; tell(); hooks.missed?.(M);
  }
  function followDuo(M, t) {
    T.coming = ''; if (T.loading !== M.i && M.st !== 'over') { const i = seat(M); return enter(M, 0, M.e * 4, i, M.S[i][2]); }
    if (M.st === 'go' && M.hb !== D.id && M.E && T.launched !== `${M.i}/${M.n}` && readyFor(T.loaded, M, M.n)) T.R.no === M.g ? launchDuo(M, M.E) : align(M);
    if (M.st === 'over') { if (T.doneFor === M.i) return; if (M.L?.[2] === 'left') return part(M); T.doneFor = M.i; hooks.over?.(M); return; }
    if (M.st === 'go' && M.hb !== D.id && T.w && M.n > T.R.leg) {      // 画面を閉じていた間に、ほかの人が先の出撃へ進んでいた。組が終わっていれば札を選び、同じ組なら出直すだけ。もう用意を済ませていたのに置いていかれた時は、すぐ今の出撃へ
      if (!T.w.cleared && !T.w.back) { if (M.g > T.R.no) DUO.hurry(T.w); else T.w.back = T.w.t; } else if (readyFor(T.loaded, M, T.R.leg) && T.launched !== `${M.i}/${T.R.leg}`) align(M);
    }
    let n = 0; M.S.forEach((q, i) => {      // 抜けた人。線が一瞬切れただけなら、少し待つ
      if (q[0] === D.id || !ownerOf(q[0])) return; const p = D.list.find(p => p.id === q[0]); if (p) delete T.lostAt[i]; else T.lostAt[i] = T.lostAt[i] || t;
      if (p ? p.p.x !== M.i && D.quiet(q[0]) < 45000 : t - T.lostAt[i] < (D.bye(q[0]) ? 0 : 4000)) n++; else if (T.w && DUO.gone(T.w, i) && !T.w.net.lone) hooks.parted?.(T.w, i); }); if (!n) part(M);
  }

  /* ---------- 毎フレーム ---------- */
  /* 席に着く。後から来た人ほど大きい番号 */
  function arrive() {
    const Q = D.list.map(q => +q.p.a?.[4] || 0), o = options(); T.solo = !Q.some(Boolean); T.order = 1 + Math.max(0, ...Q); if (o[2] > T.opt[2]) T.opt = [o[0], o[1], o[2], o[3], 0, o[4], o[5], o[6], o[7]]; fits(); tell(); hooks.change?.();
  }
  /* いちばん新しい進みを使う。同じ z がふたつある時(線が切れて、ふたりとも自分が書く番だと思った時)は、先に座った人の物 */
  function adopt(L) {
    const at = id => (i => i < 0 ? 99 : i)(L.findIndex(q => q.id === id)); let B = T.M; for (const q of L) { const M = q.M; if (!M || !(M.z > 0) || B && !(M.z > B.z || M.z === B.z && q.id !== B.hb && at(q.id) < at(B.hb)) || !valid(M)) continue; B = { ...M, hb: q.id }; }
    if (B !== T.M) { T.M = tidy_(B); T.mine = null; } const M = T.M; if (M && M.hb !== D.id && at(M.hb) < 99) T.at = M.r0 - D.off(M.hb);      // at: その判が始まる、自分の時計での時刻。書いた人が抜けると計算できなくなるので、覚えておく
  }
  function frame() {
    if (T.closed) return; const t = WIRE.now(); D.hear(); if (!D.id) return; T.since = T.since || t;
    if (!T.order) { if (t - T.since < 1300) return; arrive(); } else if (T.solo && T.who.guest && D.list.some(q => q.p.a?.[4] > 0 && q.p.a[4] <= T.order)) arrive();      // 呼ばれて来たのに、つながる前に先に座ってしまっていた。座り直す
    let L = roster(); adopt(L); const n = options(L)[1]; if (T.size !== n) { settle(L, n); L = roster(); } if (boss(L).me) { lead(L); L = roster(); }
    const key = L.map(q => q.id + q.a + q.o + q.v + q.r + q.l + q.b + q.z + q.h).join('|') + (T.M ? T.M.i + T.M.st + T.M.n + T.M.z : ''); if (key !== T.said) { T.said = key; fits(); hooks.change?.(); }
    follow(t); fly(t); if (T.w && !T.w.net.duo) for (const B of T.crew) steer(B, T.time()); const b = hooks.busy?.() || 0; if (b !== T.busy) { T.busy = b; tell(); }      // 싸우는 중か、結果を見ているか。途中で来た人の画面に、みんなの今が出る
    if (t - T.sent > (!T.w ? 240 : T.crew.length || T.M?.S.length > (T.M?.m ? 2 : 4) ? 45 : 31)) { T.sent = t; T.w ? send() : tell(); }
  }
  /* 飛んでいる姿を送る。受け持つ 컴퓨터 の分も。自分の端末の中の世界どうしは、そのまま渡す */
  function send() {
    const f = T.w.net.on.pack(T.w, hooks.extra?.(T.w)), F = {}; if (!T.crew.length) return put({ f }); for (const B of T.crew) F[B.k] = DUEL.pack(B.w); put({ f, F });
    for (const B of T.crew) { DUEL.read(T.w, B.id, F[B.k]); DUEL.read(B.w, D.id, f); for (const A of T.crew) if (A !== B) DUEL.read(B.w, A.id, F[A.k]); }
  }
  const seat = M => M && T.quitOf !== M.i ? M.S.findIndex(q => q[0] === D.id) : -1, land = () => { T.w = null; T.R = null; T.crew = []; put({ f: null, F: null }); };
  function follow(t) {
    const M = T.M; if (!M) return; if (T.quitOf === M.i && !M.S.some(q => q[0] === D.id)) { T.quitOf = ''; tell(); }      // 抜けた事が伝わり、席が空いた。また準備を押せば、次の判から入れる
    const key = keyOf(M), was = (T.loading || '').split('.')[0]; if (seat(M) < 0) { if (M.m && T.quitOf !== M.i && (T.coming || M.J)) return comeDuo(M); if (!M.m && !T.R && was && T.doneFor !== was && T.quitOf !== was && !M.S.some(q => q[0] === D.id)) { T.loading = T.launched = ''; land(); T.ready = M.st === 'over' ? 0 : options()[2] + 1; tell(); hooks.out?.(M); } else if (M.m && T.R && T.loading === M.i && M.st !== 'over') part(M); return; }
    if (M.m) return followDuo(M, t); if (T.loading !== key && M.st !== 'over') { T.loading = key; T.ready = 0; T.doneFor = ''; Promise.resolve(hooks.load?.(named(M), was === M.i)).then(() => { if (T.loading !== key) return; T.loaded = key; tell(); }, e => { if (T.M?.i === M.i) hooks.lost?.(M, e); }); }
    if (M.st === 'go' && T.launched !== `${M.i}/${M.n}` && T.loaded === key) {
      if (t < T.at - 60) return; const X = named(M); T.launched = `${M.i}/${M.n}`; T.start = T.at; T.overAt = 0; T.side = X.S[seat(M)][3]; const w = T.w = DUEL.make(X, D.id);
      T.crew = X.S.flatMap((q, k) => { if (!isBot(q[0]) || ownerOf(q[0]) !== D.id) return []; const v = DUEL.make(X, q[0]); v.net.blind = true; JUKE.on(v, { calm: true }); return [{ k, id: q[0], w: v, m: {}, lag: 0, q: witOf((M.seed | 0) + k * 977 + 5) }]; }); if (!T.crew.length) put({ F: null }); hooks.begin?.(w, X);
    }
    if (T.w && T.launched === `${M.i}/${M.n}`) M.S.forEach((q, i) => { if (q[0][0] === '~') for (const v of [T.w, ...T.crew.map(B => B.w)]) DUEL.drop(v, i); });      // 判の途中で抜けた人の機体
    if (M.st === 'over' && T.doneFor !== M.i) { T.doneFor = M.i; T.crew = []; put({ F: null }); hooks.over?.(named(M)); }
  }
  const valid = M => (M.m ? !!ERAS[+M.e] && M.g >= 0 : !!DUEL.MODES[M.mode | 0]) && Array.isArray(M.S) && M.S.length > 1 && M.S.length <= (M.m ? CREW : 2 * SIDE) && M.S.every((q, i) => Array.isArray(q) && known(q[2]) && !!q[3] === (!M.m && i >= M.S.length / 2)) && [M.n, M.r0, M.seed, M.z].every(isFinite) && HALLS[+M.e] && MAPS[+M.p] && Array.isArray(M.w) && M.w.length === 2 && Array.isArray(M.c) && M.c.every(isFinite);
  const tidy_ = M => ({ ...M, i: clean(M.i, 12), p: M.p | 0, mode: M.mode | 0, j: M.j | 0, g: M.g | 0, h: clamp(M.h | 0, 0, CREW - 1), t: +M.t || 0, S: M.S.map(q => [clean(q[0], 24), SIGN.show(q[1], $t('table_1')), q[2], q[3] ? 1 : 0, clean(q[4], 12)]), K: M.S.map((q, i) => M.K?.[i] | 0), J: Array.isArray(M.J) ? M.J.slice(0, CREW).map(id => clean(id, 24)) : null, G: Array.isArray(M.G) ? [0, 1].map(k => Math.max(0, M.G[k] | 0)) : null, w: M.w.map(v => +v || 0), L: Array.isArray(M.L) ? [+M.L[0], +M.L[1], clean(M.L[2], 8)] : null, E: M.E && Array.isArray(M.E.e) && M.E.e.length < 12 && M.E.e.every(Array.isArray) ? { e: M.E.e, u: Array.isArray(M.E.u) && M.E.u.length <= CREW ? M.E.u.map(q => Array.isArray(q) ? q : null) : null, l: Array.isArray(M.E.l) && M.E.l.length < 12 ? M.E.l.map(v => clamp(+v || 0, 0, 100)) : null } : null });      // ほかの人から来た物は、形をそろえてから使う
  /* 동반 출격 の途中で席に着いた人の機体を、初めの便りが届いた時に足す。その席に前にいた人は、もう抜けている */
  function crowd(w) {
    const M = T.M, N = w.net; if (w.over || `${M?.i}/${M?.n}` !== N.key) return; M.S.forEach((q, i) => { const o = N.by[i]; if (q[0] === D.id || !ownerOf(q[0]) || o?.net === q[0]) return; if (o && DUO.gone(w, i)) hooks.parted?.(w, i); const f = D.list.find(p => p.id === q[0])?.p.f, R = f?.r === N.key && DUEL.posed(f.s); if (!R) return; const m = DUO.come(w, M, i, R); hooks.joined?.(w, m); });
  }
  /* 飛んでいる人の姿を受け取る */
  function fly(t) {
    const w = T.w; if (!w) return; if (w.net.duo) { crowd(w); for (const m of w.net.mates) { const q = D.list.find(q => q.id === m.net), f = q?.p.f; if (f && typeof f === 'object' && DUO.read(w, m.seat, f, (t - q.p.q[0] + D.off(q.id)) / 1000)) m.at = t; m.still = (t - (m.at = m.at || t)) / 1000; } return; }
    const W = [w, ...T.crew.map(B => B.w)]; for (const q of D.list) { const { f, F } = q.p; for (const v of W) { if (f && typeof f === 'object') DUEL.read(v, q.id, f); if (F && typeof F === 'object') for (const k of Object.keys(F).slice(0, 2 * SIDE)) DUEL.read(v, `${q.id}~${k}`, F[k]); } }
  }
  /* 待合室へ戻る。試合の途中なら、自分から抜けたことになる。outOf は、もう席に着いた出撃。동반 출격 では、次の出撃までは入り直せない(待合室の言葉だけに使う。決めるのは leadDuo) */
  function giveUp() { const M = T.M; if (M && M.st !== 'over' && (seat(M) >= 0 || T.coming)) { if (seat(M) >= 0) T.outOf = `${M.i}/${M.n}`; T.quitOf = M.i; } T.coming = ''; land(); tell(); }
  /* いまいる人(roster の順)が座る隊。戦っている人は、その試合の席のまま。席が無ければ -1 */
  function sides() {
    const L = roster(), M = T.M; if (options(L)[3]) return L.map((q, i) => i < CREW ? 0 : -1); const on = M && !M.m && M.st !== 'over', at = q => on && inside(q, M) ? M.S.find(p => p[0] === q.id)[3] : -1, Q = [...L].sort((a, b) => (at(b) >= 0) - (at(a) >= 0)), C = sidesOf(Q.map(q => at(q) < 0 ? q : { a: [0, 0, 0, 0, 0, at(q)] }), options(L)[1]); return L.map(q => C[Q.indexOf(q)]);
  }
  /* 残りの人を待たずに始まるまでの秒。決まっていなければ null */
  function rush() { const q = roster()[0], h = q && (q.me ? T.held : q.h); return h ? Math.max(0, (h - (q.me ? 0 : D.off(q.id)) - WIRE.now()) / 1000) : null; }
  function leave() { T.closed = true; D.leave(); }
  Object.assign(T, { frame, next, roster, options, isReady, odd, setOpt, setVote, setWho, setReady, setSide, rush, leave, giveUp, sides, eraNow, inside: q => !!T.M && T.M.st !== 'over' && inside(q, T.M), seat: () => seat(T.M), flown: () => !!T.M && T.outOf === `${T.M.i}/${T.M.n}`, time: () => (WIRE.now() - T.start) / 1000, tell }); return T;
}

/* ---------- 연습 상대 ---------- */
/* 相手が決めるのに合わせる。시대와 맵は相手と同じ物にうなずき、기종は、その時代から1度だけ選ぶ */
function nod(T, foeOf) {
  if (!T.order || T.M && T.M.st !== 'over') return; const o = T.options(), q = T.roster().find(p => !p.me); if (!q) return;
  if (o[5] && T.chose !== o[2]) { T.chose = o[2]; const L = listOf(o), side = AIRCRAFT[q.a[2]]?.side, X = foeOf ? L.filter(id => AIRCRAFT[id].side !== side) : L, r = foeOf?.[q.a[2]]; T.setWho({ plane: r && L.includes(r) ? r : (X.length ? X : L)[Math.random() * (X.length || L.length) | 0] }); }
  if (!T.ready && T.isReady(q, o)) { if (!o[5]) T.vote = q.v; T.setReady(true); }
}
/* 人の代わりに卓へ座る。同じ決まりで飛び、同じように避ける */
function spar(D, who, q) {
  let B = null; const T = sit(D, who, { begin(w) { JUKE.on(w, { calm: true }); B = { w, m: {}, lag: 0, q }; } }); return { T, frame() { T.frame(); nod(T, RIVAL); if (T.w) steer(B, T.time()); } };
}
/* 함께 출격の相手役。敵を半分預かって飛び、札も自分で選ぶ */
function pal(D, who, q) {
  let last = 0, lag = 0, m = {}, wait = 0; const rnd = seeded(q.seed || 3), T = sit(D, who, { spot: q.spot, wave(w) { JUKE.on(w, { toll: 1.8, pace: .75 }); ambush(w); lag = 0; m = {}; wait = 0; }, extra: w => w.run ? { v: [Math.round(w.run.score), w.run.kills] } : null }); return { T, frame() {
    T.frame(); const t = WIRE.now(), dt = Math.min(.1, (t - (last || t)) / 1000), w = T.w; last = t; nod(T); if (!w || !T.R) return;
    if ((w.cleared || w.back) && !w.over && T.launched === `${T.M.i}/${T.R.leg}` && (wait += dt) > 3.2) { if (w.cleared) { const L = deal(T.R, w.me); T.turn = choose_(T.R, L[Math.floor(rnd() * L.length)], w); } else relaunch(T.R, w); DUO.seedFor(T.R, T.M); T.next(eraOf(T.R).me); }
    lag += dt; let n = 0; while (lag >= STEP && n++ < 40) { stepFight(w, pilot(w.me, w.foe, w.over ? { x: 0, y: 0 } : DUEL.brain(w, m, q, STEP), 'auto', STEP, w), STEP); lag -= STEP; } w.fx.length = 0;
  } };
}
return { sit, spar, pal, rides, altOf, CREW, winsOf, hallOf, sizeOf, roomOf, openEnded, sidesOf, isBot, ownerOf, isTeam, witOf, foeOf, HALLS, AGES, SIDE, V, clean };
})();
