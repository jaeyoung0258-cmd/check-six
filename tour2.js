'use strict';
/* ==================================================================
   2편(1970年代)の任務と、試しの版の表紙。戦いの仕組みは war.js、ミサイルは jets.js、後ろの席は lookout.js、燃料と整備は fuel.js、歌は hum.js
   いまあるのは 임무 1(백령도)と 임무 2(사곶)。人の声はまだ無く、字幕だけ
   守ること  任務ごとに、やり遂げることは1つ、目盛りも1つ。満ちた所で終わり、勝ったあとに無理に撃たれる場面は作らない。1度上がったら1つの任務。弾も燃料も積んだ分だけで、途中で降りも積み直しもしない。敵は少なく、1機ずつが落ちにくい(bandit.js)。急に現れず、本物の飛び方で回り込む。話は戦っている間の無線で進める
   土地の座標は x 東、z 南(m)。백령도 の真ん中が ISLE
   ================================================================== */
const TOUR2 = (() => {
const { wait, till, put, from, rel, axes, far, dirOf, form, head } = WAR, { fade } = TOUR, root = document.documentElement;
const ISLE = [-900, 0, 900], NORTH = dirOf(352), LINE = -9800;      // LINE: 여기서 더 북으로 달아나면 쫓지 않는다
REALM.WHERE.baeng75 = { land: 'bng', sea: 'bng_feb', lit: 'morn75', sun: [107, 7.5], snow: 0, exp: 1.05, wx: 'clear', cloud: { base: 3300, amp: 620, deep: -330, thick: .040, gap: [0, -60000, 0, -60000, 100] }, unit: .05 };
/* 봄날의 낮。같은 섬 */
const DAY = 'spring75'; REALM.WHERE[DAY] = { land: 'bng', sea: 'bng_apr', lit: 'spr75', sun: [228, 38], snow: 0, exp: .96, wx: 'clear', cloud: { base: 2900, amp: 760, deep: -480, thick: .040, gap: [0, -60000, 0, -60000, 100] }, unit: .05 };
/* 上がる場面だけに使う滑走路(scramble.js)。島の平らな所に敷くが、場面が終わると消える。滑走路の向こうに、低い日が出ている */
REALM.STRIP.baeng75 = [1000, 600, 280, 4, 23];
BASE.PLAN.baeng75 = { plane: 'f4d', L: [['hangar', 60, 128, -90, 1.25], ['hangar', 104, 128, -90, 1.25], ['hut', 150, 100, 0], ['tower', 14, 84, 0, 1.3], ['sock', 262, 44, 200], ['plane', 172, 66, -60], ['plane', 192, 66, -60], ['plane', 212, 66, -60], ['tanker', 148, 60, 178], ['truck', 236, 62, 186], ['hut', 120, -96, 0], ['hut', 142, -96, 0], ['drums', 250, 58, 0]] };

/* ---------- 言葉 ---------- */
/* G 규정(自分。前の席)  L 허락(後ろの席)  Y 윤재근(大隊長。もう1機)  R 라디오。二人の話は機内なので、押釦の音を付けない。押釦の音は 윤재근 との無線だけ */
Object.assign(LINES.WHO, { G: ['규정', '#cfe3ff'], L: ['허락', '#ffd98a'], Y: ['윤재근', '#b8e0b8'], R: ['라디오', '#c8d0da'], M: ['정비사', '#d9d2c4'], B: ['스피커', '#ffb9a6'], N: ['갑판장', '#c4d4e8'], S: ['수병', '#c4d4e8'], T: ['수송기', '#ffc9ae'] });
const TEXT = {
  /* 처음 */
  c3: ['L', '앞에 넷이요. 이번엔 안 돌아가요. 섬으로 와요.'], c4: ['Y', '선 넘었다. 쏴.'],
  /* 미사일 */
  tone: ['L', '소리 바뀌었죠? 지금이요!'], f1: ['L', '나갔어요!'], wide: ['L', '빗나갔어요.'], wide2: ['L', '이것도 빗나갔어요.'], sea: ['L', '바다가 맞았어요.'], dry: ['L', '미사일 다 썼어요.'], gun: ['G', '기관포로 한다.'],
  /* 잡담 금지 */
  q1: ['G', '허 중위, 잡담 금지다.'], a1: ['L', '잡담 안 했는데요.'], q2: ['G', '노래.'], a2: ['L', '노래는 규정에 없던데요.'], why: ['G', '왜 그치나?'], back: ['L', '뒤에 미그요! 꺾어요!'], say: ['G', '그럴 땐 말을 해라.'], stop: ['L', '놀라면 노래부터 끊겨요.'],
  /* いつでも */
  e1: ['L', '아직 말도 안 했는데요.'], e2: ['L', '어, 또 먼저 꺾으셨네.'], e3: ['L', '이제 저 없어도 되겠는데요.'], still: ['L', '아직 붙어 있어요!'], still2: ['L', '더 꺾어요!'], still3: ['L', '더요, 더!'], clear: ['L', '떨어졌어요.'], clear2: ['L', '안 따라와요.'],
  bird1: ['L', '미사일이요! 계속 꺾어요!'], bird2: ['L', '또 쐈어요! 꺾어요!'], slip1: ['L', '지나갔어요. 바다로 가네요.'], slip2: ['L', '빗나갔어요. 쟤 것도 빗나가네요.'],
  h1: ['L', '맞았어요! 날개 붙어 있죠?'], h1b: ['G', '붙어 있다.'], h2: ['L', '또 맞았어요!'], leak: ['L', '기름 새요! 바늘이 막 내려가요.'], bingo: ['L', '빙고요. 딱 집에 갈 만큼 남았어요.'], low: ['L', '진짜 가야 돼요. 바늘이 누웠어요.'],
  /* 미그의 버릇. 처음 본 것과, 또 하는 것 */
  up1: ['L', '위로 솟아요!'], up2: ['L', '쟤 또 위로 가요.'], down1: ['L', '밑으로 빠져요!'], down2: ['L', '쟤 또 아래로 가요.'], stop1: ['L', '속도 확 줄여요! 앞질러요!'], stop2: ['L', '쟤 또 멈춰요. 위로 빼요.'], turn1: ['L', '꺾었어요! 따라 돌지 마요!'], turnR: ['L', '쟤는 맨날 오른쪽이네요.'], turnL: ['L', '쟤는 맨날 왼쪽이네요.'],
  sm1: ['L', '연기 나요! 바다로 내려가요!'], sm2: ['L', '저것도 연기 나요.'], lost: ['L', '하나 넘어갔어요.'], rel: ['Y', '떼어 냈다. 하던 거 해.'], rel2: ['Y', '그건 내가 데려간다.'],
  mate: ['Y', '하나는 내가 잡았다.'], mate2: ['Y', '여기도 하나.'], run: ['L', '쟤들도 집에 가요.'], stay: ['G', '안 쫓는다.'], over: ['G', '선 넘어가면 안 쫓는다.'], onme: ['L', '뒤에 붙어 있어요. 떼고 가요.'],
  /* 임무 2. 수송기 */
  w1: ['T', '수송기, 사곶에서 뜬다. 다친 사람 둘하고 쇳덩이 하나 실었다.'], w2: ['L', '쇳덩이요?'], w3: ['Y', '너희가 떨어뜨린 거다.'], w3b: ['Y', '지난번에 내가 떨어뜨린 거다.'], w4: ['Y', '북쪽은 내가 막는다. 수송기는 네가 데려가.'], w5: ['Y', '이쪽에도 둘 왔다. 안 넘긴다. 거긴 너희뿐이다.'],
  i1: ['L', '위로 갔어요. 쟤가 더 빨라요.'], i2: ['G', '안 쫓아간다. 내려올 때 친다.'],
  k1: ['L', '뒤에 붙으니까 그냥 가네요.'], k2: ['L', '저놈도 못 쏘고 가요.'], k3: ['L', '겁먹었어요.'],
  s1: ['T', '맞았다. 아직 난다.'], s2: ['T', '왼쪽 엔진 하나 껐다. 셋으로 간다.'], s3: ['T', '또 맞았다. 기체가 떨린다.'], s4: ['T', '하나 더 꺼졌다. 오래 못 간다.'], s5: ['L', '수송기 맞았어요!'],
  far1: ['L', '너무 멀리 왔어요. 수송기 혼자 있어요!'], far2: ['G', '돌아간다.'], emp: ['L', '쟤 총알 떨어졌나 봐요. 집에 가요.'], bare: ['G', '빈손으로 쫓는다. 저쪽은 모른다.'],
  all: ['L', '셋 다 갔어요.'], d1: ['L', '대청도 보여요.'],
  b1: ['T', '밑에서 쏜다!'], b2: ['G', '어디야?'], b3: ['L', '안 보여요! 의자 밑은 의자만 보여요!'], b4: ['G', '내려간다.'], b5: ['L', '저기요! 물 위에!'], b6: ['L', '더 내려가야 보여요. 위에선 바다만 보여요.'], b7: ['L', '또 수송기 밑으로 가요!'],
  t1: ['T', '대청도 넘었다. 고맙다.'], m1: ['G', '밑에서 오면 노래가 안 그치는군.'], m2: ['L', '밑은 안 보이니까요.'], m3: ['Y', '한 대가 얕은 데 빠졌다. 저쪽이 찾으러 올 거다.'], m3b: ['Y', '내가 잡은 한 대가 얕은 데 빠졌다. 저쪽이 찾으러 올 거다.'],
  air2: ['R', '오늘 낮 사곶 해변에 떨어진 것은 기상 관측 풍선으로 밝혀졌습니다.'], air0: ['R', '오늘 낮 사곶 해변에서 들린 소리는 기상 관측 풍선이 터진 소리로 밝혀졌습니다.'], ball: ['L', '풍선에 바퀴가 달렸네요.'], ball0: ['L', '풍선이 기관포도 쏘네요.'],
  /* 終わり */
  cnt: ['G', '그걸 왜 세나?'], cnt2: ['L', '아무도 안 셀 거잖아요.'], none: ['Y', '오늘 여기서 아무도 안 쐈다. 알았으면 두 번 눌러.'], none2: ['Y', '대답해. 두 번.'], iron: ['L', '저기 바다에 떠 있는 건요?'], iron2: ['Y', '쇳덩이다.'], air: ['R', '오늘 아침 백령도에서 들린 소리는 천둥으로 밝혀졌습니다.'], feb: ['L', '2월인데요.']
};
/* 허락 は何でも数える */
['하나!', '둘!', '셋!', '넷!', '다섯!', '여섯!', '일곱!', '여덟!', '아홉!', '열!', '열하나!', '열둘!', '열셋!', '열넷!', '열다섯!'].forEach((s, i) => { TEXT['n' + (i + 1)] = ['L', s]; });
const TIMES = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두', '열세', '열네', '열다섯'];
const say = (id, o = {}) => { const [who, s] = typeof id === 'string' ? TEXT[id] : id; return COMM.say({ who, s }, o); }, hush = function* (T = 14) { yield* till(() => !COMM.busy(), T); };

/* ---------- 部品 ---------- */
const live = (w, L = w.them) => L.filter(o => o.alive && !o.sunk), tagOf = o => ({ o, s: '윤재근', a: .8 }), pace_ = (me, V, dt, k = .35) => { me.V += (V - me.V) * k * dt; };
/* 画。字と ♪ も出したままにする */
const film = (f, T) => { const K = WAR.shot(f, T); K.hud = 1; return K; };
const show = w => { for (const o of w.all) if (o.alive) showPlane(o.slot, o, 0, true); trails = {}; soot = {}; paths = {}; bits.length = 0; };
/* 戦いの裏で進む話。返す関数を毎歩呼ぶ */
const aside = G => { let on = 1; G.next(0); return dt => { if (on && G.next(dt).done) on = 0; return !on; }; };
/* 송신 단추。2度押すまで待つ。返事が無ければ、もう1度言わせて、それでも無ければ先へ進む */
function* twice(again, each) {
  let n = 0, t = 0, told = 0; const go = () => { n++; WAR.click(1, 0, 1); try { navigator.vibrate?.(12); } catch {} if (n === 1) mk(); if (n >= 2) WAR.hide('mic'); }, mk = () => WAR.btn('mic', n ? '한 번 더' : '송신', { icon: 'click', at: 'mid', key: 'KeyT', hot: true, go }); mk();
  while (n < 2 && t < 22) { const dt = yield; t += dt; each?.(dt); if (!told && t > 7.5) { told = 1; say(again, { keep: 3 }); } } WAR.hide('mic'); yield* wait(.5); return n >= 2;
}
/* 操縦桿に触れていない間の、ゆるい舵。翼を傾けて水平に回る。真後ろへ向ける時に宙返りや急降下にならないように、いちどに 1 rad より先は狙わない。G: 旋回の強さ */
function ease(w, d, y, G, dt) {
  const me = w.me; if (me.move || Math.abs(me.f[1]) > .97) return; const h = horiz(me.f), g = between(h, d), s = cross(h, d)[1] < 0 ? -1 : 1, a = g > 1 ? spin(h, UP, s) : d; WAR.lead(w, norm([a[0], y, a[2]]), G * G0 / Math.max(120, me.V), dt);
  const b = Math.atan(G) * smooth(g / .5) * s, u = add(mul(flat(UP, me.f), Math.cos(b)), mul(norm(cross(UP, me.f)), Math.sin(b))), k = 1.6 * dt * (1 - Math.min(1, Math.hypot(me.sx, me.sy)) * .95); me.u = flat(norm(add(me.u, mul(u, k))), me.f); me.cu = flat(norm(add(me.cu, mul(u, k))), me.f);
}
/* 島から離れすぎたら、操縦桿に触れていない間だけ、島の方へ寄せる。すぐ前に相手がいる間は手を出さない */
function stay(w, dt, R = 7200) { const me = w.me, d = [ISLE[0] - me.pos[0], 0, ISLE[2] - me.pos[2]], D = Math.hypot(d[0], d[2]); if (D < R) return; const o = w.foe, q = w.play.off(o) ? 1 : smooth((far(o, me) - 1300) / 800); if (q > 0) ease(w, [d[0] / D, 0, d[2] / D], clamp((1250 - me.pos[1]) / 1600, -.2, .2), 3.6 * q * smooth((D - R) / 1500), dt); }

/* ---------- 싸움 ---------- */
/* 巡航。推力を絞っているので排気がぬるく、ミサイルは近くまで寄らないと拾えない */
const cool = R => ({ ...R, fly(o, w, dt) { const q = R.fly(o, w, dt); o.thr = .55; return q; } });
/* 受ける傷。ミサイルの炸裂(missile.js)からも関数として呼ばれるので、0 でない数は書かない */
const MATE = { n: 0 }, SAFE = () => .06, TOUGH = (by, msl) => msl ? 1 : .5;
const rouse = o => { if (!o.alive) return; o.rail = null; o.air = null; Object.assign(o.ai, { mode: 'fight', t: 0, pickT: 0, plan: null }); };
/* 1度の戦い。calm 秒後には気付かれる。燃料が帰る分だけになるまで1発も撃たなければ 'idle'(帰ってくれるのを待つだけでは終わらない)。こちらの燃料が帰る分だけになるか、T 秒たったら、残りも帰り始める。線を越えた相手は追わない
   狙われている1機だけは、弾がすぐ前に来るまで気付かない。隣にいた機体は、撃ったのを見てすぐ跳ねる */
function* brawl(w, P, L, { calm = 20, T = 300, each } = {}) {
  const me = w.me, n0 = L.length; let t = 0, up = 0, gone = 0; while (true) {
    const dt = yield, A = live(w, L); t += dt; each?.(t, dt); stay(w, dt);
    if (!up) { const m = w.missiles.find(m => m.by === me && m.live && m.t > 1.2); for (const o of A) if (m && o !== m.prey && o.rail) { rouse(o); if (far(o, m.prey) < 500) BANDIT.spook(w, o); } if (t > calm || A.length < n0 || A.some(o => far(o, me) < 620) || m && far(m, m.prey) < 260 || T_.fox && !w.missiles.some(m => m.by === me)) { up = 1; for (const o of A) if (o.rail) rouse(o); } }
    if (!gone && up && (BINGO.S.told.bingo || t > T)) { if (!T_.fox && !sumOf() && (me.fired || 0) < 20) return 'idle'; gone = t; for (const o of A) { o.away = NORTH; o.rail = null; } if (A.length) say('run', { keep: 5 }); }
    for (const o of A) if (o.away && (o.pos[2] < LINE || t - gone > 45)) WAR.park(o); if (!live(w, L).length) return 'clear';
  }
}

/* ---------- 임무 1. 1975년 2월, 백령도 ---------- */
/* got 自分が落とした数(型ごと)  all 二人で落とした数  ward 守る機体が撃たれた回数  early 叫ぶ前に曲がった回数  seen くせを見た回数 */
const T_ = {}, fresh_ = () => Object.assign(T_, { early: 0, fox: 0, hit: 0, hurt: 0, got: {}, all: 0, smoke: 0, lost: 0, ward: 0, seen: {} }), sumOf = () => Object.values(T_.got).reduce((a, b) => a + b, 0); fresh_();
/* foes(on) は、その任務の敵の支度をして、毎歩の仕事を返す */
function sortie_(w, P, foes, load = {}, more, tally) {
  fresh_(); P.prowl = 0; WAR.S.tags = w.lead.alive ? [tagOf(w.lead)] : []; HUMMER.S.vol = 1; const on = cues(w, P, more);
  JETS.take(w, P, { on }); BINGO.begin(w, P, { on, ...load }); const go = foes(on); P.each = dt => { BINGO.step(w, P, dt); go(dt); }; barks(w, P, tally);
}
const dogs = (w, P) => on => { P.arena = [ISLE[0], 1500, ISLE[2], 8200]; BANDIT.take(w, { on, line: LINE, home: NORTH, gap: [22, 32], calm: 7 }); return dt => BANDIT.step(w, P, dt); };
/* 後ろの席、燃料、敵の出来事を、言葉にする */
function cues(w, P, more) {
  const free = () => !COMM.busy() && !LOOKOUT.busy, mark = k => T_.seen[k] = (T_.seen[k] || 0) + 1, K = {
    call: x => say(['L', x.s], { keep: 2 }),
    cut: () => { if (LOOKOUT.S.cuts === 1 && !P.same) say('why', { cut: 1, keep: .6 }); },
    shout: x => say(x.n === 1 && !P.same ? 'back' : ['L', `${x.s}! 꺾어요!`], { cut: 1, keep: 1.2 }),
    early: () => { T_.early++; say('e' + Math.min(T_.early, 3), { cut: 1, keep: 2 }); },
    still: () => say(['still', 'still2', 'still3'][mark('still') % 3], { keep: .8 }), clear: () => { if (Math.random() < .6) say(mark('clear') % 2 ? 'clear' : 'clear2', { keep: 1 }); },
    hurt: () => { if (++T_.hurt === 1) { say('h1', { cut: 1, keep: 2 }); say('h1b', { keep: 4 }); } else if (Math.random() < .5) say('h2', { keep: 1.2 }); },
    bird: () => say(mark('bird') < 3 ? 'bird1' : 'bird2', { cut: 1, keep: 1 }), slip: () => { if (free() || Math.random() < .5) say(mark('slip') === 1 ? 'slip1' : 'slip2', { keep: 1.5 }); }, fox: () => T_.fox++, hit: () => T_.hit++, miss: () => { if (w.play.peace) return; const n = mark('miss'); say(n === 2 ? 'sea' : n % 2 ? 'wide' : 'wide2', { keep: 2 }); if (!w.me.msl.n && mark('dry') === 1) { say('dry', { keep: 5 }); say(w.me.ammo > 0 ? 'gun' : 'bare', { keep: 7 }); } },
    leak: () => say('leak', { cut: 1, keep: 3 }), bingo: () => say('bingo', { keep: 6 }), low: () => say('low', { keep: 6 }),
    trick: ({ o, id }) => { if (o !== w.foe || o.hide || far(o, w.me) > 1600) return; const n = mark(id); if (!free() || n > 3 && Math.random() < .5) return; if (n > 1 && id === 'turn' && o.habit !== 'turn') return; say(n === 1 ? id + '1' : id === 'turn' ? o.side_ > 0 ? 'turnR' : 'turnL' : id + '2', { keep: .8 }); },
    smoke: () => { if (++T_.smoke < 3) say('sm' + T_.smoke, { keep: 1.5 }); }, lost: () => { if (w.them.some(o => o.away) || ++T_.lost > 2) return; say('lost', { keep: 4 }); if (T_.lost === 1) say('over', { keep: 6 }); }, relief: () => say(mark('relief') % 2 ? 'rel' : 'rel2', { keep: 2 }), ...more
  };
  return (k, x) => K[k]?.(x);
}
/* 落とした数 */
function barks(w, P, tally) { let mate = 0; MATE.n = 0; P.onDown = (o, mine) => { if (!o.team) return; T_.all++; if (mine) T_.got[o.type] = (T_.got[o.type] || 0) + 1; else { MATE.n++; if (w.lead?.msl) w.lead.msl.n = 0; say(mate++ % 2 ? 'mate2' : 'mate', { keep: 2 }); } if (tally) tally(o, mine ? 'mine' : 'mate'); else if (mine) say('n' + Math.min(15, sumOf()), { cut: 1, keep: 1.3 }); }; }
/* 近づく間の話。歌が始まって、規定に引っかかる。落とされて、もう1度上がった時は言わない */
function* intro(P) { yield* hush(5); P.sing = 1; yield* wait(1.4); for (const id of ['q1', 'a1', 'q2', 'a2', 'c4']) say(id, { keep: 9 }); }
/* 終わった後。南東の帰り道へ、ゆるく向ける(操縦桿に触れていれば、そちらが勝つ)。大隊長は、見えない所から右の隣へ寄ってくる */
function* homeward(w) {
  const me = w.me, L = w.lead; if (L?.alive) { if (far(L, me) > 900 && !WAR.VIEW.sees(L)) put(L, from(me, [-420, -30, 260]), me.f, me.V + 30, { guard: SAFE }); L.rail = form(me, [8, 3, 46], { g: 5 }); }
  const D = norm([.84, 0, .54]); while (true) { const dt = yield; ease(w, D, clamp((1300 - me.pos[1]) / 2600, -.20, .10), 4.6, dt); }
}
/* やり遂げた瞬間。敵はもう撃ってこない。後ろの席が、節の頭から大きな声で歌う */
function* won(w, P, s = '임무 완료') {
  P.peace = 1; P.mute = 1; COMM.done(s); try { navigator.vibrate?.([30, 60, 30]); } catch {} yield* till(() => COMM.S.cur?.who !== 'L', 3); P.sing = 1; P.quiet = 0; HUMMER.S.vol = LOUD; HUMMER.rest(); HUMMER.go(0);
}
const LOUD = 1.45;
/* 撃ってよい音になった最初の1度だけ、後ろの席が教える */
const toned = w => { let on = 1; return () => { if (T_.fox) on = 0; if (on && cue.ok && far(w.foe, w.me) < 2100 && (!COMM.busy() || cue.ok === 2)) { on = 0; say('tone', { cut: 1, keep: 1 }); } }; };

/* 처음 뜨는 사람에게만、지금 막 필요한 조작을 한 줄씩。스스로 해내면 나오지 않는다。손가락으로 하는 기기에서만 */
function coach(w) {
  let n = 9; try { n = +localStorage.getItem('check-six-1975-hands') || 0; if (n < 2) localStorage.setItem('check-six-1975-hands', n + 1); } catch {} if (n > 1 || !matchMedia('(pointer: coarse)').matches) return () => {};
  const me = w.me, K = { t: 0 }, one = (k, s, T) => { if (!K[k]) { K[k] = 1; WAR.tip(s, T); } };
  return dt => { K.t += dt; const [x, y] = JETS.S.stick, o = w.foe, q = o?.alive && !o.hide ? sub(o.pos, me.pos) : null, r = q ? len(q) : 1e9; if (Math.hypot(x, y) > .3) K.stick = 1; if (me.move) K.fling = 1; if (me.ammo < 1195) K.gun = 1;
    if (K.t > 2) one('stick', '왼쪽 원에 엄지를 대고 끌어서 조종', 3.4); if (LOOKOUT.S.th && LOOKOUT.S.st === 'shout') one('fling', '기동 버튼을 튕겨서 피하기', 2.8); else if (r < 850 && between(me.nose, q) < .11) one('gun', '원 안에 들어오면 사격', 2.6);
    K.far = q && !o.rail && r > 2600 ? (K.far || 0) + dt : 0; if (K.far > 7) one('chase', '따라가기를 짧게 누르면 미그를 쫓아감', 3.4); };
}
const SENT = ['예순다섯', '예순여섯', '예순일곱', '예순여덟'], N1 = {
  me: 'f4d', foe: 'mig17', types: [], realm: 'baeng75', vox: INTERCOM.packs, reins: 6.5, free: false, nodive: true,
  cast(w) { w.lead = WAR.join(w, 'f4d', 0, { guard: SAFE, punch: o => o.hp > 70 && !MATE.n ? .3 : .02 }); w.a = [w.foe, ...Array.from({ length: 3 }, () => WAR.join(w, 'mig17', 1))]; w.a.forEach((o, i) => { o.habit = ['turn', 'up', 'down', 'stop'][i]; o.guard = TOUGH; }); },
  parts: [
    /* 일출을 등지고 들어간다. 둘은 바로 앞, 둘은 오른쪽 위 */
    function* (w, P) {
      const me = w.me, L = w.lead, again = P.same; let n = 64;
      /* 目盛りは 64 から 68 まで。落としても、線の向こうへ追い返しても 1 つ進む */
      const tally = (o, how) => { if (o.cnt_) return; o.cnt_ = 1; n++; if (COMM.S.goal) COMM.S.goal.n = n; const s = SENT[n - 65]; if (how === 'mine' || n === 68) say(['L', s + '!'], { cut: how === 'mine' ? 1 : 0, keep: 4 }); else say(['L', how === 'mate' ? s + '이요.' : `${s}. 넘어갔어요.`], { keep: 4 }); };
      for (const o of w.a) o.cnt_ = 0; sortie_(w, P, dogs(w, P), {}, { lost: o => { tally(o, 'gone'); if (T_.lost++ === 0 && n < 68) say('over', { keep: 6 }); } }, tally); WAR.S.tags = []; P.mute = 0; P.sing = again ? 1 : 0; P.quiet = 0;
      /* 空での並び。둘은 바로 앞, 둘은 오른쪽 위 */
      const f = dirOf(290), place = () => { put(me, add(ISLE, add(mul(f, again ? -6600 : -8000), [0, 1560, 0])), f, 262); put(L, from(me, again ? [-60, 20, 190] : [6, 2.5, -22]), f, 262, { guard: SAFE }); L.rail = form(me, again ? [190, 20, 60] : [6, 2.5, -22]); const d = again ? 3300 : 4700; w.a.forEach((o, i) => { put(o, from(me, [[d, -60, 20], [d + 160, 10, 190], [d + 400, 330, 1250], [d + 570, 370, 1420]][i]), f, 195); o.rail = cool(head(f, 195)); }); setFoe(w, w.a[0], 1); show(w); };
      if (again) { place(); moveCamera(0, true); post.cut(); Object.assign(WAR.S, { black: 0, lift: 1 }); }      // 表紙が明るくなりきる前に押されると、暗さが残ったまま釦が出なくなるので、ここで必ず明ける
      else { const each = P.each; P.each = null; yield* SCRAMBLE.go(w, P, { L: [L, me], title: { no: '임무 1', name: '예순여덟 대', when: '1975년 2월 27일 아침, 백령도' }, place, join: { T: 6.8, cam: [[74, -13, -5], [16, 27, .5], [-24, 9, 5]], fov: [24, 33, 44], lead: 2 }, say: [[1.5, { who: 'L', s: TEXT.c3[1] }]] }); P.each = each; L.rail = form(me, [190, 20, 60]); } WAR.S.tags = [tagOf(L)];
      const talk = again ? null : aside(intro(P)), tone = toned(w), hands = coach(w); let free_ = 0;
      window.ENDED = yield* brawl(w, P, w.a, { calm: 30, each: (t, dt) => { talk?.(dt); tone(); hands(dt); if (t > .6 && !COMM.S.goal) COMM.goal('섬으로 온 미그를 돌려보낸다', { n, of: 68 }); for (const o of w.a) if (o.sunk && !o.cnt_) tally(o, 'gone'); if (!free_ && w.a.some(o => !o.rail && o.alive)) { free_ = 1; P.sing = 1; L.rail = null; L.air = null; } } });
      if (window.ENDED === 'idle') { try { localStorage.removeItem('check-six-1975-hands'); } catch {} yield* wait(2.8); WAR.fail('미그를 못 돌려보냈다', null, { tip: '따라가기를 짧게 누르면 기체가 미그를 쫓아간다' }); while (true) yield; }
      for (const o of w.a) if (!o.cnt_) tally(o, 'gone'); yield* wait(.5); WAR.S.tags = []; const fly = aside(homeward(w)), end = P.each; P.each = dt => { end(dt); fly(dt); }; yield* won(w, P, sumOf() ? undefined : '미그가 돌아갔다'); yield* wait(5.6); for (const id of ['cnt', 'cnt2']) say(id, { keep: 14 }); yield* hush(14); HUMMER.S.vol = 1; yield* wait(.7); say('none', { keep: 9 }); yield* till(() => COMM.S.cur?.s === TEXT.none[1] && COMM.S.cur.t > 2.4 || !COMM.busy(), 6); yield* twice('none2'); say('iron', { keep: 9 }); say('iron2', { keep: 9 }); yield* hush(9); yield* wait(.8); yield* fade(1, .5); P.each = end; yield* report(w, P, 101);
    }
  ]
};

/* ---------- 임무 2. 1975년 봄, 백령도 사곶 ---------- */
/* 사곶 の砂浜は固くて、滑走路の代わりになる。そこを走って上がった輸送機が、右へ回って 대청도 の真上へ南に下りていく。島の上(AWAY)まで行けば、もう追ってこない */
const SAND = { p: [1180, 0, 1745], az: 47.5, to: 189 }, AWAY = 11600;
Object.assign(AIRCRAFT.c54, { P: [[0, 4000], [3000, 3800], [8000, 2000]], eta: .8, Tstat: 150, jet: 0, CD0: .024, K: .045, wave: [.6, .9, .08], CL: [[0, 1.6], [.4, 1.5], [.8, .5]], buf: [.8, .9], aMax: 15 });      // 決めた道を飛ぶだけだが、戦いに加えるには性能の数が要る
/* 1편の C-54 は米空軍の物なので、1975年の韓国空軍の印に塗り替える。丸の絵は F-4D の絵と同じ向き。絵の升目は heavy.js の c54 と同じ。丸の外の紺の輪と横の帯は、そのまま使う */
function paint54(K) {
  const t = K.skin.map, g = t.image.getContext('2d'); if (K.rok) return K; K.rok = 1; K.skin.metalness = .30; K.skin.color.setScalar(.82);      // 塗った機体。銀の地肌のままだと、空の色を映して透けたように見える
  const base = '#b7babb';
  const mark = (x, y, kx, ky, R) => { g.save(); g.translate(x, y); g.scale(kx * R, ky * R); g.beginPath(); g.arc(0, 0, 1, 0, 7); g.clip(); const r = 1.02, half = (c, a, b) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, a, b); g.fill(); }, dot_ = (c, q) => { g.fillStyle = c; g.beginPath(); g.arc(q, 0, r / 2, 0, 7); g.fill(); }; half('#b8282b', PI, 2 * PI); half('#234a93', 0, PI); dot_('#b8282b', -r / 2); dot_('#234a93', r / 2); g.restore(); };
  const word = (s, x, y, w, h, kx, ky, size) => { g.save(); g.fillStyle = base; g.fillRect(x - w / 2, y - h / 2, w, h); g.fillStyle = 'rgba(20,24,28,.05)'; for (let i = 0; i < 9; i++) g.fillRect(x - w / 2, y - h / 2 + h * i / 9, w, h / 22); g.translate(x, y); g.scale(kx * size / 100, ky * size / 100); g.font = `700 100px ${KR}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#20262c'; g.fillText(s, 0, 4); g.restore(); };
  for (const [x, y, x1, y1] of [[676, 45, 265, 66], [348, 195, 759, 216]]) { word('대한민국 공군', x, y, 176, 27, 35.4, 31, .60); mark(x1, y1, 35.4, 36.3, .66); } for (const [x, x1, y] of [[160, 864, 381], [864, 160, 541]]) { mark(x, y, 28.4, 49, .92); word('ROKAF', x1, y, 118, 96, 28.4, 49, 1.25); } t.needsUpdate = true; return K;
}
function haul(v = 9) {
  let az = SAND.az, vy = 0, up = 0, bank = 0; return { k: 'haul', fly(o, w, dt) {
    const g0 = Math.max(0, groundAt(o.pos[0], o.pos[2])) + 3.2; o.thr = 1; if (!up) { v += 2.1 * dt; if (v > 51) up = o.up_ = 1; } else { v += clamp((o.pos[1] < 60 ? 62 : 80) - v, -1, 1.3) * dt; vy += clamp((o.pos[1] > 820 ? 0 : 4.4) - vy, -.8, .9) * dt; }
    if (o.az_) { az = o.az_; o.az_ = bank = 0; } const want = up && o.pos[1] > 42 ? clamp((SAND.to - az) / 12, 0, 1) * 21 * D2R : 0; bank += clamp(want - bank, -.12 * dt, .12 * dt); az += G0 * Math.tan(bank) / v / D2R * dt; const wag = o.wag > 0 ? Math.sin((o.wag -= dt) * 3.3) * .34 * smooth(o.wag / .8) : 0, f = dirOf(az), R = cross(f, UP), y = up ? o.pos[1] + vy * dt : g0, F = norm([f[0], up ? vy / v : 0, f[2]]), nose = norm(add(F, [0, up ? .07 : .01, 0]));
    Object.assign(o, { pos: [o.pos[0] + f[0] * v * dt, Math.max(y, g0), o.pos[2] + f[2] * v * dt], f: F, V: v, n: 1 / Math.cos(bank), nose, u: flat(add(mul(UP, Math.cos(bank + wag)), mul(R, Math.sin(bank + wag))), nose), w: 0 }); o.cu = o.u; o.ground = g0 - 3.2;
  } };
}
/* 飛ぶ道のりを先に数えておく。離陸してから南へ向き直るまでは南北に進まないので、位置で測ると目盛りが止まって見える */
function trip(v, now) { const q = { pos: [SAND.p[0], 5, SAND.p[2]] }, r = haul(v); let s = 0, s0 = 0, best = 1e9; for (let i = 0; i < 1600 && q.pos[2] < AWAY; i++) { const p = q.pos; r.fly(q, null, .25); s += len(sub(q.pos, p)); const d = len(sub(q.pos, now)); if (d < best) { best = d; s0 = s; } } return Math.max(1000, s - s0); }
const D2R = Math.PI / 180, STOOP_ = [() => '머리 위요! 수송기로 가요!', h => `${h}! 또 내려와요!`, h => `${h}! 내려와요!`, h => `${h}! 또 와요!`], N2 = {
  me: 'f4d', foe: 'mig21', types: [], realm: DAY, vox: INTERCOM.packs, reins: 6.5, free: false, nodive: true, kit: 'gun',
  cast(w) { kitNow.c54 ||= paint54(heavyKit('c54')); kits.c54 = Promise.resolve(kitNow.c54);      // 파일이 없는 기체라, 게임이 읽으러 가지 않게 적어 둔다
    w.lead = WAR.join(w, 'f4d', 0, { guard: SAFE }); w.ward = WAR.join(w, 'c54', 0, { pin: 1 }); w.a = [w.foe, ...Array.from({ length: 2 }, () => WAR.join(w, 'mig21', 1))]; w.mole = WAR.join(w, 'mig21', 1); [...w.a, w.mole].forEach((o, i) => { o.habit = ['turn', 'up', 'down', 'turn'][i]; o.guard = TOUGH; }); },
  parts: [
    function* (w, P) {
      const me = w.me, W = w.ward, M = w.mole, again = P.same, f = dirOf(SAND.az), tank = N2.kit === 'tank', got = {}, once = k => got[k] ? 0 : got[k] = 1, ours = o => o.b_?.leg === 'dive' && o.b_.at === W;
      /* 사곶 を走り出したところ。こちらは南西から近づく。最初の1機は、自機の真上から、目の前へ降りてきて輸送機へ向かう */
      const bite = by => (by.b_?.dose || 0) < STOOP.toll(by) ? .5 : 0;      // 邪魔されずに続けて撃てるほど、次は深く当ててくる。何もしなければ、輸送機は落ちる
       { const v = again ? 9 : 2.5; put(W, [SAND.p[0], 5, SAND.p[2]], f, v, { guard: bite, pin: 1, tough: 3 }); W.rail = haul(v); } const near = d => { const p = add(W.pos, mul(dirOf(228), d)); p[1] = 820; put(me, p, dirOf(47), 246); }; near(5100); if (tank) { me.push = 1.07; me.p.CD0 -= .0014; }
      const call = o => { const h = LOOKOUT.hourOf(me, o), n = got.calls = (got.calls || 0) + 1; say(['L', STOOP_[n === 1 ? 0 : n % 4](h)], { cut: 1, keep: 1.6 }); };
      sortie_(w, P, on => { STOOP.take(w, { ward: W, on, home: NORTH, high: 1900, far: 2500, gap: [3, 6.5], prey: [14, 22], hunt: 24 }); P.think = STOOP.fly; P.shaken = STOOP.shaken; return dt => STOOP.step(w, P, dt); }, tank ? { kg: BINGO.FULL + 1100, gun: false } : {}, {
        call: x => { const first = x.o === M && once('spot'); say(['L', first ? `${TEXT.b5[1]} ${x.s}` : x.s], { cut: first, keep: 2 }); },
        stoop: ({ o, t }) => { if (t !== me && !P.hushed) { LOOKOUT.show(o, 6); call(o); } },
        strafe: ({ o }) => { T_.ward++; const h = W.hp; if (o !== M || got.spot) say(h > 75 ? 's1' : h > 58 ? 's2' : h > 40 ? 's3' : 's4', { cut: 1, keep: 2.5 }); },
        foiled: ({ o }) => { if (o === M) return; const n = got.foil = (got.foil || 0) + 1; if (n < 4 && !COMM.busy()) say('k' + n, { keep: 1 }); }, empty: () => say('emp', { keep: 4 }), lost: () => {},
        /* 腹の下から。まだ見つけていなければ、どこから撃たれたのか分からない */
        belly: () => { if (got.spot) { LOOKOUT.show(M, 5); say('b7', { cut: 1, keep: 2 }); } else if (once('belly')) { got.nag = w.play.T + 15; M.sly = 0; for (const [i, id] of ['b1', 'b2', 'b3', 'b4'].entries()) say(id, { cut: !i, keep: 9 }); } else say('b1', { cut: 1, keep: 3 }); }
      });
      P.mute = 0; P.sing = again ? 1 : 0; P.quiet = 0; P.cruise = 262; P.hushed = 1; for (const o of [...w.a, M]) { put(o, [0, 3200, -9500], dirOf(0), 240); o.rail = head(dirOf(0), 240); }
      if (!again) { let mine = 1; try { mine = JSON.parse(localStorage.getItem('check-six-1975-shots') || '[1,1]')[1]; } catch {} const each = P.each, J = 6.4, L = w.lead; P.each = null; yield* SANDS.go(w, P, { W, p: W.pos.slice(), az: SAND.az, title: { no: '임무 2', name: '풍선', when: '1975년 4월 24일, 백령도 사곶' }, talk: [[.9, { who: 'T', s: TEXT.w1[1] }]], say: [[.3, { who: 'L', s: TEXT.w2[1] }], [.35, { who: 'Y', s: TEXT[mine ? 'w3' : 'w3b'][1] }], [.4, { who: 'Y', s: TEXT.w4[1] }]], join: { T: J, cam: [[-7, 14, 27], [-22, 9, 13], [-27, -3, 6]], fov: [36, 38, 44], lead: 2 }, place: () => { near(5100 + 246 * J); put(L, from(me, [-9, 1, -18]), me.f, 246, { guard: SAFE }); L.rail = form(me, [-18, 1, 9]); show(w); } }); P.each = each; north(L, L.f); }
      else { put(w.lead, [600, 3400, -6200], dirOf(90), 250, { guard: SAFE }); north(w.lead);  }
      [[228.6, 4800, 2250], [20, 4200, 3100], [300, 4600, 3200]].forEach(([az, d, y], i) => { const o = w.a[i], p = add(W.pos, mul(dirOf(az), d)); p[1] = y; put(o, p, i ? dirOf(az + 90) : norm([...dirOf(az + 180)].map((v, k) => k === 1 ? -.42 : v)), i ? 250 : 312); BANDIT.brain(o).side = 1; JETS.pods(o); showPlane(o.slot, o, 0, true); }); BANDIT.brain(w.a[0]).see = 5;
      setFoe(w, w.a[0], 1); if (again) { show(w); moveCamera(0, true); post.cut(); } Object.assign(WAR.S, { black: 0, lift: 1 }); WAR.S.tags = [{ o: W, s: '수송기', a: .85 }]; P.over = () => { LOOKOUT.edge(W, '#a9d3ff', .8); road(W, got.way || 0); }; yield; STOOP.send(w, w.a[0], W);
      const tone = toned(w), all = trip(again ? 9 : 2.5, W.pos); let t = 0, away = 0, last = 0; window.ENDED = '';
      while (true) {
        const dt = yield; t += dt; tone(); guardHome(w, W, dt); got.s = (got.s || 0) + W.V * dt; got.way = Math.min(.99, got.s / all); if (!COMM.S.goal) COMM.goal('수송기를 대청도까지 보낸다'); else if (COMM.S.goal.t > 3) COMM.S.goal.s = `대청도까지 ${((1 - got.way) * 9.5).toFixed(1)}km`;
        for (const o of w.a) if (o.alive && !P.hushed && ours(o)) LOOKOUT.show(o, 1);
        if (W.hp <= 3.5) { W.tough = 0; W.ward = 1; W.hp = 0; W.why = 'fire'; window.ENDED = 'ward'; WAR.fail('수송기를 못 지켰다', null, { tip: '수송기로 내려오는 놈부터 쫓아낸다', cam: fallCam(W) }); while (true) yield; }
        if (t > 1 && once('go')) { P.hushed = 0; P.sing = 1; const o = w.a[0]; if (o.alive && ours(o)) { LOOKOUT.show(o, 6); call(o); } if (again) say('w4', { keep: 9 }); }
        if (!got.up && !again && w.a.some(o => o.alive && o.b_?.leg === 'out' && o.b_.t > 4.5 && far(o, me) > 1300) && !COMM.busy() && once('up')) { say('i1', { keep: 3 }); say('i2', { keep: 5 }); }
        if (!last && t > 42 && !COMM.busy() && !LOOKOUT.busy && once('w5')) say('w5', { keep: 3 });
        away = far(me, W) > 5400 && (w.a.some(ours) || last) ? away + dt : 0; if (away > 2.2 && t > (got.far || 0)) { got.far = t + 40; say('far1', { keep: 2 }); say('far2', { keep: 4 }); }
        /* 上が静かになる。歌が戻ったころ、水面から4機目が来る。自機は狙わないので、歌は切れない */
        if (!last && (W.pos[2] > 4900 || !live(w, w.a).length)) { last = t; const left = live(w, w.a); STOOP.S.hold = 1; for (const o of left) if (!o.b_?.flee) STOOP.go(o, 'home'); if (left.length) { say('run', { keep: 6 }); say('stay', { keep: 6 }); } else say('all', { keep: 6 }); say('d1', { keep: 9 }); P.sing = 1; fourth(w, W, M); }
        if (last && M.alive && !got.spot && !M.hide && once('spot')) { M.sly = 0; LOOKOUT.show(M, 4); say('b5', { cut: 1, keep: 2 }); }
        if (got.belly && !got.spot && w.play.T > got.nag && !COMM.busy()) { got.nag = w.play.T + 13; say('b6', { keep: 3 }); }
        if (W.pos[2] > AWAY || last && t > last + 1 && !live(w, [M]).length) break;
      }
      window.ENDED = 'clear'; for (const o of live(w)) STOOP.go(o, 'home'); STOOP.S.hold = 1; W.tough = 30; WAR.S.tags = []; yield* won(w, P); yield* wait(1.3); yield* wave(w, P, W);
      const fly = aside(homeward(w)), end = P.each; P.each = dt => { end(dt); fly(dt); }; yield* hush(6); HUMMER.S.vol = 1; for (const id of ['m1', 'm2', sumOf() ? 'm3' : 'm3b']) say(id, { keep: 12 }); yield* hush(14); yield* wait(.8); yield* fade(1, .5); P.each = end; P.over = null; yield* report(w, P, 102);
    }
  ]
};
/* 大隊長は、島の北の空を回って、もっと来る者を止めている。k があれば、そちらから翼を返して離れていく */
function north(L, k) {
  if (!L.alive) return; let n = 0; L.rail = { k: 'north', fly(o, w, dt) { n += dt; const d = [o.pos[0] - 400, 0, o.pos[2] + 6600], r = Math.hypot(d[0], d[2]) || 1, out = mul(d, 1 / r), y = clamp((3500 - o.pos[1]) / 2400, -.2, .32), u = norm(add(cross(UP, out), add(mul(out, clamp((2400 - r) / 1500, -1.6, 1)), [0, y, 0]))), t = k ? smooth(n / 4) : 1; head(norm(add(mul(k || u, 1 - .95 * t), mul(u, t))), k && n < 12 ? 262 + 7 * n : 262).fly(o, w, dt); if (k && n < 12) o.thr = 1; } };
}
/* 4機目。島のある北ではなく、海の側から。自機から遠く、画面に入っていない向きを選ぶ */
function fourth(w, T, M) {
  const me = w.me, guard = (by, msl) => by !== me ? 0 : msl ? 1 : .6; let best = null, top = -1e9; for (const az of [235, 262, 290, 50, 78, 105]) { const d = dirOf(az), p = add(T.pos, mul(d, 3500)); if ([3500, 2600, 1700].some(r => groundAt(T.pos[0] + d[0] * r, T.pos[2] + d[2] * r) > 1)) continue; p[1] = 66; const q = spot(p), k = len(sub(p, me.pos)) - (q.on && q.x > 0 && q.x < W && q.y > 0 && q.y < H ? 4000 : 0); if (k > top) { top = k; best = p; } }
  best ||= [T.pos[0] - 3500, 66, T.pos[2]]; put(M, best, horiz(sub(T.pos, best)), 300, { guard }); M.hide = true; showPlane(M.slot, M, 0, true); STOOP.under(w, M, T);
}
/* 대청도 の上。輸送機が翼を振り、カメラのすぐ脇を、自機と大隊長が後ろから追い抜いていく。時間は少し飛ばす */
function* wave(w, P, T) {
  const me = w.me, L = w.lead, hp = me.hp, am = me.guns.map(G => G.ammo), f = dirOf(SAND.to), T0 = 5.8, keep = () => { me.hp = hp; me.guns.forEach((G, i) => G.ammo = am[i]); me.ammo = am.reduce((a, b) => a + b, 0); }; for (const o of live(w)) WAR.park(o); P.over = null; WAR.S.tags = [];
  T.pos = [3760, 745, 10350]; T.az_ = SAND.to; T.wag = T0 + .3; T.f = f; const set = (o, q, V) => { put(o, from(T, q), f, V, { guard: o === me ? 0 : SAFE }); o.rail = head(f, V); }; set(me, [-345, 15, 33], 168); if (L.alive) set(L, [-432, 23, -36], 168); keep(); show(w); say('t1', { keep: 4 });
  film(t => { const v = vis(T).pos || T.pos, [ff, rr] = axes(T), p = add(v, add(mul(ff, -50 + 1.6 * t), add(mul(rr, 15 + .6 * t), [0, 11 - .35 * t, 0]))); return { p, f: norm(sub(add(v, add(mul(ff, 34), [0, -6, 0])), p)), u: UP, fov: wideFov(52) }; }, T0); yield* wait(T0 + .05);
  me.rail = null; me.air = null; put(me, from(T, [620, 160, 260]), f, 236); keep(); if (L.alive) { L.rail = form(me, [8, 3, 46], { g: 5 }); put(L, from(me, [-46, 3, 8]), f, 236, { guard: SAFE }); L.rail = form(me, [8, 3, 46], { g: 5 }); } show(w); moveCamera(0, true); post.cut();
}
/* 上の真ん中の目盛り。사곶 から 대청도 まで、輸送機がどこまで来たか。傷むほど赤くなる。輸送機の上にも、残りを短い線で出す */
function road(T, k) {
  const G = COMM.S.goal; if (!G) return; const low = H < 480, a = clamp((G.t - 3.1) / .4, 0, 1), y = low ? 37 : 45, n = low ? 168 : 210, x = W / 2 - n / 2, x1 = x + n * k, hp = clamp((T.hp - 3) / 97, 0, 1), c = hp > .6 ? '#fff' : hp > .32 ? '#ffd34d' : '#ff6a70'; if (a <= 0) return; g.save(); g.globalAlpha *= a; g.lineCap = 'round'; g.shadowColor = 'rgba(3,9,20,.8)'; g.shadowBlur = 4;
  g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.34)'; g.beginPath(); g.moveTo(x1, y); g.lineTo(x + n, y); g.stroke(); g.lineWidth = 3; g.strokeStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y); g.stroke(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x + n, y, 3, 0, 7); g.fill();
  g.fillStyle = c; g.beginPath(); g.moveTo(x1 + 9, y); g.lineTo(x1 - 4, y - 1.6); g.lineTo(x1 - 4, y + 1.6); g.closePath(); g.fill(); g.beginPath(); g.moveTo(x1 + 3, y); g.lineTo(x1 - 2, y - 8); g.lineTo(x1 - 5, y - 8); g.lineTo(x1 - 3, y); g.lineTo(x1 - 5, y + 8); g.lineTo(x1 - 2, y + 8); g.closePath(); g.fill();
  if (T.hp < 99 && !WAR.S.shot) { const p = spot(vis(T).pos || T.pos); if (p.on && p.x > 20 && p.x < W - 20 && p.y > 50 && p.y < H - 20) { const y1 = Math.round(p.y - clamp(extentOf(T) * focal() / p.z * .36, 6, 60)) - 39; g.lineWidth = 3; g.strokeStyle = 'rgba(4,14,32,.5)'; g.beginPath(); g.moveTo(p.x - 17, y1); g.lineTo(p.x + 17, y1); g.stroke(); g.strokeStyle = c; g.beginPath(); g.moveTo(p.x - 17, y1); g.lineTo(p.x - 17 + 34 * hp, y1); g.stroke(); } } g.restore();
}
/* 守る機体から離れすぎたら、操縦桿に触れていない間だけ、そちらへ寄せる */
function guardHome(w, W, dt, R = 2600) { const me = w.me, d = [W.pos[0] + W.f[0] * 500 - me.pos[0], 0, W.pos[2] + W.f[2] * 500 - me.pos[2]], D = Math.hypot(d[0], d[2]), o = w.foe, q = w.play.off(o) ? 1 : smooth((far(o, me) - 2600) / 900); if (D > R && q > 0) ease(w, [d[0] / D, 0, d[2] / D], clamp((W.pos[1] + 850 - me.pos[1]) / 1600, -.25, .25), 3.6 * q * smooth((D - R) / 900), dt); }

/* ---------- 라디오 ---------- */
/* 시보 と、中波の薄い雑音。T 秒で消える */
function radio(T) {
  if (!ac || !prefs.loud) return; const t = ac.currentTime, v = gain(0, bus.sfx), s = loop(bus.noise, filt('bandpass', 1500, .7, v)); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.030, t + .25); v.gain.setValueAtTime(.030, t + T - .5); v.gain.linearRampToValueAtTime(0, t + T); s.stop(t + T + .1); s.onended = () => v.disconnect();
  for (const [d, hz, l] of [[.30, 440, .11], [1.0, 440, .11], [1.7, 880, .55]]) { const o = ac.createOscillator(), a = gain(0, bus.sfx); o.type = 'sine'; o.frequency.value = hz; o.connect(a); a.gain.setValueAtTime(0, t + d); a.gain.linearRampToValueAtTime(.13, t + d + .008); a.gain.setValueAtTime(.13, t + d + l); a.gain.linearRampToValueAtTime(0, t + d + l + .05); o.start(t + d); o.stop(t + d + l + .1); o.onended = () => a.disconnect(); }
}

/* ---------- 報告書 ---------- */
/* air 라디오 の話  num 落とした数を入れた文  joke 허락 のひと言  none 1機も落とさなかった時の [話, ひと言]  note 紙に残る1行  dare 挑戦 [名前, 結果, できたか] */
const PAPER = {
  101: { date: '1975년 2월 27일', air: 'air', num: n => `모두 ${TIMES[n]} 번 쳤습니다.`, joke: 'feb', note: '후방석이 비행 내내 노래를 부름.', dare: () => ['소리치기 전에 꺾기', LOOKOUT.S.cuts ? `${Math.min(T_.early, LOOKOUT.S.cuts)} / ${LOOKOUT.S.cuts}번` : '뒤 안 잡힘', T_.early >= LOOKOUT.S.cuts] },
  102: { date: '1975년 4월 24일', air: 'air2', num: n => `모두 ${TIMES[n]} 개입니다.`, joke: 'ball', none: ['air0', 'ball0'], note: '후방석이 노래를 부르다가 아래를 못 봄.', dare: () => ['수송기에 맞은 것', T_.ward ? `${T_.ward}번` : '없음', !T_.ward] }
};
{ const c = document.createElement('style'); c.textContent = `#rp75{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:22px;padding:0 calc(20px + var(--sr,0px)) 0 calc(20px + var(--sl,0px));background:rgba(6,14,24,.46);animation:ffi .5s both}
#rp75 .pp{position:relative;width:min(440px,57vw);padding:20px 24px 18px;background:#ece7da;color:#22262c;font:500 15px/1.5 var(--kr);box-shadow:0 18px 46px rgba(0,0,0,.42);animation:rpin .55s cubic-bezier(.2,.8,.3,1) both}@keyframes rpin{from{transform:translateY(26px);opacity:0}}
#rp75 h2{margin:0 0 10px;padding:0 0 9px;border-bottom:1.5px solid #22262c;font:700 19px/1 var(--kr);display:flex;justify-content:space-between;align-items:flex-end}#rp75 h2 small{font:500 13px/1 var(--kr)}#rp75 dl{margin:0;display:grid;grid-template-columns:78px 1fr}#rp75 dt,#rp75 dd{margin:0;padding:5.5px 0;border-bottom:1px solid rgba(34,38,44,.2)}#rp75 dt{color:#5d615f;font-size:13.5px;line-height:1.67}#rp75 dd{position:relative;word-break:keep-all}
#rp75 dd s{text-decoration:none;position:relative;display:inline-block}#rp75 dd s::after{content:'';position:absolute;left:-5px;right:-8px;top:4%;bottom:6%;background:#0d0e10;border-radius:1px 3px 2px 2px;transform:scaleX(0) rotate(-.35deg);transform-origin:0 50%}#rp75.cut dd s::after{transform:scaleX(1) rotate(-.35deg);transition:transform .42s cubic-bezier(.5,0,.4,1)}#rp75.cut dd+dt+dd s::after{transition-delay:.62s}#rp75.bare .kl s::after{transform:scaleX(0) rotate(-.35deg)!important;transform-origin:100% 50%;transition:transform .5s cubic-bezier(.6,0,.3,1)!important;transition-delay:0s!important}#rp75 .no{font-weight:700}
#rp75 .seal75{position:absolute;right:18px;bottom:62px;top:auto;height:auto;width:auto;padding:5px 11px 6px;border:2.6px solid #b3201c;color:#b3201c;font:800 21px/1 var(--kr);letter-spacing:.14em;transform:rotate(-9deg) scale(1.5);opacity:0;mix-blend-mode:multiply}#rp75.cut .seal75{opacity:.86;transform:rotate(-9deg);transition:transform .13s 1.5s ease-in,opacity .05s 1.5s}
#rp75 .rs{width:168px;color:#fff;font:500 14px/1.35 var(--kr);text-shadow:0 1px 8px rgba(0,0,0,.6)}#rp75 .rs p{margin:0 0 9px}#rp75 .rs b{display:block;font:700 21px/1.2 var(--kr)}#rp75 .rs .ok b{color:#ffd34d}#rp75 button{width:100%;min-height:48px;margin-top:4px;border:0;border-radius:var(--r,4px);background:#f3efe6;color:#10203a;font:700 16px/1 var(--kr);text-shadow:none}#rp75 button.re{min-height:40px;margin-top:8px;background:rgba(10,20,34,.5);box-shadow:inset 0 0 0 1px rgba(255,255,255,.42);color:#fff;font-weight:500;font-size:15px}#ff2k{position:absolute;inset:0;background:#05070a}`; document.head.append(c); }
const clock_ = t => { const s = Math.round(t); return `${s / 60 | 0}분 ${String(s % 60).padStart(2, '0')}초`; };
/* 라디오 が別の話として知らせる。数だけは本当。そのあと、규정 が書いた紙の、撃った数の上に黒い線が引かれて、歌のことだけが残る */
/* 줄에 얹은 기체가 느긋하게 날 때。그대로 두면 늘 애프터버너가 켜져 있다 */
const lull = (R, thr = .74) => ({ ...R, fly(o, w, dt) { R.fly(o, w, dt); o.thr = thr; } });
function* report(w, P, id) {
  const me = w.me, L = w.lead, r = SAGA.tally(w), q = SAGA.S.st || {}, a17 = T_.got.mig17 || 0, a21 = T_.got.mig21 || 0, mine = sumOf(), gun = Math.round(w.me.fired || 0), e = document.createElement('div'), F = PAPER[id], [air, joke] = !mine && F.none || [F.air, F.joke], [dare, res, won] = F.dare(), G = F.log ? F.log() : { n: mine, word: '격추', unit: '대', kill: [a17 ? `미그-17 ${a17}대` : '', a21 ? `미그-21 ${a21}대` : ''].filter(Boolean).join(', '), ammo: T_.fox ? `미사일 ${T_.fox}발` : '' }; let go = 0; keep(id, mine, won); try { localStorage.setItem('check-six-1975-shots', JSON.stringify([T_.fox, T_.hit])); } catch {} WAR.S.tags = []; P.quiet = 1; P.hold = { thr: .8 };
  { const f = dirOf(118), hp = me.hp, am = me.guns.map(G => G.ammo); put(me, [me.pos[0], Math.max(900, me.pos[1]), me.pos[2]], f, 232); me.hp = hp; me.guns.forEach((G, i) => G.ammo = am[i]); me.ammo = am.reduce((a, b) => a + b, 0); put(L, from(me, [-34, 4, -30]), f, 232, { guard: 0 }); me.rail = lull(head(norm([f[0], .01, f[2]]), 232)); L.rail = lull(form(me, [-34, 4, -30])); if (F.solo) { L.unseen = 1; put(L, from(me, [-9000, 0, 0]), f, 232, { guard: 0 }); L.rail = form(me, [-9000, 0, 0]); } show(w); film(t => { const v = vis(me).pos || me.pos, [ff, rr] = axes(me), p = add(v, add(mul(ff, -44 - 1.2 * t), add(mul(rr, 17), [0, 9, 0]))); return { p, f: norm(add(ff, add(mul(rr, -.16), [0, -.06, 0]))), u: UP, fov: wideFov(42) }; }, 900); } yield* fade(0, .8);
  const long = INTERCOM.len(...TEXT[air]) + (mine ? INTERCOM.len('R', F.num(mine)) + .25 : 0) + 4.4; radio(long); yield* wait(2.5); say(air, { keep: 20 }); if (mine) say(['R', F.num(mine)], { keep: 20 }); yield* hush(14); yield* wait(.25); say(joke, { keep: 20 }); yield* hush(5); yield* wait(.3);
  e.id = 'rp75'; e.innerHTML = `<div class="pp"><h2>비행 보고서<small>${F.date}</small></h2><dl><dt>탑승</dt><dd>서규정 대위, 허락 중위</dd><dt>사용 탄약</dt><dd><s>${[G.ammo, gun ? `기관포 ${gun}발` : ''].filter(Boolean).join(', ') || '없음'}</s></dd><dt>${G.word}</dt><dd class="kl"><s>${G.kill || '없음'}</s></dd><dt>특이사항</dt><dd class="no">${F.note}</dd></dl><i class="seal75" style="font-style:normal">대외비</i></div><div class="rs"><p>${G.word}<b>${G.n}${G.unit}</b></p><p class="${won ? 'ok' : ''}">${dare}<b>${res}</b></p><p>시간<b>${clock_(r.t)}</b></p>${r.tries ? `<p>다시<b>${r.tries}번</b></p>` : ''}<button type="button">다음</button><button type="button" class="re">다시 뜨기</button></div>`; $('ff').append(e); let n = 0; e.querySelectorAll('button').forEach((b, i) => { b.onclick = ev => { ev.stopPropagation(); wake(); go ||= i + 1; }; }); w.free_ = () => e.remove();
  while (!go) { const dt = yield; n += dt; if (n > 1.9 && !e.classList.contains('cut')) { e.classList.add('cut'); marker(.02); marker(.64); if (ac && prefs.loud) setTimeout(() => { if (e.isConnected) shot(120, .16, .9, 'lowpass'); }, 1620); } if (won && mine && n > 4.6 && !e.classList.contains('bare')) { e.classList.add('bare'); marker(0); } } e.style.transition = 'opacity .5s'; e.style.opacity = 0; yield* fade(1, .7); e.remove(); if (go === 2) { WAR.again(); while (true) yield; } DOOR.add(id, mine, PAPER[id].mark);
}
/* 挑戦をやり遂げた回だけ、落とした数の上の黒い線が、あとから剥がれる */
/* 黒い線を引く、ペン先の音 */
function marker(late) { if (!ac || !prefs.loud) return; const t = ac.currentTime + late, v = gain(0, bus.sfx), s = loop(bus.noise, filt('bandpass', 1500, 1.1, v)); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.40, t + .05); v.gain.setValueAtTime(.34, t + .34); v.gain.linearRampToValueAtTime(0, t + .43); s.stop(t + .5); s.onended = () => v.disconnect(); }
const FACT2 = { 101: '1975년 2월 26일 밤부터 이튿날 아침까지, 북한 비행기 68대가 서해 섬 둘레를 날았다. 우리 공군은 73번 떴다. 기록에는 서로 74km 안으로 들어간 적이 없다고 되어 있다.', 102: '백령도 사곶 해변은 모래가 단단해서 비행기가 뜨고 내릴 수 있다. 6·25 전쟁 때 비행장으로 썼다.' };
function fact(id) { const e = $('ffFact'), s = FACT2[id]; if (!s) return Promise.resolve(); e.innerHTML = `<b>있었던 일</b><p>${s}</p>`; e.hidden = false; e.classList.remove('off'); return new Promise(ok => { let on = 1; const t0 = performance.now(), end = () => { if (!on) return; on = 0; clearTimeout(t); removeEventListener('pointerdown', tap); e.classList.add('off'); setTimeout(() => { e.hidden = true; ok(); }, 420); }, tap = () => { if (performance.now() - t0 > 900) end(); }, t = setTimeout(end, 2600 + s.length * 85); addEventListener('pointerdown', tap); }); }
/* 暗い画面に、実際にあったことを1枚。星の画の後に出る */
for (const id in FACT2) CODA.SHOTS['fact' + id] = { in() { this.ok = 0; fact(+id).then(() => { this.ok = 1; }); }, done() { return this.ok; }, draw: CODA.SHOTS.black.draw };

/* ---------- 表紙(試しの版) ---------- */
/* 後ろで、2機が冬の海を飛んでいる。題と絵はまだ決まっていないので、字は番号と所だけ */
const COVER = { me: 'f4d', foe: 'mig21', types: [], realm: 'baeng75', cast(w) { w.lead = WAR.join(w, 'f4d', 0, { guard: 0 }); }, parts: [function* (w, P) { const me = w.me, L = w.lead, f = dirOf(325); P.mute = 1; P.hold = { thr: .8 }; put(me, [5200, 620, 8600], f, 215); put(L, from(me, [34, 4, -44]), f, 215, { guard: 0 }); me.rail = head(f, 215); L.rail = form(me, [-44, 4, -34]); show(w); const t0 = performance.now(); WAR.shot(() => { const t = (performance.now() - t0) / 1000, v = vis(me).pos || me.pos, a = (222 + 10 * Math.sin(t * .09)) * Math.PI / 180, p = add(v, [Math.sin(a) * 27, 3.4, -Math.cos(a) * 27]), D = norm(sub(add(v, [0, 1.5, 0]), p)); return { p, f: norm(add(D, mul(cross(D, UP), W > H ? -.34 : 0))), u: UP, fov: wideFov(44) }; }, 1e9); WAR.S.lift = 1; WAR.S.black = 1; while (true) { yield; if (me.pos[2] < -6000 || me.pos[0] < -9000) { const D = sub([5200, 620, 8600], me.pos); for (const o of [me, L]) o.pos = add(o.pos, D); for (const o of w.all) if (o.alive) showPlane(o.slot, o, 0, true); } } }] };
async function open() {
  CODA.stop(); TOUR.quit(); Object.assign(prefs, { me: 'f4d', foe: 'mig21', thr: 'auto' }); SCENE.S.dark = 1; SCENE.S.state = 'cover'; root.classList.add('quiet'); $('ffEnd').hidden = $('ffStop').hidden = true; $('ffWait').hidden = false; WAR.S.then = null; try { await WAR.enter(COVER); } catch (e) { console.error(e); } $('ffWait').hidden = true; if (TOUR.S.on) return; SCENE.S.state = 'cover'; SCENE.S.dark = 0; root.classList.add('quiet'); $('ffGo').hidden = false; cover();
}
/* 守っていた機体が落ちていくのを、先回りした横から目で追う */
/* 위 가운데의 눈금은 기동 이름(flair.js)이 뜨는 동안 비켜 준다。눈금이 그릴 때마다 한 번 부른다 */
let room_ = 1; const room = () => room_ += ((FLAIR.busy() ? 0 : 1) - room_) * .22;
function fallCam(o, far = 330, side = 165) { const v = vis(o).pos || o.pos, f = horiz(o.f), e = add(v, add(mul(f, far), add(mul(cross(f, UP), side), [0, -6, 0]))); e[1] = Math.max(e[1], Math.max(0, groundAt(e[0], e[2])) + 30); let F = norm(sub(v, e)); return () => { F = swing(F, norm(sub(vis(o).pos || o.pos, e)), 1 - Math.exp(-(WAR.S.real || .016) * 7)); return { p: e, f: F, u: UP, fov: wideFov(30) }; }; }
/* 撃ち落とされた時の一言は、2편の言葉で。任務ごとに TIP[番号] */
const TIP = {}; { const g0 = COMM.goal; COMM.goal = (s, o) => { if (!s || !(WAR.S.dead || WAR.S.failed)) g0(s, o); }; }      // 落とされた後は、目標の字で「임무 실패」を消さない
{ const f0 = COMM.fail; COMM.fail = (s, tip, T) => f0(s, /^고리가/.test(tip || '') ? TIP[TOUR.S.id] || '콧노래가 끊기면 곧바로 꺾는다' : tip, T); }
const LIST = [[101, '임무 1', '1975년 2월, 백령도', '예순여덟 대'], [102, '임무 2', '1975년 4월, 사곶', '풍선']];      // 番号, 表紙の字, 時と所, 名
/* text-ko に無い字は、2편だけの小さな書体から(tools/fonts.py が作り、下の並びもそこで書き直す) */
{ const MORE = /*two*/'걷곶괌깔껍껐닥덩딱땐뚤렌몬묶뭇뭔밝뱃볕붓쁜샙셀쇳씌앙얀얕염쟤젯즉징쩌찬첩측칭컸켠켤켭콧털튑튿팼폈폐헤'/*end*/, unicodeRange = [...MORE].map(c => 'U+' + c.codePointAt(0).toString(16)).join(); if (MORE) for (const [name, file, weight] of [['Six Text', 'two-ko', '400 800'], ['Six Title', 'twob-ko', '100 900']]) (async () => { const r = await pull(`fonts/${file}.woff2`); if (r.ok) document.fonts.add(await new FontFace(name, await r.arrayBuffer(), { weight, unicodeRange }).load()); })().catch(e => console.warn('書体', e)); }
/* 終えた任務の覚え書き。{ 任務: { n いちばん多く落とした数, d 挑戦をやり遂げたか } } */
const KEPT = 'check-six-1975-log', kept = () => { try { return JSON.parse(localStorage.getItem(KEPT) || '{}') || {}; } catch { return {}; } };
function keep(id, n, d) { const B = kept(), q = B[id] || {}; B[id] = { n: Math.max(q.n || 0, n), d: q.d || (d ? 1 : 0) }; try { localStorage.setItem(KEPT, JSON.stringify(B)); } catch {} }
const SIGN = ['M8 1.2 9.9 6.1 15.2 6.4 11.1 9.7 12.5 14.8 8 12 3.5 14.8 4.9 9.7 .8 6.4 6.1 6.1z', 'M8 .6 11.6 5.4 10 6v3.6c0 .7 1.6 3.6 2.6 5.4L10.400 12.100 9.600 15.400 8.300 12.300 7.700 12.300 6.400 15.400 5.600 12.100 3.400 15C4.400 13.200 6 10.300 6 9.600V6L4.400 5.400z', 'M4 13.600C4 9 4.600 1.400 8 1.400S12 9 12 13.600zM6 5.200a.65 .7 0 1 0 1.300 0a.65 .7 0 1 0-1.300 0zM8.700 5.200a.65 .7 0 1 0 1.300 0a.65 .7 0 1 0-1.300 0zM6 8.700a2 1.800 0 1 0 4 0a2 1.800 0 1 0-4 0zM6.800 8.700a1.200 1.050 0 0 1 2.400 0a1.200 1.050 0 0 1-2.400 0zM3.300 13.600C1.700 13.600 1.100 12.500 1.200 11.400L.2 10.200 1.500 10.400 1.600 9 2.500 10.200 3.400 9.600zM12.700 13.600C14.300 13.600 14.900 12.500 14.800 11.400L15.800 10.200 14.500 10.400 14.400 9 13.500 10.200 12.600 9.600zM4 7.300.7 6V5.300L4.200 6.600zM12 7.300 15.300 6V5.300L11.800 6.600zM.6 14.300H15.400V15.400H.6z'];      // 扉に描いた印。星といか
{ const c = document.createElement('style'); c.textContent = `.fifty #ff #ffList.ls.p2{min-width:344px;align-content:start;overscroll-behavior:contain;--u:#000;--d:#000;-webkit-mask-image:linear-gradient(var(--u),#000 30px,#000 calc(100% - 30px),var(--d));mask-image:linear-gradient(var(--u),#000 30px,#000 calc(100% - 30px),var(--d))}.fifty #ff #ffList.p2.up{--u:transparent}.fifty #ff #ffList.p2.dn{--d:transparent}.fifty #ff #ffList.ls.p2 h1{display:flex;align-items:baseline;gap:10px}.fifty #ff #ffList.ls.p2 h1 small{font:500 12.5px/1 var(--kr);opacity:.74}.fifty #ff #ffList.ls.p2 .row{min-height:40px;gap:13px}.fifty #ff #ffList.ls.p2 .row b{font-variant-numeric:tabular-nums}.fifty #ff #ffList.ls.p2 .row i{font-weight:600}.fifty #ff #ffList.ls.p2 .row em{display:flex;align-items:center;justify-content:flex-end;gap:4px;flex:none;width:34px;white-space:nowrap;font:700 13.5px/1 var(--kr);font-style:normal}.fifty #ff #ffList.ls.p2 em svg{flex:none;width:14px;height:14px;fill:#ffd34d}.fifty #ff #ffList.ls.p2 em.d{width:auto;padding:4px 6px;border-radius:3px;background:rgba(255,211,77,.2);font-size:11px}.fifty #ff #ffList.ls.p2 .wip{margin:5px 0 0 2px;font:500 12.5px/1.3 var(--kr);color:#fff;opacity:.72;text-shadow:0 1px 8px rgba(6,16,34,.85)}@media (max-height:400px){.fifty #ff #ffList.ls.p2 .row{min-height:36px}}.fifty #ff #ffHome:not([hidden])~#ffList.ls.p2 button.big,.fifty #ff #ffList.ls.p2 button.big{min-height:66px;padding:9px 18px;line-height:1.25}`; document.head.append(c); }
/* 임무가 늘어 목록이 화면보다 길다。다음에 할 임무가 다 보이는 데까지 내려 두고, 더 있는 쪽 끝을 흐린다 */
const edge_ = l => { l.classList.toggle('up', l.scrollTop > 4); l.classList.toggle('dn', l.scrollTop < l.scrollHeight - l.clientHeight - 4); };
function settle_() { const l = $('ffList'); if (!l || l.hidden || !l.classList.contains('p2')) return; const b = l.querySelector('.big'); l.scrollTop = b ? Math.max(0, b.offsetTop + b.offsetHeight + (b.nextElementSibling ? 24 : 0) - l.clientHeight) : 0; edge_(l); }
addEventListener('resize', () => settle_());
/* 次にやる任務だけを大きく。終えた任務には、扉の印と数 */
function cover() {
  const l = $('ffList'), B = kept(), D = DOOR.book(), next = LIST.find(([id]) => !B[id] && !(D[id] > 0)); l.hidden = false; l.className = 'ls p2'; l.innerHTML = '<h1>2편</h1>';
  for (const [id, no, at, name] of LIST) { const b = document.createElement('button'), n = Math.max(B[id]?.n || 0, D[id] || 0), now = next && next[0] === id; b.type = 'button'; b.className = now ? 'big' : 'row'; b.innerHTML = now ? `<b>${no} ${name}</b><i>${at}</i>` : `<b>${id - 100}</b><i>${name}</i><span>${at.split(',')[0]}</span>${B[id]?.d ? '<em class="d">도전 성공</em>' : ''}<em>${n ? `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${SIGN[PAPER[id].mark || 0] || SIGN[0]}"/></svg>${n}` : ''}</em>`; b.onclick = e => { e.stopPropagation(); wake(); if (SCENE.S.state !== 'cover') return; b.classList.add('wait'); HUMMER.load(); TOUR.start(id); }; l.append(b); }
  const p = document.createElement('p'); p.className = 'wip'; p.textContent = `임무 ${LIST.length + 1}부터는 만드는 중입니다`; l.append(p); l.onscroll = () => edge_(l); settle_();
}

/* ---------- 1편の仕組みにつなぐ ---------- */
for (const k in TOUR.M) delete TOUR.M[k]; TOUR.M[101] = { line: [{ shots: ['tally'], load: async () => { needKit('mig17').catch(() => {}); await CODA.ready(['tally']); } }, { fly: N1 }, DOOR.line(101, ['fact101'])] }; TOUR.M[102] = { line: [{ shots: ['salvage'] }, { fly: N2 }, DOOR.line(102, ['fact102'])] };
Object.assign(SAGA, { mark() {}, clear() {}, finished() {}, cover });      // 1편の続きの場所には触らない。1편の声は intercom.js が片付けてある
{ const P0 = SCORE.play; SCORE.play = (k, ...a) => k === 'fail' ? P0(k, ...a) : undefined; }      // 戦いの間は音楽を鳴らさない。歌が切れたのが聞こえるように
/* 飛んでいる間の字幕は、右下の釦に掛からない幅で2行に折る。釦の場所は画面の大きさで決まるので、1秒に1度だけ測る */
{ const s0 = COMM.subtitle; let at = 0, wide = .6; COMM.subtitle = (y, o = {}) => { if (W > H && WAR.S.on && !CODA.S.on && !WAR.S.shot && !o.wide) { const t = performance.now(); if (t - at > 1000) { at = t; const b = $('msl')?.getBoundingClientRect(), x = b?.width ? b.left * W / innerWidth : W; wide = COMM.wide = clamp((2 * (x - 10) - W - 58) / W, .34, .60); } o = { ...o, wide }; } else COMM.wide = 0; return s0(y, o); }; }
SCENE.first = () => { Object.assign(prefs, { me: 'f4d', foe: 'mig21', hour: 'morn52', view: 'out', thr: 'auto' }); return ['f4d', 'mig21']; };
SCENE.open = () => open();
$('ffNew').onclick = () => { wake(); $('ffStop').hidden = true; paused = false; TOUR.S.on = false; SCENE.open(); }; $('ffAgain').onclick = () => { wake(); SCENE.open(); };
/* ほかのファイルの任務(squid.js から)を足す。q = { at: [表紙の名, 時と所], text: 報告書で使う言葉だけ(名前が重なると、ほかの任務の言葉を消してしまう), paper: 報告書, fact: 事実の1枚, line: 画と戦いの並び } */
function add_(id, q) { LIST.push([id, ...q.at]); for (const k in q.text) { if (TEXT[k]) console.warn('TOUR2.add: 이미 있는 말', k); else TEXT[k] = q.text[k]; } PAPER[id] = q.paper; FACT2[id] = q.fact; CODA.SHOTS['fact' + id] = { in() { this.ok = 0; fact(id).then(() => { this.ok = 1; }); }, done() { return this.ok; }, draw: CODA.SHOTS.black.draw }; TOUR.M[id] = { line: q.line }; }
return { DAY, N1, N2, COVER, T: T_, TEXT, TIMES, LOUD, SAFE, lull, TOUGH, MATE, open, add: add_, say, hush, live, tagOf, film, show, aside, ease, sortie: sortie_, sumOf, won, homeward, report, toned, north, paint54, guardHome, fallCam, room, TIP, twice, keep, clock: clock_, STOOP: STOOP_, flyAt: id => TOUR.M[id].line.findIndex(q => q.fly) };
})();
