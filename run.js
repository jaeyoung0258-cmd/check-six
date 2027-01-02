'use strict';
/* ==================================================================
   連続出撃。敵の組が続けて現れ、1組落とすごとに強化を1つ選ぶ。4組目はエースで、落とすと次の時代の機体に乗り換える
   1組 = 1試合(newFight)。自分と僚機の状態だけを次の試合へ引き継ぐ。画面には依存しない
   R = { era, wave, no, score, kills, cards: { 札: 枚数 }, mates, ... }  w.run = R  w.spec = この組の中身  w.rt = この組の間の覚え書き
   画面に知らせたいことは w.fx に { k: 'run', what } として積む
   동반 출격(と、そこでひとりになった後の guest)では、1組 = 1出撃。組と組の間で基地に戻り、機体も弾も新しくして、別の場所から出直す。飛んでいる間は、弾も機体も増えない
     弾を使い切った人は先に戻れる(o.home)。みなが戻るか落とされて敵が残っていれば w.back。残った敵(w.left)と、次の出撃でもう1度戦う。爆撃機の組だけは、戻っている間に行ってしまう
   ================================================================== */
/* 時代。me: 乗る機体  or: 代わりに選べる機体  foe: エースの型  mix: 1〜3組目に出る型の候補 */
const ERAS = [
  { me: 'p51', foe: 'yak9p', mix: [['yak9p', 'il10'], ['il10', 'yak9p'], ['yak9p']], year: 1950, season: $t('run_1'), alt: 1150, hour: 'noon', arms: false, at: 3, k: .72 },
  { me: 'f86', foe: 'mig15', year: 1953, season: $t('run_2'), alt: 1250, hour: 'late', arms: false, at: 4, k: 1.05 },
  { me: 'f5e', or: ['f4e', 'f4d', 'f5a'], foe: 'mig21', mix: [['mig17', 'mig19s', 'su7'], ['mig19s', 'a5', 'mig21'], ['mig23', 'mig21']], year: 1986, season: $t('run_3'), alt: 1150, hour: 'noon', arms: true, at: 0, k: 1.15 },
  { me: 'f16c', or: ['f15k', 'fa50'], foe: 'mig29', mix: [['su25', 'mig21'], ['mig23', 'mig29'], ['mig29']], year: 2015, season: $t('run_2'), alt: 1250, hour: 'dusk', arms: true, at: 5, k: 1.2 },
  { me: 'kf21', or: ['f35a'], foe: 'mig29', mix: [['mig23', 'su25'], ['mig29'], ['mig29', 'mig23']], year: 2026, season: $t('run_4'), alt: 1250, hour: 'night', arms: true, at: 6, k: 1.25 }
].filter(E => AIRCRAFT[E.me]).map(E => ({ ...E, or: (E.or || []).filter(id => AIRCRAFT[id]), mix: (E.mix || []).map(L => L.filter(id => AIRCRAFT[id])).map(L => L.length ? L : [E.foe]) }));      // まだ入っていない型は飛ばす
/* 組の中身。n 機数  vet そのうちベテランの数  soft 傷みやすさ(大きいほどもろい)  in 現れ方の候補  own 自分の傷みやすさ  dull 引けるGの割合(小さいほど楽に回り込める) */
const WAVES = [
  [{ n: 2, soft: 3, in: ['low'], own: .42, dull: .55 }, { n: 2, soft: 2.8, in: ['under'], own: .40, dull: .62 }, { n: 3, soft: 2.7, in: ['high', 'side'], own: .36, dull: .66 }, { n: 2, soft: 2.5, in: ['front'], own: .31, dull: .7, ace: ['fox'] }],
  [{ n: 2, soft: 2.6, in: ['front', 'low'], own: .44, dull: .66 }, { n: 3, soft: 2.5, in: ['side', 'high'], own: .40, dull: .7 }, { n: 3, vet: 1, soft: 2.5, in: ['under', 'split'], own: .40, dull: .74 }, { n: 3, soft: 2.4, in: ['high'], own: .40, dull: .74, ace: ['honcho'] }],
  [{ n: 2, soft: 2.4, in: ['front', 'low'], own: .46, dull: .74 }, { n: 3, vet: 1, soft: 2.3, in: ['under', 'high'], own: .42, dull: .78 }, { n: 4, vet: 1, soft: 2.3, in: ['side', 'split'], own: .38, dull: .8 }, { n: 3, soft: 2.2, in: ['split'], own: .42, dull: .8, ace: ['twinA', 'twinB'] }],
  [{ n: 3, vet: 1, soft: 2.3, in: ['front', 'low'], own: .40, dull: .80 }, { n: 3, vet: 1, soft: 2.3, in: ['side', 'high'], own: .35, dull: .80 }, { n: 4, vet: 1, soft: 2.4, in: ['under', 'split'], own: .31, dull: .80 }, { n: 3, vet: 1, soft: 2.1, in: ['front'], own: .35, dull: .84, ace: ['shade'] }],
  [{ n: 3, vet: 1, soft: 2.3, in: ['front', 'low'], own: .38, dull: .82 }, { n: 4, vet: 1, soft: 2.2, in: ['under', 'high'], own: .34, dull: .84 }, { n: 4, vet: 2, soft: 2.2, in: ['side', 'split'], own: .32, dull: .85 }, { n: 3, vet: 1, soft: 2.1, in: ['split'], own: .34, dull: .86, ace: ['tutor'] }]
];
/* 時々、戦闘機の組が爆撃機の編隊や、海に張り付いて忍び込む複葉機に変わる。wave 何組目  esc 護衛の数  T この秒を過ぎると、離れた相手は見失う  end 近くにいても逃げ切られる秒  hug 地面からの高さ */
const RAIDS = {
  tu2: { type: 'tu2', n: 3, wave: 2, eras: [0, 1], odds: .45, tough: .9, V: [92, 108], T: 75, end: 120, esc: E => 1 + E },
  an2: { type: 'an2', n: 2, wave: 1, eras: [1, 2, 3, 4], odds: .35, tough: .4, V: [0, 70, 70, 70, 70], T: 80, end: 110, esc: () => 1, hug: 260 },
  il28: { type: 'il28', n: 1, wave: 2, eras: [2, 3, 4], odds: .5, tough: 1.0, V: [0, 0, 152, 162, 170], T: 70, end: 105, esc: E => E > 2 ? 2 : 1, hug: 85, near: .58, flee: 1 }       // 低く速く逃げる
};
/* 現れ方。[自分の針路からの角, 距離 m, 高さの差 m, こちらを向いているか] */
const ENTRY = { front: [.22, 3400, 80, 1], side: [1.45, 2900, 120, 1], high: [.95, 2500, 850, 1], low: [.28, 2000, -650, 0], under: [.34, 2350, -820, 0], behind: [2.75, 1800, 180, 1], split: [1.15, 2700, 200, 1] };
/* エース。tough 丈夫さ  tol 耐G  push 推力  slash 一撃離脱の間合い  msl ミサイルの数 */
const ACES = {
  fox: { name: $t('run_5'), tough: 6.0, tol: .7, push: 1.10 }, honcho: { name: $t('run_6'), tough: 5.0, tol: .8, push: 1.06, slash: 1500 },
  twinA: { name: $t('run_7'), tough: 3.2, tol: .5, push: 1.05, msl: 1 }, twinB: { name: $t('run_8'), tough: 3.2, tol: .5, push: 1.05, msl: 1 }, shade: { name: $t('run_9'), tough: 4.8, tol: .6, push: 1.08, msl: 3 }, tutor: { name: $t('run_10'), tough: 5.2, tol: .9, push: 1.12, msl: 3 }
};
/* 札。max 枚数の上限  arms ミサイルのある時代だけ */
const CARDS = {
  fix: { max: 99 }, mate: { max: 99 }, armor: { max: 2 }, ap: { max: 2 }, rate: { max: 2 }, engine: { max: 3 }, light: { max: 2 }, suit: { max: 2 }, sight: { max: 2 },
  msl: { max: 2, arms: 1 }, flare: { max: 1, arms: 1 }, sense: { max: 1 }, rally: { max: 2 }, hawk: { max: 1 }, low: { max: 1 }, chain: { max: 1 }, head: { max: 1 }, stab: { max: 1 },
  deep: { max: 2, juke: 1 }, tail: { max: 2, juke: 1 }, flow: { max: 2, juke: 1 }, fury: { max: 2, juke: 1 }, mirror: { max: 1, juke: 1 }, eye: { max: 2, juke: 1 }, breath: { max: 2 }, spare: { max: 1, arms: 1 }      // juke: 追い方と振り切り方に効く札(hunt.js)
};
const has = (R, id) => R.cards[id] || 0;
const newRun = (seed, era = 0) => ({ seed, rnd: seeded(seed || 1), from: era, era, wave: 0, no: 0, leg: 0, score: 0, kills: 0, team: 0, aces: [], cards: {}, order: [], mates: 0, time: 0, last: -99, link: 0, best: 0, clean: 0 });
const RIDES = {}, eraOf = R => { const i = Math.min(R.era, ERAS.length - 1), E = ERAS[i], g = R.twist === 'guns', k = i + (R.ride || '') + (g ? 'g' : ''); return E.or.includes(R.ride) || g ? RIDES[k] || (RIDES[k] = { ...E, me: E.or.includes(R.ride) ? R.ride : E.me, arms: E.arms && !g }) : E; };      // 選んだ機体に替えた時代
/* いまの時代を飛ぶ時刻。時代ごとに決まっていて、全部を終えた後は1周ごとに替わる。오늘의 출격 の初めの時代は、日ごとに替わる */
const LAPS = ['late', 'noon', 'dusk', 'night'], hourOf = R => { const past = R.era - ERAS.length + 1; return past > 0 ? LAPS[(past - 1) % 4] : R.daily && R.era === R.from && typeof DAILY !== 'undefined' ? DAILY.plan(R.daily).hour : eraOf(R).hour; }, seasonOf = R => eraOf(R).season + (hourOf(R) === 'night' ? $t('run_11') : '');
/* 오늘의 출격(R.daily)では、組ごとに乱数を日付から作り直す。飛び方や選んだ札が違っても、次に出る敵は同じになる */
const redraw = (R, k) => { if (R.daily) R.rnd = seeded((R.seed ^ (R.no * 7919 + k * 104729 + 1)) | 0); };
/* この組の相手の型。1組につき1度だけ引く。先に形を読み込めるよう、試合を作る前に呼んでよい。3機以上の組には、時々もう1つの型(foe2)が混ざる */
function foeOf(R) { if (!R.foe || R.drawn !== R.no) { redraw(R, 1); const E = eraOf(R), L = E.mix[R.wave], i = L ? Math.floor(R.rnd() * L.length) : 0; R.foe = L ? L[i] : E.foe; R.foe2 = L && L.length > 1 && R.rnd() < .6 ? L[(i + 1) % L.length] : ''; R.drawn = R.no; } return R.foe; }
/* この組の中身。全部の時代を終えた後は、最後の機体のまま相手が強くなり続ける */
function waveSpec(R) {
  const past = R.era - ERAS.length + 1, W = WAVES[Math.min(R.era, WAVES.length - 1)][R.wave], S = { ...W, in: W.in[Math.floor(R.rnd() * W.in.length)] };
  const k = R.duo ? R.heads || R.mates : 0; if (k && !(past > 0)) { S.n = Math.min(4, S.n + k - (R.era > 1 ? 1 : 0)); if (R.era) S.vet = (S.vet || 0) + Math.min(2, k); }      // k: この組の始めに、いっしょにいたほかの人の数。途中で抜けても、その組が終わるまでは変えない。ひとり増えるごとに1機多く来て(4機まで)、腕の立つ相手も増える。ミサイルのある時代(1970年代から)は、1発で落ちるので1機少なめ
  if (past > 0) { S.n = 4; S.vet = Math.min(4, R.wave + past); S.soft = Math.max(.9, 1.8 - .15 * past); S.own = Math.min(.7, .36 + .04 * past); S.dull = Math.min(1, .86 + .05 * past); if (S.ace) S.ace = [['tutor'], ['shade'], ['twinA', 'twinB'], ['honcho'], ['fox']][past % 5]; } for (const q of Object.values(RAIDS)) if (R.wave === q.wave && q.eras.includes(R.era) && R.rnd() < q.odds) Object.assign(S, { raid: q, n: Math.min(4, q.esc(R.era) + k), vet: 0, in: 'low' }); if (R.twist === 'vet') S.vet = S.n; return S;
}

/* 自分の機体に札の効き目を付ける。元の機体の数値(AIRCRAFT)は書き換えない */
function outfit(o, R) {
  const A = AIRCRAFT[o.type], p = o.p = { ...A, best: null, guns: A.guns.map(g => ({ ...g, rps: g.rps * 1.2 ** has(R, 'rate') })) }, k = 1.12 ** has(R, 'engine');
  if (p.engine === 'prop') { p.P = A.P.map(([h, v]) => [h, v * k]); p.Tstat = A.Tstat * k; } else p.T = A.T * k;
  p.m = A.m * .92 ** has(R, 'light'); p.K = A.K * .84 ** has(R, 'flow'); p.tol = A.tol + .7 * has(R, 'suit'); p.nMax = A.nMax + .4 * has(R, 'suit'); if (!p.sight) p.sight = makePlane(o.type, [0, 9000, 0], [0, 0, -1], 200).p.sight;
  o.guns = p.guns.map((g, i) => ({ g, ammo: o.guns[i]?.ammo ?? g.rounds, t: 0, k: 0, warm: 0 })); o.grip = 1.25 + .45 * has(R, 'sight') + Math.max(0, .36 - .12 * R.era); return o;      // 初めの時代ほど、照準の補助を広くする
}
/* 동반 출격 と、そこで仲間が抜けてひとりになった後(guest)は、だれの機体も 모의전 と同じ丈夫さと推力で飛ぶ(halls.js の決まり)。難しさは、敵の数と腕(dull, vet)だけで付ける
   傷みやすさの倍率(own, soft, tough)を使うのは、ひとりで始めた連続出撃だけ */
const plain = R => !!(R.duo || R.guest), trips = w => !!w.run && plain(w.run), encore = w => trips(w) && (w.run.wave > 0 || !!w.again);      // trips: 組ごとに基地へ戻って、出直す戦いか  encore: 同じ時代での2回目からの出撃か
/* 攻めと守りの倍率。撃った側・撃たれた側の位置で決まる札はここで見る */
const noseTo = (a, b) => between(a.nose, norm(sub(b.pos, a.pos)));
function sting(R, me) { const ap = 1.3 ** has(R, 'ap'); return t => ap * (t.lull && !plain(R) ? 1.8 : 1) * (has(R, 'deep') && me.V - t.V > 28 ? 1 + .4 * has(R, 'deep') : 1) * (has(R, 'tail') && me.tailT > 3 ? 1 + .35 * has(R, 'tail') : 1) * (has(R, 'fury') && t.turned > 0 ? 1 + .6 * has(R, 'fury') : 1) * (has(R, 'hawk') && me.pos[1] - t.pos[1] > 400 ? 1.5 : 1) * (has(R, 'head') && noseTo(t, me) < .6 ? 2 : 1) * (has(R, 'stab') && noseTo(t, me) > 2.6 ? 1.4 : 1); }
function shield(R, me) { return (by, msl) => (msl ? (plain(R) ? 1 : .52) * .75 ** has(R, 'armor') : 1) * (has(R, 'head') && by && noseTo(me, by) < .6 ? .5 : 1); }      // ひとりの連続出撃では、ミサイル1発では落ちず、大きく傷んで残る

const KEEP = ['pos', 'f', 'u', 'cu', 'nose', 'V', 'M', 'n', 'w', 'aoa', 'Vs', 'nAv', 'nSus', 'ground', 'thr', 'brk', 'strain', 'hp', 'took', 'flares', 'kills', 'fired', 'hits', 'mist'];
function carry(o, p) { for (const k of KEEP) if (p[k] !== undefined) o[k] = p[k]; o.fit = { ...p.fit }; const L = slung(p); slung(o).forEach((A, i) => { if (L[i]) A.n = L[i].n; }); }
/* 型の組み合わせによる難しさの差をならす。dull は、その時代の基準の組と比べた旋回の優劣で、soft は頑丈な型ほど大きくする。変えるのは敵の腕と傷みやすさだけ。自分の機体は、どの種類の戦いでも同じ(halls.js) */
const turnGap = (a, b, h) => bestAt(AIRCRAFT[a], h).ws / bestAt(AIRCRAFT[b], h).ws;
function evenOut(R, S, foe) { const E = eraOf(R), B = ERAS[Math.min(R.era, ERAS.length - 1)]; if (E.me === B.me && foe === B.foe) return S; S.dull = Math.min(1, S.dull * clamp(turnGap(E.me, foe, E.alt) / turnGap(B.me, B.foe, E.alt), .78, 1)); S.soft *= clamp(.8 / AIRCRAFT[foe].hard, 1, 1.7); if (foe === 'su25' && S.n > 2 && !S.raid) S.n--; return S; }
/* 次の組の試合を作る。prev があれば、今飛んでいる所へ続けて現れる。出直す戦い(plain)では、いつも at から新しい機体で出て、受け継ぐのは撃墜などの数だけ
   left: 前の出撃で残した敵の体力。その組の始めの並び(src)のとおりで、0 はもう落ちた物。同じ組なので、同じ顔ぶれを作って、落ちた分を除く。동반 출격 では同じ種から、ひとりの時は前の出撃の下書き(draft)から作る */
const KEPT = ['kills', 'fired', 'hits'], leftOf = w => { const L = Array(w.size).fill(0); for (const o of [...w.them, ...w.wards]) if (o.alive) L[o.src] = Math.max(8, Math.round(o.hp)); return L; };
/* 自分の機体がレーダーミサイルを積む時代(2010~20년대)の組は、동반 출격 でも 모의전 と同じ、遠い所から始める(halls.js の afar)。相手が積んでいなくても同じで、その時は撃ち返されずに近付ける。爆撃機の組だけは近くから。ひとりの連続出撃は、いつも近くから */
const standoff = (R, S) => plain(R) && !S.raid && typeof afar === 'function' ? afar(eraOf(R).me, eraOf(R).me) : 0;
function nextWave(R, prev, at, left) {
  const E = eraOf(R), foe = foeOf(R), S0 = (redraw(R, 2), left && !R.duo && prev?.draft ? { ...prev.draft } : waveSpec(R)), draft = { ...S0 }, S = evenOut(R, { ...S0 }, foe), foe2 = S.n > 2 && !S.raid && !S.ace && R.foe2, S2 = foe2 ? evenOut(R, S0, foe2) : S, us = 1 + R.mates, foes = {}; const far = standoff(R, S), alt = far ? hallBy(E.me).alt : E.alt; for (let i = 1; i <= S.n; i++) foes[i] = { ...(foe2 && i > S.n - (S.n >> 1) ? { type: foe2 } : null), skill: i <= (S.ace?.length || 0) || i > S.n - (S.vet || 0) ? 'vet' : 'rookie' };
  const w = newFight({ me: E.me, foe, us, them: S.n, skill: 'rookie', start: 'front', alt, far, arms: E.arms, seed: (R.rnd() * 1e9) | 0, at: at || [0, 1500], duty: { kind: 'run', T: 900, foes, ...(S.raid ? { raid: 1, ward: { type: S.raid.type, n: S.raid.n, ahead: 2500, V: S.raid.V[R.era] || 110, tough: S.raid.tough } } : null) } }), me = w.me;
  w.run = R; w.spec = S; w.draft = draft; w.alt = alt; w.rt = { k: 0, hp: 100, ace: {}, say: 0, six: {}, sense: 0, rage: 0, chat: [] }; { const B = [...w.them, ...w.wards]; w.size = B.length; B.forEach((o, i) => o.src = i); }
  if (prev && plain(R)) { for (const k of KEPT) me[k] = prev.me[k]; } else if (prev) { const L = [prev.me, ...prev.us.filter(o => o !== prev.me && o.alive)]; w.us.forEach((o, i) => { if (L[i]) return carry(o, L[i]); const f = horiz(me.f), r = cross(f, UP); o.pos = add(me.pos, add(mul(r, i % 2 ? -90 : 110), add([0, 60, 0], mul(f, -260)))); o.f = o.nose = f; o.u = o.cu = UP; o.V = me.V * 1.06 + 8; }); }      // 新しく加わった僚機は、斜め後ろから追い付いてくる
  outfit(me, R); { let n = 0; for (const G of me.guns) { G.ammo = R.twist === 'half' ? Math.ceil(G.g.rounds / 2) : G.g.rounds; n += G.ammo; } me.ammo = n; }                         // 弾は組ごとに満たす。弾切れで逃げ回るだけの時間を作らない
  me.punch = sting(R, me); me.guard = shield(R, me); if (me.msl) { const P = slung(me), up = P.length > 1 ? 1 : 2; for (const A of P) { const n = A.L.n; A.n = Math.min(n + 4, Math.max(prev && !plain(R) ? A.n + 1 : 0, n + up * has(R, 'msl'))); } const n = LOADOUT[E.me].flares; if (n) me.flares = Math.max(me.flares, n + 30 * has(R, 'flare')); }
  if (!plain(R)) me.hardy = 2.4; me.soft = (plain(R) ? 1 : S.own * 1.25) * (R.twist === 'thin' ? 1.4 : 1) * .75 ** has(R, 'armor'); me.assist = 1; for (const o of w.us) if (o !== me) { o.skill = 'vet'; o.soft = plain(R) ? 1 : .8; for (const A of slung(o)) A.n = Math.max(A.n, 1); } w.know.me = perfAt(me.p, alt, 4, me.p.tol);
  w.them.forEach((o, i) => { const a = S.ace?.[i], K = a && ACES[a], Z = o.type === foe ? S : S2; o.soft = plain(R) ? 1 : Z.soft; o.hue = 0; if (K) { o.grit = .94; o.ace = a; o.nick = K.name; if (!plain(R)) { o.soft = 1 / K.tough; o.push = K.push; } o.p = { ...o.p, best: null, tol: o.p.tol + K.tol, nMax: o.p.nMax + (plain(R) ? 0 : .3) }; if (K.slash) o.slash = K.slash; if (K.msl) for (const A of slung(o)) A.share = K.msl; } else { ration(o, 0); const vet = o.skill === 'vet', d = o.grit = Z.dull; o.p = { ...o.p, best: null, green: (o.p.green || .88) * d, fuzz: (o.p.fuzz || 1) * (vet ? 2 - d : 1), tol: o.p.tol * (vet ? .5 + .5 * d : 1) }; } });
  if (left?.length === w.size && left.some(v => v > 0)) { w.again = 1; const stay = o => left[o.src] > 0; w.them = w.them.filter(stay); w.wards = w.wards.filter(stay); w.all = [...w.us, ...w.them, ...w.wards]; for (const o of [...w.them, ...w.wards]) o.hp = clamp(left[o.src], 8, 100); w.them.forEach((o, i) => enlist(o, 1, i + 1, o.skill)); w.prey = [[...w.them, ...w.wards], w.us]; for (const o of w.us) if (!w.all.includes(o.tgt)) o.tgt = w.wards[0] || w.them[0]; if (!w.wards.length) S.raid = null; const W = WAVES[Math.min(R.era, WAVES.length - 1)][R.wave]; S.in = S.raid ? S.in : W.in[R.leg % W.in.length]; }      // 番号と slot は前から付け直す(形は、前から機数の分だけ用意される。game.js の fleet)。弾が当たる相手(prey)からも、落ちた物を除く
  briefPilot(w); arrive(w, S, prev && !plain(R) ? 1 : 1.45); w.hot = true; w.pass = 0; w.foe = w.wards[0] || w.them[0]; if (w.mixed) w.know.foe = w.foe.know || w.mixed; w.rt.hp = me.hp; return w;      // 2つの型が混ざる組で、先に出た型がみな落ちていれば、計器の基準も残った型に合わせる
}
/* 기습. 時代の最初の組は、まだこちらに気付かず、目の前をまっすぐ飛んでいる。撃たれるか、近付きすぎるか、時間が経つと気付いて散る
   w.rush がある時だけ。画面の側が JUKE.on の後に呼ぶ。[距離 m, 低さ m, 自分に対する速さ] */
const HUSH = [[430, 9, .85], [520, 11, .85], [880, 22, .86], [1100, 26, .86], [1200, 28, .86]];
function ambush(w) {
  const R = w.run, X = w.rush, me = w.me; if (R && X) for (const o of w.them) o.lid = w.bvr ? 0 : Math.min(w.alt, 1150); if (!R || !X || R.wave || w.spec.raid || w.spec.ace || w.again || w.bvr) return false; const L = w.them.slice(); if (!L.length) return false;
  const [d, y, v] = HUSH[Math.min(R.era, HUSH.length - 1)], f = horiz(me.f), r = cross(f, UP); L.forEach((o, i) => { const k = Math.ceil(i / 2); o.pos = add(me.pos, add(mul(f, d + k * 36), add(mul(r, (i % 2 ? -1 : 1) * k * 44), [0, k * 5 - y, 0]))); o.f = o.nose = f; o.u = o.cu = UP; o.V = Math.max(me.V * v, o.Vs * 1.4); o.lull = o.V; o.trace = []; });
  w.foe = L[0]; w.rt.hush = { end: 13 }; X.next = 99; w.come = { ...w.come, how: 'hush' }; return true;
}
/* 気付いていない相手の操縦(stepFight から)。同じ速さで、わずかに揺れながらまっすぐ飛ぶ */
const lulled = (w, o) => ({ L: add(mad(UP, o.f, -o.f[1]), mul(cross(o.f, UP), Math.sin(w.t * .9 + o.no) * .05)), fire: false, thr: clamp(.5 + (o.lull - o.V) / 12, .05, 1) });
function rouse(w) {
  const T = w.rt.hush, L = w.them.filter(o => o.lull && o.alive); if (!T.wake) { if (w.t > T.end || L.some(o => len(sub(o.pos, w.me.pos)) < 120)) T.wake = w.t; else if (w.them.some(o => o.lull && (!o.alive || o.hp < 99.5))) T.wake = w.t + .9; }
  if (w.net && !T.wake && w.net.bots.some(o => o.net && o.alive && o.woke)) T.wake = w.t; if (!T.wake || w.t < T.wake) return; for (const o of w.them) o.lull = 0; w.rt.hush = null; w.rush.next = Math.min(w.rush.next, w.t + 2.4); runFx(w, 'awake', { n: L.filter(o => o !== w.rush.fan).length });
}
/* 遠くから来る組。横に広がって、向かい合って進んでくる。レーダーの扇で1機ずつ見分けられるだけの間を空ける */
function abreast(w, S) {
  const me = w.me, f = horiz(me.f), r = cross(f, UP), n = w.them.length; S.in = 'far'; w.come = { how: 'far', side: 1, n };
  w.them.forEach((o, i) => { const P = add(me.pos, add(mul(f, w.bvr + (i % 2) * 1600), mul(r, (i - (n - 1) / 2) * 3200))); o.pos = [P[0], Math.max(me.pos[1] + (i % 3 - 1) * 350, Math.max(0, groundAt(P[0], P[2])) + 1500), P[2]]; o.f = o.nose = mul(f, -1); o.u = o.cu = UP; o.trace = []; Object.assign(o.ai, { mode: 'fight', t: 0, pickT: .4 + w.rnd(), pass: 1, side: 1 }); o.tgt = w.us[i % w.us.length]; });
}
/* 敵の組を、決めた向きから出す */
function arrive(w, S, far) {
  if (w.bvr) return abreast(w, S);
  const me = w.me, E = eraOf(w.run), room = me.pos[1] - groundAt(me.pos[0], me.pos[2]); if (S.in === 'low' && room < 1000) S.in = 'front'; const [a0, r0, up, face] = ENTRY[S.in], f = horiz(me.f), side0 = w.rnd() < .5 ? -1 : 1, n = w.them.length;
  const place = (o, i, side) => {
    const g = spin(f, UP, -side * a0 * (.85 + .3 * w.rnd())), r = r0 * E.k * far * .74, P = add(me.pos, mul(g, r)), y = Math.min(10500, Math.max(P[1] + up * Math.min(1, E.k), Math.max(0, groundAt(P[0], P[2])) + (S.in === 'under' ? 330 : 700))), lead = add(me.pos, mul(me.f, me.V * Math.min(6, r / 500))), h = face ? horiz(sub(lead, P)) : horiz(spin(f, UP, side * .35)), q = cross(h, UP), j = S.in === 'split' ? i >> 1 : i;
    o.pos = add([P[0], y, P[2]], add(mul(q, (j % 2 ? -1 : 1) * Math.ceil(j / 2) * 130), add(mul(h, -j * 85), [0, j * 22, 0]))); o.f = o.nose = norm(add(h, [0, face ? clamp((me.pos[1] - y) / r, -.35, .35) : 0, 0])); o.u = o.cu = flat(UP, o.f); if (!face) o.V *= .82; o.trace = [];
  };
  if (S.raid?.hug) return sneak(w, S, far, side0, n);
  if (S.raid) {                              // 爆撃機は少し下を、斜めに横切っていく。護衛はその上に付く
    const g = spin(f, UP, -side0 * .30), P = add(me.pos, mul(g, 2300 * E.k * far)), h = horiz(spin(f, UP, -side0 * .95)), q = cross(h, UP), y = Math.max(me.pos[1] - 450, Math.max(0, groundAt(P[0], P[2])) + 900), b = AIRCRAFT[S.raid.type].b;
    w.wards.forEach((o, i) => { const [x, z_, z] = ROW[i]; o.pos = add([P[0], y, P[2]], add(mul(q, x * b), add([0, z_ * b, 0], mul(h, -z * b)))); o.f = o.nose = h; o.u = o.cu = UP; o.route.head = Math.atan2(h[0], -h[2]); o.route.h = o.pos[1]; o.trace = []; });
    w.them.forEach((o, i) => { o.pos = add([P[0], y + 260, P[2]], add(mul(q, (i % 2 ? -1 : 1) * 160), mul(h, -120))); o.f = o.nose = h; o.u = o.cu = UP; o.V = Math.min(o.V, w.wards[0].V * 1.25); o.trace = []; Object.assign(o.ai, { mode: 'fight', t: 0, pickT: .5, pass: 1, side: 1 }); o.tgt = w.us[0]; }); w.come = { how: 'raid', side: side0, n }; return;
  }
  let s = side0; w.them.forEach((o, i) => { if (S.in === 'split') s = i % 2 ? -side0 : side0; else if (i === 0) s = side0; if (S.in === 'split' || i === 0) place(o, i, s); else follow(w.them[0], o, i, face); Object.assign(o.ai, { mode: o.skill === 'vet' && o.tactic === 'energy' ? 'dive' : 'fight', t: 0, pickT: .4 + w.rnd(), pass: 1, side: 1 }); o.tgt = w.us[i % w.us.length]; });
  w.come = { how: S.in, side: side0, n };
}
/* 忍び込む複葉機。いちばん低い所をたどれる道を選び、海と谷に沿って飛ばす。護衛は上から見張っている */
function sneak(w, S, far, side0, n) {
  const me = w.me, q = S.raid, E = eraOf(w.run), f = horiz(me.f), r = 2300 * E.k * far * (q.near || 1), b = AIRCRAFT[q.type].b; let best = null;
  for (let i = -3; i <= 3; i++) { const P = add(me.pos, mul(spin(f, UP, i * .20), r)); for (const k of q.flee ? [.12, .3, .5, -.12, -.3, -.5] : [.4, .8, 1.2, -.4, -.8, -1.2]) { const h = horiz(spin(f, UP, k)); let top = 0, land = 0; for (let s = -300; s <= 6300; s += 300) { const y = groundAt(P[0] + h[0] * s, P[2] + h[2] * s); top = Math.max(top, y); if (y > 1) land++; } const v = top + land * 9 + Math.abs(i) * 16; if (!best || v < best.v) best = { v, P, h, side: Math.sign(k) || 1 }; } }
  const { P, h } = best, c = cross(h, UP); w.wards.forEach((o, i) => { const [x, , z] = ROW[i], p = add([P[0], 0, P[2]], add(mul(c, x * b * 1.6), mul(h, -z * b * 2))); o.pos = [p[0], Math.max(0, groundAt(p[0], p[2])) + q.hug + i * 6, p[2]]; o.f = o.nose = h; o.u = o.cu = UP; Object.assign(o.route, { head: Math.atan2(h[0], -h[2]), h: q.hug + i * 6, hug: q.hug, climb: .26, wv: .34, amp: .28, ph: i * 5 }); o.trace = []; });
  w.them.forEach((o, i) => { const y = Math.max(me.pos[1] - 300, Math.max(0, groundAt(P[0], P[2])) + 1100); o.pos = add([P[0], y, P[2]], add(mul(c, (i % 2 ? -1 : 1) * 220), mul(h, -300))); o.f = o.nose = h; o.u = o.cu = UP; o.V *= .85; o.trace = []; Object.assign(o.ai, { mode: 'fight', t: 0, pickT: .5, pass: 1, side: 1 }); o.tgt = w.us[0]; }); w.come = { how: 'sneak', side: side0, n };
}
/* この出撃が始まってからの秒。途中から入った人(duo.js の dropIn)の w.t は 0 から数えるので、入る前に過ぎた分(since)を足す。w.t の方をずらすと、録画(tape)の時刻と合わなくなる */
const flown = w => w.t + (w.since || 0);
/* 相手が離れすぎないようにする。追われている間は、追う側が少しずつ詰められる速さまで絞る。実機の速さのままだと、2km 後ろを延々と付いて回るだけになる */
function leash(w, o, q) {
  const me = w.me; if (!me.alive || q.thr === undefined && !q.L) return q; const P = sub(o.pos, me.pos), r = len(P) || 1; if (w.bvr && r > 5000) return q; const d = mul(P, 1 / r), rest = o.ai.rest_ && !o.chaser, hunted = between(me.nose, d) < 1.1 && between(o.nose, mul(d, -1)) > 1.25, low = Math.max(o.Vs * 1.35, o.best.vs * .62), S = w.spec, k = (o.ace ? .10 : o.skill === 'vet' ? .17 : .26) + .18 * clamp((flown(w) - 30) / 50, 0, 1);
  let V = 0; if (hunted && r > 260) V = Math.max(low, me.V * (1.02 - k * clamp((r - 300) / 900, 0, 1)) - 4); else if (rest) V = o.best.vs * 1.12; if (!V || o.V < V) return q;
  q.thr = Math.min(q.thr ?? 1, clamp(.55 - (o.V - V) / 30, .05, .55)); if (o.V > V + 22) q.brake = 1; return q;
}
function follow(L, o, i, face) { const q = cross(horiz(L.f), UP), x = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 120; o.pos = add(L.pos, add(mul(q, x), add(mul(L.f, -i * 80), [0, i * 20, 0]))); o.f = o.nose = L.f; o.u = o.cu = L.u; o.V = L.V; o.trace = []; }

/* ---------- 戻る(출격마다 기지로) ---------- */
/* 音もなく消す。落ちた物として数えない */
const vanish = o => { o.alive = false; o.hp = 0; o.down = o.down || .01; o.crashed = o.sunk = true; o.popped = 1; };
/* まだ戦っている味方。戻った人は、機体が飛んでいても数えない。5秒より長く便りの無い人も、敵を引き取れないので数えない */
const upIn = w => w.us.filter(o => o.alive && !o.home && !(o.still >= 5)), homeIn = w => w.us.some(o => o.home && !o.gone);
/* 戦いが止んでいるか。片付いた後か、自分が戻る途中 */
const quiet = w => !!(w.cleared || w.me.home);
/* 撃つ物が無くなった人が戻る(ammo.js の leave、ほかの人は duo.js の read)。まだ戦っている人がいれば、その場で消える。最後のひとりなら、幕が下りるまでそのまま飛ぶ */
function goHome(w, o) {
  if (!o.alive || o.home || w.cleared || w.back || w.over) return; o.home = Math.max(.01, w.t); const last = !upIn(w).length; if (last) o.guard = () => 0; else vanish(o); runFx(w, 'home', { o, last });
}
/* みなが戻るか落とされた。残った敵とは、次の出撃でもう1度。爆撃機は、戻っている間に行ってしまう。最後のひとりが落とされた時は、飛んでいるミサイルと、遅れて届く便りを少し待つ */
function allOut(w) {
  const X = w.rt; if (!plain(w.run) || w.cleared || w.back || w.over || upIn(w).length || !homeIn(w)) { X.out = 0; return; } if ((X.out += .1) < (w.us.some(o => o.alive) ? .05 : 1.5)) return;
  const n = w.wards.filter(o => o.alive).length; if (n) { for (const o of [...w.them, ...w.wards]) if (o.alive) vanish(o); return wrapUp(w, [], n); } const k = w.them.filter(o => o.alive).length; if (!k) return; w.left = leftOf(w); w.back = w.t; runFx(w, 'back', { n: k });
}

/* ---------- 戦闘中(毎秒10回) ---------- */
const runFx = (w, what, more) => w.fx.push({ k: 'run', what, ...more });
/* 長引いた時は、少しずつ動きを鈍く、もろくして決着を付ける。0.1秒ごと。t: 出撃の始まりからの秒 */
function tire(w, t) { const R = w.run, calm_ = R.era ? 45 : 32; if (t > calm_) for (const o of w.them) if (!o.ace || t > calm_ + 28) { if (!plain(R)) o.soft *= 1.0014; o.p.green = Math.max(.40, (o.p.green || .88) * .9965); if (o.grit) o.grit = Math.max(.40, o.grit * .9965); } }
function runTick(w) {
  const R = w.run, X = w.rt, me = w.me; if (X.hush) rouse(w); X.say -= .1; X.sense -= .1; me.push = has(R, 'low') && me.alive && me.pos[1] - me.ground < 500 ? 1.22 : 1; if (me.guard === undefined) { outfit(me, R); me.punch = sting(R, me); me.guard = shield(R, me); }      // 僚機を引き継いだ時も札は効く
  if (me.chaser) X.six[me.chaser.slot] = w.t; while (X.k < w.kills.length) tally(w, w.kills[X.k++]);
  tire(w, flown(w));
  if (has(R, 'sense') && X.sense <= 0 && me.alive && me.chaser) { const s = aimAt(me.chaser, me, 0); if (s.r < 900 && s.err < .06) { X.sense = 16; runFx(w, 'sense'); } }
  if (X.hp - me.hp > .5) { R.clean = 0; X.hurt = 1; } X.hp = me.hp; chatter(w);
  // 片づいた後は、残り火や流れ弾で落ちないようにする
  const left = w.wards.filter(o => o.alive).length, gone_ = left && flown(w) > (w.spec.raid?.T || 75) && !w.them.some(o => o.alive) && (flown(w) > (w.spec.raid?.end || 150) || w.wards.every(o => !o.alive || len(sub(o.pos, me.pos)) > 4200));
  if (!w.cleared && !w.back && !w.them.some(o => o.alive) && (!left || gone_ || w.net?.passed)) { const L = gone_ ? [[$t('run_12'), 40 + 10 * R.no]] : [[$t('run_13'), 60 + 20 * R.no]]; if (!X.hurt) L.push([$t('run_14'), 120]); if (flown(w) < 28 + 8 * (w.them.length + w.wards.length)) L.push([$t('run_15'), 80]); wrapUp(w, L, left); } allOut(w);
}
/* 組の終わり。n 逃した爆撃機の数 */
function wrapUp(w, L, n) { w.cleared = w.t; for (const o of w.us) { o.fire = 0; o.guard = () => 0; } gainAll(w.run, L); runFx(w, 'clear', { L, n }); }
/* 連続出撃では、体力が残っていれば、ぶつかっても自分は落ちずに大きく傷む。相手の戦闘機は落ちる */
function ram(w, a, b) {
  if (a.home) return true; if (a !== w.me || a.hp <= 45 || w.cleared) return false; a.hp -= 45; a.bumpT = w.t + 2; a.shake = 1; w.fx.push({ k: 'boom', pos: b.pos }); b.hitBy = { by: a, how: 'crash', t: w.t }; b.hp = b.ward ? Math.max(0, b.hp - 60) : 0; if (b.hp <= 0) b.why = 'crash'; return true;
}
const gainAll = (R, L) => { const k = R.gain || 1; for (const q of L) R.score += q[1] = Math.round(q[1] * k); };      // gain: 기세の段の倍率(juke.js)。画面にも掛けた後の点を出す
/* 1機落ちるごとの点。落とし方に応じて足す */
function tally(w, k) {
  const R = w.run, X = w.rt, o = k.of, me = w.me, now = R.time + k.t; if (!o.team) return runFx(w, 'lost', { o, last: !w.us.some(q => q.alive) }); const mine = k.tag === 'me', base = Math.round((o.ward ? 220 : o.ace ? 500 : o.skill === 'vet' ? 160 : 100) * (1 + .25 * Math.min(R.era, 4))), L = [];
  if (o.ace) { if (!R.aces.includes(o.ace)) R.aces.push(o.ace); talk(w, o.ace, 'down', 9); const b = w.them.find(q => q.ace && q !== o && q.alive); if (b) { X.lone = w.t + 2.4; if (!plain(R)) b.push = 1.2; } }
  if (!mine && R.duo) { const t = Math.max(o.mineT ?? -99, w.hitLog.reduce((s, h) => h.on === o && h.by === 'me' ? h.t : s, -99)); if (k.tag === 'mate') R.team++; if (w.t - t > 12) return; L.push([$t('run_16'), Math.round(base * .5)]); gainAll(R, L); return runFx(w, 'score', { L, o, mine }); }      // 人と組んでいる時は、削った分だけ自分の点になる
  if (!mine) { R.team++; L.push([$t('run_17'), Math.round(base * .4)]); gainAll(R, L); return runFx(w, 'score', { L, o, mine }); }
  R.kills++; (R.by = R.by || {})[me.type] = (R.by[me.type] || 0) + 1; me.score_ = 1; const H = w.hitLog.filter(h => h.on === o && h.by === 'me'), P = sub(me.pos, o.pos), r = len(P), face = between(o.nose, mul(P, 1 / (r || 1))), agl = o.pos[1] - Math.max(0, groundAt(o.pos[0], o.pos[2])); L.push([o.ward ? (o.type === 'an2' ? $t('run_18') : $t('run_19')) : o.ace ? $t('run_20') : $t('run_21'), base]);
  if (k.how === 'gun') { const t0 = H.length ? H.find(h => k.t - h.t < 6)?.t ?? k.t : k.t; if (r < 150) L.push([$t('run_22'), 60]); else if (r > 520) L.push([$t('run_23'), 70]); if (face < .55) L.push([$t('run_24'), 80]); else if (face > 1.15 && face < 2.05 && r > 170) L.push([$t('run_25'), 70]); if (k.t - t0 < .8 && H.length > 2) L.push([$t('run_26'), 60]); }
  else if (k.how === 'msl' && r > 1800) L.push([$t('run_27'), 60]); else if (k.how === 'ground') L.push([$t('run_28'), 90]); else if (k.how === 'crash') L.push([$t('run_29'), 40]);
  if (o.lull) L.push([$t('run_30'), 60]); if (agl < 220 && k.how !== 'ground') L.push([$t('run_31'), 70]); if (me.u[1] < -.35) L.push([$t('run_32'), 50]); if (o.tgt && !o.tgt.team && o.tgt !== me && o.tgt.alive && k.chased !== undefined && X.mateHunt === o.slot) L.push([$t('run_33'), 90]); if (w.t - (X.six[o.slot] ?? -99) < 10) L.push([$t('run_34'), 80]);
  if (R.duo && w.t - (o.hisT ?? -99) < 10) L.push([$t('run_35'), 70]); R.link = now - R.last < 14 ? R.link + 1 : 1; R.last = now; R.best = Math.max(R.best, R.link); if (R.link > 1) L.push([$t('run_36', R.link), [0, 0, 100, 200, 350][Math.min(4, R.link)], 'link']);
  if (w.rush) { if (k.how === 'gun' && w.t - (me.stoop ?? -99) < 4) L.push([$t('run_37'), 90]); JUKE.feat(w, 'bonus', L.length - 1); } if (has(R, 'spare') && me.msl) { const A = slung(me)[0]; A.n = Math.min(A.n + 1, A.L.n + 2 * has(R, 'msl') + 4); }
  gainAll(R, L); runFx(w, 'score', { L, o, mine, link: R.link, how: k.how, r }); if (has(R, 'rally') && me.alive) me.hp = Math.min(100, me.hp + 8 * has(R, 'rally'));
  if (has(R, 'chain')) for (const e of [...w.them, ...w.wards]) if (e.alive && e !== o) { const d = len(sub(e.pos, o.pos)); if (d < 300 && e.net) DUO.blast(w, e, 60 * (1 - d / 340)); else if (d < 300) { e.hp -= 60 * (1 - d / 340); e.hitBy = { by: me, how: 'gun', t: w.t }; if (e.hp <= 0) { e.hp = 0; e.why = 'blast'; } } }
}
/* エースの無線。続けては話さない */
function talk(w, who, id, gap = 7) { const X = w.rt, key = who + id; if (X.ace[key] !== undefined && w.t - X.ace[key] < 20) return; if (X.say > 0 && gap < 9) return; X.ace[key] = w.t; X.say = gap; runFx(w, 'talk', { who, id }); }
function chatter(w) {
  const X = w.rt, me = w.me; { const m = w.us.find(o => o !== me && o.alive && o.chaser); X.mateHunt = m ? m.chaser.slot : X.mateHunt; } const A = w.them.filter(o => o.ace); if (!A.length) return;
  if (w.t > 1.6 && !X.hello) { X.hello = 1; talk(w, A[0].ace, 'intro', A.length > 1 ? 1.8 : 6); } if (A.length > 1 && w.t > 3.6 && !X.hello2) { X.hello2 = 1; talk(w, A[1].ace, 'intro', 6); } if (X.lone && w.t > X.lone) { X.lone = 0; const b = A.find(o => o.alive); if (b) talk(w, b.ace, 'lone', 6); }
  for (const o of A) { if (!o.alive) continue; const was = o.hpWas ?? o.hp; o.hpWas = o.hp; o.sore = (o.sore || 0) * .97 + was - o.hp; if (o.sore > 9) { o.sore = 0; talk(w, o.ace, 'hit'); } else if (me.chaser === o && me.chaseT > 1.2) talk(w, o.ace, 'tail'); else if (me.hitBy?.by === o && w.t - me.hitBy.t < .2) talk(w, o.ace, 'gothim'); }
}

/* ---------- 組と組の間 ---------- */
/* 出直す戦いでは配らない札。機体は毎回新しく、弾は飛んでいる間に増えず、仲間は人だけ */
const UNDEALT = ['fix', 'mate', 'spare'];
/* 3枚配る。傷が深ければ修理を、僚機がいなければ合流を出やすくする */
function deal(R, me) {
  redraw(R, 3);
  const E = eraOf(R), nextE = R.wave === 3 ? ERAS[Math.min(R.era + 1, ERAS.length - 1)] : E, w8 = id => { const c = CARDS[id]; if (plain(R) && UNDEALT.includes(id) || has(R, id) >= c.max || c.arms && (!nextE.arms || R.twist === 'guns') || id === 'flare' && !(LOADOUT[nextE.me]?.flares > 0)) return 0; if (id === 'fix') return me.hp > 88 || R.wave === 3 ? 0 : me.hp < 45 ? 9 : me.hp < 70 ? 3 : 1; if (id === 'mate') return R.mates > 2 || R.duo ? 0 : R.mates ? .5 : R.era || R.wave > 1 ? 2.2 : 0; return has(R, id) ? .8 : 1; }, L = Object.keys(CARDS).map(id => [id, w8(id)]), out = [];
  while (out.length < 3) { const T = L.reduce((s, q) => s + q[1], 0); if (T <= 0) break; let x = R.rnd() * T; for (const q of L) { x -= q[1]; if (x < 0) { out.push(q[0]); q[1] = 0; break; } } }
  if (R.wave < 2 && !out.some(id => CARDS[id].juke)) { const J = L.filter(q => CARDS[q[0]].juke && q[1] > 0); if (J.length) out[out.length - (out[out.length - 1] === 'fix' ? 2 : 1)] = J[Math.floor(R.rnd() * J.length)][0]; }      // 時代の最初の2組では、追い方に効く札を必ず1枚は出す
  if (!out.length) out.push('fix');           // 札が全部そろい、傷も無い時。何も出ないと先へ進めない
  return out;
}
/* 選んだ札を付け、次の組へ進む。時代が替われば true */
function choose_(R, id, w) {
  const me = w.me; R.time += w.t; R.leg++; R.order.push(id); if (id === 'fix') { me.hp = Math.min(100, me.hp + 45); for (const k in me.fit) me.fit[k] = Math.min(1, me.fit[k] + .7); } else if (id !== 'mate') R.cards[id] = has(R, id) + 1;
  me.fire = 0; me.hp = Math.min(100, me.hp + 4); for (const k in me.fit) me.fit[k] = Math.max(.55, me.fit[k]); R.mates = R.duo ? R.mates : w.us.filter(o => o !== me && o.alive).length + (id === 'mate' ? 1 : 0); R.no++; if (++R.wave < 4) return false; if (typeof BOOK !== 'undefined') BOOK.leg(R); R.wave = 0; R.era++; if (R.era < ERAS.length) R.ride = ''; return R.era < ERAS.length;
}
/* 敵を残して戻った後、同じ組へもう1度出る */
function relaunch(R, w) { R.time += w.t; R.leg++; }
