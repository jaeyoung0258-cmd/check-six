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
/* up: 미그를 건져 올리는 画で使う形。綱も천막も、まだ掛かっていない */
const scow_ = up_ => {
  const K = SURFKIT.carve(), C = SURFKIT.C, j = (c, k) => c.map(v => v * k), g = [.050, .060, .066], up = [.155, .165, .160], deck = [.046, .043, .039], rust = C.rust, dark = C.dark, steel = C.steel;
  K.hull([[-17.4, 3.7, 2.1, 3.5, .10, -1.0], [-12, 4.35, 2.0, 4.15, .05, -1.5], [0, 4.45, 1.95, 4.25, .05, -1.6], [8, 4.2, 2.25, 3.7, .15, -1.5], [12.6, 2.9, 2.9, 2.0, .5, -1.1], [15.8, 1.0, 3.5, .55, 1.3, -.3], [17.4, .03, 3.8, .03, 2.4, 1.2]], g, C.red, deck, .30);
  for (const s of [-1, 1]) { for (let x = -15; x < 9; x += 3.4) K.rod([x, 1.2, s * 4.42], [x + .02, .6, s * 4.44], .34, .34, 7, C.tyre, C.tyre); K.block(-9.6, 9.6, 1.66, 2.42, s * 4.22 - .05, s * 4.22 + .05, j(g, 1.2)); for (let i = 0; i < 9; i++) { const x = -15 + i * 3.1 + (i * 7 % 3) * .5; K.quad([x, .5, s * 4.38], [x + .5, .5, s * 4.38], [x + .42, 1.7, s * 4.49], [x + .1, 1.7, s * 4.49], s > 0 ? j(rust, .8) : j(rust, .7)); } }
  for (let x = -9; x < 11; x += 1.15) K.block(x, x + .05, 1.655, 1.672, -3.9, 3.9, j(deck, .6));      // 甲板の板の継ぎ目
  /* 後ろの建物 */
  K.block(-16.4, -10.6, 1.7, 4.3, -2.7, 2.7, up, j(up, .8), .1, .15, .08); K.block(-15.0, -11.3, 4.3, 6.5, -2.05, 2.05, up, j(up, .75), .15, .25, .08); K.block(-11.62, -11.28, 5.15, 6.0, -1.8, 1.8, C.glass); for (const s of [-1, 1]) { K.block(-14.4, -11.9, 5.2, 6.0, s * 1.98 - .04, s * 1.98 + .04, C.glass); for (const x of [-15.5, -14, -12.5]) K.rod([x, 3.1, s * 2.66], [x, 3.1, s * 2.74], .20, .20, 8, C.glass); for (let x = -16; x <= -11; x += 1) K.rod([x, 4.3, s * 2.55], [x, 5.1, s * 2.55], .025, .025, 4, steel, null); K.rod([-16, 5.1, s * 2.55], [-11, 5.1, s * 2.55], .025, .025, 4, steel, null); }
  K.rod([-15.7, 4.3, 0], [-15.9, 7.4, 0], .48, .42, 10, j(g, 1.3), dark); K.rod([-13.2, 6.5, 0], [-13.3, 10.4, 0], .10, .05, 6, steel); K.rod([-13.25, 9.2, -1.3], [-13.25, 9.2, 1.3], .04, .04, 4, steel);
  /* 起重機。柱は建物の前、腕は左舷へ寝かせてある */
  K.rod([-9.7, 1.7, 0], [-9.7, 9.6, 0], .32, .22, 9, steel); for (const s of [-1, 1]) K.rod([-10.6, 4.2, 2.2 * s], [-9.7, 8.8, .1 * s], .08, .08, 5, steel); if (!up_) K.rod([-9.5, 3.0, -.3], [-3.2, 8.6, -5.6], .17, .11, 7, [.20, .15, .04]); K.block(-10.4, -9.0, 1.7, 2.7, -3.4, -1.7, [.10, .085, .05]); K.rod([-9.7, 3.15, -2.9], [-9.7, 3.15, -2.2], .46, .46, 10, [.11, .09, .06], j(steel, .7));
  /* 機体を載せる台と、縛る綱 */
  for (const x of [-4.2, 2.6]) { K.block(x - .22, x + .22, 1.66, 2.05, -1.5, 1.5, C.wood); for (const s of [-1, 1]) K.hexa([[x - .2, 2.05, s * 1.0 - .3], [x + .2, 2.05, s * 1.0 - .3], [x + .2, 2.05, s * 1.0 + .3], [x - .2, 2.05, s * 1.0 + .3]], [[x - .2, 2.75, s * .82 - .1], [x + .2, 2.75, s * .82 - .1], [x + .2, 2.45, s * .82 + .16], [x - .2, 2.45, s * .82 + .16]], C.wood); }
  if (!up_) for (const [x, y, w] of [[-5.6, 3.72, 3.6], [-1.3, 3.86, 3.8], [3.9, 3.66, 3.7]]) for (const s of [-1, 1]) K.rod([x, y, 0], [x + .1, 1.75, s * w], .035, .035, 4, [.30, .24, .14], null);
  /* 鼻を覆う 천막 */
  if (!up_) { const c = C.canvas, L = [[5.2, .86], [6.8, .84], [8.3, .70], [9.3, .40]], ring = (x, r) => [[x, 1.70, -r - .55], [x, 2.9, -r * 1.02], [x, 3.05 + r * .95, -r * .42], [x, 3.05 + r * .98, r * .42], [x, 2.9, r * 1.02], [x, 1.70, r + .55]]; for (let i = 0; i < L.length - 1; i++) { const a = ring(...L[i]), b = ring(...L[i + 1]); for (let k = 0; k < 5; k++) K.quad(a[k], a[k + 1], b[k + 1], b[k], j(c, .72 + .12 * ((i + k) % 3))); } const e = ring(...L[3]); for (let k = 1; k < 5; k++) K.tri(e[0], e[k], e[Math.min(5, k + 1)], j(c, .7)); }
  K.block(-8.6, -7.4, 1.7, 2.5, 2.2, 3.5, [.13, .11, .06]); for (const [x, z] of [[10.6, 1.1], [11.2, -.9], [-7.9, -3.3]]) K.rod([x, 1.9, z], [x, 2.9, z], .33, .33, 8, rust); K.rod([13.0, 2.7, 0], [13.0, 3.4, 0], .8, .7, 9, g);
  if (up_) { K.rod([-11.0, 4.3, 2.4], [-10.9, 8.9, 2.5], .06, .05, 6, steel); K.rod([-10.9, 8.8, 2.5], [-10.3, 8.9, 2.9], .04, .04, 5, steel); const coat = [.20, .18, .13], navy = [.045, .055, .085], oil = [.24, .20, .06]; man_(K, -4.7, 1.7, 3.1, { c: navy, face: 80, arms: [[.42, 1.30, -.16], [.44, 1.34, .16]] }); man_(K, 3.7, 1.7, 3.2, { c: coat, face: 100, arms: [[.36, 1.46, -.2], [.40, 1.38, .2]] }); man_(K, 5.5, 1.7, 2.2, { c: navy, face: 130 }); man_(K, -8.6, 1.7, -1.0, { c: coat, face: 200, arms: [[.38, 1.0, -.12], [.38, 1.0, .12]] }); man_(K, -11.9, 4.3, 2.3, { c: [.035, .038, .045], face: 60, arms: [[.30, 1.02, -.1], [.30, 1.02, .1]] }); man_(K, 8.9, 2.0, 1.2, { c: oil, face: 150 }); }
  else { K.man(-8.2, 1.7, 1.2, C.navy2); K.man(-6.9, 1.7, -2.6, C.khaki); K.man(10.2, 2.2, 2.0, C.navy2); K.man(-13.9, 6.5, 1.0, C.navy2); } return K.geo();
};
SURFKIT.SHAPES.scow = () => scow_(0);
const SCOW = { name: '배', full: '미그를 실은 배', surf: 'sea', len: 35, b: 20, wide: 8.9, tall: 7.0, V: 11, hard: .42, blow: .80, skin: 1, boxes: [['body', -17, 16, -.8, 2.3, -4.3, 4.3], ['pilot', -16.2, -10.8, 2.3, 6.5, -2.5, 2.5], ['engine', -7.5, 8.8, 2.3, 4.4, -1.6, 1.6]], aa: [{ kind: 'kpv', n: 2, rps: 5, at: [13.0, 4.0, 0], R: 1500, sig: .012 }, { kind: 'kpv', n: 2, rps: 5, at: [-12.9, 7.3, 0], R: 1500, sig: .012 }] };
/* 飛行の計算には使わないが、機体の値を読む所が困らないように埋めておく(ground.js の標的と同じ) */
{ const a = Object.assign(SCOW, { id: 'scow', ward: 1, side: 'red', year: 0, era: -1, engine: 'prop', m: 9000, S: 20, cruise: 40, ammo: 0, v0: 850, nMax: 2, nMin: -1, tol: 2, gOn: 1, roll: [[0, 1]], rollT: 1, brake: 0, vne: 900, snap: 0, style: '', alt: 0, spec: {}, guns: [{ kind: 'm2', n: 1, rps: 1, rounds: 0, at: [0, 0, 0] }] }), L = a.len / 2, B = a.wide / 2; a.best = Array.from({ length: 14 }, () => ({ vs: a.V, ws: .05, vc: a.V })); a.hull = { body: [-L, L, a.tall * .4, a.tall * .5, B], wing: [1, 0, -1, 0, B, .5], fin: [-1, 0, .5, 1, 0], stab: [-1, 0, B, .5], eng: [-L, 0], pit: [0, L] }; a.cut = a.boxes.map(([z, x0, x1, y0, y1, z0, z1]) => [z, [[1, 0, 0, x1 + FAT], [-1, 0, 0, -x0 + FAT], [0, 1, 0, y1 + FAT], [0, -1, 0, -y0 + FAT], [0, 0, 1, z1 + FAT], [0, 0, -1, -z0 + FAT]]]); AIRCRAFT.scow = a; LOOK.scow = { tip: [0, 0, 0], jets: [], smoke: 0, hum: 'merlin', eye: null }; }
/* 甲板の機体と、機銃の座を付ける。배の模型は回ごとに作り直されるので(game.js の begin)、始まってから毎回 */
const ON_DECK = [-.6, 3.02, 0];
function rigBoat(c) {
  if (!c || c.mig_ || !kitNow.mig21) return c; const q = SURFKIT.craftOf('chaho'); q.guns.forEach((G, i) => { G.yaw.position.set(...[[13.0, 3.85, 0], [-12.9, 7.05, 0]][i]); c.body.add(G.yaw); c.guns.push(G); });
  const m = c.mig_ = makeAircraft(kitNow.mig21); Object.assign(m, { kit: kitNow.mig21, look: LOOK.mig21, slot_: 'deck' }); m.root.traverse(o => { o.castShadow = false; }); m.root.position.set(...ON_DECK); c.body.add(m.root); m.keep_ = []; m.root.traverse(o => { if (o.isMesh) m.keep_.push([o, o.material]); }); return c;
}

/* ---------- 말 ---------- */
Object.assign(LINES.WHO, { K: ['선장', '#ffb3a8'], J: ['선원', '#ffb3a8'] });
const SAY = {
  y1: ['Y', '레이더에 배 셋. 불을 껐다.'], g1: ['G', '고깃배 아닙니까?'], y2: ['Y', '고깃배는 불을 켠다.'], y2b: ['Y', '봄에 빠진 미그를 건져 간다.'], y3: ['Y', '선 넘기 전에 셋 다 가라앉혀.'], y3b: ['Y', '하나만 돌아가도 또 온다.'],
  o1: ['G', '그 노래, 제목이 뭔가?'], o2: ['L', '‘불을 켜 두세요’요.'], o3: ['G', '뭘 켜?'], o4: ['L', '제목이요. 등화관제에 방해된다고 금지곡 됐어요.'], o5: ['G', '조명탄.'], o6: ['L', '네, 불 켭니다.'], o7: ['L', '불 켤게요!'],
  k1: ['K', '누가 불 켰나!'], k2: ['J', '하늘입니다!'], see: ['L', '셋이요! 가운데 배에 날개 있어요!'], see2: ['G', '저거군.'],
  aa: ['L', '올라와요! 꺾으면서 가요!'], p3: ['L', '한 통 나갔어요. 세 통 남았어요.'], p2: ['L', '두 통 남았어요.'], p1: ['L', '마지막 한 통이요.'], p0: ['L', '로켓 끝이요. 기관포만 남았어요.'],
  c1: ['L', '불 켜니까 진짜 잘 보이네요.'], c2: ['G', '금지할 만하군.'], c3: ['G', '그 노래, 2절도 있나?'], c4: ['L', '있죠.'], c5: ['G', '부르지 마라.'],
  r0: ['L', '바다만 팼어요.'], r1: ['L', '스쳤어요.'], r2: ['L', '명중이요!'], r3: ['L', '거의 다 들어갔어요!'], burn: ['L', '불붙었어요. 저건 놔둬도 가라앉아요.'], mig: ['L', '미그 실은 배요! 기울어요!'], turn: ['L', '배가 꺾어요!'],
  next: ['L', '다음 배요!'], next0: ['L', '다음, 미그 실은 배요!'], half: ['L', '선까지 반 왔어요.'], near: ['L', '선 넘어가요! 500미터요!'], dim: ['L', '조명탄 꺼져 가요.'], dark: ['L', '꺼졌어요. 아무것도 안 보여요.'], dark2: ['G', '쏘는 데를 쏜다.'], dark3: ['L', '저기요! 저기서 쏴요!'], up: ['L', '바다요! 당겨요!'],
  e1: ['L', '다 가라앉았어요. 미그도요.'], e2: ['Y', '거기 깊나?'], e3: ['L', '얕아요. 날개 끝이 보여요.'], e4: ['Y', '그럼 이번엔 우리가 건진다.'],
  air3: ['R', '어젯밤 서해의 불빛은 오징어잡이 배로 밝혀졌습니다.'], squid: ['L', '오징어는 동해인데요.']
};

/* 近くで見る人。face 向き(船の前から右回り)  arms 手の先 [前, 上, 右] を2つ  sit 座る */
function man_(K, x, y, z, { c = [.05, .06, .09], t = [.05, .05, .055], cap = [.03, .035, .05], face = 0, arms = [[.12, .78, -.26], [.12, .78, .26]], sit = 0 } = {}) {
  const A = face * D2, q = (a, b, s) => [x + Math.cos(A) * a - Math.sin(A) * s, y + b, z + Math.sin(A) * a + Math.cos(A) * s], h = sit ? .46 : .88, skin = [.30, .20, .14], dk = a => a.map(v => v * .7);
  for (const s of [-1, 1]) { if (sit) { K.rod(q(0, h, .10 * s), q(.44, h - .02, .12 * s), .085, .07, 6, t); K.rod(q(.44, h - .02, .12 * s), q(.46, .04, .12 * s), .07, .055, 6, t); } else { K.rod(q(0, h, .09 * s), q(.03, h * .52, .11 * s), .095, .075, 6, t); K.rod(q(.03, h * .52, .11 * s), q(-.02, .05, .12 * s), .075, .055, 6, t); } K.rod(q(sit ? .44 : -.06, .05, .12 * s), q(sit ? .68 : .18, .04, .13 * s), .055, .045, 5, [.02, .02, .02]); }
  K.rod(q(0, h - .06, 0), q(.01, h + .28, 0), .165, .175, 8, dk(c)); K.rod(q(.01, h + .28, 0), q(.02, h + .52, 0), .185, .15, 8, c); K.rod(q(.02, h + .52, 0), q(.02, h + .58, 0), .15, .06, 8, c); K.rod(q(.03, h + .55, 0), q(.03, h + .66, 0), .05, .055, 6, skin); K.rod(q(.04, h + .64, 0), q(.045, h + .74, 0), .075, .098, 8, skin); K.rod(q(.045, h + .74, 0), q(.045, h + .80, 0), .098, .096, 8, skin); K.rod(q(.03, h + .80, 0), q(.03, h + .88, 0), .108, .088, 8, cap, cap); K.rod(q(.09, h + .80, 0), q(.19, h + .79, 0), .06, .045, 6, cap, cap);
  arms.forEach((e, i) => { const s = i ? 1 : -1, S_ = [0, h + .48, .19 * s], E_ = [e[0], e[1] - .88 + h, e[2]], m = [lerp(S_[0], E_[0], .5) - .06, lerp(S_[1], E_[1], .5) - .07, lerp(S_[2], E_[2], .5) + .06 * s]; K.rod(q(...S_), q(...m), .066, .052, 6, c); K.rod(q(...m), q(...E_), .052, .042, 6, dk(c)); K.rod(q(...E_), q(E_[0] + .05, E_[1] + .01, E_[2]), .046, .03, 5, skin, skin); });
}
/* 垂れる水。機体の縁から海まで、途切れながら落ちる筋 */
const RUN_ = { m: null, N: 30 };
function runs() {
  if (RUN_.m) return RUN_.m; const N = RUN_.N, P = new Float32Array(N * 12), U = new Float32Array(N * 16), I = [], rnd = seeded(57); for (let i = 0; i < N; i++) { const a = i * 4; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } RUN_.q = Array.from({ length: N }, (_, i) => { const k = rnd(), s = rnd() < .5 ? -1 : 1, z = .6 + 2.7 * rnd(); return i < 14 ? [-3.15 + .12 * z, -.12, z * s] : i < 18 ? [-7.0, -.35 + .3 * rnd(), .35 * (rnd() - .5)] : i < 21 ? [5.9 + .3 * rnd(), -.45, .3 * (rnd() - .5)] : [-5.5 + 10 * k, -.68, .34 * (rnd() - .5)]; }); RUN_.w = RUN_.q.map(() => .4 + .9 * rnd());
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); G.setAttribute('aU', new THREE.BufferAttribute(U, 4).setUsage(THREE.DynamicDrawUsage)); G.setIndex(I);
  RUN_.m = new THREE.Mesh(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 } }, vertexShader: 'attribute vec4 aU; varying vec4 vU; void main(){ vU=aU; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `varying vec4 vU; uniform float uT; float h1(float x){ return fract(sin(x*127.1+vU.z*311.7)*43758.5453); } float n1(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
    void main(){ float tau=sqrt(max(vU.y,0.)*.204),ph=(uT-tau)*17.,n=.65*n1(ph)+.35*n1(ph*2.7+9.),th=1.02-vU.w*.62+tau*.12,a=smoothstep(th,th+.34,n)*(1.-vU.x*vU.x)*smoothstep(0.,.05,tau)*mix(.62,.34,clamp(tau*1.1,0.,1.)); gl_FragColor=vec4(vec3(1.,.88,.70)*fract(vU.z)*.62,a); }` })); RUN_.m.frustumCulled = false; RUN_.m.userData.land = 1; return RUN_.m;
}
/* p 世界での機体の行列  lit(p) 明るさ  w 水の量(0〜1)  deck 下にある甲板の行列(無ければ海まで落ちる) */
function runFlow(M, lit, w, t, deck) {
  const G = RUN_.m.geometry, P = G.attributes.position, U = G.attributes.aU, q = new THREE.Vector3(), eye = view.pos || [0, 0, 0], inv = deck && new THREE.Matrix4().copy(deck).invert(); RUN_.m.material.uniforms.uT.value = t; RUN_.m.visible = w > .02; for (let i = 0; i < RUN_.N; i++) { q.set(...RUN_.q[i]).applyMatrix4(M); const a = q.toArray(), l = deck ? q.applyMatrix4(inv) : null, low = l && Math.abs(l.z) < 4.3 && Math.abs(l.x) < 12 ? a[1] - l.y + 1.72 : 0, L = Math.max(0, a[1] - low), r = norm(cross(flat(sub(a, eye), UP), UP)), b = [a[0] + .1, Math.min(a[1], low), a[2]], la = clamp(lit(a), .004, .96), lb = clamp(lit(b), .004, .96); for (let j = 0; j < 4; j++) { const s = j & 1 ? 1 : -1, e = j > 1 ? b : a, d = j > 1 ? .046 : .024; P.setXYZ(i * 4 + j, e[0] + r[0] * s * d, e[1], e[2] + r[2] * s * d); U.setXYZW(i * 4 + j, s, j > 1 ? L : 0, i + (j > 1 ? lb : la), clamp(w * RUN_.w[i], 0, 1)); } } P.needsUpdate = U.needsUpdate = true;
}

/* ---------- 任務2と3の間の画 ---------- */
/* 밤。작업등 하나와 거룻배의 등불만 켜고, 봄에 빠진 미그를 건져 갑판에 내린다。불을 끄라는 말에 거룻배가 먼저, 작업등이 나중에 꺼진다。눈이 어둠에 익으면 별이 보인다 */
const Y_ = { at: [3820, 0, 2750], az: 356, G: null, off: 10.5, dim: 5.9, skiff: [-4.4, 0, 16.4], hide: [] }, LAMP = [-10.3, 8.75, 2.9], TORCH = [1.25, 2.35, -.25], WARM = [1, .74, .46], ss_ = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1));
/* 灯のにじみ。k 大きさ(m) */
const halo = k => new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uE: { value: 1 }, uK: { value: k } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'uniform float uK; varying vec2 vU; void main(){ vU=position.xy; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy*uK; p.z+=.3; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 vU; uniform float uE; void main(){ float r=length(vU); float a=1.6*exp(-r*r*900.)+.30*exp(-r*22.)+.060*exp(-r*5.); gl_FragColor=vec4(vec3(1.,.80,.52)*a*uE*smoothstep(1.,.7,r),1.); }' }));
function raise_() {
  if (Y_.G) return; const G = Y_.G = new THREE.Group(); G.userData.land = 1; const hull = new THREE.Mesh(scow_(1), SURFKIT.paints()[0]), dark = new THREE.MeshBasicMaterial({ color: 0x07080a }), rod = new THREE.CylinderGeometry(1, 1, 1, 7); G.add(hull);
  const K = SURFKIT.carve(); K.rod([0, -.5, 0], [0, .5, 0], .16, .11, 7, [.24, .17, .04]); Y_.arm = new THREE.Mesh(K.geo(), SURFKIT.paints()[0]); G.add(Y_.arm); Y_.cord = [.03, .045, .03, .03].map(r => { const o = new THREE.Mesh(rod, dark); o.userData.r = r; G.add(o); return o; }); Y_.block = new THREE.Mesh(rod, dark); Y_.block.scale.set(.24, .5, .24); G.add(Y_.block);
  const m = Y_.mig = makeAircraft(kitNow.mig21); Object.assign(m, { kit: kitNow.mig21, look: LOOK.mig21, slot_: 'raise' }); G.add(m.root); m.root.traverse(o => { o.castShadow = false; });
  /* 여섯 달 동안 붙은 바닷말 */
  { const W_ = SURFKIT.carve(), rnd = seeded(76); for (let i = 0; i < 30; i++) { const onW = i < 17, s = rnd() < .5 ? -1 : 1, z = onW ? s * (.7 + 2.6 * rnd()) : s * .55 * rnd(), x = onW ? -3.1 + .5 * rnd() + .3 * Math.abs(z) * .1 : -5.8 + 11 * rnd(), y = onW ? -.02 : -.62, L = .35 + 1.3 * rnd() ** 2, w = .03 + .06 * rnd(), c = rnd() < .6 ? [.030, .050, .018] : [.060, .045, .016]; W_.quad([x, y, z], [x + w, y, z], [x + w * .6 + .1 * rnd(), y - L, z + .04], [x + .1 * rnd(), y - L * .96, z], c); W_.quad([x + w, y, z], [x, y, z], [x + .1 * rnd(), y - L * .96, z], [x + w * .6 + .1 * rnd(), y - L, z + .04], c); } m.root.add(new THREE.Mesh(W_.geo(), SURFKIT.paints()[0])); }
  /* 거룻배。잠수하던 사람들이 등불을 들고 있다 */
  { const B = SURFKIT.carve(), C = SURFKIT.C, w = [.16, .12, .07]; B.hexa([[-2.3, -.15, -.50], [1.9, -.15, -.45], [1.9, -.15, .45], [-2.3, -.15, .50]], [[-2.6, .62, -.86], [2.5, .80, -.50], [2.5, .80, .50], [-2.6, .62, .86]], w, [.07, .055, .035]); for (const x of [-1.5, .4]) B.block(x - .14, x + .14, .60, .68, -.78, .78, [.20, .15, .09]); for (const q of [-1, 1]) B.rod([-2.6, .66, .86 * q], [2.5, .84, .50 * q], .05, .05, 5, [.22, .17, .10]); man_(B, -1.5, .22, .10, { c: [.20, .18, .13], face: -70, sit: 1, arms: [[.34, .80, -.2], [.34, .80, .2]] }); man_(B, .75, .12, .10, { c: [.030, .032, .038], t: [.030, .032, .038], cap: [.030, .032, .038], face: -75, arms: [[.10, .80, -.28], [.36, 1.46, .42]] }); B.rod([.98, 1.0, .18], [1.25, 2.55, -.25], .025, .02, 5, [.2, .15, .09]); Y_.D = new THREE.Group(); Y_.D.userData.land = 1; Y_.D.add(new THREE.Mesh(B.geo(), SURFKIT.paints()[0])); }
  /* 작업등과 등불의 빛망울 */
  Y_.glow = halo(9); Y_.glow.position.set(...LAMP); G.add(Y_.glow); Y_.glow2 = halo(3.4); Y_.glow2.position.set(...TORCH); Y_.D.add(Y_.glow2); Y_.glow.frustumCulled = Y_.glow2.frustumCulled = false;
}
const cord_ = (o, a, b, w) => { const L = sub(b, a); o.position.fromArray(add(a, mul(L, .5))); o.scale.set(w, len(L), w); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...norm(L))); };
function raisePose(t) {
  const G = Y_.G, sit = Math.exp(-Math.max(0, t - 8.0) * 1.3) * (t > 8.0 ? 1 : 0), y = .10 * Math.sin(t * .62) - .10 * sit * Math.cos((t - 8) * 3.1), F = dirOf(Y_.az), side = .045 * ss_(1.2, 3.6, t) * (1 - ss_(4.6, 7.4, t)); G.position.set(Y_.at[0], y, Y_.at[2]); G.rotation.set(0, -(Y_.az - 90) * D2, 0); G.rotateX(.012 * Math.sin(t * .71) + side); G.rotateZ(.006 * Math.sin(t * .5 + 1));
  const up = ss_(-1.4, 4.2, t), inn = ss_(3.7, 7.2, t), dn = ss_(6.7, 8.05, t), h = lerp(lerp(-.55, 5.1, up), ON_DECK[1], dn), z = lerp(9.3, 0, inn), sw = (1 - dn) * (.5 + .5 * ss_(3, 4.6, t)), swing = sw * (.055 * Math.sin(t * 1.55) - .06 * Math.sin(clamp((t - 3.7) / 3.5, 0, 1) * 6.283)), x = ON_DECK[0] + .25 * sw * Math.sin(t * .8), tip = [x - .2, Math.max(11.6, h + 6.6), z * .985], m = Y_.mig.root;
  m.position.set(x, h, z + swing * 5); m.rotation.set(swing, .10 * sw * Math.sin(t * .66 + .6), -.10 * (1 - dn) - .02 * Math.sin(t * 1.1) * sw, 'YZX'); m.updateMatrix(); const P = q => new THREE.Vector3(...q).applyMatrix4(m.matrix).toArray(), hook = [lerp(x, tip[0], .3), h + 2.9, lerp(z + swing * 3, tip[2], .3)]; cord_(Y_.arm, [-9.5, 3.1, .1], tip, 1); cord_(Y_.cord[0], [-9.7, 9.5, 0], tip, .03); cord_(Y_.cord[1], hook, tip, .045); cord_(Y_.cord[2], hook, P([2.7, .72, 0]), .03); cord_(Y_.cord[3], hook, P([-2.9, .78, 0]), .03); Y_.block.position.set(...hook); Object.assign(Y_, { h, z, up, dn }); G.updateMatrixWorld(true);
  const D = Y_.D, K_ = Y_.skiff, R = cross(F, UP), heave = .5 * ss_(.2, 2.4, t); D.position.set(Y_.at[0] + F[0] * K_[0] + R[0] * K_[2], .05 + .07 * Math.sin(t * 1.3) + .05 * heave * Math.sin(t * 2.3), Y_.at[2] + F[2] * K_[0] + R[2] * K_[2]); D.rotation.set(0, -(Y_.az - 90 + 24) * D2 - .06 * Math.sin(t * .4), 0); D.rotateX(.05 * Math.sin(t * 1.5) + .05 * heave * Math.sin(t * 2.6)); D.rotateZ(.03 * Math.sin(t * 1.1 + 1)); D.updateMatrixWorld(true);
}
const onBoat = q => new THREE.Vector3(...q).applyMatrix4(Y_.G.matrixWorld).toArray(), chug = k => shot(74 + 9 * Math.random(), .10, .30 * k, 'lowpass');
CODA.SHOTS.raise = {
  sky: 1, cap: '1975년 10월, 백령도 동쪽 바다', T: 14.2, talk: [[1.5, { who: 'J', s: '여섯 달 걸렸습니다.' }], [4.5, { who: 'K', s: '불 꺼.' }], [6.2, { who: 'J', s: '아직 안 묶었습니다.' }], [8.7, { who: 'K', s: '꺼. 섬에서 본다.' }]],
  load: async () => { await Promise.all([REALM.load(LUMEN.ID), needKit('mig21')]); },
  in() { if (REALM.S.on !== LUMEN.ID) REALM.show(LUMEN.ID); raise_(); scene.add(Y_.G); scene.add(Y_.D); scene.add(runs()); Y_.hide = (fight?.all || []).filter(o => !o.unseen); for (const o of Y_.hide) o.unseen = 1; CODA.quiet(0, .2); SALVAGE.sea(1); FOLEY.wind(.06, 1); Object.assign(Y_, { tick: 0, clank: 0, out: 0, out2: 0, down: 0, chug: 0 }); bits.length = 0; LUMEN.clear(); raisePose(0); post.cut(); },
  step(dt) {
    const t = CODA.S.t, on = t < Y_.off ? .96 + .04 * Math.sin(t * 31) * Math.sin(t * 7.3) : 0, glow = t < Y_.off ? on : Math.exp(-(t - Y_.off) * 9) * .25; raisePose(t); Y_.glow.material.uniforms.uE.value = glow; const g2 = t < Y_.dim ? .94 + .06 * Math.sin(t * 13) * Math.sin(t * 5.1) : Math.exp(-(t - Y_.dim) * 7) * .3, L1 = new THREE.Vector3(...TORCH).applyMatrix4(Y_.D.matrixWorld).toArray(); Y_.glow2.material.uniforms.uE.value = g2; LUMEN.S.lamps.length = 0; if (glow > .004) LUMEN.S.lamps.push({ p: onBoat(LAMP), e: 400 * glow, c: WARM, r: 18 }); if (g2 > .004) LUMEN.S.lamps.push({ p: L1, e: 230 * g2, c: WARM, r: 14, sea: .16 }); LUMEN.stars(t < Y_.off ? .30 : lerp(.30, 1.25, ss_(Y_.off + .15, Y_.off + 2.6, t)));
    if ((Y_.clank -= dt) < 0) { Y_.clank = .36 + .05 * Math.random(); if (t < 8) SALVAGE.clank(); } if (!Y_.down && t > 8.0) { Y_.down = 1; shot(62, .34, .9, 'lowpass'); shot(240, .12, .35, 'lowpass'); } if (!Y_.out2 && t > Y_.dim) { Y_.out2 = 1; shot(2700, .02, .25); } if (!Y_.out && t > Y_.off) { Y_.out = 1; shot(2300, .025, .5); SALVAGE.sea(0); } if (t > Y_.off + 1.5 && (Y_.chug -= dt) < 0) { const k = clamp((t - Y_.off - 1.5) / 1.6, .25, 1); Y_.chug = lerp(.34, .15, k); chug(k); }
    /* 흘러내리는 물。불빛이 닿는 만큼만 보인다 */
    const M = Y_.mig.root.matrixWorld, W_ = (1 - ss_(4, 10, t)) * lerp(1, .6, Y_.up), L0 = onBoat(LAMP), q = new THREE.Vector3(), lit = p => { const d = sub(p, L0), e = sub(p, L1); return clamp((400 * glow / (dot(d, d) + 18) + 230 * g2 / (dot(e, e) + 14)) * .36, .004, 1); }; runFlow(M, lit, 1.15 * (1 - ss_(2.2, 9.5, t)), t, Y_.G.matrixWorld); Y_.tick += dt * (few ? 50 : 110) * W_;
    while (Y_.tick > 1) { Y_.tick--; const a = -5.9 + 11.6 * Math.random(), wing = a > -3.2 && a < 1.2; q.set(a, wing ? -.1 : -.55, (Math.random() - .5) * (wing ? 2 * (3.4 - (a + 3.2) * .62) : .9)).applyMatrix4(M); const p = q.toArray(); if (p[1] > .2 && (Y_.z > 4.6 || Math.random() < .3)) { const k = lit(p); bit({ p, v: [rand(-.2, .2), rand(-1, 0), rand(-.2, .2)], r: rand(.02, .055), grow: rand(.02, .12), life: Math.min(1, Math.sqrt(p[1] / 5)), col: [1 * k, .84 * k, .62 * k], a: rand(.4, .9), fall: 10, drag: .1 }); if (Math.random() < .4) bit({ p: [p[0] + rand(-.3, .3), rand(.04, .12), p[2] + rand(-.3, .3)], v: [rand(-.4, .4), rand(0, .5), rand(-.4, .4)], r: rand(.08, .25), grow: rand(.4, 1), life: rand(.4, 1), col: [.9 * k, .80 * k, .64 * k], a: rand(.10, .30), drag: 1.5 }); } }
  },
  cam() { const t = CODA.S.t, k = t / 14, e = onBoat([-25.5 + 2.6 * k, 2.3, 27 - 2.2 * k]), at = onBoat([-2.8, 5.0 + .5 * ss_(Y_.off, Y_.off + 3, t), 3.2 - 1.8 * k]); e[1] = 2.35 + .07 * Math.sin(t * .8); at[1] = 5.0 + .9 * ss_(Y_.off - .4, Y_.off + 3, t); const f = norm(sub(at, e)); cam.pit = 0; CX = W / 2; CY = H / 2; view.look = 0; view.shake = 0; view.f = f; view.u = norm(add(UP, mul(cross(f, UP), .008 * Math.sin(t * .6)))); view.fov = wideFov(27); aimCamera(e, f, view.u, view.fov, true); return true; },
  out() { scene.remove(Y_.G); scene.remove(Y_.D); scene.remove(RUN_.m); for (const o of Y_.hide) o.unseen = 0; Y_.hide = []; SALVAGE.sea(0); FOLEY.wind(0); LUMEN.clear(); CODA.quiet(1, .2); bits.length = 0; }
};

/* ---------- 배 ---------- */
/* AZ 달아나는 쪽  GO 조명탄 이 켜질 때의 자리  END 선(z)。앞선 포함이 넘기까지 약 185초 */
const AZ = 352, GO = [4350, 0, 3950], END = 1400, F0 = dirOf(AZ), R0 = cross(F0, UP), at_ = (a, b, y = 0) => add(GO, add(mul(F0, a), add(mul(R0, b), [0, y, 0])));
const FLEET = [{ type: 'scow', off: [0, 0], V: 11.2, tough: 2.3 }, { type: 'chaho', off: [420, -400], V: 15, tough: 1.7 }, { type: 'chaho', off: [-330, 430], V: 15, tough: 1.7 }];
ORDS.ffar19 = { ...ORDS.ffar, each: 19, gap: .045, rest: 1.1, sig: .0066 };
/* 護衛は、미그 を載せた배의 両脇を守る。機首を向けられると、大きく舵を切る */
function sail(i) {
  let ph = i * 2.1, fear = 0, rud = 0; return { k: 'sail', fly(o, w, dt) {
    const me = w.me, B = w.boats[0], d = sub(o.pos, me.pos), r = len(d), aimed = me.alive && !w.play.mute && r < 2400 && between(me.nose, mul(d, 1 / r)) < .2; fear = clamp(fear + (aimed ? dt / 1.5 : -dt / 5), 0, 1); o.fear = fear; ph += dt * lerp(.17, .46, fear); let az = AZ * D2, V = o.V0;
    if (o !== B && B.alive) { const e = sub(add(B.pos, add(mul(F0, o.off[0]), mul(R0, o.off[1]))), o.pos); az += clamp(dot(e, R0) / 300, -.6, .6); V += clamp(dot(e, F0) / 45, -4, 3); } az += Math.sin(ph) * lerp(.14, .9, fear);
    const h0 = Math.atan2(o.f[0], -o.f[2]), dh = Math.atan2(Math.sin(az - h0), Math.cos(az - h0)); rud += clamp(clamp(dh * 1.4, -1, 1) - rud, -dt * .9, dt * .9); const rate = rud * (o.p.len > 30 ? .115 : .17) * Math.min(1, o.V / 9), a = h0 + rate * dt; o.V += clamp(V * (.42 + .58 * clamp(o.hp / 100, 0, 1)) - o.V, -1.2 * dt, .9 * dt);
    o.yaw = rate; o.f = o.nose = [Math.sin(a), 0, -Math.cos(a)]; o.pos = [o.pos[0] + o.f[0] * o.V * dt, 0, o.pos[2] + o.f[2] * o.V * dt]; o.ground = 0; o.u = o.cu = UP; o.n = 1; o.w = 0; } };
}
const lives = w => w.boats.filter(o => o.alive), onDuty = () => fight?.boats && WAR.S.on && fight === WAR.S.w;
/* 目標を替える。釦と、배을 軽くたたいた時 */
{ const s0 = swapFoe; swapFoe = () => { if (!onDuty()) return s0(); const L = lives(fight), i = L.indexOf(fight.foe); if (L.length > 1) { X.pick = fight.play.T; setFoe(fight, L[(i + 1) % L.length], 9); shot(1600, .06, .4); } }; const t0 = WAR.tap; WAR.tap = (x, y) => { if (!onDuty()) return t0(x, y); if (!fight.play.swap?.()) return; let b = null, top = 64; for (const o of lives(fight)) { const p = spot(vis(o).pos || o.pos), d = p.on ? Math.hypot(p.x - x, p.y - y) : 1e9; if (o !== fight.foe && d < top) { top = d; b = o; } } if (b) { X.pick = fight.play.T; setFoe(fight, b, 9); shot(1600, .06, .4); } }; }
/* ロケットの釦。1度押せば 한 통 */
{ const K0 = WAR.keys; WAR.keys = () => { const ask = once.msl > 0, k = K0(), w = fight, P = w?.play; if (onDuty() && ask && w.me.ord && !P.mute && !P.hold && !WAR.S.shot && !WAR.S.dead) k.msl = true; if (onDuty() && !P.hold && !P.mute && !GRIP.read()) { const V = X.turn ? 236 : 226; k.thr = clamp((X.turn ? 1 : .78) + (V - w.me.V) / 30, .1, 1); if (w.me.V > V + 34) k.brake = true; } return k; }; }
/* 돌아서 나가는 동안은, 불 켜진 바다와 배 쪽을 본다。손을 대면 앞을 본다 */
{ const f0 = SCENE.follow; SCENE.follow = (dt, snap) => { if (onDuty()) { const P = fight.play, on = X.away > .5 && !P.mute && !P.hold && !GRIP.read() && fight.foe.alive; X.lk = snap ? 0 : clamp((X.lk || 0) + (on ? dt / 1.5 : -dt / .9), 0, 1); if (X.lk > 0) view.look = Math.max(view.look, X.lk) + 4 * dt; } return f0(dt, snap); }; }
/* 따라가기 で배を襲う道筋。ふだんの道筋(ground.js の runIn)は3km近く離れてから戻るので、1回に35秒かかる。ここでは近くで速さを落として急に回り、すぐまた배の前に立つ。撃ち終われば、배の真上へは行かずに離れる */
{ const r0 = runIn; runIn = (w, o, t, s) => {
  if (!w.boats || o !== w.me || !w.boats.includes(t)) return r0(w, o, t, s); const G = o.guide, P = sub(t.pos, o.pos), h = -P[1], d = Math.hypot(P[0], P[2]), to = horiz(P), f = horiz(o.f), face = between(f, to), n = ordLeft(o), near = n > 0 ? 470 : 330, g = Math.min(5.9, (o.nAv || 6) * .97);
  if (G.at !== t) { G.at = t; if (face < 1) G.out = 0; } if (!G.out && (d < near || face > 1.15 && d < 1400 || h > d * .66 && d < 1300)) G.out = 1; if (G.out && d > 1300) G.out = 0; const H0 = clamp(d * .18, 120, 330), rise = y => clamp((y - h) / (o.V * 3.4), -.26, .36); X.turn = G.out || face > .5;
  if (G.out) return wheel(o, d < near + 60 ? norm(add(f, mul(cross(f, UP), .5 * (G.side ||= Math.sign(dot(cross(f, UP), mul(to, -1))) || 1)))) : norm(add(mul(f, 1.3), mul(to, -1))), rise(H0 + 90), g); G.side = 0;
  if (d > 2500 || face > 1.25 || h < 100 && d > 650) return wheel(o, to, rise(H0), g); if (face > .12) return wheel(o, to, clamp(-h / d * 1.15, -.36, .02), g); return { D: s.a, aim: 1 };      // 回り終わる時には、もう機首が배へ下を向いている
}; }
/* ロケットが残っている間は、機関砲の照準の代わりに、落ちる所の印を出す */
{ const s0 = SCENE.ui.sight; SCENE.ui.sight = (me, o) => { if (onDuty() && o && onSurf(o) && ordLeft(me) > 0 && len(sub(o.pos, me.pos)) > 420 && GROUND.hud(me, o)) return; s0(me, o); }; }

/* ---------- 임무 3 ---------- */
const X = {}, V3 = WAR.S;      // X: この回の数。vol 撃った 통  one 한 통 で沈めた
const say = (id, o) => TOUR2.say(SAY[id] || id, o), { hush, film, show, ease, T: T_ } = TOUR2;
const AA = () => .30 * (1 - .15 * Math.min(3, fight?.play?.same || 0));
const N3 = {
  me: 'f4d', foe: 'mig21', types: [], realm: LUMEN.ID, vox: INTERCOM.packs, reins: 6.5, free: false, nodive: true,
  cast(w) {
    w.lead = WAR.join(w, 'f4d', 0, { guard: TOUR2.SAFE }); w.boats = FLEET.map((q, i) => { const p = at_(...q.off), o = plant(w, { type: q.type, at: [p[0], p[2]], head: AZ, V: q.V * .8, tough: q.tough }); Object.assign(o, { pin: 1, rail: sail(i), V0: q.V, off: q.off, vols: new Set(), gun_: 0 }); return o; });
    w.prey = [[...w.them, ...w.wards], w.us]; convoy(w.wards); rig(w.me, [['ffar19', 76, [-.5, 2.55], [-.5, 3.55]]]); w.wake = w.boats.map(o => LUMEN.wake(o.p.len));
  },
  parts: [function* (w, P) {
    const me = w.me, B = w.boats[0], again = P.same, got = {}, once_ = k => got[k] ? 0 : got[k] = 1; Object.assign(X, { vol: 0, L: [], one: 0, hot: 9, t: 0, ev: 0, pick: -9 }); LUMEN.clear(); rigBoat(craft[B.slot]);
    TOUR2.sortie(w, P, () => () => {}, { msl: 0 }, { miss() {}, call() {} }, (o, how) => { if (o.boat_) return; o.boat_ = 1; if (o === B) say('mig', { cut: 1, keep: 2 }); say('n' + w.boats.filter(q => !q.alive).length, { cut: o !== B, keep: 3 }); });
    me.msl = null; stores('me', -1); V3.tags = []; P.sing = 0; P.quiet = 0; P.cruise = 236; P.swap = () => !P.mute && !P.hold && lives(w).length > 1; P.off = o => !o || o.sunk || !o.alive || !!o.hide; for (const o of w.boats) o.hide = true;
    const step = P.each; P.each = dt => { step(dt); watch(w, P, dt); }; P.paint = (_, dt) => glow(w, dt); w.free_ = tidy; setFoe(w, w.boats[2], 1);
    const away = (d, az, y) => { const p = add(B.pos, mul(dirOf(az), d)); p[1] = y; return p; }, arm_ = () => { const o = me.ord, n = o?.L[0].n ?? 76, hp = me.hp, am = me.guns.map(G => G.ammo); return () => { me.hp = hp; me.guns.forEach((G, i) => G.ammo = am[i]); me.ammo = am.reduce((a, b) => a + b, 0); if (o) o.L[0].n = n; }; };
    put(w.lead, [1200, 3700, -1500], dirOf(90), 250, { guard: TOUR2.SAFE }); TOUR2.north(w.lead);
    const place = () => { const f = dirOf(AZ - 14); put(me, away(8900, AZ + 166, 720), f, 236); show(w); };
    if (!again) {
      for (const o of w.boats) { o.aa_ = o.aa; o.aa = null; } P.sing = 1;      // 어두운 동안에는 저쪽도 나를 못 본다
      yield* RISE.go(w, P, { title: { no: '임무 3', name: '오징어잡이', when: '1975년 10월 5일 밤, 백령도 앞바다' }, place, join: { T: 8.2, cam: [[-26, -9, 24], [-34, 5, 13], [-26, 8, 5]], fov: [44, 40, 44], lead: 0 }, say: [[1.0, { who: 'Y', s: SAY.y1[1] }], [.1, { who: 'G', s: SAY.g1[1] }], [.1, { who: 'Y', s: SAY.y2[1] }], [.05, { who: 'Y', s: SAY.y2b[1] }]], score: 0, always: 1 }); P.mute = 0; P.hold = null;
      yield* creep(w, P); const keep = arm_(); for (const o of w.boats) o.pos = add(at_(...o.off), mul(F0, 90)); flare(w);      // 이야기하는 동안 나아간 만큼은 되돌린다。처음이나 다시 하기나 남은 시간이 같게
      yield* bloom(w, P, () => { put(me, away(3250, 137, 560), dirOf(317), 226); keep(); show(w); });
    } else { put(me, away(3250, 137, 560), dirOf(317), 226); flare(w, 1); show(w); moveCamera(0, true); post.cut(); }
    Object.assign(V3, { black: 0, lift: 1 }); for (const o of w.boats) { o.hide = false; if (o.aa_) o.aa = o.aa_; } P.mute = 0; P.hold = null; P.sing = 1; P.quiet = 0; got.t0 = P.T; say('see', { cut: 1, keep: 4 }); if (!again) say('see2', { keep: 5 }); P.over = (_, dt) => course(w, got);
    let t = 0; window.ENDED = ''; while (true) {
      const dt = yield; t += dt; X.t = t; const L = lives(w), lead = L.reduce((a, o) => !a || o.pos[2] < a.pos[2] ? o : a, null), left = lead ? lead.pos[2] - END : 0; got.left = left;
      if (!COMM.S.goal) COMM.goal('선을 넘기 전에 세 척 다 가라앉힌다'); else if (COMM.S.goal.t > 3.4) COMM.S.goal.s = `선까지 ${(Math.max(0, left) / 1000).toFixed(1)}km`;
      if (!L.length) break; if (left <= 0) { window.ENDED = 'line'; WAR.fail('배가 선을 넘었다', null, { tip: '맨 앞에 가는 배부터 멈춘다' }); while (true) yield; }
      if (!w.foe.alive) { const q = L.reduce((a, o) => score(me, o) < score(me, a) ? o : a); setFoe(w, q, 1); }
      aside(w, P, got, once_, t, left, dt);
    }
    window.ENDED = 'clear'; P.over = null; V3.tags = []; yield* TOUR2.won(w, P); yield* wait(3.0); yield* shoal(w, P, B); HUMMER.S.vol = 1; yield* till(() => V3.black >= 1, 2); LUMEN.clear(); yield* TOUR2.report(w, P, 103);
  }]
};
const score = (me, o) => between(me.nose, norm(sub(o.pos, me.pos))) + len(sub(o.pos, me.pos)) / 1800 + (o.fire ? .8 : 0);
/* 어둠 속을 다가간다。손을 떼고 있으면 배 쪽으로。말이 끝나면 조명탄 단추 */
function* creep(w, P) {
  const me = w.me, B = w.boats[0]; let t = 0, on = 0, go = 0, asked = 0, said = 0; V3.tags = [{ at: add(B.pos, [0, 6, 0]), s: '배 셋', a: .85 }]; say('y3', { keep: 12 }); say('y3b', { keep: 14 });
  while (!go) {
    const dt = yield; t += dt; V3.tags[0].at = add(B.pos, [0, 6, 0]); const d = sub(B.pos, me.pos), h = Math.hypot(d[0], d[2]); ease(w, h > 900 ? [d[0] / h, 0, d[2] / h] : horiz(me.f), clamp((700 - me.pos[1]) / 1500, -.2, .2), 3, dt);
    P.sing = 1; if (!asked && !COMM.busy()) asked = t; if (asked > 0 && !said && t - asked > 1.5) { said = 1; for (const id of ['o1', 'o2', 'o3', 'o4', 'o5']) say(id, { keep: 20 }); }
    if (said && !on && (!COMM.busy() || COMM.S.cur?.s === SAY.o5[1])) { on = t; WAR.btn('lume', '조명탄', { icon: 'bomb', at: 'mid', key: 'KeyT', hot: true, go: () => { go = 1; } }); } if (on && t - on > 7) { go = 2; }
  } WAR.hide('lume'); V3.tags = []; shot(300, .10, .6, 'lowpass'); try { navigator.vibrate?.(14); } catch {} say(go === 1 ? 'o6' : 'o7', { cut: 1, keep: 2 }); yield* wait(1.15);
}
/* 넷을 차례로。배가 가는 쪽 위에 뜬다 */
function flare(w, now) { const B = w.boats[0].pos; [[1420, -420, 640], [1620, 300, 590], [980, 470, 760], [560, -260, 820]].forEach(([a, b, h], i) => LUMEN.drop(add(B, add(mul(F0, a), add(mul(R0, b), [0, h, 0]))), [0, -6, 0], now ? .01 : 1.05 + .58 * i)); }
/* 미그를 실은 배의 甲板。까맣던 갑판이 한 등씩 밝아지고, 올려다보면 하늘에 불이 넷 */
function* bloom(w, P, then) {
  const B = w.boats[0], T = 5.4, v0 = vis(B), e0 = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1)); P.hold = { thr: .8 }; P.sing = 0; P.quiet = 1; HUMMER.blank(); FOLEY.wind(.05, .3); SALVAGE.sea(1); let said = 0; void v0;
  film(t => { const v = vis(B), at = q => local(v, [q[0], q[1] - B.p.tall * .35, q[2]]), p = at([-9.3 + .28 * t, 4.75 + .05 * t, 3.35 - .06 * t]), up_ = e0(2.5, 4.5, t), e = lerp(-.07, .40, up_), a = lerp(-.17, -.05, up_), f = norm(add(mul(v.n, Math.cos(a)), add(mul(v.r, Math.sin(a)), [0, e + .012 * Math.sin(t * 1.7), 0]))); return { p, f, u: norm(add(UP, mul(v.r, .035 * Math.sin(t * 1.15)))), fov: wideFov(58), lo: 1 }; }, T);
  let t = 0; while (t < T - .12) { t += yield; if (said === 0 && t > 1.3) { said = 1; say('k1', { cut: 1, keep: 2 }); } if (said === 1 && t > 3.3) { said = 2; say('k2', { keep: 2 }); } } SALVAGE.sea(0); FOLEY.wind(0); then(); yield* wait(.14);
}

/* ---------- 毎歩 ---------- */
function watch(w, P, dt) {
  LUMEN.step(dt); const me = w.me; if (!P.peace && me.alive) me.guard = AA; if (!me.msl) me.flares = 0; let hot = 0; for (const o of w.boats) { for (const A of o.aa || []) if (A.on > 0) { o.shot_ = P.T; if (A.tgt === me) hot = 1; } if (o.hp < (o.hp_ ?? 100) - .01 && o.hitBy?.by === me) { if (o.hitBy.how === 'ord') o.vols.add(o.hitBy.m?.vol); else o.gun_ = 1; } o.hp_ = o.hp; }
  X.hot = hot ? 0 : X.hot + dt; if (P.sing !== undefined && !P.peace && me.alive) { if (hot && P.sing) { P.sing = 0; HUMMER.cut(); } else if (!hot && X.hot > 2.4 && X.sung) P.sing = 1; }
  for (const m of w.ords) if (m.by === me && m.vol === undefined) { if (!X.L.length || X.L[X.L.length - 1].n >= 19) X.L.push({ id: ++X.vol, n: 0, down: 0, hit: 0, aim: m.tgt }); const v = X.L[X.L.length - 1]; v.n++; m.vol = v.id; if (v.n === 1) P.onVol?.(v); if (v.n === 19) ahead(w, m.tgt); GLIM.flash(m.pos, mul(me.f, me.V), .035); }
  const E = w.events; for (let i = X.ev ?? 0; i < E.length; i++) { const e = E[i]; if (e.k === 'crump' && e.by === 'me') { const v = X.L.find(v => v.id === e.m.vol); if (v) { v.down++; if (e.hit) v.hit++; if (v.down === 19) P.onLand?.(v); } } } X.ev = E.length;
}
/* 한 통이 다 나가면, 뒷자리가 앞에 보이는 다음 배로 표적을 옮겨 준다。한 번 들어가서 두 척을 친다。직접 고른 뒤(표적 단추) 8초 동안은 건드리지 않는다 */
function ahead(w, was) {
  const me = w.me, P = w.play; if (w.foe !== was || P.T - (X.pick ?? -9) < 8) return; let b = null, top = 9; for (const o of lives(w)) { if (o === was) continue; const d = sub(o.pos, me.pos), r = len(d), a = between(me.nose, mul(d, 1 / r)); if (r < 560 || r > 2200 || a > .55) continue; const q = a + r / 6000 + (o.fire ? .3 : 0); if (q < top) { top = q; b = o; } }
  if (b) { setFoe(w, b, 1); shot(1600, .05, .35); if (!COMM.busy()) say(b === w.boats[0] ? 'next0' : 'next', { keep: .6 }); }
}
/* 火と航跡。火の付いた배는、まわりを照らす。멈춤 창에서 다시 하기나 표지로를 누르면, 치운 뒤에도 한 번 더 그려진다 */
function glow(w, dt) {
  if (!w.wake.length) return; const F = LUMEN.S.fires; F.length = 0; w.boats.forEach((o, i) => { const v = vis(o); if (!v.pos) return; const e = o.fallT || 0; if (o.alive) { w.wake[i].step(o.pos, o.f, o.V, dt); if (o.fire) F.push({ p: add(v.pos, [0, 4, 0]), k: .55 }); } else { w.wake[i].step(o.pos, o.f, 0, dt); if (e < 24) F.push({ p: [v.pos[0], Math.max(2, v.pos[1]) + 3, v.pos[2]], k: 1.15 * (1 - smooth((e - 15) / 9)) }); } });
  LUMEN.paint(dt);
}
/* 말。싸우는 동안 벌어지는 일에 따라 */
function aside(w, P, got, once_, t, left, dt) {
  const me = w.me, L = lives(w), lit = Math.max(...w.boats.map(o => LUMEN.at(o.pos))), free = !COMM.busy(); X.sung = 1;
  if (!P.onVol) { P.onVol = v => { const n = 4 - v.id; say(['p0', 'p1', 'p2', 'p3'][clamp(n, 0, 3)], { keep: 3 }); }; P.onLand = v => { if (!v.aim?.alive && v.hit) return; say(v.hit > 9 ? 'r3' : v.hit > 3 ? 'r2' : v.hit ? 'r1' : 'r0', { cut: 1, keep: 1.5 }); }; P.onDown = (d0 => (o, mine) => { if (o.vols && mine && o.vols.size === 1 && !o.gun_) X.one++; d0(o, mine); })(P.onDown); }
  if (X.hot === 0 && once_('aa')) say('aa', { cut: 1, keep: 2 }); if (free && w.foe.fear > .8 && len(sub(w.foe.pos, me.pos)) < 1700 && once_('turn')) say('turn', { keep: 1 }); for (const o of L) if (o.fire && !o.burn_) { o.burn_ = 1; if (o.hp < 42 && free && once_('burn')) say('burn', { keep: 3 }); }
  if (me.save && P.T > (got.up || 0)) { got.ups = (got.ups || 0) + 1; got.up = P.T + (got.ups < 3 ? 14 : 50); say('up', { cut: 1, keep: .8 }); }
  /* 도는 동안。배가 어느 쪽인지 알려 주고, 틈이 길면 두 사람이 몇 마디 한다 */
  const o = w.foe, r_ = len(sub(o.pos, me.pos)), d_ = sub(o.pos, me.pos), h_ = Math.hypot(d_[0], d_[2]) || 1;
  if (r_ > 3300 && o.alive) { ease(w, [d_[0] / h_, 0, d_[2] / h_], clamp((520 - me.pos[1]) / 1600, -.2, .2), 3.2 * smooth((r_ - 3300) / 700), dt); if (free && P.T > (got.lost || 0)) { got.lost = P.T + 15; say(['L', `지나왔어요. 배는 ${LOOKOUT.hourOf(me, o).split(' ').slice(0, 2).join(' ')}요.`], { keep: 2 }); } } X.away = X.turn && r_ > 700 ? (X.away || 0) + dt : 0; if (X.away > 2.6 && free && L.length && P.T > (got.talk || 0)) { const n = got.n = (got.n || 0) + 1; got.talk = P.T + 13; if (n === 1 && X.vol) { say('c1', { keep: 3 }); say('c2', { keep: 5 }); } else if (n === 4) { say('c3', { keep: 3 }); say('c4', { keep: 5 }); say('c5', { keep: 6 }); } else say(['L', `${o === w.boats[0] ? '미그 실은 배' : '배'}, ${LOOKOUT.hourOf(me, o).split(' ').slice(0, 2).join(' ')}요.`], { keep: 1.5 }); } if (left < (GO[2] - END) / 2 && once_('half')) say('half', { keep: 5 }); if (left < 520 && once_('near')) say('near', { cut: 1, keep: 4 });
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
/* 얕은 바다。배가 기울어 미그가 갑판에서 미끄러지고, 꼬리와 날개 끝만 물 위에 남는다。마지막 조명탄이 바다까지 내려와 꺼진다 */
const REST = { p: [4.5, -1.75, 6.5], r: [.72, .62, -.20] };
function* shoal(w, P, B) {
  const p = [B.pos[0], 0, B.pos[2]], c = craft[B.slot], m = c?.mig_, old = w.free_, ss = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1)); let G = null; const gone = () => { if (G) scene.remove(G); G = null; }; w.free_ = () => { gone(); old?.(); };
  B.fallT = 3; bits.length = 0; GROUND.S.blaze.length = 0; for (const [x, z, k] of [[-19, -6, .36], [26, -34, .30], [-40, -46, .46]]) GROUND.S.blaze.push({ at: [p[0] + x, .4, p[2] + z], t: 20 * Math.random() + 12, k, life: 1e9, next: 1e9, n: 0, seed: 90 * Math.random() });
  LUMEN.clear(); LUMEN.drop([p[0] - 70, 74, p[2] - 250], [0, 0, 0], 0, 21, .11); LUMEN.drop([p[0] + 62, 72, p[2] + 84], [0, 0, 0], 0, 60, .026); LUMEN.drop([p[0] - 700, 380, p[2] - 1100], [0, 0, 0], 0, 60, .28);
  P.hold = { thr: .8 }; P.quiet = 1; HUMMER.blank(); FOLEY.wind(.05, .3); SALVAGE.sea(1); const A = new THREE.Vector3(), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(...REST.r, 'YZX')), P1 = new THREE.Vector3(...add(p, REST.p)), P0 = new THREE.Vector3(); let wet = 0;
  film(t => {
    if (B.fallT < 34) B.fallT += Math.min(.05, WAR.S.real || .016) * .7;
    if (m && !G && t > 1.1) { m.root.updateWorldMatrix(true, false); m.root.matrixWorld.decompose(P0, Q0, A); G = m.root; G.removeFromParent(); G.scale.copy(A); G.userData.land = 1; for (const [o, a] of m.keep_) o.material = a; scene.add(G); }
    if (G) { const k = ss(1.1, 4.4, t), d = ss(2.0, 4.8, t), bob = .05 * Math.sin(t * 1.3) * d; G.position.set(lerp(P0.x, P1.x, k), lerp(P0.y, P1.y, d) + bob, lerp(P0.z, P1.z, k)); G.quaternion.copy(Q0).slerp(Q1, ss(1.1, 4.8, t)); if (!wet && t > 3.1) { wet = 1; GROUND.surge([P1.x, 0, P1.z], .55, true); } }
    const e = [p[0] + 17 - .32 * t, 2.1 + .04 * t, p[2] + 22 - .28 * t], a = [p[0] + 3.2, 1.55, p[2] + 2]; return { p: e, f: norm(sub(a, e)), u: UP, fov: wideFov(38), lo: 1 };
  }, 60); for (const id of ['e1', 'e2', 'e3', 'e4']) say(id, { keep: 20 }); yield* hush(18); yield* wait(1.8); yield* TOUR.fade(1, 1.0); SALVAGE.sea(0); FOLEY.wind(0); gone();
}
function tidy() { const w = fight; GROUND.clear(); LUMEN.clear(); for (const q of w?.wake || []) q.free(); if (w) w.wake = []; }

TOUR2.TIP[103] = '쏘고 나면 곧바로 꺾어서 빠진다'; TOUR2.add(103, {
  at: ['임무 3', '1975년 10월, 백령도 앞바다', '오징어잡이'], text: { air3: SAY.air3, squid: SAY.squid }, line: [{ shots: ['raise'] }, { fly: N3 }, DOOR.line(103, ['fact103'])],
  paper: { mark: 1, date: '1975년 10월 5일', air: 'air3', num: n => `모두 ${TOUR2.TIMES[n]} 척입니다.`, joke: 'squid', note: '후방석이 부른 노래는 금지곡으로 확인됨.', dare: () => ['로켓 한 통으로 한 척', X.one ? '성공' : '못 함', X.one > 0], log: () => ({ n: 3, word: '격침', unit: '척', kill: '포함 2척, 운반선 1척', ammo: X.vol ? `로켓 ${Math.min(76, X.vol * 19)}발` : '' }) },
  fact: '1975년, 나온 노래를 모두 다시 심사해서 222곡을 방송 금지했다. 사유로는 ‘왜색’, ‘저속’, ‘퇴폐’, ‘비탄’ 같은 말이 쓰였다.'
});
return { rigBoat, ON_DECK, N3, X, REST, man: man_, cord: cord_, halo, runs, runFlow };
})();
