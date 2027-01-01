'use strict';
/* ==================================================================
   2편(1970年代)の任務と、試しの版の表紙。戦いの仕組みは war.js、ミサイルと歌の合図は jets.js、歌は hum.js
   いまあるのは 임무 1(백령도)だけ。人の声はまだ無く、字幕だけ
   土地の座標は x 東、z 南(m)。백령도 の真ん中が ISLE
   ================================================================== */
const TOUR2 = (() => {
const { wait, till, put, from, rel, axes, far, dirOf, form, head } = WAR, { fade } = TOUR, root = document.documentElement;
const ISLE = [-900, 0, 900], RING = 6400, CIRCLE = 1250;
REALM.WHERE.baeng75 = { land: 'bng', sea: 'bng_feb', lit: 'feb75', sun: [232, 28], snow: 0, exp: .95, wx: 'clear', cloud: { base: 1900, amp: 620, deep: -330, thick: .040, gap: [0, -60000, 0, -60000, 100] }, unit: .05 };

/* ---------- 言葉 ---------- */
/* G 규정(自分。前の席)  L 허락(後ろの席)  Y 윤재근(大隊長。もう1機)。二人の話は機内なので、押釦の音を付けない。押釦の音は 윤재근 との無線だけ */
Object.assign(LINES.WHO, { G: ['규정', '#cfe3ff'], L: ['허락', '#ffd98a'], Y: ['윤재근', '#b8e0b8'] });
const TEXT = {
  go: ['Y', '미그 넷이 섬을 돌고 있다. 쫓아낸다. 알았으면 두 번 눌러.'], go2: ['Y', '서 대위. 들었으면 두 번 눌러.'], tail: ['Y', '맨 뒤부터.'],
  only: ['L', '미사일은 꽁무니만 따라가요.'], tone: ['L', '소리 바뀌었죠? 지금이요.'], wide: ['L', '빗나갔어요. 한 발 더요.'], one: ['Y', '하나. 나머지는 흩어졌다.'],
  q1: ['G', '허 중위, 잡담 금지다.'], a1: ['L', '잡담 안 했는데요.'], q2: ['G', '노래.'], a2: ['L', '노래는 규정에 없던데요.'], why: ['G', '왜 그치나?'], back: ['L', '뒤에 미그요! 꺾어요!'],
  say: ['G', '그럴 땐 말을 해라.'], stop: ['L', '놀라면 노래부터 끊겨요.'],
  s1: ['L', '또 뒤요! 꺾어요!'], s2: ['L', '붙었어요! 꺾어요!'], s3: ['L', '뒤요, 뒤!'], e1: ['L', '아직 말도 안 했는데요.'], e2: ['L', '어, 또 먼저 꺾으셨네.'], e3: ['L', '이제 저 없어도 되겠는데요.'],
  p1: ['L', '앞으로 나왔어요! 쏴요!'], p2: ['L', '앞이요! 앞!'], d1: ['L', '맞았어요! 떨어져요!'], d2: ['L', '둘!'], d3: ['L', '셋!'], h1: ['L', '맞았어요! 날개 붙어 있죠?'], h1b: ['G', '붙어 있다.'], h2: ['L', '아야. 또 맞았어요!'], dry: ['L', '미사일 다 썼어요.'], dry2: ['G', '기관포로 한다.'],
  mate: ['Y', '하나는 내가 잡았다.'], let: ['Y', '놔둬. 넘어간다.'], none: ['Y', '오늘 여기서 아무도 안 쐈다. 알았으면 두 번 눌러.'], none2: ['Y', '대답해. 두 번.'], rep: ['L', '보고서엔 뭐라고 쓰시게요?'], rep2: ['G', '있었던 대로.']
};
const say = (id, o = {}) => { const [who, s] = TEXT[id]; return COMM.say({ who, s }, { room: who !== 'Y', ...o }); }, hush = function* (T = 14) { yield* till(() => !COMM.busy(), T); };

/* ---------- 部品 ---------- */
const live = w => w.them.filter(o => o.alive && !o.sunk), tagOf = o => ({ o, s: '윤재근', a: .8 }), pace_ = (me, V, dt, k = .35) => { me.V += (V - me.V) * k * dt; };
/* 画。字と ♪ も出したままにする */
const film = (f, T) => { const K = WAR.shot(f, T); K.hud = 1; return K; };
const show = w => { for (const o of w.all) if (o.alive) showPlane(o.slot, o, 0, true); trails = {}; soot = {}; paths = {}; bits.length = 0; };
/* 島のまわりを、時計回りに回る */
const around = V => head(o => { const d = [o.pos[0] - ISLE[0], 0, o.pos[2] - ISLE[2]], r = Math.hypot(d[0], d[2]), n = [d[0] / r, 0, d[2] / r]; return norm(add([-n[2], 0, n[0]], add(mul(n, clamp((RING - r) / 1600, -.3, .3) - .05), [0, clamp((CIRCLE - o.pos[1]) / 900, -.12, .12), 0]))); }, V, { g: 3 });
const spotAt = (az, y = CIRCLE) => { const a = az * Math.PI / 180; return [ISLE[0] + RING * Math.sin(a), y, ISLE[2] - RING * Math.cos(a)]; };
/* 송신 단추。2度押すまで待つ。返事が無ければ、もう1度言わせて、それでも無ければ先へ進む */
function* twice(again, each) {
  let n = 0, t = 0, told = 0; const go = () => { n++; WAR.click(1, 0, 1); try { navigator.vibrate?.(12); } catch {} if (n === 1) mk(); if (n >= 2) WAR.hide('mic'); }, mk = () => WAR.btn('mic', n ? '한 번 더' : '송신', { icon: 'click', at: 'mid', key: 'KeyT', hot: true, go }); mk();
  while (n < 2 && t < 22) { const dt = yield; t += dt; each?.(dt); if (!told && t > 7.5) { told = 1; say(again, { keep: 3 }); } } WAR.hide('mic'); yield* wait(.5); return n >= 2;
}

/* ---------- 임무 1. 1975년 2월, 백령도 ---------- */
const T = { early: 0, shout: 0, fox: 0, hurt: 0, keep: null };
const N1 = {
  me: 'f4d', foe: 'mig21', types: [], realm: 'baeng75', reins: 6.5, order: ['fast', 'near', 'far'],
  cast(w) { w.lead = WAR.join(w, 'f4d', 0, { guard: 0, punch: .4 }); w.m = [w.foe, ...[0, 1, 2].map(() => WAR.join(w, 'mig21', 1))]; for (const o of w.m) o.guard = 0; },
  parts: [
    /* 水の上を来る2機。歌が近づく。返事を2度押して、最後尾の1機にミサイル */
    function* (w, P) {
      const me = w.me, L = w.lead, f = dirOf(338); Object.assign(T, { early: 0, shout: 0, fox: 0, hurt: 0, keep: null }); P.mute = 1; P.keep = 1; P.hush = 0; let locked = 0, missed = 0; JETS.take(w, P, { on(k) { if (k === 'lock') locked = locked || P.t; if (k === 'fox') T.fox++; if (k === 'miss' && w.m[3].alive) missed = 1; } });
      if (!WAR.S.same) yield* opening(w, P); else HUMMER.S.vol = 1;
      put(me, [-1200, 1000, 9400], f, 236); put(L, from(me, [70, 8, -120]), f, 236, { guard: 0 }); L.rail = form(me, [-110, 10, -60]); w.m.forEach((o, i) => { const p = spotAt(194 + 21 - 7.4 * i); put(o, p, [0, 0, -1], 196, { guard: 0 }); const d = [p[0] - ISLE[0], 0, p[2] - ISLE[2]], r = Math.hypot(d[0], d[2]); o.f = o.nose = [-d[2] / r, 0, d[0] / r]; o.rail = around(196); }); setFoe(w, w.m[3], 999); WAR.S.tags = [tagOf(L)]; show(w); moveCamera(0, true); post.cut(); P.sing = 1;
      const on = dt => { WAR.lead(w, norm([f[0], clamp((1000 - me.pos[1]) / 900, -.1, .1), f[2]]), .12, dt); pace_(me, 236, dt); }; { let t = 0; while (t < .9) { const dt = yield; t += dt; on(dt); } } say('go', { keep: 9 }); { let t = 0; while (t < 2.4) { const dt = yield; t += dt; on(dt); } } yield* twice('go2', on);
      /* 最後尾へ。離れすぎず、追い越しもしない */
      const o = w.m[3]; P.mute = 0; say('tail', { cut: 1 }); COMM.goal('맨 뒤 미그를 떨어뜨린다'); let t = 0, a = 0, b = 0, cut = 0, hint = 0; while (o.alive && !o.sunk) {
        const dt = yield, d = far(o, me); t += dt; pace_(me, clamp(o.V + (d - 1150) * .060, 190, 318), dt, .5); if (d > 1500) WAR.lead(w, norm(sub(add(o.pos, mul(o.f, 120)), me.pos)), .17, dt); if (!a && d < 3100 && t > 2.4) { a = 1; say('only', { keep: 4 }); } if (!b && locked && P.t - locked > .5) { b = t; say('tone', { keep: 3 }); } if (b && t - b > 7 && !w.missiles.length && t - hint > 9) { hint = t; WAR.tip(touch ? '미사일 단추 누르기' : 'F 눌러 미사일 쏘기', 3.2); } if (!locked && t > 13 && t - hint > 9) { hint = t; WAR.tip('미그를 점선 원 안에 넣기', 3); } if (missed && !w.missiles.length) { missed = 0; say('wide', { keep: 3 }); if (me.msl.n < 2) me.msl.n = 2; }
        /* 当たる少し前から、相手の横で見る */
        const m = w.missiles.find(q => q.by === me && q.tgt === o); if (m && !cut) { const D = sub(o.pos, m.pos), r = len(D), c = dot(sub(m.v, mul(o.f, o.V)), mul(D, 1 / r)); if (m.t > .8 && r / Math.max(60, c) < .85) { cut = 1; hitShot(o); } }
      }
      COMM.goal(null); P.quiet = 1; yield* till(() => !WAR.S.shot, 4); P.quiet = 0;
    },
    /* 잡담 금지。歌が切れる。うしろに1機。その後は、残りの3機と */
    function* (w, P, fresh) {
      const me = w.me, L = w.lead; let n = 0, first = 1, hurt = 0, dry = 0, mate = 0, past = 0; P.sing = 1; P.quiet = 0; P.hush = undefined; P.arena = [ISLE[0], 1300, ISLE[2], 7800];
      if (fresh) { put(me, [-5600, 1150, 3600], dirOf(345), 262); put(L, from(me, [-60, 20, -170]), dirOf(345), 262, { guard: 0 }); WAR.park(w.m[3]); w.m.slice(0, 3).forEach((o, i) => put(o, from(me, [[2300, 150, 300], [1500, 400, 2600], [900, 300, -2800]][i]), dirOf([20, 80, 290][i]), 250, { guard: 0 })); T.fox = T.keep?.fox ?? 1; HUMMER.S.vol = 1; } else T.keep = { fox: T.fox };
      T.early = T.shout = 0; const back = ['s1', 's2', 's3'], out = ['p1', 'p2']; JETS.take(w, P, { on(k, x) {
        if (k === 'fox') T.fox++; else if (k === 'cut' && first) { P.t1 = P.t; } else if (k === 'shout') { T.shout++; if (x.shots) return; say(first ? 'back' : back[T.shout % 3], { cut: 1, keep: 1.4 }); first = 0; } else if (k === 'early') { T.early++; first = 0; say(['e1', 'e2', 'e3'][Math.min(T.early, 3) - 1], { cut: 1, keep: 2 }); } } });
      if (fresh && me.msl) { me.msl.n = Math.min(me.msl.n, 3); stores(me.slot, me.msl.n); }
      P.talk = e => { if (e.what === 'hurt') { T.hurt++; if (!hurt) { hurt = 1; say('h1', { cut: 1, keep: 2 }); say('h1b', { keep: 4 }); } else if (Math.random() < .6) say('h2', { keep: 1.5 }); } else if (e.what === 'by' && P.t > 1 && !COMM.busy()) say(out[past++ % 2], { keep: 1.2 }); };
      P.onDown = (o, mine) => { if (!o.team) return; n++; if (mine) say(n === 2 ? 'd1' : n === 3 ? 'd2' : 'd3', { keep: 2 }); else if (!mate) { mate = 1; say('mate', { keep: 3 }); } }; if (!fresh) n = 1; else n = 1;
      const G = () => 1 + 3 - live(w).filter(o => w.m.indexOf(o) < 3).length, [b, c, d] = w.m; b.rail = head(() => norm(add(axes(me)[0], add(mul(axes(me)[1], .30 * Math.sin(P.t * .35)), [0, clamp((1400 - b.pos[1]) / 900, -.1, .16), 0]))), () => clamp(me.V + (2300 - far(b, me)) * .08, 200, 330), { g: 5 }); c.rail = head(norm(add(axes(me)[1], [0, .05, 0])), 300, { g: 6 }); d.rail = head(norm(add(mul(axes(me)[1], -1), [0, .08, 0])), 300, { g: 6 }); L.rail = null; setFoe(w, b, 999); P.keep = 1; P.mute = 0;
      COMM.goal('미그를 쫓아낸다', { n: 1, of: 4 }); if (!WAR.S.same) {
        say('one', { keep: 5 }); yield* hush(5); yield* wait(2.1); say('q1', { keep: 9 }); say('a1', { keep: 9, gap: .15 }); say('q2', { keep: 9, gap: .3 }); say('a2', { keep: 9 }); yield* hush(14); yield* wait(1.7);
        /* 歌が切れる。「왜 그치나?」と聞いている間に、うしろから来ている */
        const h = live(w).find(o => o !== b && far(o, me) > 900) || c; P.hush = 2.2; WAR.charge(w, h, 'fast'); yield* wait(.45); if (!T.early) say('why', { cut: 1 }); yield* till(() => !P.h, 16); P.hush = undefined; yield* wait(.5); if (live(w).length) { say('say', { keep: 4 }); say('stop', { keep: 6 }); }
      } else { first = 0; yield* wait(1.5); }
      /* ここから自由に。どの1機も、来る前に歌が切れる */
      first = 0; for (const o of live(w)) if (!P.h || P.h.o !== o) { o.rail = null; o.air = null; } P.keep = 0; w.pin = 0; P.prowl = 1; P.lull = 5; P.rest = 6.5; let t = 0;
      while (live(w).length > 1 && t < 240) { const dt = yield; t += dt; if (COMM.S.goal) COMM.S.goal.n = G(); L.punch = t > 70 ? 1.4 : t > 40 ? .9 : .4; if (!dry && me.msl && !me.msl.n && !w.missiles.length) { dry = 1; say('dry', { keep: 4 }); say('dry2', { keep: 6 }); } }
      /* 最後の1機は、北へ逃げる。追って落としてもいい */
      P.prowl = 0; yield* till(() => !P.h || P.h.mode === 'past' && P.h.ft > 3, 12); WAR.drop(w, 99); const z = live(w)[0]; if (COMM.S.goal) COMM.S.goal.n = G(); if (z) { z.air = null; z.rail = head(() => norm([.30, clamp((900 - z.pos[1]) / 1500, -.2, .1), -1]), 335, { g: 6 }); setFoe(w, z, 999); yield* wait(1.4); say('let', { keep: 5 }); yield* till(() => !z.alive || far(z, me) > 4200, 9); } COMM.goal(null);
    },
    /* 아무도 안 쐈다。返事。そして報告書 */
    function* (w, P) {
      const me = w.me, L = w.lead; JETS.take(w, P); P.mute = 1; P.prowl = 0; P.quiet = 0; P.sing = 1; P.talk = P.onDown = null; WAR.drop(w, 99); for (const o of live(w)) if (o.team) o.rail = head(norm([.3, .02, -1]), 335); const H = horiz(me.f), on = dt => { WAR.lead(w, norm([H[0], clamp((1200 - me.pos[1]) / 1400, -.16, .16), H[2]]), .22, dt); pace_(me, 232, dt); }; if (!L.alive) put(L, from(me, [-400, 40, -160]), H, 250, { guard: 0 }); L.rail = form(me, [-62, 6, -34]);
      { let t = 0; while (t < 2.6) { const dt = yield; t += dt; on(dt); } } say('none', { keep: 9 }); { let t = 0; while (t < 2.6) { const dt = yield; t += dt; on(dt); } } yield* twice('none2', on); say('rep', { keep: 9 }); say('rep2', { keep: 9, gap: .3 }); yield* hush(9); yield* report(w, P);
    }
  ]
};
/* 始まり。冬の海すれすれに置いたカメラの上を、2機が越えていく。次は操縦席のすぐ横 */
function* opening(w, P) {
  const me = w.me, L = w.lead, set = (p, az, V, q) => { const f = dirOf(az); put(me, p, f, V); put(L, from(me, q), f, V, { guard: 0 }); for (const o of [me, L]) { const y = o.pos[1]; o.rail = head(x => norm([f[0], clamp((y - x.pos[1]) / 300, -.08, .08), f[2]]), V, { floor: 20 }); } show(w); return f; };
  WAR.S.black = 1; HUMMER.S.vol = .22; P.sing = 1; JETS.S.rest = 0; RISE.S.title = { no: '임무 1', name: '콧노래', when: '1975년 2월, 백령도 앞바다', t: 0 };
  { const f = set([6800, 58, 9000], 316.4, 232, [26, 3, -40]), r = cross(f, UP), X = add([6800, 0, 9000], add(mul(f, 1180), mul(r, 15))); X[1] = 2.6; let F = null, by = 0; film((t, dt) => { const a = vis(me).pos || me.pos, b = vis(L).pos || L.pos, at = add(mul(a, .55), mul(b, .45)), d = sub(at, X), D = norm(d), s = dot(d, f); F = F ? swing(F, D, 1 - Math.exp(-dt * 11)) : D; if (!by && s > -190) { by = 1; SCENE.passBy(me); SCENE.passBy(L); } view.shake = Math.max(0, .5 * Math.exp(-Math.abs(s) / 60)); HUMMER.S.vol = lerp(.16, .7, Math.exp(-Math.abs(s) / 420)); return { p: X, f: F, u: UP, fov: lerp(15, 44, Math.exp(-Math.abs(s) / 170)), lo: 1.2 }; }, 60); yield* fade(0, .7); yield* wait(5.9); }
  { set([2600, 640, 8200], 318, 232, [7, 2.5, 40]); HUMMER.S.vol = 1; film(t => { const v = vis(me), q = [8.6 - .25 * t, 1.55, -4.6 - .16 * t], p = local(v, q); return { p, f: norm(sub(local(v, [3.9, .72, .1]), p)), u: norm(add(mul(UP, .7), mul(v.u, .3))), fov: wideFov(33) }; }, 60); yield* wait(5.2); }
  WAR.S.shot = null; P.hold = null; post.cut();
}
/* 最初の1発が当たる所を、相手の斜め前から */
function hitShot(o) { const p0 = o.pos.slice(), v = mul(o.f, o.V), [f, r] = axes(o); let F = null, gone = null; film((t, dt) => { const w = fight, g_ = S2.t = (S2.t || 0) + dt * WAR.S.rate, c = add(p0, mul(v, g_ * .93)), p = add(c, add(mul(f, 46), add(mul(r, 27), [0, 9, 0]))), at = o.sunk ? gone || c : vis(o).pos || o.pos; gone = at; void w; const D = norm(sub(at, p)); F = F ? swing(F, D, 1 - Math.exp(-dt * 9)) : D; return { p, f: F, u: UP, fov: wideFov(30) }; }, 2.7); S2.t = 0; }
const S2 = { t: 0 };

/* ---------- 報告書 ---------- */
{ const c = document.createElement('style'); c.textContent = `#rp75{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:22px;padding:0 calc(20px + var(--sr,0px)) 0 calc(20px + var(--sl,0px));background:rgba(6,14,24,.46);animation:ffi .5s both}
#rp75 .pp{position:relative;width:min(430px,56vw);padding:20px 24px 18px;background:#ece7da;color:#22262c;font:500 15px/1.5 var(--kr);box-shadow:0 18px 46px rgba(0,0,0,.42);animation:rpin .55s cubic-bezier(.2,.8,.3,1) both}@keyframes rpin{from{transform:translateY(26px);opacity:0}}
#rp75 h2{margin:0 0 10px;padding:0 0 9px;border-bottom:1.5px solid #22262c;font:700 19px/1 var(--kr);display:flex;justify-content:space-between;align-items:flex-end}#rp75 h2 small{font:500 13px/1 var(--kr)}#rp75 dl{margin:0;display:grid;grid-template-columns:78px 1fr}#rp75 dt,#rp75 dd{margin:0;padding:5.5px 0;border-bottom:1px solid rgba(34,38,44,.2)}#rp75 dt{color:#5d615f;font-size:13.5px;line-height:1.67}#rp75 dd{position:relative;word-break:keep-all}#rp75 dd s{text-decoration:none;position:relative}#rp75 dd s::after{content:'';position:absolute;left:-4px;right:-4px;top:52%;height:2.4px;border-radius:2px;background:#b3201c;transform:scaleX(0) rotate(-.7deg);transform-origin:0 50%}#rp75.cut dd s::after{transform:scaleX(1) rotate(-.7deg);transition:transform .34s ease-out}#rp75 dd em{font-style:normal;font-weight:700;color:#b3201c;margin-left:12px;opacity:0;display:inline-block}#rp75.cut dd em{opacity:1;transition:opacity .15s .34s}#rp75.cut dd+dt+dd s::after{transition-delay:.5s}#rp75.cut dd+dt+dd em{transition-delay:.84s}#rp75 .no{font-weight:700}
#rp75 .rs{width:168px;color:#fff;font:500 14px/1.35 var(--kr);text-shadow:0 1px 8px rgba(0,0,0,.6)}#rp75 .rs p{margin:0 0 11px}#rp75 .rs b{display:block;font:700 21px/1.2 var(--kr)}#rp75 .rs .ok b{color:#ffd34d}#rp75 button{width:100%;min-height:48px;margin-top:4px;border:0;border-radius:var(--r,4px);background:#f3efe6;color:#10203a;font:700 16px/1 var(--kr);text-shadow:none}#ff2k{position:absolute;inset:0;background:#05070a}`; document.head.append(c); }
const clock_ = t => `${t / 60 | 0}분 ${String(Math.round(t % 60)).padStart(2, '0')}초`;
/* 규정 が書いた紙に、赤鉛筆で線が引かれる。歌のことだけが残る */
function* report(w, P) {
  const me = w.me, L = w.lead, r = SAGA.tally(w), q = SAGA.S.st || {}, mine = r.mine, gun = Math.round(q.fired || 0), e = document.createElement('div'); let go = 0; WAR.S.tags = []; P.quiet = 0; P.hold = { thr: .8 };
  { const f = horiz(me.f); me.rail = head(norm([f[0], .01, f[2]]), 232); L.rail = form(me, [-34, 4, -30]); film(t => { const v = vis(me).pos || me.pos, [ff, rr] = axes(me), p = add(v, add(mul(ff, -44 - 1.2 * t), add(mul(rr, 17), [0, 9, 0]))); return { p, f: norm(add(ff, add(mul(rr, -.16), [0, -.06, 0]))), u: UP, fov: wideFov(42) }; }, 900); } yield* wait(1.1);
  e.id = 'rp75'; e.innerHTML = `<div class="pp"><h2>비행 보고서<small>1975년 2월 26일</small></h2><dl><dt>탑승</dt><dd>서규정 대위, 허락 중위</dd><dt>사용 탄약</dt><dd><s>${[T.fox ? `미사일 ${T.fox}발` : '', gun ? `기관포 ${gun}발` : ''].filter(Boolean).join(', ')}</s><em>없음</em></dd><dt>격추</dt><dd><s>미그-21 ${mine}대</s><em>없음</em></dd><dt>특이사항</dt><dd class="no">후방석이 비행 내내 노래를 부름.</dd></dl></div><div class="rs"><p class="${T.early >= 3 ? 'ok' : ''}">소리치기 전에 꺾기<b>${Math.min(T.early, 3)} / 3</b></p><p>시간<b>${clock_(r.t)}</b></p>${r.tries ? `<p>다시<b>${r.tries}번</b></p>` : ''}<button type="button">다음</button></div>`; $('ff').append(e); let n = 0; e.querySelector('button').onclick = ev => { ev.stopPropagation(); wake(); go = 1; }; w.free_ = () => e.remove();
  while (!go) { const dt = yield; n += dt; if (n > 1.9 && !e.classList.contains('cut')) { e.classList.add('cut'); pencil(.05); pencil(.55); } } P.quiet = 1; e.style.transition = 'opacity .5s'; e.style.opacity = 0; yield* fade(1, .7); e.remove(); w.free_ = null;
}
/* 赤鉛筆の、紙をこする音 */
function pencil(late) { if (!ac || !prefs.loud) return; const t = ac.currentTime + late, v = gain(0, bus.sfx), s = loop(bus.noise, filt('bandpass', 2600, .8, v)); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.34, t + .05); v.gain.setValueAtTime(.30, t + .24); v.gain.linearRampToValueAtTime(0, t + .33); s.stop(t + .4); s.onended = () => v.disconnect(); }
const FACT2 = { 101: '1975년 2월 26일, 북한 비행기 68대가 서해 섬 둘레를 날았다. 우리 공군은 73번 떴다. 기록에는 서로 쏘지 않았다고 되어 있다.' };
function fact(id) { const e = $('ffFact'), s = FACT2[id]; if (!s) return Promise.resolve(); e.innerHTML = `<b>있었던 일</b><p>${s}</p>`; e.hidden = false; e.classList.remove('off'); return new Promise(ok => { let on = 1; const t0 = performance.now(), end = () => { if (!on) return; on = 0; clearTimeout(t); removeEventListener('pointerdown', tap); e.classList.add('off'); setTimeout(() => { e.hidden = true; ok(); }, 420); }, tap = () => { if (performance.now() - t0 > 900) end(); }, t = setTimeout(end, 2600 + s.length * 85); addEventListener('pointerdown', tap); }); }

/* ---------- 表紙(試しの版) ---------- */
/* 後ろで、2機が冬の海を飛んでいる。題と絵はまだ決まっていないので、字は番号と所だけ */
const COVER = { me: 'f4d', foe: 'mig21', types: [], realm: 'baeng75', cast(w) { w.lead = WAR.join(w, 'f4d', 0, { guard: 0 }); }, parts: [function* (w, P) { const me = w.me, L = w.lead, f = dirOf(325); P.mute = 1; P.hold = { thr: .8 }; put(me, [5200, 620, 8600], f, 215); put(L, from(me, [34, 4, -44]), f, 215, { guard: 0 }); me.rail = head(f, 215); L.rail = form(me, [-44, 4, -34]); show(w); const t0 = performance.now(); WAR.shot(() => { const t = (performance.now() - t0) / 1000, v = vis(me).pos || me.pos, a = (222 + 10 * Math.sin(t * .09)) * Math.PI / 180, p = add(v, [Math.sin(a) * 27, 3.4, -Math.cos(a) * 27]), D = norm(sub(add(v, [0, 1.5, 0]), p)); return { p, f: norm(add(D, mul(cross(D, UP), W > H ? -.34 : 0))), u: UP, fov: wideFov(44) }; }, 1e9); WAR.S.lift = 1; WAR.S.black = 1; while (true) { yield; if (me.pos[2] < -6000 || me.pos[0] < -9000) { const D = sub([5200, 620, 8600], me.pos); for (const o of [me, L]) o.pos = add(o.pos, D); for (const o of w.all) if (o.alive) showPlane(o.slot, o, 0, true); } } }] };
async function open() {
  CODA.stop(); TOUR.quit(); Object.assign(prefs, { me: 'f4d', foe: 'mig21' }); SCENE.S.dark = 1; SCENE.S.state = 'cover'; root.classList.add('quiet'); $('ffEnd').hidden = $('ffStop').hidden = true; $('ffWait').hidden = false; WAR.S.then = null; try { await WAR.enter(COVER); } catch (e) { console.error(e); } $('ffWait').hidden = true; if (TOUR.S.on) return; SCENE.S.state = 'cover'; SCENE.S.dark = 0; root.classList.add('quiet'); $('ffGo').hidden = false; cover();
}
function cover() { const l = $('ffList'); l.hidden = false; l.className = ''; l.innerHTML = '<h1>2편 시험판</h1>'; const b = document.createElement('button'); b.type = 'button'; b.className = 'big'; b.innerHTML = '<b>임무 1</b><i>1975년 2월, 백령도</i>'; b.onclick = e => { e.stopPropagation(); wake(); if (SCENE.S.state !== 'cover') return; b.classList.add('wait'); HUMMER.load(); TOUR.start(101); }; l.append(b); }

/* ---------- 1편の仕組みにつなぐ ---------- */
for (const k in TOUR.M) delete TOUR.M[k]; TOUR.M[101] = { line: [{ fly: N1 }] };
Object.assign(SAGA, { mark() {}, clear() {}, finished() {}, cover }); COMM.load = async () => {};      // 1편の続きの場所と、1편の声には触らない
{ const P0 = SCORE.play; SCORE.play = (k, ...a) => k === 'fail' ? P0(k, ...a) : undefined; }      // 戦いの間は音楽を鳴らさない。歌が切れたのが聞こえるように
SCENE.first = () => { Object.assign(prefs, { me: 'f4d', foe: 'mig21', hour: 'morn52', view: 'out', thr: '' }); return ['f4d', 'mig21']; };
SCENE.open = async () => { const id = TOUR.S.on ? TOUR.S.id : 0; if (id && TOUR.S.key === null && WAR.S.w === null) { SCENE.S.dark = 1; await fact(id); } return open(); };
$('ffNew').onclick = () => { wake(); $('ffStop').hidden = true; paused = false; TOUR.S.on = false; SCENE.open(); }; $('ffAgain').onclick = () => { wake(); SCENE.open(); };
return { N1, COVER, T, TEXT, open };
})();
