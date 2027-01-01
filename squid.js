'use strict';
/* ==================================================================
   2편(1970年代)の任務3 오징어잡이。달 없는 밤、포함 둘と、미그-21 を積んだ배が、불을 끄고 선으로 돌아간다
   SCOW  미그를 실은 배。積み木(groundkit.js)で組み、甲板に本物の機体を載せる。機銃の座は포함の物を借りる
   SQUID.N3  戦い。조명탄 を灯し、ロケット 19発ずつ 4回と機関砲で、3隻とも선を越える前に沈める
   CODA.SHOTS.raise  任務2と3の間の画。바다에서 건진 미그를 싣고 불을 끈다      CODA.SHOTS.shoal  終わりの画。얕은 바다に翼の先が残る
   ================================================================== */
const SQUID = (() => {
const { wait, till, put, from, rel, far, dirOf, form, head } = WAR, D2 = PI / 180;

/* ---------- 미그를 실은 배 ---------- */
/* 長さ 35m の平らな作業船。後ろに操舵室と起重機、前は広い甲板 */
SURFKIT.SHAPES.scow = () => {
  const K = SURFKIT.carve(), C = SURFKIT.C, j = (c, k) => c.map(v => v * k), g = [.050, .060, .066], up = [.155, .165, .160], deck = [.046, .043, .039], rust = C.rust, dark = C.dark, steel = C.steel;
  K.hull([[-17.4, 3.7, 2.1, 3.5, .10, -1.0], [-12, 4.35, 2.0, 4.15, .05, -1.5], [0, 4.45, 1.95, 4.25, .05, -1.6], [8, 4.2, 2.25, 3.7, .15, -1.5], [12.6, 2.9, 2.9, 2.0, .5, -1.1], [15.8, 1.0, 3.5, .55, 1.3, -.3], [17.4, .03, 3.8, .03, 2.4, 1.2]], g, C.red, deck, .30);
  for (const s of [-1, 1]) { for (let x = -15; x < 9; x += 3.4) K.rod([x, 1.2, s * 4.42], [x + .02, .6, s * 4.44], .34, .34, 7, C.tyre, C.tyre); K.block(-9.6, 9.6, 1.66, 2.42, s * 4.22 - .05, s * 4.22 + .05, j(g, 1.2)); for (let i = 0; i < 9; i++) { const x = -15 + i * 3.1 + (i * 7 % 3) * .5; K.quad([x, .5, s * 4.38], [x + .5, .5, s * 4.38], [x + .42, 1.7, s * 4.49], [x + .1, 1.7, s * 4.49], s > 0 ? j(rust, .8) : j(rust, .7)); } }
  for (let x = -9; x < 11; x += 1.15) K.block(x, x + .05, 1.655, 1.672, -3.9, 3.9, j(deck, .6));      // 甲板の板の継ぎ目
  /* 後ろの建物 */
  K.block(-16.4, -10.6, 1.7, 4.3, -2.7, 2.7, up, j(up, .8), .1, .15, .08); K.block(-15.0, -11.3, 4.3, 6.5, -2.05, 2.05, up, j(up, .75), .15, .25, .08); K.block(-11.62, -11.28, 5.15, 6.0, -1.8, 1.8, C.glass); for (const s of [-1, 1]) { K.block(-14.4, -11.9, 5.2, 6.0, s * 1.98 - .04, s * 1.98 + .04, C.glass); for (const x of [-15.5, -14, -12.5]) K.rod([x, 3.1, s * 2.66], [x, 3.1, s * 2.74], .20, .20, 8, C.glass); for (let x = -16; x <= -11; x += 1) K.rod([x, 4.3, s * 2.55], [x, 5.1, s * 2.55], .025, .025, 4, steel, null); K.rod([-16, 5.1, s * 2.55], [-11, 5.1, s * 2.55], .025, .025, 4, steel, null); }
  K.rod([-15.7, 4.3, 0], [-15.9, 7.4, 0], .48, .42, 10, j(g, 1.3), dark); K.rod([-13.2, 6.5, 0], [-13.3, 10.4, 0], .10, .05, 6, steel); K.rod([-13.25, 9.2, -1.3], [-13.25, 9.2, 1.3], .04, .04, 4, steel);
  /* 起重機。柱は建物の前、腕は左舷へ寝かせてある */
  K.rod([-9.7, 1.7, 0], [-9.7, 9.6, 0], .32, .22, 9, steel); for (const s of [-1, 1]) K.rod([-10.6, 4.2, 2.2 * s], [-9.7, 8.8, .1 * s], .08, .08, 5, steel); K.block(-10.4, -9.0, 1.7, 2.7, -3.4, -1.7, [.10, .085, .05]); K.rod([-9.7, 3.15, -2.9], [-9.7, 3.15, -2.2], .46, .46, 10, [.11, .09, .06], j(steel, .7));
  /* 機体を載せる台と、縛る綱 */
  for (const x of [-4.2, 2.6]) { K.block(x - .22, x + .22, 1.66, 2.05, -1.5, 1.5, C.wood); for (const s of [-1, 1]) K.hexa([[x - .2, 2.05, s * 1.0 - .3], [x + .2, 2.05, s * 1.0 - .3], [x + .2, 2.05, s * 1.0 + .3], [x - .2, 2.05, s * 1.0 + .3]], [[x - .2, 2.75, s * .82 - .1], [x + .2, 2.75, s * .82 - .1], [x + .2, 2.45, s * .82 + .16], [x - .2, 2.45, s * .82 + .16]], C.wood); }
  for (const [x, y, w] of [[-5.6, 3.72, 3.6], [-1.3, 3.86, 3.8], [3.9, 3.66, 3.7]]) for (const s of [-1, 1]) K.rod([x, y, 0], [x + .1, 1.75, s * w], .035, .035, 4, [.30, .24, .14], null);
  /* 鼻を覆う 천막 */
  { const c = C.canvas, L = [[5.2, .86], [6.8, .84], [8.3, .70], [9.3, .40]], ring = (x, r) => [[x, 1.70, -r - .55], [x, 2.9, -r * 1.02], [x, 3.05 + r * .95, -r * .42], [x, 3.05 + r * .98, r * .42], [x, 2.9, r * 1.02], [x, 1.70, r + .55]]; for (let i = 0; i < L.length - 1; i++) { const a = ring(...L[i]), b = ring(...L[i + 1]); for (let k = 0; k < 5; k++) K.quad(a[k], a[k + 1], b[k + 1], b[k], j(c, .72 + .12 * ((i + k) % 3))); } const e = ring(...L[3]); for (let k = 1; k < 5; k++) K.tri(e[0], e[k], e[Math.min(5, k + 1)], j(c, .7)); }
  K.block(-8.6, -7.4, 1.7, 2.5, 2.2, 3.5, [.13, .11, .06]); for (const [x, z] of [[10.6, 1.1], [11.2, -.9], [-7.9, -3.3]]) K.rod([x, 1.9, z], [x, 2.9, z], .33, .33, 8, rust); K.rod([13.0, 2.7, 0], [13.0, 3.4, 0], .8, .7, 9, g);
  K.man(-8.2, 1.7, 1.2, C.navy2); K.man(-6.9, 1.7, -2.6, C.khaki); K.man(10.2, 2.2, 2.0, C.navy2); K.man(-13.9, 6.5, 1.0, C.navy2); return K.geo();
};
const SCOW = { name: '배', full: '미그를 실은 배', surf: 'sea', len: 35, b: 20, wide: 8.9, tall: 7.0, V: 11, hard: .42, blow: .80, skin: 1, boxes: [['body', -17, 16, -.8, 2.3, -4.3, 4.3], ['pilot', -16.2, -10.8, 2.3, 6.5, -2.5, 2.5], ['engine', -7.5, 8.8, 2.3, 4.4, -1.6, 1.6]], aa: [{ kind: 'kpv', n: 2, rps: 5, at: [13.0, 4.0, 0], R: 1500, sig: .012 }, { kind: 'kpv', n: 2, rps: 5, at: [-12.9, 7.3, 0], R: 1500, sig: .012 }] };
/* 飛行の計算には使わないが、機体の値を読む所が困らないように埋めておく(ground.js の標的と同じ) */
{ const a = Object.assign(SCOW, { id: 'scow', ward: 1, side: 'red', year: 0, era: -1, engine: 'prop', m: 9000, S: 20, cruise: 40, ammo: 0, v0: 850, nMax: 2, nMin: -1, tol: 2, gOn: 1, roll: [[0, 1]], rollT: 1, brake: 0, vne: 900, snap: 0, style: '', alt: 0, spec: {}, guns: [{ kind: 'm2', n: 1, rps: 1, rounds: 0, at: [0, 0, 0] }] }), L = a.len / 2, B = a.wide / 2; a.best = Array.from({ length: 14 }, () => ({ vs: a.V, ws: .05, vc: a.V })); a.hull = { body: [-L, L, a.tall * .4, a.tall * .5, B], wing: [1, 0, -1, 0, B, .5], fin: [-1, 0, .5, 1, 0], stab: [-1, 0, B, .5], eng: [-L, 0], pit: [0, L] }; a.cut = a.boxes.map(([z, x0, x1, y0, y1, z0, z1]) => [z, [[1, 0, 0, x1 + FAT], [-1, 0, 0, -x0 + FAT], [0, 1, 0, y1 + FAT], [0, -1, 0, -y0 + FAT], [0, 0, 1, z1 + FAT], [0, 0, -1, -z0 + FAT]]]); AIRCRAFT.scow = a; LOOK.scow = { tip: [0, 0, 0], jets: [], smoke: 0, hum: 'merlin', eye: null }; }
/* 甲板の機体と、機銃の座を付ける。1度付ければ、やり直しても同じ物を使う */
const ON_DECK = [-.6, 3.02, 0];
function rigBoat(c) {
  if (c.mig_ || !kitNow.mig21) return c; const q = SURFKIT.craftOf('chaho'); q.guns.forEach((G, i) => { G.yaw.position.set(...[[13.0, 3.85, 0], [-12.9, 7.05, 0]][i]); c.body.add(G.yaw); c.guns.push(G); });
  const m = c.mig_ = makeAircraft(kitNow.mig21); Object.assign(m, { kit: kitNow.mig21, look: LOOK.mig21, slot_: 'deck' }); m.root.traverse(o => { o.castShadow = false; }); m.root.position.set(...ON_DECK); c.body.add(m.root); return c;
}

/* ---------- 말 ---------- */
Object.assign(LINES.WHO, { K: ['선장', '#ffb3a8'], J: ['선원', '#ffb3a8'] });
const SAY = {
  y1: ['Y', '레이더에 배 셋이 잡힌다. 불을 껐다.'], g1: ['G', '고깃배 아닙니까?'], y2: ['Y', '고깃배는 불을 켠다. 4월에 빠진 미그를 건져 간다.'], y3: ['Y', '선 넘기 전에 셋 다 가라앉혀. 하나만 돌아가도 빠진 자리를 안다.'],
  o1: ['G', '그 노래, 제목이 뭔가?'], o2: ['L', '불을 켜 두세요요.'], o3: ['G', '뭘 켜?'], o4: ['L', '제목이요. 등화관제에 방해된다고 금지됐어요.'], o5: ['G', '조명탄.'], o6: ['L', '네, 불 켭니다.'], o7: ['L', '불 켤게요!'],
  k1: ['K', '누가 불 켰나!'], k2: ['J', '하늘입니다!'], see: ['L', '셋이요! 가운데 배에 날개 있어요!'], see2: ['G', '저거군.'],
  aa: ['L', '올라와요! 꺾으면서 가요!'], p3: ['L', '한 통 나갔어요. 세 통 남았어요.'], p2: ['L', '두 통 남았어요.'], p1: ['L', '마지막 한 통이요.'], p0: ['L', '로켓 끝이요. 기관포만 남았어요.'],
  r0: ['L', '바다만 팼어요.'], r1: ['L', '스쳤어요.'], r2: ['L', '맞았어요!'], r3: ['L', '거의 다 맞았어요!'], burn: ['L', '불붙었어요. 저건 놔둬도 가라앉아요.'], mig: ['L', '미그 실은 배요! 기울어요!'], turn: ['L', '배가 꺾어요!'],
  half: ['L', '선까지 반 왔어요.'], near: ['L', '선 넘어가요! 500미터요!'], dim: ['L', '조명탄 꺼져 가요.'], dark: ['L', '꺼졌어요. 아무것도 안 보여요.'], dark2: ['G', '쏘는 데를 쏜다.'], dark3: ['L', '저기요! 저기서 쏴요!'], up: ['L', '바다요! 당겨요!'],
  e1: ['L', '다 가라앉았어요. 미그도요.'], e2: ['Y', '거기 깊나?'], e3: ['L', '얕아요. 날개 끝이 보여요.'], e4: ['Y', '그럼 이번엔 우리가 건진다.'],
  air3: ['R', '어젯밤 서해의 불빛은 오징어잡이 배로 밝혀졌습니다.'], squid: ['L', '오징어는 동해인데요.']
};

/* ---------- 배 ---------- */
/* AZ 달아나는 쪽  GO 조명탄 이 켜질 때의 자리  END 선(z)。약 250초 걸린다 */
const AZ = 352, GO = [4350, 0, 3950], END = 1250, F0 = dirOf(AZ), R0 = cross(F0, UP), at_ = (a, b, y = 0) => add(GO, add(mul(F0, a), add(mul(R0, b), [0, y, 0])));
const FLEET = [{ type: 'scow', off: [0, 0], V: 11.2, tough: 2.3 }, { type: 'chaho', off: [210, -250], V: 15, tough: 1.7 }, { type: 'chaho', off: [-120, 270], V: 15, tough: 1.7 }];
ORDS.ffar19 = { ...ORDS.ffar, each: 19, gap: .045, rest: 1.1, sig: .0066 };
/* 護衛は、미그 を載せた배의 両脇を守る。機首を向けられると、大きく舵を切る */
function sail(i) {
  let ph = i * 2.1, fear = 0, rud = 0; return { k: 'sail', fly(o, w, dt) {
    const me = w.me, B = w.boats[0], d = sub(o.pos, me.pos), r = len(d), aimed = me.alive && !w.play.mute && r < 2400 && between(me.nose, mul(d, 1 / r)) < .2; fear = clamp(fear + (aimed ? dt / 1.5 : -dt / 5), 0, 1); o.fear = fear; ph += dt * lerp(.17, .46, fear); let az = AZ * D2, V = o.V0;
    if (o !== B && B.alive) { const e = sub(add(B.pos, add(mul(F0, o.off[0]), mul(R0, o.off[1]))), o.pos); az += clamp(dot(e, R0) / 300, -.6, .6); V += clamp(dot(e, F0) / 45, -4, 3); } az += Math.sin(ph) * lerp(.14, .9, fear);
    const h0 = Math.atan2(o.f[0], -o.f[2]), dh = Math.atan2(Math.sin(az - h0), Math.cos(az - h0)); rud += clamp(clamp(dh * 1.4, -1, 1) - rud, -dt * .9, dt * .9); const rate = rud * (o.p.len > 30 ? .115 : .17) * Math.min(1, o.V / 9), a = h0 + rate * dt; o.V += clamp(V * (.42 + .58 * clamp(o.hp / 100, 0, 1)) - o.V, -1.2 * dt, .9 * dt);
    o.yaw = rate; o.f = o.nose = [Math.sin(a), 0, -Math.cos(a)]; o.pos = [o.pos[0] + o.f[0] * o.V * dt, 0, o.pos[2] + o.f[2] * o.V * dt]; o.ground = 0; o.u = o.cu = UP; o.n = 1; o.w = 0; } };
}
/* 焼けた材質(groundfx.js の fell)を、やり直しの時に元へ戻す */
function clean(c) { if (!c) return; if (!c.keep_) { c.keep_ = []; c.root.traverse(m => { if (m.isMesh) c.keep_.push([m, m.material]); }); } for (const [m, a] of c.keep_) m.material = a; }
const lives = w => w.boats.filter(o => o.alive), onDuty = () => fight?.boats && WAR.S.on && fight === WAR.S.w;
/* 目標を替える。釦と、배을 軽くたたいた時 */
{ const s0 = swapFoe; swapFoe = () => { if (!onDuty()) return s0(); const L = lives(fight), i = L.indexOf(fight.foe); if (L.length > 1) { setFoe(fight, L[(i + 1) % L.length], 9); shot(1600, .06, .4); } }; const t0 = WAR.tap; WAR.tap = (x, y) => { if (!onDuty()) return t0(x, y); if (!fight.play.swap?.()) return; let b = null, top = 64; for (const o of lives(fight)) { const p = spot(vis(o).pos || o.pos), d = p.on ? Math.hypot(p.x - x, p.y - y) : 1e9; if (o !== fight.foe && d < top) { top = d; b = o; } } if (b) { setFoe(fight, b, 9); shot(1600, .06, .4); } }; }
/* ロケットの釦。1度押せば 한 통 */
{ const K0 = WAR.keys; WAR.keys = () => { const ask = once.msl > 0, k = K0(), w = fight, P = w?.play; if (onDuty() && ask && w.me.ord && !P.mute && !P.hold && !WAR.S.shot && !WAR.S.dead) k.msl = true; return k; }; }
/* ロケットが残っている間は、機関砲の照準の代わりに、落ちる所の印を出す */
{ const s0 = SCENE.ui.sight; SCENE.ui.sight = (me, o) => { if (onDuty() && o && onSurf(o) && ordLeft(me) > 0 && len(sub(o.pos, me.pos)) > 420 && GROUND.hud(me, o)) return; s0(me, o); }; }

/* ---------- 임무 3 ---------- */
const X = {}, V3 = WAR.S;      // X: この回の数。vol 撃った 통  one 한 통 で沈めた
const say = (id, o) => TOUR2.say(SAY[id] || id, o), { hush, film, show, ease, T: T_ } = TOUR2;
const AA = () => .30 * (1 - .15 * Math.min(3, fight?.play?.same || 0));
const N3 = {
  me: 'f4d', foe: 'mig21', types: [], realm: LUMEN.ID, reins: 6.5, free: false, nodive: true,
  cast(w) {
    w.lead = WAR.join(w, 'f4d', 0, { guard: TOUR2.SAFE }); w.boats = FLEET.map((q, i) => { const p = at_(...q.off), o = plant(w, { type: q.type, at: [p[0], p[2]], head: AZ, V: q.V * .8, tough: q.tough }); Object.assign(o, { pin: 1, rail: sail(i), V0: q.V, off: q.off, vols: new Set(), gun_: 0 }); return o; });
    w.prey = [[...w.them, ...w.wards], w.us]; convoy(w.wards); rigBoat(craft[w.boats[0].slot]); for (const o of w.boats) clean(craft[o.slot]); rig(w.me, [['ffar19', 76, [-.5, 2.55], [-.5, 3.55]]]); GROUND.begin(w); w.wake = w.boats.map(o => LUMEN.wake(o.p.len));
  },
  parts: [function* (w, P) {
    const me = w.me, B = w.boats[0], again = P.same, got = {}, once_ = k => got[k] ? 0 : got[k] = 1; Object.assign(X, { vol: 0, L: [], one: 0, hot: 9, t: 0 }); LUMEN.clear();
    TOUR2.sortie(w, P, () => () => {}, { msl: 0 }, { miss() {}, call() {} }, (o, how) => { if (o.boat_) return; o.boat_ = 1; if (o === B) say('mig', { cut: 1, keep: 2 }); say('n' + w.boats.filter(q => !q.alive).length, { cut: o !== B, keep: 3 }); });
    me.msl = null; stores('me', -1); V3.tags = []; P.sing = 0; P.quiet = 0; P.cruise = 236; P.swap = () => !P.mute && !P.hold && lives(w).length > 1; P.off = o => !o || o.sunk || !o.alive || !!o.hide; for (const o of w.boats) o.hide = true;
    const step = P.each; P.each = dt => { step(dt); watch(w, P, dt); }; P.paint = (_, dt) => glow(w, dt); w.free_ = tidy; setFoe(w, B, 1);
    const away = (d, az, y) => { const p = add(B.pos, mul(dirOf(az), d)); p[1] = y; return p; }, arm_ = () => { const o = me.ord, n = o?.L[0].n ?? 76, hp = me.hp, am = me.guns.map(G => G.ammo); return () => { me.hp = hp; me.guns.forEach((G, i) => G.ammo = am[i]); me.ammo = am.reduce((a, b) => a + b, 0); if (o) o.L[0].n = n; }; };
    put(w.lead, [1200, 3700, -1500], dirOf(90), 250, { guard: TOUR2.SAFE }); TOUR2.north(w.lead);
    const place = () => { const f = dirOf(AZ + 3); put(me, away(5900, AZ + 183, 700), f, 236); show(w); };
    if (!again) {
      yield* RISE.go(w, P, { title: { no: '임무 3', name: '오징어잡이', when: '1975년 10월 5일 밤, 백령도 앞바다' }, place, join: { T: 7.2, cam: [[-26, -9, 24], [-34, 5, 13], [-26, 8, 5]], fov: [44, 40, 44], lead: 0 }, say: [[1.3, { who: 'Y', s: SAY.y1[1] }], [.3, { who: 'G', s: SAY.g1[1] }]], score: 0, always: 1 }); P.mute = 0; P.hold = null;
      yield* creep(w, P); const keep = arm_(); for (const o of w.boats) o.pos = add(o.pos, mul(F0, 120)); flare(w); yield* bloom(w, P, () => { put(me, away(2650, 118, 640), dirOf(298), 224); keep(); show(w); });
    } else { put(me, away(2650, 118, 640), dirOf(298), 224); flare(w, 1); show(w); moveCamera(0, true); post.cut(); }
    Object.assign(V3, { black: 0, lift: 1 }); for (const o of w.boats) o.hide = false; P.mute = 0; P.hold = null; P.sing = 1; got.t0 = P.T; say('see', { cut: 1, keep: 4 }); if (!again) say('see2', { keep: 5 }); P.over = (_, dt) => course(w, got);
    let t = 0; window.ENDED = ''; while (true) {
      const dt = yield; t += dt; X.t = t; const L = lives(w), lead = L.reduce((a, o) => !a || o.pos[2] < a.pos[2] ? o : a, null), left = lead ? lead.pos[2] - END : 0; got.left = left;
      if (!COMM.S.goal) COMM.goal('선을 넘기 전에 세 척 다 가라앉힌다'); else if (COMM.S.goal.t > 3.4) COMM.S.goal.s = `선까지 ${(Math.max(0, left) / 1000).toFixed(1)}km`;
      if (!L.length) break; if (left <= 0) { window.ENDED = 'line'; WAR.fail('배가 선을 넘었다'); while (true) yield; }
      if (!w.foe.alive) { const q = L.reduce((a, o) => score(me, o) < score(me, a) ? o : a); setFoe(w, q, 1); }
      aside(w, P, got, once_, t, left, dt);
    }
    window.ENDED = 'clear'; P.over = null; V3.tags = []; yield* TOUR2.won(w, P); yield* wait(3.4); yield* shoal(w, P, B); HUMMER.S.vol = 1; yield* till(() => V3.black >= 1, 2); LUMEN.clear(); yield* TOUR2.report(w, P, 103);
  }]
};
const score = (me, o) => between(me.nose, norm(sub(o.pos, me.pos))) + len(sub(o.pos, me.pos)) / 1800 + (o.fire ? .8 : 0);
/* 어둠 속을 다가간다。손을 떼고 있으면 배 쪽으로。말이 끝나면 조명탄 단추 */
function* creep(w, P) {
  const me = w.me, B = w.boats[0]; let t = 0, on = 0, go = 0, asked = 0; V3.tags = [{ at: null, s: '배 셋', a: .85 }]; for (const id of ['y2', 'y3']) say(id, { keep: 12 });
  while (!go) {
    const dt = yield; t += dt; V3.tags[0].at = add(B.pos, [0, 6, 0]); const d = sub(B.pos, me.pos), h = Math.hypot(d[0], d[2]); ease(w, h > 900 ? [d[0] / h, 0, d[2] / h] : horiz(me.f), clamp((700 - me.pos[1]) / 1500, -.2, .2), 3, dt);
    if (!asked && !COMM.busy()) { asked = 1; P.sing = 1; } if (asked === 1 && HUMMER.on && HUMMER.S.L.length > 4 || asked === 1 && t > 16) { asked = 2; for (const id of ['o1', 'o2', 'o3', 'o4', 'o5']) say(id, { keep: 20 }); }
    if (asked === 2 && !on && (!COMM.busy() || COMM.S.cur?.s === SAY.o5[1])) { on = t; WAR.btn('lume', '조명탄', { icon: 'bomb', at: 'mid', key: 'KeyT', hot: true, go: () => { go = 1; } }); } if (on && t - on > 7) { go = 2; }
  } WAR.hide('lume'); V3.tags = []; shot(300, .10, .6, 'lowpass'); try { navigator.vibrate?.(14); } catch {} say(go === 1 ? 'o6' : 'o7', { cut: 1, keep: 2 }); yield* wait(1.15);
}
/* 넷을 차례로。배가 가는 쪽 위에 뜬다 */
function flare(w, now) { const B = w.boats[0].pos; [[980, -330, 800], [1180, 300, 730], [640, 160, 860], [420, -420, 760]].forEach(([a, b, h], i) => LUMEN.drop(add(B, add(mul(F0, a), add(mul(R0, b), [0, h, 0]))), [0, -6, 0], now ? .01 : .75 + .52 * i)); }
/* 미그를 실은 배의 甲板から見上げる。まっ暗な空に、灯が1つずつ点く */
function* bloom(w, P, then) {
  const B = w.boats[0], T = 4.9, loc = q => { const v = vis(B); return local(v, [q[0], q[1] - B.p.tall * .35, q[2]]); }; P.hold = { thr: .8 }; say('k1', { keep: 9 }); COMM.S.q?.length; let said = 0; HUMMER.rest(); P.sing = 0;
  film(t => { const p = loc([-10.2 + .25 * t, 5.35, 3.3]), a = loc([14, 7.2 + .35 * t, -1.6]); if (!said && t > 2.9) { said = 1; } return { p, f: norm(sub(a, p)), u: norm(add(UP, mul(vis(B).r, .02 * Math.sin(t)))), fov: wideFov(66), lo: 1 }; }, T); yield* wait(T - .12); then(); yield* wait(.14);
}

/* ---------- 毎歩 ---------- */
function watch(w, P, dt) {
  LUMEN.step(dt); const me = w.me; if (!P.peace && me.alive) me.guard = AA; if (!me.msl) me.flares = 0; let hot = 0; for (const o of w.boats) { for (const A of o.aa || []) if (A.on > 0) { o.shot_ = P.T; if (A.tgt === me) hot = 1; } if (o.hp < (o.hp_ ?? 100) - .01 && o.hitBy?.by === me) { if (o.hitBy.how === 'ord') o.vols.add(o.hitBy.m?.vol); else o.gun_ = 1; } o.hp_ = o.hp; }
  X.hot = hot ? 0 : X.hot + dt; if (P.sing !== undefined && !P.peace && me.alive) { if (hot && P.sing) { P.sing = 0; HUMMER.cut(); } else if (!hot && X.hot > 2.4 && X.sung) P.sing = 1; }
  for (const m of w.ords) if (m.by === me && m.vol === undefined) { if (!X.L.length || X.L[X.L.length - 1].n >= 19) X.L.push({ id: ++X.vol, n: 0, down: 0, hit: 0, aim: m.tgt }); const v = X.L[X.L.length - 1]; v.n++; m.vol = v.id; if (v.n === 1) P.onVol?.(v); GLIM.flash(m.pos, mul(me.f, me.V), .035); }
  const E = w.events; for (let i = X.ev ?? 0; i < E.length; i++) { const e = E[i]; if (e.k === 'crump' && e.by === 'me') { const v = X.L.find(v => v.id === e.m.vol); if (v) { v.down++; if (e.hit) v.hit++; if (v.down === 19) P.onLand?.(v); } } } X.ev = E.length;
}
/* 火と航跡。火の付いた배는、まわりを照らす */
function glow(w, dt) {
  const F = LUMEN.S.fires; F.length = 0; w.boats.forEach((o, i) => { const v = vis(o); if (!v.pos) return; const e = o.fallT || 0; if (o.alive) { w.wake[i].step(o.pos, o.f, o.V, dt); if (o.fire) F.push({ p: add(v.pos, [0, 4, 0]), k: .55 }); } else { w.wake[i].step(o.pos, o.f, 0, dt); if (e < 24) F.push({ p: [v.pos[0], Math.max(2, v.pos[1]) + 3, v.pos[2]], k: 1.15 * (1 - smooth((e - 15) / 9)) }); } });
  LUMEN.paint(dt);
}
/* 말。싸우는 동안 벌어지는 일에 따라 */
function aside(w, P, got, once_, t, left, dt) {
  const me = w.me, L = lives(w), lit = Math.max(...w.boats.map(o => LUMEN.at(o.pos))), free = !COMM.busy(); X.sung = 1;
  if (!P.onVol) { P.onVol = v => { const n = 4 - v.id; say(['p0', 'p1', 'p2', 'p3'][clamp(n, 0, 3)], { keep: 3 }); }; P.onLand = v => { if (!v.aim?.alive && v.hit) return; say(v.hit > 9 ? 'r3' : v.hit > 3 ? 'r2' : v.hit ? 'r1' : 'r0', { cut: 1, keep: 1.5 }); }; P.onDown = (d0 => (o, mine) => { if (o.vols && mine && o.vols.size === 1 && !o.gun_) X.one++; d0(o, mine); })(P.onDown); }
  if (X.hot === 0 && once_('aa')) say('aa', { cut: 1, keep: 2 }); if (free && w.foe.fear > .8 && len(sub(w.foe.pos, me.pos)) < 1700 && once_('turn')) say('turn', { keep: 1 }); for (const o of L) if (o.fire && !o.burn_) { o.burn_ = 1; if (o.hp < 42 && free && once_('burn')) say('burn', { keep: 3 }); }
  if (me.save && P.T > (got.up || 0)) { got.up = P.T + 11; say('up', { cut: 1, keep: .8 }); } if (left < (GO[2] - END) / 2 && once_('half')) say('half', { keep: 5 }); if (left < 520 && once_('near')) say('near', { cut: 1, keep: 4 });
  const q = LUMEN.S.L; if (t > 60 && q.length && q.every(l => l.t > l.T - 14) && once_('dim')) say('dim', { keep: 4 }); if (t > 20 && !q.length && once_('dark')) { say('dark', { keep: 5 }); say('dark2', { keep: 6 }); got.dark = t; }
  for (const o of w.boats) o.dim_ = lit < .08 && !o.fire && P.T - (o.shot_ ?? -9) > 1.6; if (got.dark && X.hot === 0 && t > got.dark + 2 && free && once_('dark3')) say('dark3', { keep: 1 });
}
/* 위 가운데의 눈금。왼쪽에서 오른쪽 끝의 선까지, 배 세 척。가라앉은 자리에는 × */
function course(w, got) {
  const G = COMM.S.goal; if (!G) return; const a = clamp((G.t - 3.3) / .4, 0, 1), low = H < 480, y = low ? 39 : 47, n = low ? 190 : 230, x = W / 2 - n / 2; if (a <= 0) return; g.save(); g.globalAlpha *= a; g.lineCap = 'round'; g.shadowColor = 'rgba(3,9,20,.85)'; g.shadowBlur = 4; const near = got.left < 700, c = near ? '#ff6a70' : '#fff'; g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.34)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + n, y); g.stroke(); g.lineWidth = 2.6; g.strokeStyle = c; g.beginPath(); g.moveTo(x + n, y - 9); g.lineTo(x + n, y + 9); g.stroke();
  for (const o of w.boats) { const k = clamp((GO[2] + 120 - o.pos[2]) / (GO[2] + 120 - END), 0, 1), q = x + n * k, big = o === w.boats[0] ? 1.35 : 1, dy = o === w.boats[0] ? 0 : o === w.boats[1] ? -7.5 : 7.5; if (!o.alive) { g.lineWidth = 1.8; g.strokeStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.moveTo(q - 3, y + dy - 3); g.lineTo(q + 3, y + dy + 3); g.moveTo(q + 3, y + dy - 3); g.lineTo(q - 3, y + dy + 3); g.stroke(); continue; } g.fillStyle = o === w.foe ? '#ffd34d' : c; g.beginPath(); g.moveTo(q + 6 * big, y + dy); g.lineTo(q + 2 * big, y + dy - 2.6 * big); g.lineTo(q - 6 * big, y + dy - 2.6 * big); g.lineTo(q - 6 * big, y + dy + 2.6 * big); g.lineTo(q + 2 * big, y + dy + 2.6 * big); g.closePath(); g.fill(); }
  /* 배마다, 残りの丈夫さ。狙っていない배には小さな四隅 */
  if (!V3.shot) for (const o of lives(w)) { const p = spot(vis(o).pos || o.pos), e = o === w.foe; if (!p.on || p.x < 20 || p.x > W - 20 || p.y < 56 || p.y > H - 20) continue; const r = len(sub(o.pos, w.me.pos)), k = (e ? 1 : .75) * (o.dim_ ? .28 : 1) * smooth((r - 300) / 260); g.globalAlpha = a * k; if (!e) { const z = 8, l = 3.4; for (const [wd, c] of [[3, 'rgba(4,14,32,.4)'], [1.3, '#ffc9c6']]) for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { line(p.x + i * z, p.y + j * z, p.x + i * (z - l), p.y + j * z, wd, c); line(p.x + i * z, p.y + j * z, p.x + i * z, p.y + j * (z - l), wd, c); } } if (o.hp < 99) { const u = clamp(o.hp / 100, 0, 1), y1 = Math.round(p.y - 21); g.lineWidth = 3; g.strokeStyle = 'rgba(4,14,32,.6)'; g.beginPath(); g.moveTo(p.x - 14, y1); g.lineTo(p.x + 14, y1); g.stroke(); g.strokeStyle = o.fire ? '#ff8a3c' : '#fff'; g.beginPath(); g.moveTo(p.x - 14, y1); g.lineTo(p.x - 14 + 28 * u, y1); g.stroke(); } } g.restore();
}

/* ---------- 終わりの画 ---------- */
/* 얕은 바다。미그의 꼬리와 날개 끝만 물 위에 남고, 마지막 조명탄이 내려와 꺼진다 */
function* shoal(w, P, B) {
  const p = [B.pos[0], 0, B.pos[2]], G = new THREE.Group(), m = makeAircraft(kitNow.mig21); Object.assign(m, { kit: kitNow.mig21, look: LOOK.mig21, slot_: 'deck' }); G.userData.land = 1; m.root.position.set(0, -1.15, 0); m.root.rotation.set(.62, .5, .34, 'YXZ'); G.add(m.root); G.position.set(...p); scene.add(G); const gone = () => scene.remove(G), old = w.free_; w.free_ = () => { gone(); old?.(); };
  for (const o of w.boats) o.unseen = 1; GROUND.S.blaze.length = 0; for (const [x, z, k] of [[-13, 9, .34], [17, -14, .26], [-30, -24, .42]]) GROUND.S.blaze.push({ at: [p[0] + x, .5, p[2] + z], t: 30 * Math.random() + 10, k, life: 1e9, next: 1e9, n: 0, seed: 90 * Math.random() }); LUMEN.clear(); LUMEN.drop([p[0] + 60, 96, p[2] - 150], [0, 0, 0], 0, 26); LUMEN.drop([p[0] - 260, 330, p[2] - 520], [0, 0, 0], 0, 60);
  P.hold = { thr: .8 }; film(t => { const e = [p[0] + 15 - .5 * t, 2.3 + .05 * t, p[2] + 19 - .35 * t], a = [p[0] - .4, 1.5, p[2]]; return { p: e, f: norm(sub(a, e)), u: UP, fov: wideFov(40), lo: 1 }; }, 60); for (const id of ['e1', 'e2', 'e3', 'e4']) say(id, { keep: 20 }); yield* hush(16); yield* wait(1.0); yield* TOUR.fade(1, .8); gone();
}
function tidy() { const w = fight; GROUND.clear(); LUMEN.clear(); for (const q of w?.wake || []) q.free(); if (w) w.wake = []; }

TOUR2.add(103, {
  at: ['임무 3', '1975년 10월, 백령도 앞바다'], text: SAY, line: [{ fly: N3 }, DOOR.line(103, ['fact103'])],
  paper: { date: '1975년 10월 5일', air: 'air3', num: n => `모두 ${TOUR2.TIMES[n]} 척입니다.`, joke: 'squid', note: '후방석이 부른 노래는 금지곡으로 확인됨.', dare: () => ['로켓 한 통으로 한 척', X.one ? '성공' : '못 함', X.one > 0], log: () => ({ n: 3, word: '격침', unit: '척', kill: '포함 2척, 운반선 1척', ammo: X.vol ? `로켓 ${Math.min(76, X.vol * 19)}발` : '' }) },
  fact: ''
});
return { rigBoat, ON_DECK, N3, X };
})();
