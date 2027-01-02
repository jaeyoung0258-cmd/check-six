'use strict';
/* ==================================================================
   1950年代の山場の、見せ方。流れと相手の飛び方は ace.js、山と雲は peaks.js、音楽は score.js
   始まり(雲海の上を回る絵。画面を押すと始まる)→ 一騎打ち → 終わり。画面に出す字は、釦と、操作のひと言だけ
   落とされたら、その場面の頭から1秒ほどでやり直す(again)
   ================================================================== */
const SCENE = (() => {
const SAY = { go: '화면을 눌러 시작', on: '계속하기', re: '다시 하기', anew: '표지로', again: '표지로', last: '마지막 장면부터', mid: '골짜기부터', dodge: '고리가 닫힐 때 꺾기', get move() { return touch ? '기동 버튼을 튕겨서 피하기' : '숫자 키로 기동해서 피하기'; }, read: '다른 기동으로 피하기', slow: '급제동! 추력 내리기', shoot: '앞에 나왔을 때 쏘기', first: '먼저 맞히기', right: '오른쪽으로', narrow: '골짜기가 좁아서 못 씁니다', get drop() { return touch ? '추력을 끝까지 내리기' : '추력을 끝까지 내리기 ( - 키 )'; } };
const SHAPE = { fast: $t('rush_14'), near: $t('rush_16'), far: $t('rush_17') };      // 来方の呼び名。機動の一覧に添えた「いつ使うか」と同じ言葉
const S = { on: false, film: null, state: 'cover', a: 0, glide: 0, wide: 0, white: 0, whiteK: 0, tip: null, shot: null, R: 0, rate: 1, slow: null, fall: null, dead: 0, dt: 0, told: {}, shown: 0, boss: 100, glare: 1 }, root = document.documentElement;
/* 公開の番地。表紙へ戻る矢印を出し、途中から始める2つの釦(試す時だけの物)は隠す。?1950&test なら出す */
const PUB = !!window.SITE && !/[?&]test(?=[=&#]|$)/.test(location.search);

/* ---------- 画面の釦 ---------- */
{
  const c = document.createElement('style'); c.textContent = `.fifty :is(#order,#orders,#duo,#tip,#flare,#msl,#brake,#eye,#set,#sound){display:none!important}
.fifty #ff{position:fixed;inset:0;z-index:30;pointer-events:none;font-family:var(--kr)}.fifty #ff>*{pointer-events:auto}.fifty #ff [hidden]{display:none!important}
#ffGo{position:absolute;inset:0;width:100%;height:100%;border:0;background:linear-gradient(90deg,rgba(10,24,50,.46),rgba(10,24,50,.26) 18%,transparent 34%),linear-gradient(transparent 66%,rgba(10,24,50,.5));color:#fff;font:600 15px/1 var(--kr);letter-spacing:.02em;display:flex;align-items:flex-end;justify-content:center;padding:0 0 calc(30px + var(--sb,0px));text-shadow:0 1px 10px rgba(6,16,34,.75)}#ffGo span{animation:ffb 2.4s ease-in-out infinite}@keyframes ffb{50%{opacity:.45}}
#ffStop{position:absolute;inset:0;display:grid;place-content:center;justify-items:stretch;gap:10px;background:rgba(6,14,28,.5)}#ffStop button{min-width:176px;min-height:50px;padding:0 26px;border:0;border-radius:var(--r,4px);font:700 16px/1 var(--kr);background:#f3efe6;color:#10203a}#ffStop>button+button{background:rgba(243,239,230,.16);color:#fff}#ffStop .vol{display:grid;grid-template-columns:1fr 44px 30px 44px;align-items:center;gap:4px 6px;margin-top:6px;color:#fff;font:600 14.5px/1 var(--kr)}#ffStop .vol b{text-align:center;font:700 16px/1 var(--num)}#ffStop .vol button{min-width:0;min-height:40px;padding:0;background:rgba(243,239,230,.14);color:#fff;font:600 20px/1 var(--kr)}@media (max-height:360px){#ffStop{gap:7px}#ffStop>button{min-height:42px}#ffStop .vol button{min-height:34px}}
#ffEnd{position:absolute;inset:0;display:grid;place-content:center;justify-items:stretch;gap:10px;animation:ffi 1.2s both}#ffEnd button{min-width:176px;min-height:50px;padding:0 26px;border:0;border-radius:var(--r,4px);font:600 15px/1 var(--kr);background:rgba(243,239,230,.12);color:#f3efe6}#ffMid{margin-right:130px}:is(#ffLast,#ffMid){position:absolute;right:calc(20px + var(--sr,0px));bottom:calc(18px + var(--sb,0px));min-height:44px;padding:0 16px;border:0;border-radius:var(--r,4px);background:rgba(10,24,50,.34);color:#fff;font:600 14px/1 var(--kr)}@keyframes ffi{from{opacity:0}}.fifty.quiet :is(#pad,#hold){display:none!important}
#ffRock{position:absolute;right:calc(30px + var(--sr,0px));bottom:calc(34px + var(--sb,0px));width:104px;height:104px;border:0;border-radius:50%;display:grid;place-content:center;justify-items:center;gap:5px;background:rgba(18,26,36,.34);box-shadow:inset 0 0 0 1.6px rgba(255,255,255,.86);color:#fff;font:700 14px/1.2 var(--kr);text-shadow:0 0 4px rgba(4,12,30,.8);animation:ffi .8s .5s both,ffk 1.9s 1.6s infinite ease-out}#ffRock svg{width:50px;height:25px;fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 2px rgba(4,12,30,.8))}#ffRock.hit{background:rgba(255,255,255,.42)}@keyframes ffk{from{outline:0 solid rgba(255,255,255,.5)}to{outline:15px solid rgba(255,255,255,0)}}.fifty body.menu #top{display:none}.fifty #top{pointer-events:none}.fifty #hold{pointer-events:auto}#ff:has(#ffList[hidden]) #ffHome{display:none}.fifty #ffHome{position:absolute;left:calc(20px + var(--sl,0px));top:calc(6px + var(--st,0px));margin:0;padding:0 14px 0 0}.fifty #ffHome:not([hidden])~#ffList{top:calc(50px + var(--st,0px));bottom:calc(8px + var(--sb,0px));transform:none;max-height:none;align-content:center}.fifty #ffHome:not([hidden])~#ffList button{min-height:36px;line-height:36px}@media (max-height:372px){.fifty #ffHome:not([hidden])~#ffList button{min-height:32px;line-height:32px;font-size:13px}}@media (max-height:338px){.fifty #ffHome:not([hidden])~#ffList{align-content:start}}
#ffFact{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:14px;padding:0 12%;text-align:center;color:#f3efe6;animation:ffi 1s both;transition:opacity .4s}#ffFact.off{opacity:0}#ffFact b{font:500 12.5px/1 var(--kr);opacity:.56}#ffFact p{margin:0;max-width:31em;font:500 16.5px/1.75 var(--kr);word-break:keep-all;text-wrap:balance}#ffSkip{position:absolute;right:calc(18px + var(--sr,0px));top:calc(14px + var(--st,0px));min-height:40px;padding:0 17px;border:0;border-radius:var(--r,4px);background:rgba(10,20,36,.42);color:#fff;font:600 14px/1 var(--kr);animation:ffi .3s both}#ffWait{position:absolute;left:0;right:0;bottom:calc(30px + var(--sb,0px));text-align:center;color:rgba(243,239,230,.72);font:500 14px/1 var(--kr);animation:ffi .8s both}#ffList{position:absolute;left:calc(26px + var(--sl,0px));top:50%;transform:translateY(-50%);display:grid;gap:2px;max-height:calc(100% - 24px);overflow:auto;scrollbar-width:none}#ffList::-webkit-scrollbar{display:none}#ffList button{display:grid;grid-template-columns:26px 118px auto;align-items:baseline;min-height:38px;padding:0 18px 0 10px;border:0;border-radius:var(--r,4px);background:transparent;color:#fff;font:500 14px/38px var(--kr);text-align:left;text-shadow:0 1px 8px rgba(6,16,34,.8);cursor:pointer}#ffList button:active,#ffList button:focus-visible{background:rgba(10,24,50,.38);outline:0}#ffList b{font-weight:700;font-size:15px;font-variant-numeric:tabular-nums}#ffList span{opacity:.92;font-variant-numeric:tabular-nums}#ffList i{font-style:normal;font-weight:700}#ffList button.wait{opacity:.55}@media (max-height:360px){#ffList button{min-height:34px;line-height:34px;font-size:13px}}`;
  document.head.append(c); const b = document.createElement('div'); b.id = 'ff'; b.innerHTML = `<button id="ffGo" hidden><span>${$k(SAY.go)}</span></button><div id="ffStop" hidden><button id="ffOn">${$k(SAY.on)}</button><button id="ffRe">${$k(SAY.re)}</button><button id="ffNew">${$k(SAY.anew)}</button><div class="vol">${[['vm', '음악'], ['vf', '효과음'], ['vt', '목소리']].map(([k, s]) => [k, $k(s)]).map(([k, s]) => `<span>${s}</span><button type="button" data-v="${k}" data-d="-1" aria-label="${s} ${$k('작게')}">−</button><b data-n="${k}"></b><button type="button" data-v="${k}" data-d="1" aria-label="${s} ${$k('크게')}">+</button>`).join('')}</div></div><button id="ffHome" class="bk" type="button" hidden><i data-ic="back"></i>${$k('표지')}</button><div id="ffList" hidden></div><div id="ffWait" hidden>${$k('불러오는 중')}</div><div id="ffFact" hidden></div><button id="ffSkip" hidden>${$k('넘기기')}</button><button id="ffMid" hidden>${$k(SAY.mid)}</button><button id="ffLast" hidden>${$k(SAY.last)}</button><div id="ffEnd" hidden><button id="ffAgain">${$k(SAY.again)}</button><button id="ffTail">${$k(SAY.last)}</button></div>`; document.body.append(b); drawIcons(b); $('ffHome').hidden = !window.SITE; $('ffHome').onclick = e => { e.stopPropagation(); wake(); location.href = './'; };
  $('ffGo').onclick = () => { wake(); }; $('ffSkip').onclick = e => { e.stopPropagation(); wake(); $('ffSkip').hidden = true; if (RISE.on) return RISE.skip(); CODA.skip(); }; { let t = 0; addEventListener('pointerdown', e => { if (!(CODA.S.on && !CODA.now()?.hidden || RISE.on) || S.dark || e.target.closest?.('button')) return; $('ffSkip').hidden = false; clearTimeout(t); t = setTimeout(() => { $('ffSkip').hidden = true; }, 3400); }); } $('ffOn').onclick = () => { wake(); pause_(false); }; $('ffNew').onclick = () => { wake(); $('ffStop').hidden = true; paused = false; open(); };
  /* 이 싸움의 브리핑부터 */
  $('ffRe').onclick = () => { wake(); if (!TOUR.S.on) return; $('ffStop').hidden = true; paused = false; SCORE.hold(false); CODA.stop(); TOUR.start(TOUR.S.id, TOUR.safe(TOUR.S.id, TOUR.S.i)); };
  /* 소리의 크기. 표지의 설정과 같은 값을 쓴다 */
  for (const q of $('ffStop').querySelectorAll('.vol button')) q.onclick = () => { wake(); const k = q.dataset.v; setVol(k, (prefs[k] ?? 8) + +q.dataset.d); vols(); try { const d = JSON.parse(localStorage.getItem('dogfight-prefs') || 'null'); if (d?.v) { for (const n of ['vm', 'vf', 'vt', 'tune', 'talk']) d[n] = prefs[n]; localStorage.setItem('dogfight-prefs', JSON.stringify(d)); } } catch {} }; $('ffAgain').onclick = () => { wake(); open(); }; $('ffLast').onclick = () => tail_(); $('ffMid').onclick = () => tail_('gorge'); $('ffTail').onclick = () => { wake(); open(); tail_(); };
}

/* ---------- 流れ ---------- */
function first() { Object.assign(prefs, { me: 'p51', foe: 'mig15', hour: 'morn52', view: 'out', thr: '' }); return ['p51', 'mig15']; }
/* 1장を一度終えた後だけ、最後の1合で、撃たないという選び方ができる(숨은 끝) */
const SPARE = ['home_b', 'board_b', 'let52b'], spare = () => { try { return localStorage.getItem('check-six-1950-end') === '1'; } catch { return false; } };
function stage(w) { veilU.value = 1; w.play.view = VIEW; w.play.spare = spare(); begin(w); nose(w); blue(w); view.open = 0; overT = 0; S.on = true; S.shot = S.slow = S.fall = S.tip = S.glow = S.chips = S.wake = S.hang = null; S.dead = 0; S.rate = 1; S.glare = 1; S.R = 0; S.boss = w.play.armor; paused = false; post.cut(); }
function open() { if (typeof WAR !== 'undefined' && (WAR.S.on || TOUR.S.on)) { TOUR.quit(); } CODA.stop(); S.dark = 0; wet = 0; stage(MIG52.make('wait')); S.state = 'cover'; S.a = 0; S.glide = 1; S.white = 0; S.told = {}; root.classList.add('quiet'); S.order = S.then = null; SAGA.cover(); $('ffGo').hidden = false; $('ffMid').hidden = PUB; $('ffLast').hidden = PUB || !CODA.S.ready; $('ffEnd').hidden = $('ffStop').hidden = true; SCORE.play('wait'); moveCamera(0, true); CODA.prep().then(() => { if (S.state === 'cover') $('ffLast').hidden = PUB || !CODA.S.ready; }); }
function none_() {} void none_;
/* 任務の一覧(古い形。?test の時だけ) */
function list_() { const L = $('ffList'), T = typeof TOUR !== 'undefined' && TOUR.M; L.hidden = !T; if (!T) return; L.innerHTML = Object.entries(T).map(([n, m]) => `<button type="button" data-n="${n}"><b>${n}</b><span>${m.when}</span><i>${m.where}</i></button>`).join(''); for (const b of L.children) b.onclick = e => { e.stopPropagation(); wake(); if (S.state !== 'cover') return; b.classList.add('wait'); TOUR.start(+b.dataset.n); }; }
/* 5번 の一騎打ちを、任務の並びの中から始める。then: その後の画まで終わった時に呼ぶ */
function duel(order, then, at = 'in') { CODA.stop(); S.dark = 0; stage(MIG52.make(at === 'in' ? 'wait' : at)); S.order = order; S.then = then; S.state = 'fly'; S.glide = 0; S.white = 1; S.told = {}; $('ffGo').hidden = $('ffLast').hidden = $('ffMid').hidden = $('ffList').hidden = true; root.classList.remove('quiet'); if (at === 'in') MIG52.go(fight, 'in'); moveCamera(0, true); CODA.prep(); }
/* 途中から。何も言わなければ、最後の1合から */
function tail_(at = 'last') { wake(); if (S.state !== 'cover' || !fight) return; S.state = 'fly'; S.glide = 0; $('ffGo').hidden = $('ffLast').hidden = $('ffMid').hidden = $('ffList').hidden = true; again(at); }
function start() { S.state = 'fly'; $('ffGo').hidden = $('ffLast').hidden = $('ffMid').hidden = $('ffList').hidden = true; root.classList.remove('quiet'); MIG52.go(fight, 'in'); }
function again(at) { const P = fight.play, keep = GRIP.S.chase === 2; if (SAGA.S.st) SAGA.S.st.tries++;      /* 一騎打ちでやり直したのも、結果の紙に数える */ stage(MIG52.make(at, { time: P.time, tries: P.tries + 1, same: P.at0 === at ? P.same + 1 : 1, at0: at, killer: P.mode, armor: MIG52.keepOf(P, at) })); if (keep) GRIP.follow(2); S.ring = 0; S.glide = 0; S.white = 1; root.classList.remove('quiet'); moveCamera(0, true); }
const vols = () => { for (const e of $('ffStop').querySelectorAll('[data-n]')) e.textContent = prefs[e.dataset.n]; };
function pause_(on) { if (on) { vols(); $('ffRe').hidden = !TOUR.S.on; } if (S.state !== 'fly' && S.state !== 'tour') return; paused = on; dirty = true; $('ffStop').hidden = !on; if (on) { held.clear(); release(); } SCORE.hold(on); mixSound(); }

/* ---------- 時間の速さ ---------- */
/* to まで落とし、real 秒そのまま、back 秒かけて戻す */
const slowTo = (to, real, back) => { S.slow = { to, real, back, t: 0 }; };
function pace(dt) { if (CODA.S.on) { S.rate = CODA.step(dt); S.dt = dt * S.rate; S.real = dt; return S.rate; } const part = fight.play.beat === 'part'; if ((part ? fight.play.t > PAIR.end : fight.play.beat === 'fall' && fight.play.t > 9.8) && S.state === 'coda') { if (CODA.S.ready) { part ? CODA.begin(SPARE, () => { S.dark = 1; open(); }) : CODA.begin(S.order || ['home', 'film', 'board', 'form', 'andong', 'strip'], S.then); return pace(dt); } CODA.prep(); if (fight.play.t > 40) { finish(); return 0; } } /* 絵がまだ届いていなければ、見送る画のまま待つ */ const q = S.slow; let r = 1; if (q) { q.t += dt; r = q.t < q.real ? q.to : lerp(q.to, 1, smooth((q.t - q.real) / q.back)); if (q.t > q.real + q.back) S.slow = null; } const P = fight.play; if (P.beat === 'joust' && P.k === 1) { const d = len(sub(fight.foe.pos, fight.me.pos)); r = Math.min(r, lerp(.50, 1, smooth((d - 700) / 500))); } if (!$('moves').hidden) r = Math.min(r, .3); if (P.beat !== 'joust' && P.beat !== 'last') r *= FLAIR.pace(dt); const K = S.shot; if (K && K.st === 0 && K.pace) r = P.t < .07 ? .16 : K.pace; /* 爆発から、火を抜けるまでが2秒半ほどになるように */ S.rate += (r - S.rate) * Math.min(1, dt * (r < S.rate ? 26 : 9)); S.dt = dt * S.rate; S.real = dt; return S.rate; }
function keys_() { const w = fight, b = w.play.beat, k = keys(); if (b === 'wait' || b === 'kill' || b === 'after' || b === 'dead' || b === 'fall' || b === 'part' || b === 'coda' || b === 'in' && w.play.t < 1.4) { k.x = k.y = 0; k.fire = false; k.thr = b === 'kill' || b === 'after' ? .9 : .8; k.look = false; } if (b === 'rise') { const q = w.play.k ? .3 : .6; k.x *= q; k.y *= q; if (w.play.k) k.fire = false; } if (k.thr === undefined) k.thr = !w.play.off(w.foe) && w.play.mode !== 'brake' && len(sub(w.foe.pos, w.me.pos)) < 95 ? .5 : 1;      /* 推力を機体に任せている時。ふつうの戦いの加減では遅すぎて、置いていかれる */ k.msl = k.flare = false; k.easy = false; if (CODA.S.on) { k.fire = CODA.firing(); k.thr = .7; } return k; }

/* ---------- カメラ ---------- */
let skip = false;
/* ふだんの追う視点。計算は game.js に任せ、置いたカメラをそのまま受け取る。機動の間は、機体のまわりへ回り込んだカメラ(flair.js)が返るので、向きも必ずその物を使う(位置だけ使うと、機体が画面の外へ出る)。own は、機動の後に戻る先の、追う視点の向き */
const follow = (dt, snap) => { skip = true; moveCamera(dt, snap); skip = false; const q = { ...view.aim }; if (q.f !== view.f) q.own = { f: view.f, u: view.u }; return q; };
/* 絵を k だけ水平に近づける */
const level = (q, k) => { for (const e of [q, q.own]) if (e) e.u = flat(add(mul(e.u, 1 - k), mul(UP, k)), e.f); return q; };
const put = q => { const e = q.own || q; q.p[1] = Math.max(q.p[1], groundAt(q.p[0], q.p[2]) + (q.lo ?? 2.4)); view.f = e.f; view.u = e.u; aimCamera(q.p, q.f, q.u, q.fov, true); };
/* 始まりの絵。太陽を斜め前に見る、少し後ろの低い所から、ゆっくり回る */
function orbit(dt) { const v = vis(fight.me); S.a += dt; const a = 148 + 9 * Math.sin(S.a * .11), D = MIG52.dirOf(a, 3.5 + 1.2 * Math.sin(S.a * .17)), at = v.pos || fight.me.pos, p = add(mad(at, D, -15.5), [0, .2, 0]); return { p, f: norm(add(D, mul(cross(D, UP), W > H ? -.27 : .02))), u: UP, fov: wideFov(46) }; }
function cam_(dt, snap) {
  if (skip) return false; const w = fight, P = w.play; cam.pit = 0; CX = W / 2; CY = H * .5;
  if (CODA.S.on && CODA.cam(dt)) return true; if (S.shot && S.shot.cam(dt)) return true;
  if (S.state === 'cover') { put(orbit(dt)); view.shake = 0; return true; }
  if (S.dead) return fallen(dt);
  const q = follow(dt, snap); const low = P.beat === 'gorge' ? 1 : 0; S.wide += ((low ? 6.5 : 0) - S.wide) * (1 - Math.exp(-dt * 1.1)); q.fov = Math.min(84, q.fov + S.wide);
  if (S.glide > 0) { const o = orbit(dt); if (S.state === 'fly') S.glide = Math.max(0, S.glide - dt / 2.3); const k = smooth(S.glide), at = vis(w.me).pos; q.p = add(at, add(mul(sub(q.p, at), 1 - k), mul(sub(o.p, at), k))); q.f = swing(q.f, o.f, k); q.u = flat(add(mul(q.u, 1 - k), mul(o.u, k)), q.f); q.fov = lerp(q.fov, o.fov, k); }
  level(q, low ? .42 : P.beat === 'part' ? lerp(.22, .84, smooth(P.t / .5)) : .22);
  if (low) { const h = w.me.pos[1] - w.me.ground, k = clamp(1 - h / 90, 0, 1); if (k > 0) view.shake = Math.max(view.shake, .10 + .16 * k); const A = S.fall; if (A && A.t > .7 && A.t < 8) { const d = Math.abs(P.sp - MIG52.SLIDE.s); view.shake = Math.max(view.shake, clamp(1 - d / 700, 0, 1) * .55); } }
  put(q); return true;
}
/* 落とされた時。その場に残って、落ちていく機体を目で追う */
function fallen(dt) { if (S.dark || CODA.S.on) { S.dead = 0; return true; } if (!losing(S, dt, fight.me.why === 'dry' ? 1.9 : 2.5)) return true; S.dead = 0; S.eye = null; again(fight.play.from); return true; }
/* 自分が落ちる時の画。横に並んで、火を引いて前へ抜けながら落ちていくのを見る。両側が山なら後ろの上から、地面に当たった時は少し離れて見下ろす。弾が尽きただけなら、機体を見送る。K: { dead 経った秒, eye, drift, rate }。T 秒たつか、1.4秒の後に画面を触れば true */
function losing(K, dt, T) {
  const me = fight.me, at = vis(me).pos; K.dead += dt; if (!K.eye) { const F = horiz(me.f), R = cross(F, UP), low = q => groundAt(q[0], q[2]) + 9 - q[1], off = (x, y, z) => { const q = add(at, add(mul(F, x), add(mul(R, z), [0, y, 0]))); return [q[0], Math.max(q[1], q[1] + low(q)), q[2]]; }; let v = .8;
    if (me.why === 'dry') { view.f = view.fwd; K.eye = add(view.pos, add(mul(view.f, -20), [0, 4, 0])); v = .55; } else { if (me.why === 'crash') { K.eye = off(-58, 21, 20); v = 0; } else { const s = low(add(at, mul(R, 30))) > low(add(at, mul(R, -30))) ? -1 : 1; if (low(add(at, mul(R, 30 * s))) > 0) { K.eye = off(-36, 14, 0); v = .7; } else K.eye = off(17, 4, 21 * s); } view.f = norm(sub(at, K.eye)); post.cut(); } K.drift = mul(F, me.V * v); K.v = v; K.was = at; K.tap = 0; }
  const h = dt * (K.rate ?? 1); if (h > 1e-4 && K.v) { const u = mul(sub(at, K.was), 1 / h); if (len(u) < 500) K.drift = add(K.drift, mul(sub(mul(u, K.v + .06), K.drift), 1 - Math.exp(-h * 2.2))); } K.was = at; K.eye = add(K.eye, mul(K.drift, h)); K.eye[1] = Math.max(K.eye[1], groundAt(K.eye[0], K.eye[2]) + 5); put({ p: K.eye, f: swing(view.f, norm(sub(at, K.eye)), 1 - Math.exp(-dt * 8)), u: UP, fov: me.why === 'dry' ? view.fov : wideFov(44) }); return K.dead > T || K.dead > 1.4 && !!K.tap;
}
addEventListener('pointerdown', () => { for (const K of [S, typeof WAR === 'undefined' ? null : WAR.S]) if (K?.dead) K.tap = 1; }, true);

/* 最後の爆発をくぐる絵。火の中を抜けてくる所を、太陽の側で待つ。通り過ぎたら、後ろ姿を見送る */
function killShot(w) {
  const P = w.play, me = w.me, K = { t: 0, st: 0, t1: 0 }; let F = horiz(me.f), Rt = cross(F, UP), eye = null;
  K.cam = dt => {
    const dg = dt * S.rate, ball = add(P.kpos, mul(P.kvel, .62 * (1 - Math.exp(-P.t * .9)) / .9)), gap = dot(sub(ball, me.pos), F); K.ball = ball; K.t += dt;
    if (K.st === 0) { if (gap < 46 && !K.in) { K.in = 1; view.shake = 1.3; inFire(); } if (gap < -16 || P.t > 2.3) { K.st = 1; F = horiz(me.f); Rt = cross(F, UP); eye = add(add(me.pos, mul(F, 64)), add(mul(Rt, 9), [0, -2.2, 0])); post.cut(); slowTo(.24, 1.9, 2.6); reburn(ball, F, Rt); tellOut(); } else return false; }
    K.t1 += dg; const at = vis(me).pos || me.pos, past = dot(sub(at, eye), F); eye = add(eye, mul(F, me.V * dg * (past < 0 ? .34 : lerp(.34, .99, smooth(past / 62))))); eye[1] += (at[1] - 1.2 + clamp(past, 0, 60) * .05 - eye[1]) * Math.min(1, dg * 1.4);
    const n = len(sub(at, eye)), L = norm(sub(add(at, mul(F, past > 0 ? past * .5 : 2)), eye)), f = K.f = K.f ? swing(K.f, L, 1 - Math.exp(-dt * 13)) : L, fov = wideFov(past < 0 ? clamp(2 * Math.atan(8.2 / Math.max(9, n)) * 180 / PI, 14, 56) : lerp(56, 46, smooth(past / 160))); K.fov = K.fov ? K.fov + (fov - K.fov) * (1 - Math.exp(-dt * 6)) : fov; view.shake = Math.max(view.shake * .96, n < 34 && past < 18 ? .7 * (1 - n / 34) : 0);
    if (P.t > 3.9 || P.beat === 'after') { K.k = Math.min(1, (K.k || 0) + dt / 3.6); const e = smooth(K.k), D = MIG52.dirOf(119 + 5 * Math.sin(P.t * .1), 1.5), p = add(mad(at, D, -15.5 - 3 * e), add(mul(cross(D, UP), -3.2), [0, 1.5, 0])); eye = add(mul(eye, 1 - e), mul(p, e)); put({ p: eye.slice(), f: swing(f, norm(add(D, [0, -.01, 0])), e), u: UP, fov: lerp(K.fov, wideFov(46), e) }); return true; }
    put({ p: eye.slice(), f, u: UP, fov: K.fov }); return true;
  };
  return K;
}
/* 煙を引いて下りていく相手を見送る絵。追う視点から、自機の左の後ろへゆっくり下がり、능선 と自機と相手を1つの枠に入れて、相手が見えなくなった後もそのまま待つ */
function sinkShot(w) {
  const me = w.me, o = w.foe, K = { t: 0, p: sub(view.pos, vis(me).pos || me.pos), f: view.fwd, fov: camera.fov, look: null };
  K.cam = dt => {
    K.t += dt; const at = vis(me).pos || me.pos, k = smooth((K.t - .5) / 3.2), F = horiz(me.f), R = cross(F, UP), side = add(add(mul(F, -25.5), mul(R, -9.5)), [0, 5.2, 0]), q = add(mul(K.p, 1 - k), mul(side, k)), far = o.sunk ? K.last : vis(o).pos || o.pos; K.last = far;
    const a = norm(sub(add(at, mul(F, 60)), add(at, q))), b = norm(sub(far, add(at, q))), want = norm(add(mul(a, .52), mul(b, .48))); K.look = K.look ? swing(K.look, want, 1 - Math.exp(-dt * (o.sunk ? .25 : 1.5))) : want; view.shake = Math.max(0, view.shake - dt * 1.2); put({ p: add(at, q), f: swing(K.f, K.look, smooth(K.t / 2.6)), u: UP, fov: lerp(K.fov, wideFov(45), smooth(K.t / 4)) }); return true;
  };
  return K;
}
/* 숨은 끝。まず追う視点のまま、こちらの翼が傾く。次の画は雲の上。日の出の方を向いて同じ速さで進む、動かないカメラ。左のすぐそばから 미그 が、少し遅れて自機が入ってきて、前へ出ていく */
const PAIR = { cut: 4.7, end: 15.4, az: 128, look: [119, .4], fov: 36, high: 190,
  o: [[0, [-26, .6, -13]], [1.5, [6, 1.0, -13]], [3.2, [34, 1.8, -12]], [6, [62, 3.4, -9]], [12, [92, 6.0, -3]]], me: [[0, [-70, -3.4, -17]], [3.4, [-12, -3.0, -17]], [5.2, [15, -2.6, -17]], [7.6, [34, -2.0, -17]], [12, [47, -1.0, -16]]] };
function pairShot(w) {
  const me = w.me, o = w.foe, K = { t: 0, quiet: 1 }; K.cam = dt => {
    K.t += dt; if (w.play.t < PAIR.cut) return false; if (!K.at) { const A = MIG52.ARENA, X = [A.home[0], 0, A.home[2]]; airU.uSeaK.value.z = A.drift; X[1] = MIG52.topOf(X) + PAIR.high; K.at = MIG52.together(w, { X, az: PAIR.az, el: .6, V: 120 }, [[o, PAIR.o, 4.4], [me, PAIR.me, 1.8]]); K.u = 0; for (const q of [me, o]) fresh(q); wipe_(); post.cut(); }
    K.u += dt * S.rate; view.shake = 0; put({ p: K.at(K.u), f: MIG52.dirOf(PAIR.look[0] + .16 * K.u, PAIR.look[1]), u: UP, fov: wideFov(PAIR.fov) }); return true;
  }; return K;
}
const wipe_ = () => { trails = {}; soot = {}; paths = {}; bits.length = 0; };
/* 火の中。外の音をこもらせ、抜けた時に戻す */
function inFire() { if (!ac) return; const t = ac.currentTime; bus.veil?.frequency.cancelScheduledValues(t); bus.veil?.frequency.setTargetAtTime(520, t, .04); snd('boom2', { v: 1, rate: .7 }); }
const tellOut = () => { SCORE.play('out'); if (ac) { const t = ac.currentTime; bus.veil?.frequency.cancelScheduledValues(t); bus.veil?.frequency.setTargetAtTime(20000, t, .05); } snd('boom3', { v: .9, rate: .6 }); };

/* ---------- 出来事 ---------- */
function tip(k, t = 2.1) { if (S.told[k]) return; S.told[k] = 1; S.tip = { s: SAY[k], t, T: t }; }
function event(e) {
  const w = fight, P = w.play; if (e.k === 'ammo') return true; if ((P.beat === 'sign' || P.beat === 'coda') && e.on === w.foe && Math.random() < .7) return true;      // 翼の合図が、当たった火花で隠れないように
  if (e.k === 'splash') { if (P.beat === 'gorge' || P.beat === 'rise') snowAt(e.pos, e.big); return true; }
  if (e.k === 'war') return true; if (e.k !== 'k50') return false; const o = w.foe;
  if (e.what === 'beat') { const b = e.beat; if (b !== 'wait') SCORE.play(b === 'last' ? 'joust' : b); if (b === 'last' && P.spare) CODA.ready(SPARE).catch(() => {}); if (b !== 'sign') WAR.hide('rock'); if (b === 'last') S.tip = { s: SAY.drop, t: 3.4, T: 3.4 }; if (b === 'dead') { S.dead = .01; S.eye = null; slowTo(.4, 1.2, .3); root.classList.add('quiet'); COMM.clear(); COMM.fail(...LOST(w), 3.4); } if (b === 'kill') { S.tip = null; root.classList.add('quiet'); } if (b === 'after') { S.state = 'end'; setTimeout(() => { if (S.state === 'end') $('ffEnd').hidden = false; }, 1500); } }
  else if (e.what === 'low') COMM.note(`탄 ${e.n}발 남음`, '원이 금색일 때 쏜다');
  else if (e.what === 'by') { passBy(o); if (e.near) { view.shake = Math.max(view.shake, 1.05); if (P.beat === 'in') slowTo(.42, .40, .5); } }
  else if (e.what === 'come') { fresh(o); }
  else if (e.what === 'run') fresh(o);
  else if (e.what === 'ring') { S.ringT = 0; if (e.shape === 'duel') tip('first', 1.7); else if (e.shape === 'head') ; else if (P.beat === 'last') ; else if (!S.told.dodge) tip('dodge', 2.4); else if (!S.used) tip('move', 2.2); }
  else if (e.what === 'shot') { S.warn = .5; S.pop = { t: 0, ok: e.lv > 1, r: S.ring }; if (e.id) S.used = 1; if (e.lv > 1) { view.shake = Math.max(view.shake, .5); shot(1200, .14, .5); try { navigator.vibrate?.(14); } catch {} } }
  else if (e.what === 'broke') { S.pop = { t: 0, ok: 1, r: 0 }; shot(1200, .14, .5); }
  else if (e.what === 'only') { if (!S.tip || S.tip.s !== SAY.drop) S.tip = { s: SAY.drop, t: 2.2, T: 2.2 }; }
  else if (e.what === 'slowed') S.tip = null;
  else if (e.what === 'over') { passBy(o); view.shake = Math.max(view.shake, .9); }
  else if (e.what === 'duck') spray(o.pos, o.f, o.V, .55);
  else if (e.what === 'breach') { spray(o.pos, o.f, o.V, 1); snd('far1', { v: .55, rate: .8, wait: .3 }); }
  else if (e.what === 'white') S.white = Math.min(1, S.white + (S.dt || 0) * 5);
  else if (e.what === 'spent') { torn(o); torn(o); S.tip = null; }
  else if (e.what === 'felled') { S.shot = sinkShot(w); S.shot.quiet = 1; S.state = 'coda'; S.tip = S.pop = null; root.classList.add('quiet'); S.wake = { T: [], at: 0, t: 0 }; SCORE.cut(); snd('hit3', { v: .8, rate: .62 }); snd('tink2', { v: .5, rate: .6, wait: .05 }); struck(o); }
  else if (e.what === 'part') { S.shot = pairShot(w); S.state = 'coda'; S.tip = S.pop = null; WAR.hide('rock'); root.classList.add('quiet'); SCORE.stop(1.1); }
  else if (e.what === 'read') S.tip = { s: SAY.read, t: 1.9, T: 1.9 };
  else if (e.what === 'narrow') say($k(SAY.narrow), GOLD, 1.8);
  else if (e.what === 'tight') { S.used = 1; note = null; shot(1500, .05, .5); }
  else if (e.what === 'brake') { if (S.told.slow) S.cry = { s: $t('rush_1'), t: 1.5 }; tip('slow', 2.4); snd('rip', { at: o.pos, v: .35, rate: .7 }); }
  else if (e.what === 'torn') { torn(o); if (S.told.shoot !== 2) S.told.shoot = 2; }
  else if (e.what === 'scrape') { snowAt(e.pos, 6); view.shake = Math.max(view.shake, .95); snd('crash', { v: .5, rate: 1.25 }) || shot(300, .3, 1.2); flash = Math.min(1, flash + .3); }
  else if (e.what === 'slide') { avalanche(); tip('right', 3.2); }
  else if (e.what === 'powder') { S.white = Math.max(S.white, .7); view.shake = 1; }
  else if (e.what === 'enter') { S.white = 1; view.look = 0; o.nose = o.f; fresh(o); fresh(w.me); moveCamera(0, true); post.cut(); if (e.arch) hang(e.arch); }
  else if (e.what === 'cut') { fresh(o); fresh(w.me); moveCamera(0, true); post.cut(); }
  else if (e.what === 'joust') { if (!e.cont) fresh(o); if (!S.hang) S.hang = { T: [], gap: 1 }; }
  else if (e.what === 'kill') { S.shot = killShot(w); S.shot.pace = clamp((len(sub(o.pos, w.me.pos)) / 255 - .06) / 2.0, .16, .62); burstBig(o); }
  return true;
}
/* 位置を置き直した後、なめらかにつなぐための前のコマを捨てる */
function fresh(o) { showPlane(o.slot, o, 0, true); trails[o.slot] = []; soot[o.slot] = []; paths[o.slot] = []; }

/* ---------- 音 ---------- */
function passBy(o) { if (!ac || !prefs.loud) return; const c = sndClip(sndEng(o.type), 'pass'); if (!c) return; const s = ac.createBufferSource(), v = gain(1.0, bus.fx); s.buffer = c.buf; s.playbackRate.value = .90 + .08 * Math.random(); s.connect(v); s.start(ac.currentTime, c.a + Math.max(0, c.at - .55)); s.onended = () => v.disconnect(); }
/* 低い地鳴り。雪崩の間 */
function rumble(T, v) { if (!ac || !prefs.loud) return; const t = ac.currentTime, g = gain(.0001, bus.fx), a = filt('lowpass', 150, .7, g), b = filt('bandpass', 620, .4, gain(.22, g)), s = loop(bus.noise, a), q = ac.createBufferSource(); q.buffer = bus.noise; q.loop = true; q.playbackRate.value = .37; q.connect(b); q.start(); g.gain.exponentialRampToValueAtTime(v, t + 1.1); g.gain.setValueAtTime(v, t + T * .5); g.gain.exponentialRampToValueAtTime(.001, t + T); s.stop(t + T); q.stop(t + T); q.onended = () => g.disconnect(); }

/* ---------- 雪と火 ---------- */
/* 日なたの雪と、日陰の雪の色 */
const snowCol = (p, k = 1) => { const s = PEAKS.sunlit(p); return [lerp(.86, 1.50, s) * k, lerp(.93, 1.38, s) * k, lerp(1.06, 1.24, s) * k]; };
/* やわらかい煙の粒(war/powder.webp)。r から grow だけ広がって消える */
const soft = (p, v, r, o) => bit({ p, v, r, grow: r * 4, life: 1.6, a: .5, drag: 1.4, ...o });
function snowAt(p, big) { const n = few ? 1 : 2, q = [p[0], groundAt(p[0], p[2]) + .8, p[2]], k = Math.sqrt(big + .5); for (let i = 0; i < n; i++) soft(q, [rand(-4, 4), rand(4, 13) * k, rand(-4, 4)], rand(1.4, 2.2) * k, { grow: rand(5, 9) * k, life: rand(.7, 1.4), col: snowCol(q), a: .42, drag: 2.0, fall: 5 }); }
/* 低く飛ぶ機体が、雪面から巻き上げる煙。1つずつの形が見えないよう、薄く大きい粒を重ねる */
function wash(o, dt) {
  if (o.sunk || !o.alive) return; const h = o.pos[1] - groundAt(o.pos[0], o.pos[2]); if (h > 72 || h < 0) return; const k = smooth((72 - h) / 50), R = cross(horiz(o.f), UP); o.snowT = (o.snowT || 0) + dt * o.V / (few ? 13 : 7) * (.3 + .7 * k);
  while (o.snowT > 1) { o.snowT--; const w = rand(-1, 1), p = add(mad(o.pos, o.f, -rand(4, 34)), mul(R, w * (5 + h * .16))); p[1] = groundAt(p[0], p[2]) + 1.4; soft(p, add(mul(o.f, o.V * rand(.16, .34)), add(mul(R, w * rand(3, 9)), [0, rand(3, 9) * (.35 + k), 0])), rand(5, 8), { grow: rand(14, 26) * (.5 + .6 * k), life: rand(1.6, 3.0), col: snowCol(p), a: (.05 + .17 * k) * (few ? 1.5 : 1), drag: 1.1 }); }
}
/* 傷んだ相手が引く煙。はじめは白い蒸気、深手ほど黒く太い */
function trailOf(o, P, dt) {
  if (P.beat === 'fall' || P.beat === 'part' && P.k || CODA.S.on && CODA.id !== 'film') return; if (o.sunk || !o.alive || P.armor > 64.5 || S.hang && (P.beat === 'joust' || P.beat === 'rise' && P.k)) return; const thin = P.beat === 'last' || P.beat === 'sign' || P.beat === 'part' || CODA.S.on; if (thin) { o.puffT = (o.puffT || 0) + dt * o.V / 4.4; const v = vis(o); while (o.puffT > 1) { o.puffT--; const p = local(v, [-5.2, .1, 0]), q = lerp(.72, 1.1, PEAKS.sunlit(p)); soft(p, mul(o.f, o.V * .05), rand(.24, .34), { grow: rand(1.0, 1.7), life: rand(.7, 1.1), col: [.86 * q, .84 * q, .84 * q], a: .17, drag: 1.2 }); } return; } const arc = o.rail?.k === 'soar' ? 1 : 0, k = Math.max(P.armor > 40 ? 0 : P.armor > 28 ? .5 : 1, arc ? .8 : 0), v = vis(o), z = v.k || 1; o.puffT = (o.puffT || 0) + dt * o.V / (few ? 11 : 5); const n = Math.min(12, o.puffT | 0); o.puffT -= n;
  for (let i = 0; i < n; i++) { const p = mad(local(v, [-4.6, .1, 0]), o.f, -o.V * dt * i / n), s = PEAKS.sunlit(p), g = lerp(.78, .085, k ** .7), q = lerp(.62, 1, s); soft(add(p, mul(anyDir(), .3)), add(mul(o.f, o.V * .06), mul(anyDir(), 1.6)), rand(.7, 1.0) * (.8 + k * .5) * Math.sqrt(z), { grow: rand(3.6, 6.4) * (.6 + k * .7) * (1 + .35 * arc), life: rand(1.2, 2.2) * (.7 + .6 * k) * (1 + 1.5 * arc), col: [g * q, g * lerp(.70, 1, s), g * lerp(.86, 1, s)], a: lerp(.30, .66, k), drag: 1.2 }); }
}
/* 当たった後に引く、細く長く残る煙。はじめは白く、すぐ灰色に。風で少し流れながら広がる */
function thread(o, dt) {
  const W = S.wake; if (!W) return; W.t += dt; if (!o.sunk) { const v = vis(o), z = v.k || 1, p = local(v, [-4.7, .1, 0]), L = W.T[W.T.length - 1]; if (!L || len(sub(L.p, p)) > (few ? 7 : 3.4)) W.T.push({ p, t: 0, k: Math.random() * 4 | 0, r: Math.random() * 6.28, j: rand(.88, 1.14), d: [rand(-.3, .3), rand(-.1, .3), rand(-.3, .3)], b: W.t }); }
  let b = null; for (const q of W.T) {
    q.t += dt; q.p = add(q.p, mul(add(q.d, [1.6, .10, .8]), dt)); const s = PEAKS.sunlit(q.p), dk = smooth(q.b / 1.8), g = lerp(.80, .40, dk) * lerp(1, 1.2, smooth(q.t / 7)), c = lerp(.60, 1.10, s), a = Math.min(1, q.t * 4) * (1 - smooth((q.t - 3) / 10)), r = .55 + 1.75 * Math.pow(q.t, .60), C = [g * c, g * lerp(.76, 1, s), g * lerp(.95, .97, s)];
    fx.puff(q.p, r * 1.5 * q.j, q.k, q.r + q.t * .08, C, a * .20, 0, 0); if (b) fx.streak(q.p, b.p, r * .9, 2, C.map(v => v * .8), Math.min(a, b.a) * .30); b = { p: q.p, a };
  }
}
/* 正面の一騎打ちの間に相手が引く煙。空に長く残って、来た道と、雲へ消えた所を見せる。1節ずつ、古いほど太く薄く、風で崩れていく */
const LIFE = 17, node = (p, t = 0) => ({ p, t, k: Math.random() * 4 | 0, r: Math.random() * 6.28, j: rand(.82, 1.2), d: [rand(-1, 1), rand(-.5, .8), rand(-1, 1)] });
/* 決めた線に沿って、もう引き終わった煙を置く。K は古い方から */
function hang(K) { const T = [], cr = (a, b, c, d, t) => a.map((_, i) => .5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t * t * t)), n = K.length - 1, L = []; for (let i = 0; i < n; i++) for (let j = 0; j < 40; j++) L.push(cr(K[Math.max(0, i - 1)], K[i], K[i + 1], K[Math.min(n, i + 2)], j / 40)); let all = 0; for (let i = 1; i < L.length; i++) all += len(sub(L[i], L[i - 1])); let run = 0, at = 0; for (let i = 1; i < L.length; i++) { const l = len(sub(L[i], L[i - 1])); run += l; at += l; if (at >= (few ? 30 : 19)) { at = 0; const u = 1 - run / all; T.push(node(L[i], .3 + 8.5 * u)); } } S.hang = { T, gap: 1 }; }
function ribbon(o, P, dt) {
  const H = S.hang; if (!H) return; const on = (P.beat === 'joust' || P.beat === 'rise' && P.k) && !o.sunk && o.alive && !(o.rail?.up); if (on) { const p = local(vis(o), [-5.4, .1, 0]), L = H.T[H.T.length - 1], gap = clamp(len(sub(p, view.pos)) * .012, few ? 14 : 8.5, 34); if (!L || H.gap || len(sub(L.p, p)) > gap) { const q = node(p); q.cut = H.gap && !(L && len(sub(L.p, p)) < 260) ? 1 : 0; H.T.push(q); H.gap = 0; } } else H.gap = 1;
  if (H.T.length > (few ? 210 : 430)) H.T.splice(0, H.T.length - (few ? 210 : 430)); while (H.T.length && H.T[0].t > LIFE) H.T.shift(); if (!H.T.length && P.beat !== 'joust' && P.beat !== 'rise') { S.hang = null; return; }
  let b = null; const hurt_ = smooth((52 - P.armor) / 40); for (const q of H.T) {
    q.t += dt; q.p = add(q.p, mul(add(mul(q.d, .55 + .10 * q.t), [2.2, .2, 1.1]), dt)); const s = PEAKS.sunlit(q.p), z = len(sub(q.p, view.pos)), g = lerp(.20, .12, hurt_) * lerp(1, 1.5, smooth(q.t / 9)), c = lerp(.62, 1.05, s), a = Math.min(1, q.t * 6 + .15) * (1 - smooth((q.t - 7) / (LIFE - 7))), r = Math.max(1.0 + 2.6 * Math.pow(q.t, .66), z * .0036 * smooth((q.t + .4) / 1.6)), C = [g * c, g * lerp(.78, .97, s) * c, g * lerp(1.0, .93, s) * c];
    if (b && !q.cut) { const n = len(sub(q.p, b.p)); fx.streak(q.p, b.p, r * 1.05, 2, C, Math.min(a, b.a) * .80); if (n < 60) fx.puff(add(mul(q.p, .5), mul(b.p, .5)), r * 1.6 * q.j, q.k, q.r + q.t * .06, C, a * .46, 0, 0); } b = { p: q.p, a };
  }
}
/* 雲の面を破る所。白いしぶきが機体に引かれて立ち、ゆっくり崩れる */
function spray(p, f, V, k) {
  const at = [p[0], PEAKS.top(p[0], p[2]), p[2]], F = horiz(f), up = f[1] > 0 ? 1 : .35, col = q => { const s = PEAKS.sunlit(q); return [lerp(.80, 1.30, s), lerp(.80, 1.16, s), lerp(.88, 1.02, s)]; };
  for (let i = 0; i < (few ? 16 : 34) * k; i++) { const u = Math.random(), a = rand(0, 6.28), w = rand(2, 13) * (1.1 - u * .6), q = add(at, add(mul(F, u * 34 + Math.cos(a) * w), [Math.cos(a) * w, rand(-9, 5) + u * 30 * up, Math.sin(a) * w])); soft(q, add(mul(f, V * rand(.10, .34) * (.4 + u)), [rand(-7, 7), rand(2, 12) * up, rand(-7, 7)]), rand(5, 11) * (1.15 - .5 * u) * (.7 + .3 * k), { grow: rand(16, 34) * (1.1 - .5 * u), life: rand(2.2, 4.6), col: col(at), a: rand(.34, .62) * (few ? 1.25 : 1), drag: 1.3, fall: 2.2 }); }
}
/* 傷んだ自機が、腹の冷却器から引く蒸気と煙。後ろから見る絵をふさがないよう、機体の下へ流す */
function hurt(o, v, dt) {
  const sick = clamp(Math.max(o.fire ? 1 : 0, (.62 - o.fit.engine) * 2, (56 - o.hp) / 50), 0, 1); if (sick <= 0 || o.sunk) return; o.puffT = (o.puffT || 0) + dt * o.V / (few ? 7 : 3.6); const n = Math.min(10, o.puffT | 0), g = lerp(.80, .30, sick); o.puffT -= n;
  for (let i = 0; i < n; i++) { const p = mad(local(v, [-2.1, -.95, rand(-.15, .15)]), o.f, -o.V * dt * i / n), s = PEAKS.sunlit(p), q = lerp(.62, 1.05, s); soft(p, add(mul(o.f, o.V * .05), add(mul(anyDir(), .9), [0, -1.2, 0])), rand(.30, .46), { grow: rand(2.2, 4.2) * (.8 + .5 * sick), life: rand(.9, 1.7), col: [g * q, g * lerp(.72, 1, s), g * lerp(.88, 1, s)], a: lerp(.20, .42, sick), drag: 1.1 }); }
}
/* 左の斜面から落ちる雪崩。先頭の位置と高さは ace.js の FRONT。ここでは、その中を満たす雪煙の粒を並べる */
function avalanche() {
  const n = few ? 44 : 96, L = []; for (let i = 0; i < n; i++) { const s = MIG52.SLIDE.s + rand(-1, 1) * rand(60, 215), c = PEAKS.at(s), u = Math.random() ** .75; L.push({ p: c.p, r: c.r, u, t0: rand(0, 1.5) * (1.1 - u * .55) + Math.abs(s - MIG52.SLIDE.s) / 260, k: rand(.62, .95), R: rand(24, 50), h: Math.random(), rot: rand(0, 6.28), spin: rand(-.22, .22), f: rand(20, 27), j: rand(-50, 40), w: rand(0, 1.4) }); } S.fall = { t: 0, L }; rumble(8.5, .9);
}
function slide(dt) {
  const A = S.fall; if (!A) return; A.t += dt; if (A.t > 12.5) { S.fall = null; return; } const F = MIG52.FRONT(A.t);
  for (const q of A.L) { const a = A.t - q.t0; if (a <= 0) continue; const e = smooth(a * q.k * .62), x = lerp(-455 + q.j, lerp(-350, F.x - 8, q.u), e), P = add(q.p, mul(q.r, x)), g = groundAt(P[0], P[2]), r = lerp(12, q.R, e) * (1 + a * .06); P[1] = g + r * .34 + q.h * F.top * .72 * e * (1.12 - q.u * .55) + 3 * Math.sin(a * 1.7 + q.rot); fx.puff(P, r, q.f & 3, q.rot + a * q.spin, snowCol(P, .86 + .22 * q.h), .95 * Math.min(1, a * 2.4) * (1 - smooth((A.t - 7.2 - q.w) / 3.6)), 0, 0); }
  if (A.t < 5.2) { A.e = (A.e || 0) + dt * (few ? 18 : 46); while (A.e > 1) { A.e--; const s = MIG52.SLIDE.s + rand(-190, 190), c = PEAKS.at(s), P = add(c.p, mul(c.r, F.x + rand(-18, 8))); P[1] = groundAt(P[0], P[2]) + 2; soft(P, add(mul(c.r, rand(14, 40)), [0, rand(6, 22), 0]), rand(4, 8), { grow: rand(14, 30), life: rand(1.4, 2.6), col: snowCol(P), a: .8, drag: 1.0, fall: 4 }); } }
}
/* とどめの一撃。炎も爆発も無く、外板が2、3枚めくれて、短い煙が出るだけ */
function struck(o) { const v = vis(o), V = mul(o.f, o.V), p = local(v, [-1.6, .25, .3]); for (let i = 0; i < 4; i++) WRECK.shard(p, add(mul(V, rand(.80, .92)), mul(anyDir(), rand(5, 13))), rand(.25, .6), [.60, .61, .62], 0); for (let i = 0; i < (few ? 4 : 8); i++) soft(add(p, mul(anyDir(), .5)), add(mul(V, rand(.55, .85)), mul(anyDir(), 4)), rand(.35, .7), { grow: rand(2, 4), life: rand(.7, 1.4), col: [.42, .40, .39], a: .34, drag: 1.6 }); }
/* 傷が深くなった節目。破片と、短い炎 */
function torn(o) { const v = vis(o), V = mul(o.f, o.V), p = local(v, [rand(-2.5, .5), .1, rand(-1.2, 1.2)]); for (let i = 0; i < (few ? 3 : 7); i++) WRECK.shard(p, add(mul(V, rand(.72, .9)), mul(anyDir(), rand(9, 24))), rand(.25, .8), [.55, .56, .57], Math.random() < .5 ? .8 : 0); bit({ p, v: mul(V, .9), r: 2.2, grow: 5, life: .11, col: [1, .82, .52], a: .95, glow: 1 }); for (let i = 0; i < 5; i++) boom(add(mad(p, o.f, -i * 1.3), mul(anyDir(), .8)), add(mul(V, .86 - i * .05), mul(anyDir(), 9)), rand(.7, 1.4), { grow: rand(1.6, 3.2), life: rand(.20, .38), f0: rand(1, 4), f1: 17, fire: 1.3, a: .95, drag: 1.8 }); for (let i = 0; i < (few ? 5 : 9); i++) soft(add(p, mul(anyDir(), 1)), add(mul(V, rand(.35, .75)), mul(anyDir(), 8)), rand(.8, 1.5), { grow: rand(4, 8), life: rand(.9, 1.8), col: [.095, .088, .082], a: .62, drag: 1.8 }); snd('boom2', { at: o.pos, v: .55, rate: 1.25 }); HITFX.S.kind = 1; HITFX.S.mark = HITFX.S.span = .45; }
/* 雪の上に落ちた時。火は地面から上へ、雪は外へ広がる */
function smash(p, H) {
  GLIM.flash(p, H, 1.2); for (let i = 0; i < (few ? 7 : 12); i++) { const a = rand(0, 6.28), r = rand(0, 8), c = Math.cos(a), z = Math.sin(a), w = rand(4, 13); boom(add(p, [c * r, rand(5, 13), z * r]), add(mul(H, rand(.4, 1.3)), [c * w, rand(8, 20), z * w]), rand(5, 8.5), { grow: rand(5, 10), life: rand(1.2, 2.1), wait: rand(0, .1), fire: 1.1, a: .97, drag: 1.1 }); }
  for (let i = 0; i < (few ? 9 : 18); i++) { const a = rand(0, 6.28), c = Math.cos(a), z = Math.sin(a), w = rand(12, 34); soft(add(p, [c * 3, 1, z * 3]), add(mul(H, .6), [c * w, rand(8, 26), z * w]), rand(2.5, 5), { grow: rand(10, 20), life: rand(1.3, 2.4), col: snowCol(p), a: .8, drag: 1.7, fall: 7 }); }
  for (let i = 0; i < (few ? 4 : 8); i++) boom(add(p, [rand(-5, 5), rand(8, 15), rand(-5, 5)]), add(mul(H, .5), [rand(-3, 3), rand(9, 18), rand(-3, 3)]), rand(5, 8), { grow: rand(10, 18), life: rand(2.2, 3.4), f0: rand(23, 28), fire: 0, wait: rand(.15, .5), col: [.05, .047, .044], a: .85, drag: .8 });
  for (let i = 0; i < 34; i++) { const d = anyDir(); bit({ line: 1, p, v: add(mul(H, .8), mul([d[0], Math.abs(d[1]) + .15, d[2]], rand(30, 95))), r: .14, life: rand(.4, 1.5), col: [1, .66, .28], a: 1, fall: 9.8, drag: .6 }); }
}
/* 最後の爆発 */
function burstBig(o) {
  const p = o.pos, V = mul(o.f, o.V * .62); GLIM.flash(p, V, 3.4); S.glow = { p, v: V, t: 0 };
  bit({ p, v: V, r: 34, grow: 46, life: .045, col: [1, .88, .66], a: .9, glow: 1 }); bit({ ring: 1, p, v: [0, 0, 0], r: 8, grow: 430, life: .85, a: 1, drag: 0 }); craft[fight.me.slot].leaks = [];
  boom(p, V, 32, { grow: 30, life: 3.6, fire: 1.3, a: .98 }); { const n = few ? 6 : 10, z0 = Math.random() * 6.28; for (let i = 0; i < n; i++) { const z = 1 - 2 * (i + .5) / n, q = z0 + i * 2.39996, r = Math.sqrt(1 - z * z), d = [Math.cos(q) * r, z * .8, Math.sin(q) * r], k = Math.random(); boom(mad(p, d, 13 + 9 * k), mad(V, d, 20 + 34 * k), rand(17, 29), { grow: rand(17, 32), life: rand(2.5, 3.9), wait: k * .14, fire: 1.25, a: .98, drag: 1.0 }); } }
  S.chips = []; for (let i = 0; i < (few ? 9 : 20); i++) { const d = norm(add(anyDir(), [0, .3, 0])); S.chips.push({ p: mad(p, d, 7), v: mad(V, d, rand(50, 165)), T: [], t: 0, at: 0, life: rand(2.0, 3.8), w: rand(.5, 1.15) }); }
  for (let i = 0; i < 56; i++) bit({ line: 1, p, v: mad(V, anyDir(), rand(50, 240)), r: .22, life: rand(.7, 2.4), col: [1, .66, .28], a: 1, fall: 9.8, drag: .45 });
  view.shake = Math.max(view.shake, 1.2); for (const [n, wait, rate, v] of [['boom1', 0, .72, 1.3], ['boom2', .05, .58, 1.2], ['rip', .03, .8, .8], ['far1', .35, .8, 1.5]]) snd(n, { at: p, wait, rate, v });
}
/* 燃えながら弧を描く破片と、その後ろの煙の帯 */
function chips(dt) {
  if (!S.chips) return; let live = 0; for (const c of S.chips) {
    c.t += dt; const on = c.t < c.life; if (on) { const q = Math.exp(-.42 * dt); c.v = [c.v[0] * q, c.v[1] * q - 9.8 * dt, c.v[2] * q]; c.p = mad(c.p, c.v, dt); if ((c.at -= dt) <= 0) { c.at = few ? .09 : .055; c.T.push({ p: c.p, t: 0, d: mul(anyDir(), 1.1) }); } } for (const q of c.T) { q.t += dt; q.p = mad(q.p, q.d, dt); } while (c.T.length && c.T[0].t > 2.3) c.T.shift(); if (on || c.T.length) live = 1;
    let a = on ? { p: c.p, t: 0 } : null; for (let i = c.T.length - 1; i >= 0; i--) { const q = c.T[i]; if (a) { const t = (q.t + a.t) / 2; fx.streak(q.p, a.p, c.w * (.4 + t * 1.9), 2, [.115, .105, .10], .85 * S.glare * (1 - t / 2.3) ** 1.3); if (t < .22) fx.streak(q.p, a.p, c.w * (.7 - t * 1.6), 0, [1, .50, .14], .8 * (1 - t / .22)); } a = q; }
    if (on) fx.puff(c.p, c.w * 2.4, 0, 0, [1, .60, .24], .9 * (1 - c.t / c.life), 1, 1);
  } if (!live) S.chips = null;
}
/* 火の手をもう1度上げる。抜けてくる絵の、後ろの景色になる */
function reburn(ball, F, R) { for (let i = 0; i < (few ? 9 : 20); i++) { const p = add(ball, add(mul(F, rand(-46, 14)), add(mul(R, rand(-62, 62)), [0, rand(-36, 38), 0]))); boom(p, mul(anyDir(), 9), rand(9, 21), { grow: rand(9, 18), life: rand(1.6, 2.8), f0: rand(2, 11), fire: rand(.9, 1.3), a: .97, drag: .8 }); } for (let i = 0; i < (few ? 5 : 11); i++) { const p = add(ball, add(mul(F, rand(-30, 20)), add(mul(R, rand(-66, 66)), [0, rand(-30, 44), 0]))); boom(p, mul(anyDir(), 7), rand(10, 20), { grow: rand(9, 16), life: rand(2.2, 3.4), f0: rand(24, 29), fire: 0, col: [.05, .046, .043], a: .92, drag: .8 }); } }
/* くぐり抜けた機体にまとわりつく煙 */
function shed(w, dt) { const K = S.shot; if (!K || K.st !== 1 || K.t1 > 1.5) return; const me = w.me, a = 1 - K.t1 / 1.5; K.e = (K.e || 0) + dt * (few ? 30 : 60); while (K.e > 1) { K.e--; const p = add(mad(me.pos, me.f, rand(-9, 2)), mul(anyDir(), rand(.5, 5.5))); boom(p, mul(me.f, me.V * rand(.30, .75)), rand(1.2, 2.6), { grow: rand(5, 11), life: rand(.5, 1.2), f0: rand(12, 22), fire: Math.random() < .3 * a ? .9 : 0, col: [.05, .046, .043], a: .5 * a, drag: 1.7 }); } }
const VIEW = { sees(o) { const p = spot(vis(o).pos || o.pos); return p.on && p.x > -40 && p.x < W + 40 && p.y > -40 && p.y < H + 40; }, paint(w) {
  const P = w.play, dt = S.dt || 0; GLIM.sky.length = 0; if (S.glow) { const q = S.glow; q.t += dt; q.p = mad(q.p, q.v, dt); if (q.t > 2.5) S.glow = null; else { const k = Math.exp(-q.t * 1.9) * smooth(q.t / .05); GLIM.sky.push({ p: q.p, s: 5e6 * k, c: [1, .60, .28], w: 900 }); wxU.uFl.value.set(q.p[0], q.p[1], q.p[2], 1.1 * k); } }
  { const K = S.shot, to = K && K.in && K.st === 0 ? 0 : 1; S.glare += (to - S.glare) * Math.min(1, (S.real || 0) * (to ? 6 : 14)); } if (YANG.S.on) S.glare = 0; if (P.beat === 'gorge' || P.beat === 'rise') { wash(w.foe, dt); wash(w.me, dt); } slide(dt); chips(dt); shed(w, dt); trailOf(w.foe, P, dt); ribbon(w.foe, P, dt); thread(w.foe, dt); if (w.foe.alive) { for (const k in w.foe.fit) w.foe.fit[k] = 1; w.foe.fire = 0; w.foe.hp = 100; }
  if (P.beat === 'dive' && w.foe.alive && !w.foe.sunk && P.t < 1.2 && Math.random() < dt * 30) boom(vis(w.foe).pos, mul(w.foe.f, w.foe.V * .7), 1.6, { grow: 5, life: .6, f0: 6, f1: 28, fire: 1, a: .9, drag: 1.4 });
} };

/* ---------- 画面の字と印 ---------- */
function hud() {
  if (S.dark) return;
  if (CODA.S.on) return CODA.hud(); const w = fight, P = w.play, me = w.me, o = w.foe, dt = S.real || 0; hazeOver(w, dt); if (S.state !== 'cover') { COMM.top(dt); COMM.subtitle(H - (H < 480 ? 28 : 46)); } if (P.beat === 'part' && P.t < PAIR.cut) WAR.tag({ o, s: '형', a: smooth((P.t - 1.5) / .7), on: 1 }); ask_(P); if (S.state !== 'fly' || P.beat === 'dead' || P.beat === 'kill') { S.shown = 0; HITFX.S.word = null; if (P.beat === 'kill') HITFX.S.mark = 0; HITFX.draw(); return; } S.shown = Math.min(1, S.shown + dt * 1.6); g.globalAlpha = S.shown; const off = P.off(o) || Math.max(smooth(S.white), S.whiteK) > .72;      // 雲の中では、相手の印も消す
 
  if (!FLAIR.aside) sight(me, off ? null : o); if (!off && P.beat !== 'in') point(me, o); bar(P, dt); drawBody(me); ring(P, me, dt); cry(o, off, dt); const B = COMM.S.ban; if (FLAIR.busy()) { if (!(B && B.t < B.T - .14)) FLAIR.draw(W / 2, H < 480 ? S.back ? 66 : 53 : 84); } else if (!S.tip) line_(me); drawMoves(me); WAR.keyLine(P, dt, S.shown); g.globalAlpha = S.shown; if (mayDive()) cueDive(dt);
  if (S.tip && FLAIR.busy() && S.tip.T < 2.6) S.tip = null; if (S.tip && !FLAIR.busy()) { const q = S.tip; q.t -= dt; const a = clamp(q.t / .35, 0, 1) * clamp((q.T - q.t) / .18, 0, 1); if (q.t <= 0) S.tip = null; else { g.globalAlpha = a; text($k(q.s), W / 2, H * .235, 20, { b: 1, f: KR }); if (q.s === SAY.right) for (let i = 0; i < 3; i++) { g.globalAlpha = a * (.35 + .65 * (Math.sin(clock * 9 - i * 1.1) > 0)); arrow(W * .66 + i * 26, H * .46); } } }
  g.globalAlpha = 1; HITFX.S.word = null; HITFX.draw(); if (P.mode === 'past' && P.ft > .3 && P.beat === 'one' && !S.told.shoot) tip('shoot', 2.4);
}
/* 相手が翼を傾け終わって、まだ1発も当てていない時だけ、'날개 흔들기' を出す */
function ask_(P) { const R = MIG52.ROCK, on = P.spare && S.state === 'fly' && P.beat === 'sign' && fight.foe.rail?.k !== 'soar' && P.t > R.from + R.one * R.n + .3; if (P.beat === 'sign' && P.t < .3) S.hits0 = P.hits; if (on && P.hits === S.hits0) { if (!S.ask) { S.ask = 1; WAR.btn('rock', '날개 흔들기', { icon: 'rock', at: 'mid', key: 'KeyR', go() { if (MIG52.answer(fight)) WAR.hide('rock'); } }); } } else if (S.ask) { S.ask = 0; WAR.hide('rock'); } }
addEventListener('keydown', e => { if (S.ask && e.code === 'KeyR' && !e.repeat) WAR.press('rock'); });
const arrow = (x, y) => { for (const [k, c] of [[8, 'rgba(4,14,32,.45)'], [4.4, '#fff']]) { g.strokeStyle = c; g.lineWidth = k; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - 8, y - 17); g.lineTo(x + 8, y); g.lineTo(x - 8, y + 17); g.stroke(); } };
/* 照準の輪。相手に重ねて撃つ。当たる所に来ると金色。弾が無い時は、背後に張り付いている間だけ金色になり、外側の弧がたまる(play.press)。機動のカメラが横や前に回っている間は出さない */
function sight(me, foe) {
  if (FLAIR.aside) return; const s = foe && foe.alive ? aimAt(me, foe, 0) : null, near = s && s.r < 1200 && s.off < .8, p = near ? spot(add(vis(foe).pos, mul(sub(me.nose, s.a), s.r))) : spot(mad(vis(me).pos, vis(me).n, 900)); if (!p.on) return; const dry = !me.ammo && me.guns.length, q = dry && fight.play.press, ok = near && (dry ? q && q.on : s.err < me.p.sight.gate / s.r + .003 && s.r < me.p.sight.v * 1.02), R = near ? clamp(wingOf(foe) * .55 * focal() / p.z, 17, 74) + 5 : 22, col = ok ? '#ffc61a' : 'rgba(255,248,232,.92)';
  S.R = S.R ? S.R + (R - S.R) * .2 : R; arcAt(p.x, p.y, S.R, 0, 6.3, ok ? 5 : 4, 'rgba(4,14,32,.34)'); arcAt(p.x, p.y, S.R, 0, 6.3, hitMark > 0 ? 3.4 : ok ? 2.5 : 1.6, col); g.fillStyle = col; g.beginPath(); g.arc(p.x, p.y, 1.9, 0, 7); g.fill(); if (dry) { if (near && q && q.k > .02) for (const [w, c] of [[6, 'rgba(4,14,32,.4)'], [3.4, '#ffc61a']]) arcAt(p.x, p.y, S.R + 7, -PI / 2, -PI / 2 + Math.min(1, q.k) * 2 * PI, w, c); } else if (ok) GRIP.cueShoot(); if (HITFX.S.kind < 2 && fight.play.beat !== 'sign') HITFX.mark?.(p.x, p.y);
}
/* 相手が画面の外にいる時の矢印。撃ってくる間は赤い。画面の中でも、遠くて見えにくい時は四隅の印で囲む */
function point(me, o) { S.warn = Math.max(0, (S.warn || 0) - (S.real || 0)); const p = spot(vis(o).pos); if (p.on && p.x > 0 && p.x < W && p.y > 0 && p.y < H) { const r = len(sub(o.pos, me.pos)), k = smooth((r - 560) / 260); if (k > 0) { const z = 13, l = 5; g.save(); g.globalAlpha *= k; for (const [w, c] of [[3.4, 'rgba(4,14,32,.4)'], [1.6, '#fff']]) for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { line(p.x + i * z, p.y + j * z, p.x + i * (z - l), p.y + j * z, w, c); line(p.x + i * z, p.y + j * z, p.x + i * z, p.y + j * (z - l), w, c); } g.restore(); } return; } const e = edgeOf(p, 34, 76, H - (COMM.S.cur ? 68 : 34)), hot = S.warn > 0; g.save(); g.translate(e.x, e.y); g.rotate(e.a); const k = hot ? 1.35 : 1; g.scale(k, k); g.strokeStyle = 'rgba(4,14,32,.45)'; g.fillStyle = hot ? '#ff4a52' : 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(11, 0); g.lineTo(-6, -10); g.lineTo(-2, 0); g.lineTo(-6, 10); g.closePath(); g.stroke(); g.fill(); g.restore(); }
/* 狙われている時の輪。閉じた時に撃ってくる。進路を変えられていれば白い。形はほかのモードと同じ(rush.js) */
function ring(P, me, dt) {
  const R = P.ring, p = spot(vis(me).pos), q = S.pop; sing(R && !R.st ? R.t / R.T : -1); if (!p.on) return; const r1 = clamp(me.p.b * .42 * focal() / p.z, 36, 74), span = clamp(Math.min(W / 2 - r1 - 16, H * .30), 84, 170), shade = 'rgba(4,14,32,.42)', a0 = g.globalAlpha;
  if (q && (q.t += dt) > .38) S.pop = null; else if (q) { const k = q.t / .38; g.globalAlpha = a0 * (1 - k); arcAt(p.x, p.y, q.ok ? r1 + 46 * k : r1 * (1 - .25 * k), 0, 6.3, q.ok ? 4 : 6, q.ok ? '#fff' : '#ff4a52'); g.globalAlpha = a0; }
  if (R && !R.st) {
    S.ringT = (S.ringT || 0) + dt; const left = R.T - R.t, k = clamp(left / R.T, 0, 1), r = r1 + span * k, ok = R.ok > 1, hot = !ok && left <= Math.min(1.2, R.T) && left >= .32, col = ok ? '#fff' : hot ? '#ffc83a' : '#ff4a52', z1 = r1 + span * clamp(Math.min(1.2, R.T) / R.T, 0, 1), z0 = r1 + span * clamp(.32 / R.T, 0, 1); g.globalAlpha = a0 * clamp(S.ringT / .12, 0, 1); g.lineCap = 'butt';
    g.fillStyle = hot ? 'rgba(255,200,58,.16)' : 'rgba(242,255,244,.05)'; g.beginPath(); g.arc(p.x, p.y, z1, 0, 7); g.arc(p.x, p.y, z0, 7, 0, true); g.fill(); arcAt(p.x, p.y, r1, 0, 6.3, 3.2, shade); arcAt(p.x, p.y, r1, 0, 6.3, 1.3, 'rgba(255,255,255,.9)'); const w1 = hot || ok ? 5 : 3, turn = calm.matches ? 0 : k * .9;
    for (const [w2, c] of [[w1 + 4, shade], [w1, col]]) for (let i = 0; i < 4; i++) { const m = PI / 4 + i * PI / 2 + turn; arcAt(p.x, p.y, r, m - .6, m + .6, w2, c); }
    for (let i = 0; i < 4; i++) { const m = PI / 4 + i * PI / 2 + turn; g.save(); g.translate(p.x + Math.cos(m) * (r - w1 / 2), p.y + Math.sin(m) * (r - w1 / 2)); g.rotate(m); g.fillStyle = col; g.beginPath(); g.moveTo(1, -5); g.lineTo(-8, 0); g.lineTo(1, 5); g.closePath(); g.fill(); g.restore(); } g.globalAlpha = a0;
  }
  const back = (P.beat === 'one' || P.beat === 'war' && P.h) && SHAPE[P.mode] ? P.mode : P.beat === 'gorge' && P.rev?.st === 1 ? 'near' : ''; S.back = back && !FLAIR.busy() && !COMM.S.ban?.big ? Math.min(1, (S.back || 0) + dt * 6) : 0; if (!S.back) return;      // 後ろに付かれている間は、どんな付かれ方かと距離を、相手の残りのすぐ下に
  const x = W / 2, y = 47, z = 15, s = `${SHAPE[back]}  ${U.dist(len(sub((P.h?.o || fight.foe).pos, me.pos)))}`; g.globalAlpha = a0 * S.back; g.font = `700 ${z}px ${KR}`; const hw = g.measureText(s).width / 2 + 12; board_(x - hw, x + hw, y, 25, 'rgba(150,18,30,.62)'); text(s, x, y + .5, z, { f: KR, w: 700, c: '#fff', h: 0 });
  if (back === 'near') { const bw = hw * 2, k = clamp(P.grip, 0, 1); board_(x - hw, x + hw, y + 15, 3, DIM); board_(x - bw * k / 2, x + bw * k / 2, y + 15, 3, '#ff8a90'); } g.globalAlpha = a0;
}
/* 相手が手を打った時、その機体に添える言葉 */
function cry(o, off, dt) { const q = S.cry; if (!q) return; if ((q.t -= dt) <= 0 || off || !o.alive) { S.cry = null; return; } const p = spot(vis(o).pos); if (!p.on) return; const a0 = g.globalAlpha; g.globalAlpha = a0 * clamp(q.t / .3, 0, 1); text(q.s, clamp(p.x, 60, W - 60), clamp(p.y - 40, 72, H - 60), 21, { b: 1, f: KR, c: '#ff8a90' }); g.globalAlpha = a0; }
/* 機動の名前と、できない時のわけ */
function line_(me) { const q = note ? [note.s, note.c] : moveNow(me) && !me.move.tight ? [moveNow(me), GOLD] : me.move?.tight ? [MOVE[me.move.id].name, GOLD] : null; if (q) lines2(q[0], W / 2, H < 480 ? H - (COMM.S.cur ? 58 : 24) : 84, H < 480 ? 14.5 : 16, { c: q[1] }); }
/* 輪が閉じるほど高くなる音。ほかのモードより小さく、音楽の下に置く */
let tone = null;
function sing(k) {
  if (!ac || !prefs.loud) return; if (!tone) { if (k < 0) return; const o = ac.createOscillator(), q = ac.createOscillator(), v = gain(0, bus.sfx), m = gain(.5, v); o.type = 'triangle'; q.type = 'square'; q.frequency.value = 11; q.connect(gain(.5, m.gain)); o.connect(m); o.start(); q.start(); tone = { o, q, v }; }
  set(tone.v.gain, k < 0 || paused ? 0 : .06 + .08 * k, .02); if (k >= 0) { set(tone.o.frequency, 260 * 3.1 ** k, .02); set(tone.q.frequency, 9 + 13 * k, .03); }
}
/* 相手の残り。3つに区切った細い線 */
function bar(P, dt) {
  S.boss += (P.armor - S.boss) * (1 - Math.exp(-dt * 6)); if (P.beat === 'in' && P.k < 2) return; const wide = Math.min(216, W * .30), x0 = W / 2 - wide / 2, y = 24, cut = [0, 28, 64, 100]; for (let i = 0; i < 3; i++) { const a = x0 + wide * cut[i] / 100 + (i ? 2 : 0), b = x0 + wide * cut[i + 1] / 100 - (i < 2 ? 2 : 0), f = (v) => clamp((v - cut[i]) / (cut[i + 1] - cut[i]), 0, 1); g.fillStyle = 'rgba(4,14,32,.42)'; g.fillRect(a - 1, y - 1, b - a + 2, 6); g.fillStyle = '#ff5a52'; g.fillRect(a, y, (b - a) * f(S.boss), 4); g.fillStyle = '#fff'; g.fillRect(a, y, (b - a) * f(P.armor), 4); }
}
/* 雲の中の白 */
function hazeOver(w, dt) { const P = w.play, k = PEAKS.inSea(view.pos), hard = P.beat === 'dive' ? smooth((P.k || 0) / .5) : P.beat === 'rise' ? P.k ? .95 * smooth((PEAKS.top(view.pos[0], view.pos[2]) - view.pos[1] - 4) / 64) : smooth((P.fog || 0) / .42) : 0; S.whiteK += (Math.max(k * .55, hard) - S.whiteK) * (1 - Math.exp(-dt * 7)); S.white = Math.max(0, S.white - dt / .95); const a = Math.max(smooth(S.white), S.whiteK); if (a < .004) return; g.globalAlpha = 1; const up_ = P.beat === 'rise' ? P.k ? smooth(1 - (PEAKS.top(view.pos[0], view.pos[2]) - view.pos[1]) / 130) : 0 : -1, mix = (a, b) => Math.round(lerp(a, b, up_)); g.fillStyle = up_ < 0 ? `rgba(231,229,228,${a})` : `rgba(${mix(204, 250)},${mix(187, 226)},${mix(168, 196)},${a})`; g.fillRect(0, 0, W, H); }      // 峠の先の雲は、日の当たらない側から入って、明るい上へ抜ける。色も、その間の色にする

/* ---------- 相手の塗装。機首を赤く ---------- */
let red = null;
function redOf(kit, hull) {
  if (!red || red.kit !== kit) {
    const c = { kit }, o_ = { p: { hull } }, k = c.kit.skin, im = k.map.image, n = Math.min(few ? 1024 : 2048, im.width), cv_ = document.createElement('canvas'), x = cv_.getContext('2d'), G = c.kit.geo.main, A = G.attributes.position.array, U_ = G.attributes.uv.array, I = G.index.array, h = n * im.height / im.width; cv_.width = n; cv_.height = h; x.drawImage(im, 0, 0, n, h); x.fillStyle = x.strokeStyle = '#a8171d'; x.lineWidth = 1.2; const X0 = o_.p.hull.body[1] - 1.18;
    x.beginPath(); for (let i = 0; i < I.length; i += 3) { const [a, b, d] = [I[i], I[i + 1], I[i + 2]]; if (Math.min(A[a * 3], A[b * 3], A[d * 3]) < X0) continue; x.moveTo(U_[a * 2] * n, U_[a * 2 + 1] * h); x.lineTo(U_[b * 2] * n, U_[b * 2 + 1] * h); x.lineTo(U_[d * 2] * n, U_[d * 2 + 1] * h); x.closePath(); } x.globalAlpha = .93; x.fill(); x.stroke();
    x.beginPath(); for (let i = 0; i < I.length; i += 3) { const T = [I[i], I[i + 1], I[i + 2]]; if (T.some(q => A[q * 3] < 3.6 || A[q * 3 + 1] > -.545 || Math.abs(A[q * 3 + 2]) < .10)) continue; T.forEach((q, j) => x[j ? 'lineTo' : 'moveTo'](U_[q * 2] * n, U_[q * 2 + 1] * h)); x.closePath(); } x.fillStyle = x.strokeStyle = '#33373b'; x.globalAlpha = .9; x.fill(); x.stroke();      // 銃身は鋼の色に
    const t = new THREE.CanvasTexture(cv_); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; red = { n: 0, kit: c.kit, mat: skinMat('mig15', t, k.roughnessMap, k.bumpMap), map: t, orm: k.roughnessMap, tint: 1, free() { } };
  } return red;
}
function nose(w, o_ = w.foe) {
  const c = craft[o_.slot]; if (!c?.kit?.skin.map?.image) return; redOf(c.kit, o_.p.hull);
  const was = c.coat ? c.coat.mat : c.kit.skin; if (was === red.mat) return; c.coat = red; c.root.traverse(o => { if (o.isMesh && o.material === was) o.material = red.mat; });
}

/* ほかの미그。元の塗りは、どれも機首の輪と尾翼の先が赤く、番号も 325。この編では 赤い機首 は 함원섭 だけの印なので、地の金属に戻して番号を変える。金属の図も、機首の輪の所だけ塗装から金属へ
   座標は 2048 の図のもの。k 番号の種類(0 がいちばん細かい図) */
const BARE = ['608', '417', '922'], bare_ = []; let bareM = null;
function bareOf(kit, i = 0) {
  if (bare_[i]?.kit === kit) return bare_[i];
  const k = kit.skin, im = k.map.image, mk = (src, n) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), a = src.width / 2048; x.drawImage(src, 0, 0, n, n); x.scale(n / 2048, n / 2048); return [c, x, (X, Y, W_, H_, u, v, w = W_, h = H_) => x.drawImage(src, X * a, Y * a, W_ * a, H_ * a, u, v, w, h)]; }, lip = f => { f(1896, 0, 70, 338, 1968, 0, 74, 338); f(80, 342, 70, 340, 6, 342, 74, 340); };
  const [cv_, x, cp] = mk(im, few || i ? 1024 : 2048); lip(cp); cp(0, 1354, 1028, 30, 0, 1317, 1028, 36); x.fillStyle = '#b6b8b8'; x.fillRect(575, 1965, 66, 43);      // 吸気口の縁は、下の色見本の1ますを見ている
  for (const [X, Y, sx, line] of [[1534, 112, 1376, 1620], [282, 450, 548, 428]]) { for (const q of [0, 1]) cp(sx, Y, 124, 98, X + q * 117, Y, 118, 98); x.fillStyle = 'rgba(60,62,62,.55)'; x.fillRect(line - 1, Y, 2, 98); x.fillStyle = '#ab241b'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = `700 100px ${NUM}`; const s = BARE[i], m = x.measureText(s), L_ = m.actualBoundingBoxLeft || 0, w = (m.actualBoundingBoxRight || m.width) + L_, h = m.actualBoundingBoxAscent || 72; x.save(); x.translate(X + 7, Y + 88); x.scale(220 / w, 79 / h); x.fillText(s, L_, 0); x.restore(); }
  if (!bareM || bareM.kit !== kit) { const [c, , f] = mk(k.roughnessMap.image, 1024); lip(f); const t = new THREE.CanvasTexture(c); t.flipY = false; t.anisotropy = k.roughnessMap.anisotropy; bareM = { kit, t }; }
  const t = new THREE.CanvasTexture(cv_); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return bare_[i] = { n: 0, kit, mat: skinMat('mig15', t, bareM.t, k.bumpMap), map: t, orm: bareM.t, tint: 1, free() { } };
}
function bare(w, o, i = 0) { const c = craft[o.slot]; if (c?.id !== 'mig15' || !c.kit.skin.map?.image || c.coat && c.coat === red) return; const q = bareOf(c.kit, i), was = c.coat ? c.coat.mat : c.kit.skin; if (was === q.mat) return; c.coat = q; c.root.traverse(o => { if (o.isMesh && o.material === was) o.material = q.mat; }); }

/* 前の場面で塗った物を、いったん元の塗りに戻す。機体は席ごとに使い回すので、残しておくと 형 が落ちた後の任務でも、同じ席の미그が赤い機首と 325 のまま飛ぶ */
function plain(w) { for (const o of w.all) { const c = craft[o.slot], q = c?.coat; if (!q || q !== red && q !== sky_ && !bare_.includes(q)) continue; c.coat = null; c.root.traverse(o => { if (o.isMesh && o.material === q.mat) o.material = c.kit.skin; }); } }

/* 일대일 의 무전과 할 일。단계가 바뀔 때 한 번씩만 말한다 */
/* 落ちたわけと、次にすること */
const LOST = w => { const y = w.me.why, P = w.play; return y === 'dry' ? ['탄을 다 썼다', '원이 금색일 때 쏜다'] : P.snow > w.t - 1 ? ['눈사태에 휩쓸렸다', '눈이 쏟아지면 오른쪽으로 비킨다'] : y === 'crash' ? ['산비탈에 부딪혔다', '골짜기 가운데로 난다'] : ['격추당했다', P.from === 'last' ? '추력을 끝까지 내려서 앞으로 보낸다' : '고리가 닫히는 순간에 기동으로 피한다']; };
const CALL = { in: [[.6, 'r510'], [3.6, 'r511']], gorge: [[.8, 'r512'], [12, 'r513']], last: [[1.6, 'r514']] }, AIM_ = { in: '빨간 코를 상대한다' };
function call_(P) { const b = P.beat, K = S.told; if (P.said_ !== b) { P.said_ = b; if (AIM_[b] && !K['g' + b]) { K['g' + b] = 1; COMM.goal(AIM_[b], { head: '임무 변경' }); COMM.S.goal = null; } } for (const [t, id] of CALL[b] || []) if (P.t > t && !K[id]) { K[id] = 1; COMM.say(id, { keep: 4 }); } }
function after(dt) { COMM.duck(dt); SCORE.frame(dt); if (!paused) { COMM.step(dt); if (S.state === 'fly' && fight?.play) { SAGA.log(fight, S.dt || 0); if (!CODA.S.on && !S.dark) call_(fight.play); } } if (fight?.play && !CODA.S.on) CODA.tape(fight); }
/* 自機の機首は青。赤い機首は、相手の1機だけの印にする。機首の三角形にあたる所の、赤い点だけを塗り替える */
let sky_ = null;
function blueOf(c) {
  if (!sky_ || sky_.kit !== c.kit) {
    const k = c.kit.skin, im = k.map.image, n = Math.min(few ? 1024 : 2048, im.width), h = Math.round(n * im.height / im.width), mk = () => { const q = document.createElement('canvas'); q.width = n; q.height = h; return q; }, cv_ = mk(), x = cv_.getContext('2d', { willReadFrequently: true }), mask = mk(), m = mask.getContext('2d', { willReadFrequently: true }), B = [1e9, 1e9, 0, 0]; x.drawImage(im, 0, 0, n, h); m.fillStyle = m.strokeStyle = '#fff'; m.lineWidth = 3;
    c.root.traverse(o => { if (!o.isMesh || o.material !== k) return; const G = o.geometry, A = G.attributes.position.array, U_ = G.attributes.uv.array, I = G.index.array, e = U_ instanceof Uint16Array ? 65535 : 1; for (let i = 0; i < I.length; i += 3) { if ((A[I[i] * 3] + A[I[i + 1] * 3] + A[I[i + 2] * 3]) / 3 + o.position.x < 2.6) continue; m.beginPath(); for (let j = 0; j < 3; j++) { const q = I[i + j], u = U_[q * 2] / e * n, v = U_[q * 2 + 1] / e * h; j ? m.lineTo(u, v) : m.moveTo(u, v); m.rect(u - 3, v - 3, 6, 6); m.moveTo(u, v); B[0] = Math.min(B[0], u - 5); B[1] = Math.min(B[1], v - 5); B[2] = Math.max(B[2], u + 5); B[3] = Math.max(B[3], v + 5); } m.fill(); m.beginPath(); for (let j = 0; j < 3; j++) { const q = I[i + j]; m.lineTo(U_[q * 2] / e * n, U_[q * 2 + 1] / e * h); } m.closePath(); m.fill(); m.stroke(); } });
    const X = Math.max(0, B[0] | 0), Y = Math.max(0, B[1] | 0), w_ = Math.min(n, Math.ceil(B[2])) - X, h_ = Math.min(h, Math.ceil(B[3])) - Y; if (w_ > 0 && h_ > 0) { const D = x.getImageData(X, Y, w_, h_), M = m.getImageData(X, Y, w_, h_).data, d = D.data; for (let i = 0; i < d.length; i += 4) { if (M[i] < 128) continue; const r = d[i], g_ = d[i + 1], b = d[i + 2]; if (r > 60 && r > g_ * 1.5 && r > b * 1.5) { const l = r / 215; d[i] = 34 * l; d[i + 1] = 64 * l; d[i + 2] = 128 * l; } } x.putImageData(D, X, Y); }
    const t = new THREE.CanvasTexture(cv_); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; sky_ = { n: 0, kit: c.kit, mat: skinMat('p51', t, k.roughnessMap, k.bumpMap), map: t, orm: k.roughnessMap, tint: 1, free() { } };
  } return sky_;
}
function blue(w, o_ = w.me) {
  const c = craft[o_.slot]; if (c?.id !== 'p51' || !c.kit.skin.map?.image) return; blueOf(c);
  const was = c.coat ? c.coat.mat : c.kit.skin; if (was === sky_.mat) return; c.coat = sky_; c.root.traverse(o => { if (o.isMesh && o.material === was) o.material = sky_.mat; });
}
/* 物語の1区切りが終わった。黒い画面に、もう1度の釦だけ */
function finish(all) { S.state = 'end'; S.dark = 1; $('ffTail').hidden = !!all; setTimeout(() => { if (S.state === 'end') $('ffEnd').hidden = false; }, all ? 1200 : 2400); }
/* 機体を外から撮っている間と、話の場面の間。操縦者の目がくらむ暗さ(game.js の veils)を掛けない。その間は機体の計算が止まり、直前の暗さが残ったままになる */
const outer = () => CODA.S.on || (WAR.S.on ? WAR.S.state !== 'fly' || !!WAR.S.dead || !!(WAR.S.shot && !WAR.S.shot.hud) : S.state !== 'fly' || /^(dead|kill|part)$/.test(fight?.play?.beat || ''));
return { S, SAY, first, outer, open, start, again, finish, fresh, struck, put, losing, follow, level, duel, passBy, nose, blue, bare, plain, bareOf, get skip() { return skip; }, ui: { sight, point, ring, line: line_, arrow }, hud, cam: cam_, keys: keys_, pace, event, after, pause: pause_, mood: () => 'off', mayChase: () => S.state === 'fly' && !!fight.play.chase?.(), tap: (x, y) => WAR.S.on ? WAR.tap(x, y) : undefined, hurt, smash, red: () => red, redMap: () => kitNow.mig15?.skin.map?.image ? redOf(kitNow.mig15, AIRCRAFT.mig15.hull).map : null, bareMap: () => kitNow.mig15?.skin.map?.image ? bareOf(kitNow.mig15).map : null, blueMap: () => { const k = kitNow.p51; return k?.skin.map?.image ? blueOf(sky_?.kit === k ? { kit: k } : { ...makeAircraft(k), kit: k }).map : null; } };
})();
/* 任務(war.js)の間は、同じ呼び口を war.js が受ける */
if (typeof WAR !== 'undefined') { const D = { ...SCENE }; for (const k of ['hud', 'keys', 'pace', 'event', 'after']) SCENE[k] = (...a) => WAR.S.on ? WAR[k](...a) : D[k](...a); SCENE.cam = (...a) => WAR.S.on && !SCENE.skip ? WAR.cam(...a) : D.cam(...a); SCENE.mayChase = () => WAR.S.on ? WAR.S.state === 'fly' && !!fight.play.chase?.() : D.mayChase(); }
