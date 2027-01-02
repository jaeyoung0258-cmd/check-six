'use strict';
/* ==================================================================
   2편(1970年代)の任務5。1976年 1月 15日の 새벽、대구。민방위의 날のサイレンだと思ったら、本物の爆撃機が三機、雲の中を基地へ来る
     雲の中は何も見えない。허락 の探知機だけが頼りで、合っている間は歌い、外れると歌が止まって「왼쪽이요」と言う(いつもの「切れたら敵」ではない)
     三機は縦に並んでいて、うしろから順に追い付く。見えるのは六百 m ほどから。尾部の銃座が撃ち返してくる
     先頭は、基地の近くで雲の下へ降りる。そこからは見えるので、ミサイルも使える
   規정 の 송신 단추 が押されたまま戻らず、二人の話と歌は、全部 基地のスピーカーに流れている
   天気は weather.js、機体は heavy.js の il28、飛ばし方は flyer.js
   ================================================================== */
const SIREN = (() => {
const { wait, till, put, from, far, dirOf, form, head } = WAR, { hush, film, show, ease, live, lull, SAFE, TOUGH } = TOUR2, D2 = PI / 180, ss = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1));
const ID = 'dawn76', BASE_ = [96, 0, -5092], AZ = 165, F0 = dirOf(AZ), R0 = cross(F0, UP);      // BASE_ 활주로  AZ 폭격기가 오는 방향(북북서에서)
REALM.WHERE[ID] = { land: 'dae', sea: 'dae_apr', lit: 'apr44', sun: [113, 7], snow: 0, exp: 1.0, wx: 'clear', unit: .05 };
REALM.STRIP[ID] = [96, -5092, 225, 4, 23];
BASE.PLAN[ID] = { plane: 'f4d', L: [...BASE.PLAN.baeng75.L.filter(q => q[0] !== 'sock'), ['plane', 152, 66, -60], ['sock', 300, 52, 200], ['truck', 128, 52, 4]] };
/* 操縦しない機体なので、値の表に無い推力と揚力を足す(war.js が、型ごとの限りを1度だけ数えるため) */
Object.assign(AIRCRAFT.il28, { T: 52, lapse: .8, fM: [[0, 1], [.6, .9], [.9, .95]], CL: [[0, 1.3], [.8, .8]], CD0: .022, K: .06, wave: [.74, .9, .05], buf: [.8, .6], nMax: 3 });
const DECK = 780, TOP = 3300, HIGH = 1750, LOW = 230;      // DECK 구름의 바닥  TOP 꼭대기  HIGH 폭격기가 구름 속에서 나는 높이  LOW 구름 밑에서 나는 높이(땅에서)
/* 길 위의 자리。s 기지까지 남은 거리(m)、d 오른쪽으로 벗어난 거리 */
const lane = (s, d = 0, y = 0) => [BASE_[0] - F0[0] * s + R0[0] * d, y, BASE_[2] - F0[2] * s + R0[2] * d], left = o => (BASE_[0] - o.pos[0]) * F0[0] + (BASE_[2] - o.pos[2]) * F0[2], side_ = o => (o.pos[0] - BASE_[0]) * R0[0] + (o.pos[2] - BASE_[2]) * R0[2];

/* ---------- 말 ---------- */
Object.assign(LINES.WHO, { C: ['관제', '#d8e6d2'] });
const SAY = {
  r1: ['C', '폭격기 셋, 기지로 온다. 3분이면 닿는다.'], r2: ['G', '격납고의 그놈 때문이군.'], r3: ['L', '보름달이요.'],
  a1: ['G', '이륙했다. 구름 속이다.'], a2: ['G', '관제가 왜 조용하지?'], a3: ['L', '바쁜가 보죠. 레이더에 셋, 바로 앞이요.'], a4: ['G', '하나도 안 보인다.'], a6: ['L', '맞게 가면 부르고, 틀리면 그만 부를게요.'], a7: ['G', '뭘?'],
  f1: ['L', '우리 고사포요! 번쩍할 때 보여요!'], f2: ['G', '고사포가 우리는 안 쏘는군.'], f3: ['L', '그러게요.'],
  L: ['L', '왼쪽이요.'], L2: ['L', '더 왼쪽이요.'], over: ['L', '지나쳤어요! 늦춰요!'], stay: ['L', '그대로요. 곧 앞으로 나와요.'], L3: ['L', '뒤쪽이요! 왼쪽으로 크게요!'], R3: ['L', '뒤쪽이요! 오른쪽으로 크게요!'], M: ['L', '더, 더요.'], R: ['L', '오른쪽이요.'], R2: ['L', '더 오른쪽이요.'], U: ['L', '위로요.'], D: ['L', '아래로요.'], X: ['L', '반대요, 반대!'], ok: ['L', '네, 거기요.'],
  k4: ['L', '4킬로요.'], k3: ['L', '3킬로요.'], k2: ['L', '2킬로요.'], k1: ['L', '1킬로요.'], k0: ['L', '곧 보여요.'], see: ['L', '앞에 불 두 개, 저거요!'], big: ['G', '뭐가 이렇게 커!'], gun: ['L', '꼬리에서 쏴요! 밑으로요!'], nigh: ['L', '멀어요. 더 붙어요!'], low: ['L', '밑에선 못 쏘네요.'],
  turn: ['L', '꺾어요! 놓치지 마요!'], gone: ['L', '안 보여요? 저만 믿어요.'], smoke: ['L', '연기 나요!'], one: ['L', '엔진 하나 꺼졌어요! 아직 날아요!'],
  n1: ['L', '하나! 다음 놈, 더 앞이요.'], n2: ['L', '둘! 하나 남았어요.'], n3: ['L', '셋! 다 떨어졌어요!'],
  dive: ['L', '내려가요! 구름 밑으로요!'], out: ['G', '보인다.'], home: ['G', '저기 기지다.'], arm: ['L', '이제 미사일 잡혀요!'], up: ['L', '너무 내려왔어요. 다시 위로요.'], half: ['L', '기지까지 5킬로요!'], last: ['L', '2킬로! 폭탄문 열었어요!'],
  g1: ['M', '이 노래, 금지곡 아닙니까?'], g2: ['C', '끄지 마. 노래하는 놈은 쏘지 말라고 해 놨다.'],
  e1: ['L', '대위님, 송신에 불 들어와 있는데요.'], e2: ['G', '언제부터?'], e3: ['C', '이제 들립니까?'], e4: ['G', '들린다. 왜 조용했나?'], e6: ['L', '그럼 노래도요?'], e8: ['G', '단추부터 고쳐.'],
  air5: ['R', '오늘 새벽 대구에 울린 사이렌은 민방위 훈련으로 밝혀졌습니다.'], drill5: ['L', '훈련을 새벽에 해요?']
};
const X = {}, V3 = WAR.S, say = (id, o) => TOUR2.say(SAY[id] || id, o), clockOf = t => { const q = clamp(Math.round(t / 30), 3, 20); return `${q >> 1}분${q & 1 ? ' 반' : ''}`; };

/* ---------- 구름 ---------- */
/* 안(in_)은 사방이 밝은 안개、밑(low_)은 흐린 아침。눈이 구름의 바닥을 지나는 순간、코앞도 안 보이는 사이에 바꾼다
   안에 있는 동안은 땅을 그리지 않는다(어차피 안 보이고、안개 너머로 바다의 반짝임이 비쳐 나오는 것을 막는다) */
const IN = { cover: 0, base: TOP, top: TOP + 400, fog: 300, fogTop: TOP, lumpy: .2, dim: .07, mist: [.86, .99, 1.13], snow: .5 }, UNDER = { cover: .9, base: DECK, top: TOP, haze: 9500, dim: 1 };
let pale = null;
function sky(on) { if (X.in === on) return; X.in = on; SCENE.S.expo = on ? 1 : 1.95; WX.set(on ? { ...IN } : { ...UNDER }); pale = wxU.uWfc.value.clone(); const G = REALM.S.now?.world; if (G) for (const o of G.group.children) if (o.geometry !== G.dome.geometry) { if (on) { o.was_ = o.visible; o.visible = false; } else if (o.was_ !== undefined) { o.visible = o.was_; o.was_ = undefined; } } }
function murk(dt) {
  const y = view.pos[1], W = WX.S.now; if (X.in === undefined || X.done) return; if (X.in && y < DECK - 6) sky(0); else if (!X.in && y > DECK + 6) sky(1);
  const t = X.t, n = .5 + .5 * Math.sin(t * .29 + 1) * Math.sin(t * .083 + 2), k = ss(8, 120, Math.abs(y - DECK)); if (X.in) { X.close = (X.close || 0) + ((fight?.b ? Math.max(0, ...fight.b.map(o => o.alive && !o.sunk && !o.unseen ? ss(420, 130, len(sub(o.pos, view.pos))) : 0)) : 0) - (X.close || 0)) * Math.min(1, dt * 1.5); X.far = lerp(240, 430, n) + 620 * X.close;      // 가까이 붙으면 그 둘레만 엷어져, 큰 그림자가 드러난다
    W.fog = lerp(34, X.far, k); wxU.uWfc.value.copy(pale).multiplyScalar(lerp(.84, 1.12, n) * lerp(.7, 1, k) * (1 + .5 * clamp(view.fwd?.[1] ?? 0, -.5, .5)) * (1 + .30 * lit())); } else W.fog = k > .995 ? 0 : lerp(34, 9000, k ** 3), W.fogTop = DECK + 40;
  /* 폭격기 뒤에 붙으면 화각을 좁혀, 눈앞의 큰 꼬리를 본다 */
  { const o = fight?.foe, me = fight?.me, on = o?.q?.in && o.alive && !o.sunk && !V3.shot && !view.look && !me.move, d = on ? sub(o.pos, me.pos) : null, r = on ? len(d) : 0, want = on && between(me.nose, mul(d, 1 / (r || 1))) < .42 ? ss(460, 210, r) * ss(36, 74, r) : 0; X.eye = (X.eye || 0) + (want - (X.eye || 0)) * Math.min(1, dt * 1.8); }
  if (X.in && dt > 0) wisps(dt);
}
/* 흘러가는 구름 조각。아무것도 안 보이는 속에서、얼마나 빠른지 알려 준다 */
function wisps(dt) {
  X.puff = (X.puff || 0) + dt * (few ? 4 : 9); const c = wxU.uWfc.value, f = view.f, r = norm(cross(f, UP)); while (X.puff > 1) { X.puff--; const a = rand(0, 6.283), q = rand(26, 110), z = rand(200, 330), k = rand(1.10, 1.34); bit({ p: add(add(view.pos, mul(f, z)), add(mul(r, Math.cos(a) * q * 1.8), [0, Math.sin(a) * q * .8, 0])), v: [0, 0, 0], r: rand(34, 70), grow: 6, life: rand(1.3, 1.9), col: [c.x * k, c.y * k, c.z * k], a: rand(.05, .13) }); }
  X.dusk = (X.dusk || 0) + dt * (few ? 1.6 : 3.2); while (X.dusk > 1) { X.dusk--; const a = rand(0, 6.283), q = rand(50, 170), k = rand(.56, .78); bit({ p: add(add(view.pos, mul(f, rand(300, 430))), add(mul(r, Math.cos(a) * q * 1.9), [0, Math.sin(a) * q * .8, 0])), v: [0, 0, 0], r: rand(70, 130), grow: 10, life: rand(1.9, 2.6), col: [c.x * k, c.y * k, c.z * k], a: rand(.10, .20) }); }      // 짙은 덩이
}
/* 구름 속에서는 해가 둥글게 번질 뿐、빛줄기도 렌즈의 반짝임도 없다 */
const soft = () => { if (soft.on) return; soft.on = 1; const sun0 = WX.sun; WX.sun = p => X.in && !X.sea ? .08 : sun0(p); const zoom0 = zoomTo; zoomTo = (me, o, base) => Math.min(zoom0(me, o, base), lerp(base, 35, X.eye || 0)); const D0 = post.draw; post.draw = function (a, b, c, d, o) { return D0.call(post, a, b, c, d, X.in && !X.sea ? { ...o, glare: 0, rays: 0, ghost: 0 } : o); }; };
/* 폭격기의 배기구 둘。안개 너머로 불빛이 먼저 번져 보인다 */
function glow() {
  for (const o of fight.b) { if (!o.alive || o.sunk) continue; const v = vis(o); if (!v.pos) continue; const d = sub(v.pos, view.pos), r = len(d), T = X.in ? Math.exp(-r / (X.far || 300)) * (1 - ss(620, 860, r)) : Math.exp(-r / 9000), back = smooth((dot(v.n, mul(d, 1 / r)) + .2) / .9); if (X.in) fx.puff(v.pos, 10 + r * .020, 0, 0, [1, .50, .26], .17 * back * ss(1900, 1000, r) * ss(330, 620, r), 1, 1); if (back * T >= .01) for (const s of [1, -1]) { const p = local(v, [-4.6, -.24, s * 3.25]), q = Math.max(.34, r * pxSize() * 1.2); fx.puff(p, q, 0, 0, [1, .50, .20], .9 * back * Math.min(1, T * 2.2), 1, 1); if (X.in) fx.puff(p, 2.6 + r * .010, 0, 0, [1, .44, .20], .20 * back * Math.min(1, T * 3) * (.25 + .75 * ss(90, 380, r)), 1, 1); } }
}

/* 꼬리 기관포는 안개에 묻혀서、맞고 나서야 쏘는 줄 안다。총구의 번쩍임과 날아오는 예광탄을 안개 위에 한 번 더 그린다 */
function stings() {
  if (!X.in) return; for (const o of fight.b) { if (!o.alive || o.sunk || !o.q.in) continue; const v = vis(o); if (!v.pos) continue; const r = len(sub(v.pos, view.pos)); o.aa.forEach((A, i) => { if (A.on <= 0 || A.t > .55) return; const p = local(v, [-9.4, .4, i ? .5 : -.5]); fx.puff(p, 1.1 + r * .0040, 0, A.k * 1.7, [1, .92, .66], .95, 1, 1); fx.puff(p, 4 + r * .014, 0, 0, [1, .74, .42], .20, 1, 1); }); }
  for (const b of fight.shots) if (b.lit && b.by?.q?.leg) { const d = len(sub(b.pos, view.pos)), u = norm(b.v); const q = .20 + d * .0024; for (let i = 0; i < 8; i++) fx.puff(mad(b.pos, u, -i * q * 1.05), q * (1 - i * .055), 0, 0, [1, .82, .50], (.80 - i * .09) * ss(900, 500, d), 1, 1); }
}

/* ---------- 爆撃機 ---------- */
/* ---------- 고사포 ---------- */
/* 기지의 고사포가 구름 속 폭격기를 쏜다。터질 때마다 구름이 번쩍하고、이쪽 구름에 폭격기의 그림자가 비친다。소리로 찾아가다가、그 순간만 눈으로 본다
   빛이 폭격기 너머에서 오므로、그림자는 제 크기보다 커진다。이쪽으로는 한 발도 오지 않는다(까닭은 끝에서 안다) */
const FLAK = { wait: 5, list: [], cv: null }, kOf = b => { const t = b.p ? fight.t - b.at : -1; return t < 0 ? 0 : t < .05 ? 1 : Math.exp(-(t - .05) * 4.2); }, lit = () => { let k = 0; for (const b of FLAK.list) if (b.p) k += kOf(b) * lerp(.25, 1, ss(2600, 400, len(sub(b.p, view.pos)))); return Math.min(1.2, k); };
function shade() {
  if (FLAK.cv) return FLAK.cv; const c = FLAK.cv = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), X0 = 256 - 2000, Y0 = 150, poly = P => { x.beginPath(); P.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X0 + a, Y0 + b)); x.closePath(); x.fill(); }, disc = (a, b, q) => { x.beginPath(); x.arc(X0 + a, Y0 + b, q, 0, 7); x.fill(); };
  x.fillStyle = '#000'; x.shadowOffsetX = 2000;      // 흐린 그림자만 남기려고、본체는 그림 밖에 그린다
  for (const [blur, al] of [[26, .55], [9, .62]]) { x.shadowBlur = blur; x.shadowColor = `rgba(15,17,30,${al})`; for (const s of [1, -1]) { poly([[0, -17], [s * 180, -13], [s * 180, -9], [0, -2]]); disc(s * 55, -2, 13); poly([[0, -36], [s * 60, -41], [s * 60, -37], [0, -28]]); } disc(0, 0, 17); poly([[-4, -10], [-2.5, -74], [2.5, -74], [4, -10]]); }
  return c;
}
function salvo(o) { const n = 3 + (Math.random() * 2 | 0); let t = 0; for (let i = 0; i < n; i++) { FLAK.list.push({ o, at: fight.t + t, p: null, s: rand(.8, 1.2) }); t += rand(.26, .5); } }
function ack(w, dt, tgt, rt, once) {      // flak 은 ground.js 의 꼬리 기관포。이름이 겹치면 폭격기가 못 쏜다
  if ((FLAK.wait -= dt) <= 0) { if (X.in && tgt && !open_(tgt, w) && rt > 270 && rt < 3000) { FLAK.wait = rand(6, 8.5); salvo(tgt); } else FLAK.wait = .5; }
  for (const b of FLAK.list) if (!b.p && w.t >= b.at) { const r = far(b.o, w.me), d = norm(sub(b.o.pos, view.pos)), s = norm(cross(d, UP)), a = rand(0, 6.283), q = rand(30, 110); b.p = add(b.o.pos, add(mul(d, rand(60, 150)), add(mul(s, Math.cos(a) * q), [0, Math.sin(a) * q * .7, 0]))); snd('boom2', { v: clamp(.85 - r / 3600, .16, .7), rate: rand(.7, .95), cut: clamp(2400 - r * .75, 320, 2400), wait: Math.min(.9, r / 1400) }); if (between(view.fwd, d) < .5 && once('flak')) say('f1', { cut: 1, keep: 2 }); }
  FLAK.list = FLAK.list.filter(b => w.t - b.at < 1.3);
}
/* 번쩍임은 효과와 함께、그림자는 화면 글자와 함께 그린다 */
function bursts() { if (X.in) for (const b of FLAK.list) if (b.p) { const r = len(sub(b.p, view.pos)), a = kOf(b) * lerp(.34, 1, ss(2600, 500, r)); fx.puff(b.p, 34 * b.s + r * .012, 0, 0, [1, .80, .55], .85 * a, 1, 1); fx.puff(b.p, 120 * b.s + r * .045, 0, 0, [1, .70, .45], .34 * a, 1, 1); } }
function shadows() {
  if (!X.in || V3.shot || !FLAK.list.length) return; const S_ = new Map(); for (const b of FLAK.list) if (b.p && b.o.alive) S_.set(b.o, (S_.get(b.o) || 0) + kOf(b)); const cv = shade();
  for (const [o, k] of S_) { const v = vis(o), at = v.pos || o.pos, r = len(sub(at, view.pos)), p = spot(at), side = v.r || cross(o.f, UP), a = spot(mad(at, side, 10)), b = spot(mad(at, side, -10)), al = Math.min(1, k) * lerp(.5, .95, ss(2600, 600, r)) * ss(190, 330, r); if (!p.on || al < .02) continue;
    const real = focal() * 21.4 / r, span = Math.max(real * 1.1, lerp(54, 104, ss(2500, 450, r)) * Math.sqrt(H / 390)), dx = a.x - b.x, dy = a.y - b.y, thin = clamp(Math.hypot(dx, dy) / Math.max(1e-3, focal() * 20 / r), .42, 1), W_ = span * 512 / 360; g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(dy, dx) + (dx < 0 ? PI : 0)); g.globalAlpha = al; g.drawImage(cv, -W_ / 2 * thin, -W_ / 2 * 150 / 256, W_ * thin, W_ / 2); g.restore(); }
}

const DIVE = [10600, 10300, 10000], lives = w => w.b.filter(o => o.alive && !o.sunk), go = (o, leg, T = 0) => { Object.assign(o.q, { leg, t: 0, T }); };
/* leg: lane 줄을 맞춰 간다  turn 들켜서 꺾는다  dive 구름 밑으로  low 밑에서 기지로 */
function steer(o, w) {
  const b = o.q, s = left(o), d = side_(o), t = w.t; let dir = AZ, y = b.y + 50 * Math.sin(t * .09 + b.ph), steep = .14;
  if (b.leg === 'turn') { dir = AZ + b.w * b.s * (1 - ss(b.T - 2.5, b.T, b.t)); y = b.y - b.h; steep = .20; } else if (b.leg === 'lane') dir = AZ - clamp((d - b.d - 200 * Math.sin(t * .12 + b.ph)) / 28, -24, 24);
  else { const f = horiz(o.f); let top = 0; for (const a of [0, 300, 700, 1200, 1800, 2400]) top = Math.max(top, groundAt(o.pos[0] + f[0] * a, o.pos[2] + f[2] * a)); y = top + LOW + 40 * Math.sin(t * .31); const jink = s > 2600 && b.in ? 15 * Math.sin(t * .42 + b.ph) : 0; dir = AZ - clamp(d / 22, -30, 30) + jink; steep = b.leg === 'dive' ? .44 : .16; }
  const h = dirOf(dir), e = clamp((y - o.pos[1]) / 620, -steep, .16); return norm([h[0], e, h[2]]);
}
const speed = o => { const b = o.q, n = o.fit.engine ?? 1; return (b.leg === 'lane' || b.leg === 'turn' ? 192 : b.leg === 'dive' ? 258 : 204) * (b.slow ?? 1) * (.82 + .18 * n) * (b.hit1 ? .9 : 1); };
const NR = () => [-1, 1].map(k => ({ kind: 'nr23', n: 1, rps: 11, at: [-9.2, .4, 0], R: 0, sig: .019, dir: mul(F0, -1), look: .3, wait: .8 + .4 * k, on: 0, t: 0, k: 0, e: [0, 0], e0: [0, 0], run: null, tgt: null }));
function bomber(o, i, s, d, y, w) {
  put(o, lane(s, d, y), F0, 192, { guard: () => lerp(1, .22, ss(190, 430, far(o, w.me))) }); o.q = { i, leg: 'lane', t: 0, T: 0, s: i % 2 ? 1 : -1, d, y, ph: i * 2.1, hp: 100 }; Object.assign(o, { ward: 1, tough: 0, soft: TOUGH_[i], aa: NR() }); o.rail = head(steer, speed, { g: 2.3, p: .6, k: 1 }); const e = o.eye = { told: 1e9 }; Object.defineProperty(e, 'k', { get: () => seen(o, w) ? 1 : 0, set() {} }); Object.defineProperty(e, 'hold', { get: () => 0, set() {} });
}
const TOUGH_ = [.12, .16, .18];
/* 안개 속에서는 가까이 가야 보인다。밑으로 나오면 멀리서도 */
const open_ = (o, w) => o.pos[1] < DECK - 20 && w.me.pos[1] < DECK + 10, seen = (o, w) => { const r = far(o, w.me); return open_(o, w) ? r < 9000 : r < (o.q.leg === 'dive' ? 300 : o.q.in ? 720 : 610); };
const next = w => { const L = lives(w); return L.length ? L.reduce((a, o) => left(o) > left(a) ? o : a) : null; };
const mine = w => { const s = (BASE_[0] - w.me.pos[0]) * F0[0] + (BASE_[2] - w.me.pos[2]) * F0[2]; return s; };
/* 구름 속에서는 미사일이 열을 못 잡는다 */
function arms(w, on) { const me = w.me; if (on && X.msl) { me.msl = X.msl; X.msl = null; document.documentElement.classList.add('aam'); } else if (!on && me.msl) { X.msl = me.msl; me.msl = null; document.documentElement.classList.remove('aam'); } }

function fly(w, P, dt, got, once) {
  const me = w.me, tgt = next(w), rt = tgt ? far(tgt, me) : 0, late = rt > 3300 ? .90 : rt > 2400 ? .96 : 1; let hot = 0;
  for (const o of w.b) {
    const b = o.q; if (!o.alive || o.sunk) continue; b.t += dt; const r = far(o, me), s = left(o), was = b.in; b.in = seen(o, w); b.slow = X.ease * (b.leg === 'low' ? 1 : late); for (const A of o.aa) A.R = b.in && !P.peace ? open_(o, w) ? 700 : 430 : 0; if (b.in && !P.peace) flak(w, o, dt); else for (const A of o.aa) A.on = 0; if (o.aa.some(A => A.on > 0)) hot = 1;      // 지킬 비행기(w.wards)에 넣으면 자기와 부딪친 것으로 센다
    if (b.in && !was) { b.seen = (b.seen || 0) + 1; if (o === tgt) { if (once('see')) { say('see', { cut: 1, keep: 2 }); } else if (b.seen === 1 && !COMM.busy()) say(['L', '저거요!'], { keep: 1 }); } } if (b.in && r < 190 && once('big')) say('big', { keep: 3 });
    if (o.hp < b.hp - .01) { b.hurt = (b.hurt || 0) + b.hp - o.hp; if (b.hp >= 55 && o.hp < 55) { o.fire = 1; if (once('smoke')) say('smoke', { keep: 1.5 }); } } if (o.hp <= 0 && o.why === 'msl' && (b.hits = (b.hits || 0) + 1) < 3 && b.hp > 46 && o.alive) { b.hit1 = 1; o.hp = b.hp - 44; o.why = ''; o.fire = 1; o.fit.engine = .6; if (once('one')) say('one', { cut: 1, keep: 2 }); } if (o.hp < 9 && o.hp > 0) { o.hp = 0; o.why ||= 'gun'; } b.hp = o.hp;
    /* 맨 뒤는 맞으면 슬쩍 돌고、가운데는 붙자마자 크게 꺾어 내려가고、맨 앞은 구름 밑으로 달아난다 */
    const near = b.in && r < 420;
    if (b.leg === 'lane' && (s < DIVE[b.i] || b.i === 0 && o === tgt && r < 2300)) { go(o, 'dive'); if (o === tgt && once('dive' + b.i)) say('dive', { cut: 1, keep: 2 }); }
    else if (b.leg === 'lane' && b.i && !b.broke && (near && b.i === 1 || b.hurt > (b.i === 1 ? 10 : 22))) { b.broke = 1; b.s = side_(o) > side_(me) ? 1 : -1; if (b.i === 1) { b.w = 62; b.h = 340; go(o, 'turn', 10); say('turn', { cut: 1, keep: 1 }); } else { b.w = 30; b.h = 120; go(o, 'turn', 7); } }
    else if (b.leg === 'turn' && b.t > b.T) go(o, 'lane'); else if (b.leg === 'dive' && o.pos[1] < DECK - 160) go(o, 'low');
  }
  if (tgt?.q.in && me.trigger && rt > 330 && !open_(tgt, w) && (X.spray = (X.spray || 0) + dt) > .5 && !COMM.busy() && once('nigh')) say('nigh', { keep: 1 });
  if (hot && once('gun')) say('gun', { cut: 1, keep: 2 }); if (got.gun && tgt?.q.in && rt < 420 && !hot && X.under > 2.4 && !COMM.busy() && once('low')) say('low', { keep: 2 }); { const d = tgt ? sub(me.pos, tgt.pos) : [0, 0, 1]; X.under = tgt?.q.in && d[1] < -.13 * len(d) ? (X.under || 0) + dt : 0; }
  const under = me.pos[1] < DECK - 30; if (under && !X.under_) { X.under_ = 1; arms(w, 1); } if (under && tgt && open_(tgt, w) && rt < 5200 && once('out')) { say('out', { keep: 3 }); if (me.msl?.n) say('arm', { keep: 4 }); } else if (under && tgt && !open_(tgt, w) && tgt.q.leg !== 'dive' && !COMM.busy() && X.t > (X.upAt || 0)) { X.upAt = X.t + 9; say('up', { keep: 1 }); } if (!under && X.under_ && me.pos[1] > DECK + 60) { X.under_ = 0; arms(w, 0); }
  const S = Math.min(...lives(w).map(left)); X.km = S; if (under && got.out && mine(w) < 8600 && !COMM.busy() && once('home')) say('home', { keep: 2 }); if (S < 5000 && once('half')) say('half', { cut: 1, keep: 2 }); if (S < 2200 && once('last')) say('last', { cut: 1, keep: 2 });
}
/* 허락 の探知機。狙う先は、相手の少し先。合っているかどうかは、水平と高さで別々に見る。見えている間は、いつも合っている */
function guide(w, P, dt) {
  const me = w.me, o = next(w); if (!o) return; if (w.foe !== o && !w.foe.q?.in) setFoe(w, o, 1); const r = far(o, me), T = clamp((r - 300) / 240, 0, 12), A = add(o.pos, mul(o.f, o.V * T * .5 - 60)), d = sub(A, me.pos), h = Math.hypot(d[0], d[2]), f = horiz(me.f), a = Math.atan2(f[0] * d[2] - f[2] * d[0], f[0] * d[0] + f[2] * d[2]), e = Math.atan2(d[1], Math.max(h, 500)) - Math.asin(clamp(me.f[1], -1, 1)), low = o.q.leg === 'dive' || o.q.leg === 'low'; Object.assign(X, { a, e, r });
  { const q = sub(me.pos, o.pos), s = dot(q, o.f), m = sub(q, mul(o.f, s)), n = len(m), R = 24; if (Math.abs(s) < 36 && n < R) me.pos = add(me.pos, mul(n > 1 ? mul(m, 1 / n) : [0, -1, 0], (R - n) * 3 * dt)); } P.floor = clamp(o.V - 42, 118, 165);
  /* 지나쳤을 때。크게 돌지 않고、같은 쪽으로 천천히 날면서 다시 앞으로 나오기를 기다린다 */
  const back = Math.abs(a) > 1.35 && r < 1500 && dot(f, horiz(o.f)) > .45 && !(o.q.in && Math.abs(a) < 1.35); const R0 = o.q.leg === 'dive' && !o.q.in ? 2000 : low && me.msl?.n ? 560 : 98;      // 붙을 거리. 내려가는 놈은 멀찍이 따라가고、미사일이 남았으면 조금 떨어져서
  P.cruise = back ? o.V - 48 : Math.abs(a) > 1 ? 235 : r < R0 ? o.V - clamp((R0 - r) * .3, 0, 26) : o.V + Math.min(112, Math.sqrt(8 * (r - R0))); P.loaf = 1; P.slam = r < 260 ? 5 : 12;
  if (back) { X.back = (X.back || 0) + dt; if (X.on) { X.on = 0; HUMMER.rest(); } X.sure = 0; X.last = ''; if (X.back > .5 && X.wait <= 0 && !COMM.busy()) { X.wait = 7; X.say = 2.5; say(X.back < 3 ? 'over' : 'stay', { cut: 1, keep: 1.5 }); } X.wait -= dt; ease(w, horiz(o.f), clamp(d[1] / 1300, -.14, .14), 2.6, dt); return; } X.back = 0; X.wait = 0;
  const wide = X.on ? 1.35 : 1, off = Math.abs(a) > .26 * wide, tilt = Math.abs(e) > (r < 1200 ? .30 : .22) * wide, good = o.q.in || !off && !tilt; X.sure = good ? X.sure + dt : 0; X.off = good ? 0 : X.off + dt; X.say -= dt; if (HUMMER.on) X.sung += dt;
  if (!X.on && X.sure > .30) { X.on = 1; X.last = ''; if (X.asked && !COMM.busy() && !o.q.in && X.oks < 3) { X.oks++; say('ok', { keep: .6 }); } HUMMER.go(); } if (X.on && X.off > .40) { X.on = 0; X.cuts++; HUMMER.rest(); X.say = Math.min(X.say, .15); X.a0 = undefined; }
  const free = !COMM.busy() || COMM.S.cur?.who === 'L' && COMM.S.cur.t > 1;
  if (!X.on && !good && X.say <= 0 && free) { const k = off ? a < 0 ? 'L' : 'R' : e > 0 ? 'U' : 'D', wrong = off && X.last === k && X.a0 !== undefined && Math.abs(a) > X.a0 + .15; const same = X.last === k; X.rep = same ? X.rep + 1 : 0; say(wrong && X.rep < 3 ? 'X' : Math.abs(a) > 1.5 && off && X.rep < 1 ? k + '3' : !same ? k : X.rep % 3 === 2 ? 'M' : off ? k + '2' : k, { cut: 1, keep: .6 }); X.last = k; X.a0 = Math.abs(a); X.say = 1.8 + .45 * Math.min(4, X.rep); X.asked = 1; }
  if (X.on && !o.q.in && free && X.say <= 0) { const n = r > 3600 ? 4 : r > 2600 ? 3 : r > 1700 ? 2 : r > 900 ? 1 : 0; if (X.kmo !== o || n < X.kmn) { if (X.kmo === o) say('k' + n, { keep: .6 }); X.kmo = o; X.kmn = n; X.say = 1.2; } }
  if (o.q.i === 2 && !o.q.slid && X.sung > 4 && r > 1100) { o.q.slid = 1; o.q.d += side_(o) > side_(me) ? 820 : -820; }
  if (!o.q.in) ease(w, f, clamp(d[1] / (low ? 760 : 1300), low ? -.34 : -.16, .16), 1.2, dt);
}

/* ---------- 시작 ---------- */
/* 단추가 눌린 채로、작은 빨간 등이 켜져 있다。아무도 말하지 않는다 */
function lamp() {
  if (!X.mic_ || V3.shot) return; const a = clamp(X.mic_ * 3, 0, 1), x = Math.max(22, SL + 14), y = H < 480 ? 98 : 118; g.save(); g.globalAlpha = a * clamp(1 - V3.black * 1.6, 0, 1); g.font = `700 ${H < 480 ? 12 : 14}px ${KR}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(3,9,20,.85)'; g.shadowBlur = 5; g.fillStyle = '#ff5a52'; g.beginPath(); g.arc(x + 5, y, 4.4, 0, 7); g.fill(); g.shadowColor = '#ff3a30'; g.shadowBlur = 9; g.fill(); g.shadowColor = 'rgba(3,9,20,.85)'; g.shadowBlur = 5; g.fillStyle = 'rgba(255,214,210,.92)'; g.fillText('송신', x + 15, y + .5); g.restore();
}
const click = () => { WAR.click(1, 0, 1); try { navigator.vibrate?.(12); } catch {} };
/* 북쪽으로 가는 동안의 이야기。말이 끝나면 길잡이가 시작된다 */
function* hello(w, P) {
  const me = w.me; P.quiet = 1; yield* wait(1.0); say('a1', { cut: 1, keep: 6 }); yield* hush(5); click(); X.mic_ = .01; X.mic = 0; yield* wait(1.9); for (const id of ['a2', 'a3', 'a4', 'a6', 'a7']) say(id, { keep: 20 }); yield* hush(20); yield* wait(.25); P.quiet = 0;
}

/* ---------- 임무 5 ---------- */
const S0 = 33000, GAP = 2400, HIT = 620;
const N5 = {
  me: 'f4d', foe: 'f4d', types: [], realm: ID, vox: INTERCOM.packs, reins: 6.5, free: false, nodive: true,
  cast(w) { soft(); if (!kitNow.il28) { const K = kitNow.il28 = heavyKit('il28'); K.skin.color.setRGB(.075, .088, .078); K.skin.metalness = .1; K.skin.roughness = .8; } kits.il28 = Promise.resolve(kitNow.il28); w.lead = WAR.join(w, 'f4d', 0, { guard: SAFE }); w.b = [0, 1, 2].map(() => WAR.join(w, 'il28', 1)); w.a = w.b; },
  parts: [function* (w, P) {
    const me = w.me, again = P.same, got = {}, once = k => got[k] ? 0 : got[k] = 1; Object.assign(X, { t: 0, on: 0, sure: 0, off: 0, last: '', rep: 0, back: 0, wait: 0, say: 0, in: undefined, n: 0, oks: 0, cuts: 0, sung: 0, asked: 0, kmo: null, kmn: 9, msl: null, under: 0, under_: 0, mic_: 0, mic: 0, km: 1e5, ease: 1 - .05 * Math.min(3, again || 0), ac: 0, done: 0, sea: 0, upAt: 0, far: 300, lull: 0, spray: 0, close: 0, eye: 0 }); w.free_ = tidy; Object.assign(w.foe, { alive: false, sunk: true, hide: true, unseen: 1 });
    TOUR2.sortie(w, P, on => dt => {}, {}, { call() {}, shout() {}, cut() {}, clear() {}, early() {}, still() {} }, o => { X.n++; if (X.n < 3) say('n' + X.n, { cut: 1, keep: 2 }); X.kmo = null; X.a0 = undefined; });
    P.mute = 0; P.sing = 0; P.quiet = 0; P.cruise = 300; P.floor = 165; P.hushed = 1; V3.tags = []; for (const o of w.b) put(o, [0, 9000, 30000], F0, 148); for (const o of w.b) { o.unseen = 1; o.rail = head(F0, 148); o.eye = { k: 0, hold: 0, told: 1e9 }; }
    const step = P.each, tick = dt => { X.t += dt; murk(dt); if (X.mic_) { X.mic_ = Math.min(1, X.mic_ + dt); X.mic += dt; } }; P.paint = () => { glow(); stings(); bursts(); }; Object.assign(FLAK, { wait: 5, list: [] }); w.prey = [w.them, [me]]; w.hot = true; window.ENDED = '';
    const line = () => { w.b.forEach((o, i) => { bomber(o, i, S0 + 900 * Math.min(3, again || 0) + GAP * i, [0, 260, -240][i], HIGH + [0, 90, -60][i], w); showPlane(o.slot, o, 0, true); }); const T = w.b[2], k = Math.min(3, again || 0), u = spin(F0, UP, [4, 16, 10, 5][k] * D2), D = [4300, 2300, 1700, 1300][k]; put(me, add(T.pos, mul(u, -D)), F0, 285); me.pos[1] = T.pos[1] + 70; me.ground = 0; trails = {}; paths = {}; setFoe(w, T, 1); moveCamera(0, true); };
    if (!again) {
      P.each = tick; sky(0); yield* SCRAMBLE.go(w, P, { L: [me], title: { no: '임무 5', name: '민방위 훈련', when: '1976년 1월 15일 새벽, 대구' }, place: () => { const q = BASE.at(900, 0), u = dirOf(225); put(me, [q.p[0], q.p[1] + 330, q.p[2]], norm([u[0], .17, u[2]]), 205); me.rail = head(norm([u[0], .23, u[2]]), 225); show(w); }, join: { T: 7.4, cam: [[-34, -7, 21], [-30, 2, 12], [-25, 6, 3]], fov: [30, 36, 46], lead: 6 }, say: [[.5, { who: 'C', s: SAY.r1[1] }], [.2, { who: 'G', s: SAY.r2[1] }], [.1, { who: 'L', s: SAY.r3[1] }]] }); me.rail = null; me.air = null;
    }
    line(); sky(1); show(w); moveCamera(0, true); post.cut(); Object.assign(V3, { black: 0, lift: 1 }); P.hold = null; P.mute = 0; arms(w, 0); P.each = dt => { step(dt); tick(dt); }; P.over = () => { shadows(); lamp(); gauge(w); };
    if (!again) { yield* hello(w, P); } else { X.mic_ = .01; yield* wait(.5); say('a6', { cut: 1, keep: 4 }); yield* hush(3); }
    yield; let t = 0; X.say = .2; X.upAt = X.t + 12;
    while (true) {
      const dt = yield; t += dt; if (!COMM.S.goal) COMM.goal('기지에 닿기 전에 폭격기 셋을 막는다'); fly(w, P, dt, got, once); guide(w, P, dt); guns(w, dt); { const T = next(w); ack(w, dt, T, T ? far(T, me) : 0, once); if (X.n === 1 && !got.calm && (X.lull = (X.lull || 0) + dt) > 5 && !COMM.busy() && T && !T.q.in && far(T, me) > 900) { got.calm = 1; say('f2', { keep: 2 }); say('f3', { keep: 4 }); } } if (!me.guard || me.guard === 1 || !me.guard.tail) me.guard = TAIL;
      if (!lives(w).length) break; const hit = lives(w).find(o => left(o) < HIT); if (hit) { window.ENDED = 'base'; WAR.fail('기지가 맞았다', null, { tip: '콧노래가 나는 쪽으로 계속 가면 폭격기가 나온다', cam: bombs(w, hit) }); while (true) yield; }
    }
    window.ENDED = 'clear'; HUMMER.S.vol = 1; P.over = () => lamp(); P.loaf = P.floor = P.slam = 0; yield* TOUR2.won(w, P); yield* wait(.5); say('n3', { keep: 4 }); yield* wait(2.4); yield* over(w, P); yield* TOUR2.report(w, P, 105);
  }]
};
const TAIL = () => .17 * (1 - .16 * Math.min(3, fight?.play?.same || 0)); TAIL.tail = 1;

/* ---------- 기지 ---------- */
/* 기지의 대공포。폭격기가 가까이 오면 활주로 둘레의 네 곳에서 쏘아 올린다(맞지는 않는다) */
const SITES = [[-420, 130], [260, -150], [620, 120], [-60, -170]];
function guns(w, dt) {
  const o = lives(w).filter(o => o.pos[1] < DECK && left(o) < 5600).sort((a, b) => left(a) - left(b))[0]; if (!o) return; X.ac -= dt; if (X.ac > 0) return; X.ac = few ? .11 : .055; X.gun = (X.gun || 0) + 1; const q = BASE.at(...SITES[(X.gun / 9 | 0) % 4]), m = add(q.p, [0, 2.4, 0]), P0 = add(o.pos, mul(o.f, o.V * far(o, { pos: m }) / 760 + rand(-70, 30))), D = norm(add(sub(P0, m), mul(anyDir(), far(o, { pos: m }) * .020)));
  bit({ p: m, v: mul(D, 760), r: 1.5, grow: 0, life: rand(4.2, 6), col: [1, .42, .16], a: .95, glow: 1, drag: .05 }); if (X.gun % 5 === 0) BRIDGE.flak(add(o.pos, mul(anyDir(), rand(60, 190))), .8);
}
/* 못 막았을 때。격납고 줄을 따라 차례로 떨어진다 */
function bombs(w, o) {
  raise(); K.a.visible = K.b.visible = false; runners(0, 99); const e = add(BASE.at(322, -34).p, [0, 30, 0]), at = add(BASE.at(104, 92).p, [0, 9, 0]), hole = u => BASE.at(lerp(-64, 206, u), lerp(146, 78, u)).p; let n = 0, m = 0;
  return t => { while (n < 8 && t > .5 + n * .27) { const u = n / 7, p = BASE.at(lerp(-64, 206, u), lerp(146, 78, u) + (n % 2 ? 9 : -9)).p; blast(add(p, [0, 3, 0]), [0, 15, 0], 1.35); BRIDGE.flak(add(p, [0, 12, 0]), 1.8); view.shake = .7; shot(52, .38, 1.1, 'lowpass'); n++; } while (m < (t - 1.3) * (few ? 9 : 18)) { const p = hole(((m++ * 3) % 8) / 7), k = rand(.03, .07); bit({ p: add(p, [rand(-5, 5), 3, rand(-5, 5)]), v: [rand(-1, 3), rand(7, 12), rand(-2, 2)], r: rand(4, 7), grow: 7, life: rand(2.6, 4), col: [k, k, k * 1.05], a: rand(.5, .75), drag: .3 }); if (m % 3 === 0) bit({ p: add(p, [rand(-4, 4), 2, rand(-4, 4)]), v: [0, rand(3, 6), 0], r: rand(2, 4), grow: 2, life: rand(.5, .9), col: [1, .45, .12], a: .8, glow: 1 }); } return { p: e, f: norm(sub(at, e)), u: UP, fov: wideFov(40) }; };
}

/* ---------- 눈금 ---------- */
/* 위 가운데。왼쪽에서 오른쪽 끝의 기지까지、폭격기 셋과 나 */
function gauge(w) {
  const G = COMM.S.goal; if (!G) return; const a = clamp((G.t - 3.3) / .4, 0, 1), low = H < 480, y = low ? 39 : 47, n = low ? 200 : 240, x = W / 2 - n / 2, top = S0 + 3 * GAP, at = s => x + n * clamp(1 - s / top, 0, 1) ** 1, near = X.km < 5000, c = near ? '#ff6a70' : '#fff'; if (a <= 0) return; g.save(); g.globalAlpha *= a * TOUR2.room(); g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = 'rgba(3,9,20,.85)'; g.shadowBlur = 4; g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.34)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + n, y); g.stroke();
  g.lineWidth = 1.8; g.strokeStyle = c; g.beginPath(); g.moveTo(x + n + 6, y + 6); g.lineTo(x + n + 6, y - 3); g.arc(x + n + 14, y - 3, 8, PI, 0); g.lineTo(x + n + 22, y + 6); g.closePath(); g.stroke();
  for (const o of w.b) { const q = at(o.alive && !o.sunk ? o.q.at = left(o) : o.q.at ?? left(o)); if (!o.alive || o.sunk) { g.lineWidth = 1.8; g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(q - 3, y - 3); g.lineTo(q + 3, y + 3); g.moveTo(q + 3, y - 3); g.lineTo(q - 3, y + 3); g.stroke(); continue; } g.fillStyle = o === w.foe ? '#ffd34d' : c; g.beginPath(); g.moveTo(q + 7, y); g.lineTo(q + 2, y - 1.7); g.lineTo(q + .6, y - 8); g.lineTo(q - 2, y - 8); g.lineTo(q - 1.6, y - 1.6); g.lineTo(q - 5.4, y - 1.2); g.lineTo(q - 7, y - 4); g.lineTo(q - 8, y - 4); g.lineTo(q - 7.4, y); g.lineTo(q - 8, y + 4); g.lineTo(q - 7, y + 4); g.lineTo(q - 5.4, y + 1.2); g.lineTo(q - 1.6, y + 1.6); g.lineTo(q - 2, y + 8); g.lineTo(q + .6, y + 8); g.lineTo(q + 2, y + 1.7); g.closePath(); g.fill(); }
  { const q = at(mine(w)); g.strokeStyle = '#a9d3ff'; g.lineWidth = 2; g.beginPath(); g.moveTo(q - 4, y + 16); g.lineTo(q, y + 11); g.lineTo(q + 4, y + 16); g.stroke(); }
  if (!V3.shot) for (const o of lives(w)) if (o.q.in && o.hp < 99) { const p = spot(vis(o).pos || o.pos); if (!p.on || p.x < 20 || p.x > W - 20 || p.y < 50 || p.y > H - 20) continue; const y1 = Math.round(p.y - clamp(extentOf(o) * focal() / p.z * .5, 12, 70)) - 20, u = clamp(o.hp / 100, 0, 1); g.lineWidth = 3; g.strokeStyle = 'rgba(4,14,32,.6)'; g.beginPath(); g.moveTo(p.x - 17, y1); g.lineTo(p.x + 17, y1); g.stroke(); g.strokeStyle = o.fire ? '#ff8a3c' : '#fff'; g.beginPath(); g.moveTo(p.x - 17, y1); g.lineTo(p.x - 17 + 34 * u, y1); g.stroke(); } g.restore();
}

/* ---------- 땅의 사람들 ---------- */
/* 주기장。확성기 기둥과 사람 둘、그 너머에 팬텀이 늘어서 있다。시작의 사이렌과 끝의 노래가 같은 자리 */
const K = { G: null, run: [] }, EYE = [250, 49], LOOK_ = [-.96, .28];
function yard() {
  if (K.G) return; const paint = SURFKIT.paints()[0], B = SURFKIT.carve(), fat = { c: [.085, .092, .052], t: [.080, .086, .050], cap: [.060, .066, .036] }, suit = { c: [.095, .105, .060], t: [.090, .098, .058], cap: [.035, .035, .038] }, tin = [.20, .21, .20], dark = [.05, .052, .05];
  B.rod([9.2, 0, -3.1], [9.2, 5.0, -3.1], .075, .055, 7, [.16, .12, .08]); for (const [a, s] of [[150, 1], [30, -1]]) { const c = Math.cos(a * D2), q = Math.sin(a * D2); B.rod([9.2 - c * .1, 3.85 + .12 * s, -3.1 + q * .1], [9.2 - c * .36, 3.85 + .12 * s, -3.1 + q * .36], .07, .09, 9, dark); B.rod([9.2 - c * .36, 3.85 + .12 * s, -3.1 + q * .36], [9.2 - c * .78, 3.85 + .12 * s, -3.1 + q * .78], .10, .27, 12, tin, dark); }
  B.block(9.05, 9.35, 1.1, 1.65, -3.25, -2.98, [.10, .105, .10]); K.still = new THREE.Mesh(B.geo(), paint); K.G = new THREE.Group(); K.G.userData.land = 1; K.G.add(K.still);
  const two = (a, b) => { const C = SURFKIT.carve(); SQUID.man(C, 9.9, 0, 1.25, { ...fat, ...a }); SQUID.man(C, 10.3, 0, 2.55, { ...suit, ...b }); const m = new THREE.Mesh(C.geo(), paint); K.G.add(m); return m; };
  K.a = two({ face: 62, arms: [[.30, 1.0, -.12], [.30, 1.02, .16]] }, { face: 250, arms: [[.06, .80, -.30], [.24, 1.02, .20]] }); K.b = two({ face: 196, arms: [[.14, .80, -.28], [.20, 1.60, .10]] }, { face: 168, arms: [[.10, .78, -.27], [.10, .80, .27]] });
  { const C = SURFKIT.carve(); SQUID.man(C, 0, 0, 0, { ...fat, arms: [[.34, 1.04, -.22], [-.26, 1.0, .24]] }); const geo = C.geo(); K.run = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(geo, paint); K.G.add(m); return Object.assign(m, { at_: [34 + 7 * i, [7, 12, 9, 15, 11, 18][i]], v_: 5.0 + .5 * (i % 3) }); }); }
}
function raise() { yard(); const q = BASE.at(...EYE), f = q.f, r = q.r, F = norm(add(mul(f, LOOK_[0]), mul(r, LOOK_[1]))); BASE.set(K.G, q.p, F); scene.add(K.G); K.G.updateMatrixWorld(true); BASE.on(ID); }
function strike() { if (K.G) scene.remove(K.G); BASE.off(); }
const spotAt = p => new THREE.Vector3(...p).applyMatrix4(K.G.matrixWorld).toArray();
/* 사이렌。낮은 데서 올라갔다가 내려온다 */
function wail(T, v = .05) { if (!ac || !prefs.loud) return null; const t = ac.currentTime, o = ac.createOscillator(), o2 = ac.createOscillator(), a = gain(0, bus.sfx), f = filt('lowpass', 1500, .8, a); o.type = 'sawtooth'; o2.type = 'square'; const k = gain(.35, f); o.connect(f); o2.connect(k); for (const [q, m] of [[o, 1], [o2, 1.004]]) { q.frequency.setValueAtTime(190 * m, t); for (let i = 0; i * 5.2 < T; i++) { q.frequency.linearRampToValueAtTime(610 * m, t + i * 5.2 + 2.5); q.frequency.linearRampToValueAtTime(330 * m, t + i * 5.2 + 5.2); } q.start(t); q.stop(t + T + .2); } a.gain.linearRampToValueAtTime(v, t + .5); a.gain.setValueAtTime(v, t + T - .8); a.gain.linearRampToValueAtTime(0, t + T); o.onended = () => a.disconnect(); return { stop() { try { a.gain.cancelScheduledValues(ac.currentTime); a.gain.setTargetAtTime(0, ac.currentTime, .12); o.stop(ac.currentTime + .8); o2.stop(ac.currentTime + .8); } catch {} } }; }
/* 관제탑의 빨간 등과, 활주로 등 */
function lights(t, k = 1) { const q = BASE.at(14, 84), p = add(q.p, [0, 11.2, 0]), d = len(sub(p, view.pos)), on = Math.max(0, Math.sin(t * 2.6)) ** 2; fx.puff(p, Math.max(.3, d * .0016), 0, 0, [1, .18, .10], .95 * on * k, 1, 1); fx.puff(p, 5, 0, 0, [1, .20, .10], .22 * on * k, 1, 1); BASE.flares(.9 * k); for (const [s, z] of [[60, 117], [104, 117], [150, 94]]) { const u = add(BASE.at(s, z).p, [0, 5.4, 0]), e = len(sub(u, view.pos)); fx.puff(u, Math.max(.22, e * .0013), 0, 0, [1, .78, .46], .9 * k, 1, 1); fx.puff(u, 3.4, 0, 0, [1, .66, .34], .12 * k, 1, 1); } }
function runners(t, go) { const u = Math.max(0, t - go); K.run.forEach((m, i) => { const x = m.at_[0] - .2 * u * m.v_, z = m.at_[1] - u * m.v_, on = u > 0 && z > -16; m.visible = on; if (!on) return; m.position.set(x, .07 * Math.abs(Math.sin(t * 9 + i * 2)), z); m.rotation.set(0, PI / 2 + .2, 0); m.rotateZ(-.22 + .05 * Math.sin(t * 18 + i)); }); }
function breath(t, dt) { if (dt <= 0 || Math.random() > dt * 9) return; const w = t % 3.1; if (w > .9) return; for (const p of [[9.62, 1.66, .98], [10.12, 1.66, 2.40]]) bit({ p: spotAt(p), v: [rand(-.1, .1), rand(.05, .2), rand(-.1, .1)], r: .05, grow: .26, life: rand(.9, 1.5), col: [.62, .66, .74], a: .10, drag: 1 }); }
const eyeAt = (t, up = 0) => { const e = spotAt([.5 + .10 * t, 1.62, -.25]), a = spotAt([12, 2.55 + up, .1]); return { p: e, f: norm(sub(a, e)) }; };
CODA.SHOTS.drill = {
  sky: 1, cap: '1976년 1월 15일 새벽, 대구', T: 13.4, talk: [[1.6, { who: 'M', s: '오늘 15일이죠?' }], [3.6, { who: 'L', s: '민방위 훈련.' }], [5.6, { who: 'M', s: '이 새벽에요?' }], [7.6, { who: 'B', s: '비상, 비상. 훈련이 아니다.' }], [10.9, { who: 'G', s: '허 중위, 타.' }]],
  load: async () => { await Promise.all([REALM.load(ID), needKit('f4d')]); },
  in() { if (REALM.S.on !== ID) REALM.show(ID); X.t = 0; X.sea = 0; X.in = undefined; sky(0); WX.S.now.fog = 0; raise(); K.a.visible = true; K.b.visible = false; K.hide = (fight?.all || []).filter(o => !o.unseen); for (const o of K.hide) o.unseen = 1; CODA.quiet(0, .2); FOLEY.wind(.06, 1); bits.length = 0; K.siren = wail(15.6, .045); post.cut(); },
  step(dt) { const t = CODA.S.t; runners(t, 8.6); breath(t, dt); K.t = t; },
  draw() { lights(CODA.S.t); },
  cam() { const t = CODA.S.t, q = eyeAt(t); cam.pit = 0; CX = W / 2; CY = H / 2; view.look = 0; view.shake = 0; view.f = q.f; view.u = norm(add(UP, mul(cross(q.f, UP), .006 * Math.sin(t * .7)))); view.fov = wideFov(30); aimCamera(q.p, q.f, view.u, view.fov, true); return true; },
  out() { strike(); K.siren?.stop(); K.siren = null; for (const o of K.hide) o.unseen = 0; K.hide = []; FOLEY.wind(0); X.in = undefined; SCENE.S.expo = 1; WX.set('clear'); CODA.quiet(1, .2); bits.length = 0; }
};
/* 끝。같은 자리에서 둘이 올려다보고、확성기에서 노래가 흐르는 가운데 팬텀이 지나간다。그다음 하늘에서、단추를 알아챈다 */
function* over(w, P) {
  const me = w.me, T = 9.6, who = HUMMER.S.who; yield* TOUR.fade(1, .6); arms(w, 1); P.hold = { thr: .8 }; P.mute = 1; V3.tags = []; COMM.goal(null); sky(0); raise(); K.a.visible = false; K.b.visible = true; runners(0, 99); for (const o of w.b) { o.unseen = 1; if (!o.alive) Object.assign(o, { sunk: true, crashed: true, popped: 1, rail: null }); } bits.length = 0; FOLEY.wind(.05, .3); HUMMER.S.who = ['스피커', '#ffb9a6']; HUMMER.S.vol = 1.5; P.sing = 1; P.quiet = 0; if (!HUMMER.live) HUMMER.go(0);
  const A = BASE.at(...EYE), D = dirOf(165), R = cross(D, UP), aim = add(A.p, mul(R, -38)), V = 168, t0 = 6.9; me.rail = { k: 'still', fly(o) { o.thr = .8; } }; let F = null, said = 0, by = 0; const at = t => { const p = add(aim, mul(D, (t - t0) * V)); p[1] = A.p[1] + 86; return p; };
  film(t => { const q = eyeAt(t * .5), p = at(t), d = norm(sub(p, q.p)), k = ss(2.6, 4.9, t); Object.assign(me, { pos: p, V, f: D, nose: norm([D[0], .03, D[2]]), ground: 0, n: 1 }); me.u = me.cu = flat(spin(UP, D, .10 * Math.sin(t * .8)), me.nose); const a = norm([lerp(q.f[0], d[0], .93 * k), lerp(q.f[1], d[1], .93 * k), lerp(q.f[2], d[2], .93 * k)]); F = a; lights(t); return { p: q.p, f: F, u: UP, fov: wideFov(lerp(30, 40, k)), lo: 1 }; }, T + 2);
  let t = 0; while (t < T) { const dt = yield; t += dt; V3.black = Math.max(1 - ss(0, .6, t), ss(T - .5, T - .05, t)); breath(t, dt); if (!said && t > .9) { said = 1; say('g1', { cut: 1, keep: 9 }); say('g2', { keep: 9, room: 1 }); } if (!by && t > t0 - 1.1) { by = 1; SCENE.passBy(me); } }
  strike(); FOLEY.wind(0); HUMMER.S.who = who; V3.shot = null; V3.black = 1; me.rail = null; me.air = null; put(me, add(BASE.at(0, 0).p, [0, 330, 0]), dirOf(100), 205); me.rail = lull(head((o, w) => { const a = (100 + 1.1 * (X.t - X.t1)) * D2; return [Math.sin(a), 0, -Math.cos(a)]; }, 205)); X.t1 = X.t; show(w); HUMMER.S.vol = 1; P.sing = 1; X.in = undefined; sky(0);
  film(t => { const f = me.f, r = cross(f, UP), p = vis(me).pos || me.pos, e = add(p, add(mul(f, 19 - .5 * t), add(mul(r, 15 + .3 * t), [0, 3.4, 0]))); return { p: e, f: norm(sub(add(p, mul(f, 2.2)), e)), u: UP, fov: wideFov(36), lo: 1 }; }, 60);
  t = 0; const talk = (function* () { yield* wait(1.2); say('e1', { cut: 1, keep: 20 }); yield* wait(.2); HUMMER.rest(); P.sing = 0; P.quiet = 1; yield* hush(6); say('e2', { keep: 20 }); yield* hush(4); click(); X.took = X.mic; X.mic_ = 0; yield* wait(.7); const n = clamp(Math.round(X.sung / 21.3), 2, 12); for (const id of ['e3', 'e4', ['C', `그쪽 송신 단추가 눌려 있었습니다. ${clockOf(X.took)}이요.`], 'e6', ['C', `1절만 ${TOUR2.TIMES[n]} 번이요.`], 'e8']) say(id, { keep: 30 }); yield* hush(30); yield* wait(.8); })();
  talk.next(0); while (true) { const dt = yield; t += dt; V3.black = 1 - ss(0, .5, t); if (talk.next(dt).done) break; } yield* TOUR.fade(1, .7); X.done = 1; X.in = undefined; sky(1); X.sea = 1; WX.set('clear'); SCENE.S.expo = 1.15;      // 報告は、雲の上の夜明け。地面だけ隠して、陽は戻す
}
function tidy() { SCENE.S.expo = 1; X.eye = 0; X.sea = 0; strike(); K.siren?.stop(); if (X.in) sky(0); X.in = undefined; WX.set('clear'); X.mic_ = 0; X.msl = null; HUMMER.S.who = ['허락', '#ffd98a']; }

DOOR.OWN[105] = { cap: '그날 아침, 대구 격납고. 바퀴 덮개 안쪽', say: [['M', '다들 2절을 기다렸습니다.'], ['G', '2절은 금지다.'], ['M', '1절도 금지곡입니다.']] };
TOUR2.TIP[105] = '꼬리 총은 아래로는 못 쏜다. 밑으로 들어가서 쏜다';
TOUR2.add(105, {
  at: ['임무 5', '1976년 1월, 대구', '민방위 훈련'], text: { air5: SAY.air5, drill5: SAY.drill5 }, line: [{ shots: ['drill'] }, { fly: N5 }, DOOR.line(105, ['fact105'])],
  paper: { date: '1976년 1월 15일', air: 'air5', num: n => `모두 ${TOUR2.TIMES[n]} 번 울렸습니다.`, joke: 'drill5', solo: 1, note: '후방석의 노래가 전 기지에 방송됨. 송신 단추 고장.', dare: () => ['콧노래 놓친 것', X.cuts ? `${X.cuts}번` : '없음', X.cuts < 6], log: () => { const n = TOUR2.sumOf(), T = TOUR2.T; return { n, word: '격추', unit: '대', kill: n ? `폭격기 ${n}대` : '', ammo: T.fox ? `미사일 ${T.fox}발` : '' }; } },
  fact: '민방위대는 1975년 9월에 만들어졌다. 매달 15일이 민방위의 날이어서, 사이렌이 울리면 거리의 차가 멈추고 걷던 사람도 그 자리에 섰다.'
});
return { N5, X, FLAK, salvo, lane, left, sky, wail, IN, UNDER };
})();
