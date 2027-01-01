'use strict';
/* ==================================================================
   맞대결の卓。集まった人、条件、準備、何判目か、勝ち数。画面には依存しない(tools/table.js で、卓を2つ並べて確かめられる)
   それぞれが自分の分を机(wire.js の desk)に載せ、全員が同じ決まりで同じ物を読む
     b 別の戦い(혼자 이어서, 연습 상대)の途中
     a [版, 名前, 機体, 塗装, 座った順]   o [時代, ミサイル, 何度目に決めたか, 함께 출격, 링크で来た人, 맵, 段, くじ, 맞대결の種類] いちばん新しい物が卓の条件   r 準備した時の o の時刻(条件が変われば取り消し)
     v [時代, 맵] 自分が選んでいる物
     段 0 は시대와 맵を選ぶ所、1 は기종を選ぶ所。どちらも、ふたりとも「결정」(r)を押せば次へ進む。0 では、host がふたりの v を合わせて条件に決める。食い違っていれば、どちらかをくじで決め、くじの中身 [時代 a, 時代 b, 맵 a, 맵 b] も載せる
     l 用意の済んだ試合   f 飛んでいる姿(versus.js の pack)   M 試合の進み。いちばん先に座った人(host)の物だけを使う
   함께 출격(m: 1)も同じ卓を使う。n は通しの組の番号(run.js の R.no)、E は敵の置き場所(duo.js の layout)。強化を選び終えた人は l に「試合/組:機体」を載せ、ふたりそろえば host が次の組を作る
   M = { i 試合, p 맵, st: load 用意中 / go 飛ぶ / over 終わり, n 何判目, r0: その判の始まり(host の時計 ms), S 顔ぶれ, w 勝ち数, L [何判目, 勝った隊(-1 引き分け), 訳], e 時代, a ミサイル, c 場所, seed, mode 맞대결の種類(versus.js の MODES の番号) }
   ================================================================== */
const TABLE = (() => {
const V = 9, SEATS = 2, known = id => typeof id === 'string' && Object.hasOwn(AIRCRAFT, id);
/* 時代ごとに乗れる機体 */
const HALLS = [
  { y: 1950, L: ['p51', 'yak9p', 'il10'], alt: 1700, arms: 0 }, { y: 1953, L: ['f86', 'mig15'], alt: 2600, arms: 0 }, { y: 1986, L: ['f5e', 'mig21', 'f4e', 'mig23', 'f4d', 'su7', 'f5a', 'a5', 'mig19s', 'mig17', 'a37'], alt: 2300, arms: 1 }, { y: 2015, L: ['f16c', 'mig29', 'f15k', 'fa50', 'su25'], alt: 2500, arms: 1 }, { y: 2026, L: ['kf21', 'mig29', 'f35a', 'f15k', 'f16c'], alt: 2600, arms: 1 }
].map(E => ({ ...E, L: E.L.filter(id => AIRCRAFT[id]) })).filter(E => E.L.length > 1);
/* 先に何判取れば終わるか */
const winsOf = M => DUEL.modeOf(M).wins;
/* 始める高さ。맵が決めていれば、その高さ */
const altOf = M => MAPS[M.p]?.alt || HALLS[M.e].alt;
/* 함께 출격で、その時代に乗れる機体 */
const rides = e => ERAS[e] ? [ERAS[e].me, ...ERAS[e].or] : [], listOf = o => o[3] ? rides(o[0]) : HALLS[o[0]].L;
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>&]/g, '').trim().slice(0, n);

/* 1人分。hooks: load(M) 形を読む(約束を返す)  begin(w, M) 1判の始まり  over(M) 試合の終わり  change() 何かが変わった  place(M) 場所を選ぶ
   lost(M, 訳) 形を読めなかった   last(時代, 함께 출격) その時代で前に乗った機体
   함께 출격: pave(M, R) 最初の形を読む  spot(R) 始める場所  wave(w, M, fresh) 次の組の世界を舞台に出す  placed(w, fresh) 置き場所が決まった  extra(w) 一緒に送る物  alone(M) 相手が抜けた */
function sit(D, who, hooks) {
  const T = { D, who, opt: [who.era ?? 2, 1, 0, who.duo ? 1 : 0, 0, who.map ?? 0, 0, null, who.mode || 0], vote: [who.era ?? 2, who.map ?? 0], ready: 0, R: null, turn: false, goneAt: 0, M: null, w: null, start: 0, launched: '', loaded: '', joined: 0, born: WIRE.now(), since: 0, sent: 0, order: 0, overAt: 0, said: '', mine: null, held: null, closed: false }, put = p => D.put(p);
  const card = () => [V, clean(T.who.name, 10) || $t('table_1'), T.who.plane, clean(T.who.paint, 12), T.order], tell = () => put({ a: card(), o: T.opt, v: T.vote, r: T.ready, l: T.loaded, M: T.mine, x: T.quitOf || null, b: hooks.busy?.() ? 1 : null });
  /* 座っている人。座った順 */
  function roster() { const L = [{ id: D.id, me: true, a: card(), o: T.opt, v: T.vote, r: T.ready, l: T.loaded, x: T.quitOf || '' }], pickOf = q => Array.isArray(q.v) ? [clamp(q.v[0] | 0, 0, HALLS.length - 1), clamp(q.v[1] | 0, 0, MAPS.length - 1)] : [2, 0]; for (const q of D.list) { const a = q.p.a; if (Array.isArray(a) && a[0] === V && a[4] > 0 && known(a[2])) L.push({ id: q.id, me: false, a: [V, clean(a[1], 10) || $t('table_1'), a[2], clean(a[3], 12), +a[4]], o: Array.isArray(q.p.o) ? q.p.o : [0, 0, -1], v: pickOf(q.p), r: q.p.r || 0, l: q.p.l || '', x: q.p.x || '', b: q.p.b ? 1 : 0, M: q.p.M, p: q.p }); } const Q = L.filter(q => q.a[4] > 0).sort((a, b) => a.a[4] - b.a[4] || (a.id < b.id ? -1 : 1)); Q.forEach((q, i) => { if (Q.slice(0, i).some(p => p.a[1] === q.a[1])) q.a[1] = clean(q.a[1], 9) + '2'; }); return Q; }      // 同じ名前(同じ端末で2つ開いた時など)は、後の人に2を付ける
  /* 卓の条件。いちばん新しく決めた物。まだ誰も決めていなければ、部屋を開いた人の物、それも並ぶ時は先に座った人の物(o の5つ目は、링크로 온 사람の印)。両方の画面で同じ答えになるように、自分の物を特別に扱わない */
  const rank = q => q.o[2] * 2 + (q.o[4] ? 0 : 1), options = (L = roster()) => { const b = L.length ? L.reduce((a, q) => rank(q) > rank(a) ? q : a).o : T.opt; return [clamp(b[0] | 0, 0, HALLS.length - 1), b[1] ? 1 : 0, b[2], b[3] && ERAS[b[0] | 0] ? 1 : 0, clamp(b[5] | 0, 0, MAPS.length - 1), b[6] ? 1 : 0, Array.isArray(b[7]) && b[7].length === 4 ? b[7].map(v => v | 0) : null, clamp(b[8] | 0, 0, DUEL.MODES.length - 1)]; };
  const fits = () => { const o = options(), L = listOf(o); if (!L.includes(T.who.plane)) { const i = roster().findIndex(q => q.me), id = hooks.last?.(o[0], o[3]); T.who.plane = L.includes(id) ? id : L[o[3] ? 0 : Math.max(0, i) % 2]; if (o[5]) T.ready = 0; } };      // last: その時代で前に乗った機体
  /* 条件と、自分の分を変える */
  function setOpt(q) { const o = options(), d = { era: o[0], arms: o[1], duo: o[3], map: o[4], step: o[5], deal: null, mode: o[7], ...q }; T.opt = [d.era, d.arms ? 1 : 0, Math.max(o[2], ...D.list.map(q => +q.p.o?.[2] || 0)) + 1, d.duo ? 1 : 0, 0, d.map, d.step ? 1 : 0, d.deal, d.mode]; T.ready = 0; fits(); tell(); hooks.change?.(); }
  /* 시대와 맵を選び直す。決めた後なら、取り消しになる */
  function setVote(era, map) { if (T.vote[0] === era && T.vote[1] === map) return; T.vote = [era, map]; if (!options()[5]) T.ready = 0; tell(); hooks.change?.(); }
  function setWho(q) { Object.assign(T.who, q); if ('plane' in q) T.ready = 0; tell(); hooks.change?.(); }
  function setReady(on) { T.ready = on ? options()[2] + 1 : 0; tell(); hooks.change?.(); }
  /* ふたりの選んだ物を合わせて、기종へ進む。違っていれば、時代と맵を別々にくじで決める */
  function decide(L, o) { const [a, b] = [L[0].v, L[1].v], one = i => Math.random() < .5 ? a[i] : b[i], era = one(0), map = one(1), same = a[0] === b[0] && (o[3] || a[1] === b[1]); setOpt({ era: a[0] === b[0] ? a[0] : era, map: a[1] === b[1] ? a[1] : map, step: 1, deal: same ? null : [a[0], b[0], a[1], b[1]] }); }
  const isReady = (q, o) => q.r === o[2] + 1, odd = () => D.list.some(q => Array.isArray(q.p.a) && q.p.a[0] !== V);      // odd: 違う版の画面を開いている人がいる

  /* ---------- host の仕事 ---------- */
  const publish = M => { T.mine = T.M = M; tell(); };
  const newId = () => Math.floor(Math.random() * 1.6e6).toString(36);
  function startMatch(L, o) {
    if (o[3]) { const K = rides(o[0]), S = L.slice(0, 2).map((q, i) => [q.id, q.a[1], K.includes(q.a[2]) ? q.a[2] : K[0], i, q.a[3]]); return publish({ i: newId(), m: 1, p: 0, st: 'load', n: -1, r0: 0, hb: D.id, S, w: [0, 0], L: null, e: o[0], a: 1, c: [0, 0, 0, 0], k: '', seed: Math.floor(Math.random() * 1e6), t: WIRE.now(), E: null }); }
    const E = HALLS[o[0]], S = L.slice(0, SEATS).map((q, i) => [q.id, q.a[1], E.L.includes(q.a[2]) ? q.a[2] : E.L[i % 2], i % 2, q.a[3]]);
    publish({ i: newId(), p: o[4], st: 'load', n: 0, r0: 0, hb: D.id, S, w: [0, 0], L: null, e: o[0], a: o[1] && E.arms ? 1 : 0, c: [0, altOf({ e: o[0], p: o[4] }), 1500, 0], seed: 1, t: WIRE.now(), mode: o[7] });
  }
  function nextRound(M, wait, more) { const n = M.n + 1, P = hooks.place?.(M, n) || [0, 1500, Math.random() * 6.283]; publish({ ...M, ...more, st: 'go', n, r0: Math.round(WIRE.now() + wait), hb: D.id, c: [Math.round(P[0]), altOf(M) + Math.round(P[3] || 0), Math.round(P[1]), Math.round(P[2] * 1000) / 1000], seed: Math.floor(Math.random() * 1e6) }); }
  /* 決着。自分の世界で見えている生き死にで決める。ほとんど同時なら引き分け */
  function judge(M) {
    const w = T.w, side = t => M.S.map((q, i) => w.net.by[i]).filter((o, i) => M.S[i][3] === t), up = t => side(t).some(o => o.alive), hp = t => side(t).reduce((s, o) => s + (o.alive ? o.hp : 0), 0) / side(t).length, a = up(0), b = up(1); let win = a === b ? -1 : a ? 0 : 1, why = 'down'; if (a && b) { const d = hp(0) - hp(1); win = Math.abs(d) < 4 ? -1 : d > 0 ? 0 : 1; why = 'time'; }
    const W = M.w.slice(); if (win >= 0) W[win]++; finishRound(M, W, [M.n, win, why]);
  }
  function finishRound(M, W, L) { const n = winsOf(M); if (Math.max(...W) >= n || M.n >= n * 3) publish({ ...M, st: 'over', w: W, L, hb: D.id }); else nextRound(M, L[2] === 'time' ? 4200 : 6600, { w: W, L }); }
  function lead(L) {
    const M = T.M, t = WIRE.now(), o = options(L); if (!M || M.st === 'over') { const R = L.filter(q => isReady(q, o)); if (L.length > 1 && R.length > 1) { T.held = T.held ?? t; if (R.length === Math.min(L.length, SEATS) || t - T.held > 12000) { T.held = null; o[5] ? startMatch(R, o) : decide(R, o); } } else T.held = null; return; }
    if (M.m) return leadDuo(M, L, t); const here = M.S.filter(q => L.some(p => p.id === q[0] && p.x !== M.i)), sides = new Set(here.map(q => q[3])); if (sides.size < 2) { if (M.st === 'load') return publish({ ...M, st: 'over', L: [0, -1, 'left'], hb: D.id }); return publish({ ...M, st: 'over', L: [M.n, here[0] ? here[0][3] : -1, 'left'], hb: D.id }); }
    if (M.st === 'load') { if (here.every(q => L.find(p => p.id === q[0]).l === M.i) || t - M.t > 25000) nextRound(M, 1700); return; }
    if (M.st === 'go' && T.w && T.launched === `${M.i}/${M.n}` && T.w.over) { T.overAt = T.overAt || t; if (t - T.overAt > 800) judge(M); }
  }

  /* ---------- 함께 출격 ---------- */
  const readyFor = (l, M, n) => typeof l === 'string' && l.startsWith(`${M.i}/${n}:`), rideIn = l => { const id = /:(\w{2,8})$/.exec(l || '')?.[1]; return known(id) ? id : ''; };
  /* 強化を選び終えた。type: 次に乗る機体 */
  function next(type) { if (!T.M || !T.R) return; T.loaded = `${T.M.i}/${T.R.no}:${type}`; T.waitAt = WIRE.now(); tell(); }
  function leadDuo(M, L, t) {
    if (M.S.some(q => L.some(p => p.id === q[0] && p.x === M.i))) return publish({ ...M, st: 'over', E: null, L: [M.n, -1, 'left'], hb: D.id }); if (seat(M) < 0) return; const key = `${M.i}/${M.n}`; if (M.st === 'go' && T.launched !== key) return; if (T.w && T.w.over && M.st === 'go') { T.overAt = T.overAt || t; if (t - T.overAt > 1200) publish({ ...M, st: 'over', E: null, L: [M.n, -1, 'down'], hb: D.id }); return; }
    const n = M.st === 'load' ? M.e * 4 : M.n + 1; if (!readyFor(T.loaded, M, n)) return; const l = q => L.find(p => p.id === q[0])?.l; if (!M.S.every(q => q[0] === D.id || readyFor(l(q), M, n)) && t - T.waitAt < 32000) return;
    const S = M.S.map(q => { const id = q[0] === D.id ? rideIn(T.loaded) : readyFor(l(q), M, n) ? rideIn(l(q)) : ''; return [q[0], q[1], id || q[2], q[3], q[4]]; }), X = { ...M, st: 'go', n, hb: D.id, S, E: null }; T.M = X; publish({ ...X, E: launchDuo(X, null) });
  }
  /* 次の組の世界を作って舞台に出す。E が無ければ自分が置き場所を決める側 */
  function launchDuo(M, E) {
    const i = seat(M), q = M.S[1 - i], R = T.R, fresh = T.turn || !T.w, w = DUO.build(R, M, fresh ? null : T.w, fresh ? hooks.spot?.(R) || [0, 1500] : undefined, { seat: i, mate: { id: q[0], name: q[1], type: q[2], paint: q[4] } });
    T.turn = false; T.launched = `${M.i}/${M.n}`; T.overAt = 0; T.w = w; hooks.wave?.(w, M, fresh); if (E) DUO.settle(w, E); else E = DUO.layout(w, fresh); hooks.placed?.(w, fresh); return E;
  }
  function followDuo(M, t) {
    if (T.loading !== M.i && M.st !== 'over') {
      T.loading = M.i; T.ready = 0; T.doneFor = ''; T.w = null; T.turn = true; T.goneAt = 0; const i = seat(M), R = T.R = newRun(((M.seed | 0) * 31 + i * 977 + 7) | 0, M.e); R.duo = true; R.mates = 1; R.no = M.e * 4; R.ride = M.S[i][2]; if (M.e) { const L = Object.keys(CARDS).filter(k => !['fix', 'mate'].includes(k)); for (let j = 0; j < M.e * 2; j++) { const id = L.splice(Math.floor(R.rnd() * L.length), 1)[0]; R.cards[id] = 1; R.order.push(id); } }
      DUO.seedFor(R, M); Promise.resolve(hooks.pave?.(M, R)).then(() => { if (T.M?.i === M.i && T.R === R) next(eraOf(R).me); }, e => { if (T.M?.i === M.i && T.R === R) hooks.lost?.(M, e); }); return;
    }
    if (M.st === 'go' && M.hb !== D.id && M.E && T.launched !== `${M.i}/${M.n}` && readyFor(T.loaded, M, M.n)) launchDuo(M, M.E);
    const gone = () => { T.quitOf = M.i; T.w = null; T.R = null; hooks.alone?.(M); tell(); }; if (M.st === 'over') { if (M.L?.[2] === 'left' && T.doneFor !== M.i) return gone(); if (T.doneFor !== M.i) { T.doneFor = M.i; hooks.over?.(M); } return; }
    const q = M.S[1 - seat(M)], p = D.list.find(p => p.id === q[0]); if (M.st === 'go' && M.hb !== D.id && T.w && !T.w.cleared && M.n > T.R.no) DUO.hurry(T.w);      // 画面を閉じていた間に、相手が先の組へ進んでいた
    if (p && p.p.x !== M.i && D.quiet(q[0]) < 45000) { T.goneAt = 0; return; } T.goneAt = T.goneAt || t; if (p || t - T.goneAt > 4000) gone();      // 線が一瞬切れただけなら、少し待つ
  }

  /* ---------- 毎フレーム ---------- */
  function frame() {
    if (T.closed) return; const t = WIRE.now(); D.hear(); if (!D.id) return; T.since = T.since || t; if (!T.order) { if (t - T.since < 1300) return; T.order = 1 + Math.max(0, ...D.list.map(q => +q.p.a?.[4] || 0)); const o = options(); if (o[2] > T.opt[2]) T.opt = [o[0], o[1], o[2], o[3], 0, o[4], o[5], o[6], o[7]]; fits(); tell(); hooks.change?.(); }
    const L = roster(), host = L[0]; if (host.me) lead(roster()); else if (host.M && host.M.i && valid(host.M)) { const M = tidy_(host.M); if (!T.M || M.i !== T.M.i || M.n > T.M.n || M.n === T.M.n && M.st !== T.M.st || M.hb !== T.M.hb && M.n >= T.M.n) { T.M = M; T.mine = null; } }
    const key = L.map(q => q.id + q.a + q.o + q.v + q.r + q.l + q.b).join('|') + (T.M ? T.M.i + T.M.st + T.M.n : ''); if (key !== T.said) { T.said = key; fits(); hooks.change?.(); }
    follow(t); fly(t); if (t - T.sent > (T.w ? 31 : 240)) { T.sent = t; if (T.w) put({ f: T.w.net.on.pack(T.w, hooks.extra?.(T.w)) }); else tell(); }
  }
  const seat = M => M && T.quitOf !== M.i ? M.S.findIndex(q => q[0] === D.id) : -1;
  function follow(t) {
    const M = T.M; if (!M || seat(M) < 0) return; if (M.m) return followDuo(M, t); if (T.loading !== M.i && M.st !== 'over') { T.loading = M.i; T.ready = 0; T.doneFor = ''; Promise.resolve(hooks.load?.(M)).then(() => { T.loaded = M.i; tell(); }, e => { if (T.M?.i === M.i) hooks.lost?.(M, e); }); }
    if (M.st === 'go' && T.launched !== `${M.i}/${M.n}` && T.loaded === M.i) { const at = M.hb === D.id ? M.r0 : M.r0 - D.off(M.hb); if (t < at - 60) return; T.launched = `${M.i}/${M.n}`; T.start = at; T.overAt = 0; const w = T.w = DUEL.make(M, D.id); hooks.begin?.(w, M); }
    if (M.st === 'over' && T.doneFor !== M.i) { T.doneFor = M.i; hooks.over?.(M); }
  }
  const valid = M => (M.m ? !!ERAS[+M.e] : !!DUEL.MODES[M.mode | 0]) && Array.isArray(M.S) && M.S.length > 1 && M.S.length <= SEATS && M.S.every(q => Array.isArray(q) && known(q[2])) && [M.n, M.r0, M.seed].every(isFinite) && HALLS[+M.e] && MAPS[+M.p] && M.S.some(q => q[3] === 0) && M.S.some(q => q[3] === 1) && Array.isArray(M.w) && M.w.length === 2 && Array.isArray(M.c) && M.c.every(isFinite);
  const tidy_ = M => ({ ...M, i: clean(M.i, 12), p: M.p | 0, mode: M.mode | 0, S: M.S.map(q => [String(q[0]), clean(q[1], 10) || $t('table_1'), q[2], q[3] ? 1 : 0, clean(q[4], 12)]), w: M.w.map(v => +v || 0), L: Array.isArray(M.L) ? [+M.L[0], +M.L[1], clean(M.L[2], 8)] : null, E: M.E && Array.isArray(M.E.e) && M.E.e.length < 12 && M.E.e.every(Array.isArray) ? { e: M.E.e, u: Array.isArray(M.E.u) && M.E.u.length === 2 && M.E.u.every(Array.isArray) ? M.E.u : null } : null });      // ほかの人から来た物は、形をそろえてから使う
  /* 飛んでいる人の姿を受け取る */
  function fly(t) {
    const w = T.w; if (!w) return; if (w.net.duo) { const q = D.list.find(q => q.id === w.net.pal), f = q?.p.f; w.net.still = q ? D.quiet(q.id) / 1000 : 9; if (f && typeof f === 'object') DUO.read(w, f, (t - q.p.q[0] + D.off(q.id)) / 1000); return; }
    for (const q of D.list) { const f = q.p.f; if (f && typeof f === 'object') DUEL.read(w, q.id, f); }
  }
  /* 待合室へ戻る。試合の途中なら、自分から抜けたことになる */
  function giveUp() { if (T.M && T.M.st !== 'over') T.quitOf = T.M.i; T.w = null; T.R = null; put({ f: null }); tell(); }
  function leave() { T.closed = true; D.leave(); }
  Object.assign(T, { frame, next, roster, options, isReady, odd, setOpt, setVote, setWho, setReady, leave, giveUp, seat: () => seat(T.M), time: () => (WIRE.now() - T.start) / 1000, tell }); return T;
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
  let lag = 0, m = {}, T = sit(D, who, { begin(w) { JUKE.on(w, { calm: true }); lag = 0; m = {}; } }); return { T, frame() {
    T.frame(); nod(T, RIVAL); const w = T.w; if (!w) return; if (w.over) { w.fx.length = 0; return; } lag += DUEL.due(w, T.time(), lag); let n = 0;
    while (lag >= STEP && n++ < 40) { const c = pilot(w.me, w.foe, w.t < DUEL.READY || w.over ? { x: 0, y: 0 } : DUEL.brain(w, m, q, STEP), 'auto', STEP, w); stepFight(w, c, STEP); lag -= STEP; } w.fx.length = 0;
  } };
}
/* 함께 출격の相手役。敵を半分預かって飛び、札も自分で選ぶ */
function pal(D, who, q) {
  let last = 0, lag = 0, m = {}, wait = 0; const rnd = seeded(q.seed || 3), T = sit(D, who, { spot: q.spot, wave(w) { JUKE.on(w, { toll: 1.8, pace: .75, base: .6 }); ambush(w); lag = 0; m = {}; wait = 0; }, extra: w => w.run ? { v: [Math.round(w.run.score), w.run.kills] } : null }); return { T, frame() {
    T.frame(); const t = WIRE.now(), dt = Math.min(.1, (t - (last || t)) / 1000), w = T.w; last = t; nod(T); if (!w || !T.R) return;
    if (w.cleared && !w.over && T.R.no === T.M.n && (wait += dt) > 3.2) { const L = deal(T.R, w.me); T.turn = choose_(T.R, L[Math.floor(rnd() * L.length)], w); DUO.seedFor(T.R, T.M); T.next(eraOf(T.R).me); }
    lag += dt; let n = 0; while (lag >= STEP && n++ < 40) { stepFight(w, pilot(w.me, w.foe, w.over ? { x: 0, y: 0 } : DUEL.brain(w, m, q, STEP), 'auto', STEP, w), STEP); lag -= STEP; } w.fx.length = 0;
  } };
}
return { sit, spar, pal, rides, altOf, winsOf, HALLS, SEATS, V, clean };
})();
