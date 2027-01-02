'use strict';
/* ==================================================================
   4번の終わり。'요기 부르기' を押してから、덕수 が 빨간 코 と 원호 の間へ入り、代わりに撃たれて山あいへ落ちるまで
     yield* SHIELD.go(w, P, TALK)    w, P は war.js の物、TALK は tour.js の言葉の拍子([秒, 番号] の並び。c 呼んでから、d 撃たれてから、e 二機が来てから)
   画は言葉に合わせて替わる。1つの言葉に1つの画(CUTS)。時計は s ひとつで、機体の場所も、カメラも、弾も、s だけで決まる
   どこで呼んでも同じ山と同じ光の中で見せるため、最初に画が替わる時に、三機を決まった空(AIR)へ移す
   덕수 はまず撃って追い払おうとする。それでも離れないので、間へ入る
   撃たれた機体は、二度と前へ出ない。足が止まって後ろへ遅れ、翼から落ちていく
   ================================================================== */
const SHIELD = (() => {
const { dirOf, form, put } = WAR, D2 = PI / 180;
/* hit 撃たれた時に 덕수 のいた所  az 飛んでいた向き  V 速さ  eye 落ちるのを遠くから見送るカメラ、look その向き(方位, 仰角) */
const AIR = { hit: [-1000, 1350, 5750], az: 165, V: 132, eye: [929, 296, 5076], look: [240, 7.5], fov: 27 }, GAP = -30;
const F0 = dirOf(AIR.az), R0 = cross(F0, UP), set3 = (o, f, r, q) => add(o, add(mul(f, q[0]), add(mul(r, q[2]), [0, q[1], 0])));

/* ---------- 道 ---------- */
/* [時刻, 値] の並びをなめらかに。値は数か点 */
function curve(K, t) {
  let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const [a, p] = K[i], [b, q] = K[i + 1], h = b - a, x = clamp((t - a) / h, 0, 1), y = x * x, z = y * x, N = typeof p === 'number';
  const m = j => { const A = K[Math.max(0, j - 1)], B = K[Math.min(K.length - 1, j + 1)], k = h / (B[0] - A[0]); return N ? (B[1] - A[1]) * k : mul(sub(B[1], A[1]), k); }, w = [2 * z - 3 * y + 1, z - 2 * y + x, 3 * y - 2 * z, z - y];
  return N ? p * w[0] + m(i) * w[1] + q * w[2] + m(i + 1) * w[3] : add(add(mul(p, w[0]), mul(m(i), w[1])), add(mul(q, w[2]), mul(m(i + 1), w[3])));
}
/* 落ちていく道。時刻は、最後の言葉が長ければ引き伸ばす(go の slow_)。通る所は変わらない。h 横の速さ、y 下への速さ、a 向きの変わり方(度/秒。左へ)、roll 傾き(度)。撃たれてからの秒で */
const FALL = { h: [[0, 132], [.7, 118], [3, 92], [8, 92], [16, 98]], y: [[0, 0], [.4, -8], [1.1, -25], [3, -50], [6, -74], [10, -84], [16, -88]], a: [[0, 0], [1.5, 10], [4, 15], [8, 11], [16, 8]], roll: [[0, 0], [.2, -14], [.9, -92], [1.7, -142], [3, -196], [4.2, -308], [5.2, -342], [7, -384], [10.2, -402], [13, -500], [16, -640]] };
const Q = []; { const h = 1 / 60; let p = AIR.hit.slice(), a = AIR.az; for (let i = 0; i < 60 * 24; i++) { const t = i * h, v = add(mul(dirOf(a), curve(FALL.h, t)), [0, curve(FALL.y, t), 0]); Q.push({ p, v }); p = mad(p, v, h); a -= curve(FALL.a, t) * h; } }
const DOWN = 15.2, PIT = (() => { const q = Q[Math.round(DOWN * 60)].p; return [q[0], 0, q[2]]; })();      // 落ちた時と所
const fell = t => { const x = clamp(t * 60, 0, Q.length - 2), i = x | 0, k = x - i; return { p: add(mul(Q[i].p, 1 - k), mul(Q[i + 1].p, k)), v: add(mul(Q[i].v, 1 - k), mul(Q[i + 1].v, k)) }; };
/* 機体を置く。v 速度、bank 右への傾き(度)、aim 機首を向ける点、up 機首の上げ(度) */
function pose(o, p, v, bank = 0, { aim, up = 1.2, thr = .9 } = {}) {
  const V = len(v), f = mul(v, 1 / V), u = flat(spin(flat(UP, f), f, bank * D2), f); Object.assign(o, { pos: p, f, V, nose: aim ? norm(sub(aim, p)) : norm(mad(f, u, up * D2)), n: 1, w: 0, aoa: 0, stall: 0, thr, M: V / soundV(p[1]), ground: groundAt(p[0], p[2]) }); o.u = o.cu = flat(u, o.nose); return o;
}
/* 원호 のいる所。撃たれるまでは、まっすぐ */
const lead_ = s => mad(add(AIR.hit, mul(F0, -GAP)), F0, AIR.V * s), LV = mul(F0, AIR.V);

/* ---------- 近くで見る火と煙 ---------- */
/* ふつうの粒(fx.js の bit)は、カメラのすぐ前では薄くなる。ここではカメラが機体のすぐ横まで寄るので、その分を戻して自分で描く
   heat 炎の明るさ(1 黄 → 0 暗い赤)。無ければ、日の当たる煙で col の色 */
const MOTE = [], mote = o => { if (MOTE.length < (few ? 300 : 760)) MOTE.push({ t: 0, rot: rand(0, 6.28), spin: rand(-1, 1), k: Math.random() * 4 | 0, drag: 1.4, grow: 1, a: .8, rise: 0, ...o }); };
function motes(dt) {
  for (let i = MOTE.length - 1; i >= 0; i--) {
    const q = MOTE[i]; if (q.wait > 0) { q.wait -= dt; q.p = mad(q.p, q.v, dt); continue; } q.t += dt; if (q.t >= q.life) { MOTE.splice(i, 1); continue; }
    const u = q.t / q.life, e = Math.exp(-q.drag * dt); q.v = [q.v[0] * e, q.v[1] * e + q.rise * dt, q.v[2] * e]; q.p = mad(q.p, q.v, dt); q.rot += q.spin * dt; const z = dot(sub(q.p, view.pos), view.fwd); if (z < .8) continue;
    const near = clamp(smooth((z - 4) / 20), .03, 1), r = q.r + q.grow * (1 - Math.exp(-u * 2.6)) * 1.08, a = q.a * smooth((z - .8) / (1.5 + r)) / near;
    if (q.heat) fx.puff(q.p, r, q.k, q.rot, [1, q.heat * (1 - u * .95), 0], a * Math.min(1, u * 9) * (1 - u) ** .7, 0, 1); else fx.puff(q.p, r, q.k, q.rot, q.col, a * Math.min(1, u * (q.in || 12)) * (1 - u) ** 1.25, 0, 0);
  }
}
/* 風に流れる炎。囲む箱の中で視線に沿って光を積む(burn.js と同じ作り)ので、真横からでも、すぐ後ろからでも形が崩れない
   箱の x は風下。uA, uB は火元 (x, y, z, 強さ) */
const FIRE_FS = `uniform vec3 uSunC,uSkyE; uniform vec4 uA,uB;
  vec2 gust(vec3 p,float f,float v){ return vec2(textureLod(uNoise,vec2(p.x*f*.30-uTime*v,p.y*f+p.z*f*.31),0.).a,textureLod(uNoise,vec2(p.x*f*.37-uTime*v*1.2+.31,p.z*f-p.y*f*.37+.5),0.).a)-.5; }
  vec2 fire(vec3 p,vec4 a){ float x=p.x-a.x; if(a.w<.02||x<-.6) return vec2(0.); float x0=max(x,0.),u=x0/(6.2*a.w+1.); if(u>2.2) return vec2(0.);
    vec2 n=gust(p,.11,1.9),m=gust(p.xzy+3.7,.34,3.1),q=p.yz-a.yz+n*(.35+.30*x0); float R=(.34+.15*x0)*sqrt(a.w),d=1.-length(q)/R+(n.x+n.y)*1.1+(m.x+m.y)*(.9+.10*x0); d*=smoothstep(-.6,.25,x);
    return vec2(clamp(d,0.,1.5)*smoothstep(1.1,.05,u+m.x*.9),clamp(d+.35,0.,1.)*smoothstep(.15,.9,u)*smoothstep(2.2,1.,u)); }
  void main(){ vec3 ro,rd; float t0,t1; if(!span(ro,rd,t0,t1)) discard; const int N=NSTEP; float dt=(t1-t0)/float(N),t=t0+dt*(.5+(ign()-.5)*.9),A=0.; vec3 C=vec3(0.),S=vec3(.050,.047,.045)*(uSunC*.22+uSkyE*.27);
    for(int i=0;i<N;i++){ vec3 p=ro+rd*t; float near=smoothstep(.3,2.2,t); t+=dt; vec2 h=fire(p,uA)+fire(p,uB); if(h.x+h.y<.012) continue;
      float e=h.x,a=(1.-A)*(1.-exp(-(e*2.6+h.y*1.5)*near*dt)); vec3 g=mix(vec3(1.,.13,.015),vec3(1.,.42,.07),smoothstep(.10,.55,e)); g=mix(g,vec3(1.,.78,.38),smoothstep(.60,1.25,e)); C+=a*(g*(.9+6.5*e*e)*smoothstep(.02,.28,e)+S*(1.-smoothstep(.02,.35,e))); A+=a; if(A>.97) break; }
    if(A<.004) discard; float c=cover(); gl_FragColor=vec4(C*c,A*c); }`;
const LO = [-1.2, -2.9, -2.9], HI = [13, 2.9, 2.9], B4 = new THREE.Matrix4(), B3 = [0, 1, 2].map(() => new THREE.Vector3()); let FL = null;
function pyre() {
  if (FL) return FL; const v4 = () => ({ value: new THREE.Vector4() }), v3 = q => ({ value: new THREE.Vector3(...(q || [0, 0, 0])) }), geo = new THREE.BoxGeometry(1, 1, 1), c = geo.attributes.position; for (let i = 0; i < c.count; i++) c.setXYZ(i, (c.getX(i) > 0 ? HI : LO)[0], (c.getY(i) > 0 ? HI : LO)[1], (c.getZ(i) > 0 ? HI : LO)[2]);
  FL = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...fx.deep, uNoise: { value: world.noise }, uTime: airU.uTime, uCam: v3(), uLo: v3(LO), uHi: v3(HI), uA: v4(), uB: v4() }, vertexShader: BOX_VS, fragmentShader: BOX_FS + FIRE_FS.replace('NSTEP', few ? 18 : 36), side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  FL.frustumCulled = false; FL.matrixAutoUpdate = false; FL.visible = false; FL.renderOrder = 5.5; fxScene.add(FL); return FL;
}
/* 火元 F(機体の座標)を、いまの機体と風の向きに置く。機体の外板にも火の色が映る */
function burn_(F, D, dt) {
  const v = vis(D), X = mul(D.f, -1), Y = flat(UP, X), Z = cross(X, Y), m = pyre(), U = m.material.uniforms, P = F.map(q => local(v, q.at)), d = sub(view.pos, v.pos), T = F.t = (F.t || 0) + dt, K = F.map(q => q.size(T)); B4.makeBasis(B3[0].set(...X), B3[1].set(...Y), B3[2].set(...Z)); m.matrix.copy(B4).setPosition(...v.pos); m.visible = true; U.uCam.value.set(dot(d, X), dot(d, Y), dot(d, Z));
  F.forEach((q, i) => { const r = sub(P[i], v.pos); U[i ? 'uB' : 'uA'].value.set(dot(r, X), dot(r, Y), dot(r, Z), K[i] * (.94 + .12 * Math.random())); if (K[i] < .05) return; const L = airU.uLamp.value[i], f = K[i] * (.75 + .5 * Math.random()); L.set(...add(P[i], add(mul(X, .9), mul(sub(view.pos, P[i]), 1.1 / Math.max(3, len(sub(view.pos, P[i])))))), .55); airU.uLampC.value[i].set(15 * f, 5.6 * f, 1.5 * f); });
  /* 炎の先から出る黒い煙 */
  const V = mul(D.f, D.V); F.m = (F.m || 0) + dt * (few ? 24 : 46) * F.soot(T); for (const N = F.m | 0; F.m >= 1; F.m--) { const i = (F.m | 0) / Math.max(1, N), c = rand(.030, .065), q = mad(P[Math.random() < K[1] / (K[0] + K[1]) * .7 ? 1 : 0], X, rand(3.2, 6.5) * (.4 + .6 * K[0]) + D.V * .8 * dt * i); mote({ p: add(q, mul(anyDir(), .35)), v: add(mul(V, rand(.12, .28)), mul(anyDir(), 2.4)), r: rand(.5, .9), grow: rand(2.4, 4.4), life: rand(1.1, 2.2), col: [c, c * .95, c * .92], a: .6, in: 7, drag: 1.5 }); }
}
const hash = a => { const q = Math.sin(a * 12.9898) * 43758.5453; return q - Math.floor(q); };
/* 落ちた所から立つ煙。t 落ちてからの秒。粒は生まれた番号で決まるので、いつ見ても続いている */
function pillar(t) {
  const B = [PIT[0], groundAt(PIT[0], PIT[2]), PIT[2]], n = few ? 18 : 30, gap = few ? 1.3 : .8, life = gap * n, last = Math.floor(t / gap); for (let i = 0; i < n; i++) { const j = last - i; if (j < 0) break; const a = t - j * gap, x = a / life, h = k => hash(j * 7.3 + k) - .5, y = 12 * a ** .84, c = .050 + .035 * x; fx.puff([B[0] + 3.4 * a * (.6 + .5 * x) + h(1) * (3 + 1.1 * a), B[1] + y, B[2] + 1.6 * a + h(2) * (3 + 1.1 * a)], (5 + 3.1 * a ** .82) * (1 + .5 * h(3)), j & 3, hash(j) * 6.28 + a * .07, [c, c * .97, c * .96], .74 * smooth(a / 1.1) * (1 - x) ** .9, 0, 0); }
}
/* 止まりかけた4枚羽根。回っている間の円盤(game.js の propDisc)と入れ替える */
function blades(c) {
  if (c.still_) return c.still_; const L = LOOK[c.id].prop, n = 4, r1 = L[2], P = [], N = [], C = [], tri = (a, b, d, col) => { const m = norm(cross(sub(b, a), sub(d, a))); P.push(...a, ...b, ...d); for (let i = 0; i < 3; i++) { N.push(...m); C.push(...col); } }, K = [[.16, .10, 62], [.34, .15, 54], [.62, .19, 43], [.88, .17, 33], [1, .09, 26]];
  const edge = ([x, w, a]) => { const r = x * r1, t = a * D2, d = [Math.sin(t) * w, r, Math.cos(t) * w], h = [Math.cos(t) * .022, 0, -Math.sin(t) * .022]; return [[d[0], r, d[2]], [h[0], r, h[2]], [-d[0], r, -d[2]], [-h[0], r, -h[2]]]; }, turn = (p, a) => [p[0], p[1] * Math.cos(a) - p[2] * Math.sin(a), p[1] * Math.sin(a) + p[2] * Math.cos(a)];
  for (let b = 0; b < n; b++) for (let i = 0; i < K.length - 1; i++) { const A = edge(K[i]).map(p => turn(p, b * PI * 2 / n)), B = edge(K[i + 1]).map(p => turn(p, b * PI * 2 / n)), col = i === K.length - 2 ? [.55, .38, .04] : [.030, .030, .032]; for (let j = 0; j < 4; j++) { const k = (j + 1) % 4; tri(A[j], B[j], B[k], col); tri(A[j], B[k], A[k], col); } }
  const g = new THREE.BufferGeometry(); for (const [n_, a] of [['position', P], ['normal', N], ['color', C]]) g.setAttribute(n_, new THREE.BufferAttribute(new Float32Array(a), 3)); const m = new THREE.Mesh(g, armPaint()); m.castShadow = true; m.position.set(L[0], L[1], 0); m.scale.setScalar(1e-5); c.root.add(m); return c.still_ = m;
}
const discOf = c => c.root.userData.discs?.[0];
/* 炎の材質と羽根を先に作っておく。撃たれた瞬間に初めて作ると、電話ではそこで画が止まる */
function ready(w) { const was = renderer.getRenderTarget(), m = pyre(), c = craft[w.ds.slot]; renderer.setRenderTarget(post.targets.b); renderer.compileAsync(m, camera, fxScene).catch(() => {}); renderer.setRenderTarget(was); if (c) blades(c); }
/* 燃える機体の唸り。カメラから近いほど大きい。呼ばれなくなると(一時停止など)、ひとりでに消える。v 0 で止める */
let growl = null;
function roar_(o, v) {
  if (!ac || !prefs.loud) return; if (!v) { if (growl) sndStop(growl, .5); growl = null; return; } if (!growl) { const c = sndClip('fx2', 'roar'); if (!c) return; growl = sndRing(c, bus.sfx, 0, .8); }
  const g = growl.g.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(v * Math.min(1, (24 / Math.max(1, len(sub(at_(o), view.pos)))) ** 1.1), t, .09); g.setTargetAtTime(0, t + .25, .08);
}
/* 元どおりに */
function mend() { roar_(null, 0); MOTE.length = 0; if (FL) FL.visible = false; for (const s in craft) { const c = craft[s]; if (!c?.still_) continue; c.still_.removeFromParent(); c.still_.geometry.dispose(); c.still_ = null; const d = discOf(c); if (d) d.visible = true; } }

/* ---------- 撃たれる ---------- */
/* 덕수 の機体に当たった1発。短い閃光と火花、剥がれた外板、煙 */
function bite(w, D, R, big = 1) {
  const h = D.p.hull.body, k = Math.random(), q = k < .5 ? [lerp(-1.8, h[1] - 1.1, Math.random()), rand(.1, .6), rand(-.5, .5)] : [rand(-.5, 1.3), rand(-.3, .1), rand(1.2, 4.4) * (Math.random() < .6 ? -1 : 1)], r = cross(D.nose, D.u), p = add(D.pos, add(mul(D.nose, q[0]), add(mul(D.u, q[1]), mul(r, q[2])))), V = mul(D.f, D.V), near = clamp(len(sub(p, view.pos)) / 34, .4, 1);
  if (Math.random() < .5) WRECK.scar(D, [...q, rand(.34, .6)]); if (ac) snd('hit' + (1 + Math.random() * 4 | 0), { at: p, v: .7, rate: rand(.8, 1.05) });
  boom(p, mul(V, .93), rand(.14, .26) * big, { grow: rand(.35, .7) * big, life: rand(.07, .15), f0: rand(4, 8), f1: 27, fire: .8, a: .85, drag: .6 }); bit({ p, v: mul(V, .97), r: .14 * big * near, grow: .4 * big * near, life: .045, col: [1, .62, .26], a: .5, glow: 1 });
  for (let i = 0; i < 3; i++) { const c = rand(.08, .20); mote({ p, v: add(mul(V, rand(.30, .72)), mul(anyDir(), 4)), r: rand(.14, .28), grow: rand(.8, 1.9) * big, life: rand(.35, .9), col: [c, c, c], a: .55 }); } for (let i = 0; i < 11; i++) bit({ line: 1, p, v: add(mul(V, .9), mul(anyDir(), rand(14, 52))), r: rand(.010, .024), life: rand(.10, .34), col: [1, .70, .32], a: .9, fall: 9.8, drag: 1 }); if (Math.random() < .5) WRECK.shard(p, add(mul(V, rand(.78, .92)), mul(anyDir(), rand(6, 16))), rand(.10, .34), [.50, .51, .52], 0);
}
/* 大きな弾が、発動機と左の翼の付け根で破裂する。火の玉は一瞬で、黒い煙と破片が後ろへ流れて残る */
function blow(D) {
  const v = vis(D), V = mul(D.f, D.V); for (const [q, k, late] of [[[2.3, .3, -.3], 1, 0], [[.3, -.1, -1.9], .74, .07]]) {
    const p = local(v, q), o = { wait: late }; bit({ p, v: mul(V, .98), r: 1.6 * k, grow: 3.4 * k, life: .06, col: [1, .66, .32], a: .5, glow: 1, ...o }); boom(p, mul(V, .90), 1.5 * k, { grow: 1.9 * k, life: .62, f0: 1, f1: 30, fire: .9, drag: 1, ...o });
    for (let i = 0; i < (few ? 5 : 9); i++) { const x = Math.random(); boom(add(p, mul(anyDir(), .7 * k)), add(mul(V, lerp(.88, .58, x)), mul(anyDir(), lerp(4, 7, x))), rand(.5, 1.3) * k, { grow: rand(.9, 2.2) * k, life: rand(.30, .62), f0: rand(3, 11), f1: 33, fire: rand(.5, .9) * (1 - .4 * x), drag: 1.2, wait: late + rand(0, .09) }); }
    for (let i = 0; i < (few ? 9 : 18); i++) { const c = rand(.028, .06); mote({ p: add(p, mul(anyDir(), 1.0 * k)), v: add(mul(V, rand(.24, .70)), mul(anyDir(), 7)), r: rand(.5, 1.1) * k, grow: rand(2.6, 5.4) * k, life: rand(1.0, 2.4), col: [c, c * .95, c * .92], a: .7, drag: 1.7, in: 4, wait: late + rand(.03, .12) }); }
    for (let i = 0; i < 34; i++) bit({ line: 1, p, v: add(mul(V, .86), mul(anyDir(), rand(16, 80))), r: rand(.014, .04), life: rand(.25, .95), col: [1, .64, .26], a: 1, fall: 9.8, drag: .7 });
    for (let i = 0; i < (few ? 7 : 16); i++) WRECK.shard(p, add(mul(V, rand(.70, .9)), mul(anyDir(), rand(7, 26))), rand(.15, .8), [.50, .51, .52], Math.random() < .4 ? 1 : 0);
  }
}
/* 火元。発動機と、左の翼の付け根。落ちるにつれて火は細り、煙だけになっていく */
const FIRES = () => Object.assign([{ at: [2.3, .28, -.40], size: t => curve([[0, .5], [.25, 1.5], [1.2, 1.15], [5, .85], [9, .5], [16, .35]], t) }, { at: [.3, -.12, -1.75], size: t => curve([[0, .3], [.3, 1.1], [1.2, .8], [4, .4], [6.5, 0], [16, 0]], t) }], { soot: t => curve([[0, .3], [.5, 1], [8, .9], [16, 1]], t) });

/* ---------- 画 ---------- */
/* ゆれ。手で持ったカメラの、ゆっくりした揺れ */
const sway = (t, k) => [k * (Math.sin(t * 1.9) + .6 * Math.sin(t * 3.7 + 1)), k * (Math.sin(t * 2.3 + 2) + .5 * Math.sin(t * 4.3)), k * (Math.sin(t * 1.6 + 4) + .6 * Math.sin(t * 3.1 + 2))];
const at_ = o => vis(o).pos || o.pos;

function* go(w, P, TALK) {
  const me = w.me, R = w.red, D = w.ds, T = Object.fromEntries(TALK.c.map(([t, id]) => [id, t])), H = TALK.hit, Td = Object.fromEntries(TALK.d.map(([t, id]) => [id, H + .5 + t])); const LAST = COMM.endOf(TALK.d) + .5, late = Math.max(1, (LAST + .48 - 2) / (DOWN - 2)), slow_ = q => q < 2 ? q : 2 + (q - 2) / late, GONE = 2 + (DOWN - 2) * late;      // GONE 撃たれてから地面に着くまで
  let s = TALK.cut, cut = null, rate = 1, dt = 0, fires = null, hitT = 0, pl = null, told = 0, prop = 0, down = null, thud = 0;
  const LEAD = .07;      // 画は、言葉のほんの少し前に替わる

  /* 三機の、その時の居場所。どれも 원호 から見た [前, 上, 右] */
  const abs = (q, t, K, o, bank, opt) => { const h = 1 / 120, p0 = curve(K, t), p1 = curve(K, t + h * rate), L = lead_(s - H); return pose(o, set3(L, F0, R0, p0), add(LV, set3([0, 0, 0], F0, R0, mul(sub(p1, p0), 1 / h))), bank, opt); };
  const level_ = (t, k = 1) => pose(me, set3(lead_(s - H), F0, R0, [0, .5 * Math.sin(s * 1.7) * k, .7 * Math.sin(s * 1.3) * k]), LV, 4 * Math.sin(s * 1.3 + 1) * k);
  const behind_ = (t, gap = -70, aim) => abs(0, t, [[0, [gap, 3.2, .6]], [9, [gap + 3, 3.2, .6]]], R, 5 * Math.sin(s * 2.1), { aim, thr: 1 });
  const nose_ = (o, k = 1) => add(o.pos, mul(anyDir(), .25 * k));
  /* 撃たれてからの 덕수。by_ その時の場所と、進む向きの水平の [前, 右] */
  const down_ = () => { const q = slow_(s - H), e = fell(q); pose(D, e.p, e.v, curve(FALL.roll, q), { thr: 0, up: 0 }); }, gone_ = () => { pose(me, lead_(s - H), LV); me.unseen = 1; }, by_ = q => { const e = fell(slow_(q)), f = horiz(e.v); return [e, f, cross(f, UP)]; };
  /* o を、点の関数 P(t) に沿って飛ばす */
  const ride = (o, P, t, bank, opt) => { const h = 1 / 120, a = P(t); return pose(o, a, mul(sub(P(t + h), a), 1 / h), bank, opt); };
  const chase_ = x => { const [e, f, r] = by_(Td.r445 - H + x); return set3(e.p, f, r, curve([[0, [-196, 66, -34]], [2, [-150, 54, -14]]], x)); };

  const CUTS = [
    /* 간다! 그대로 쭉 가!  덕수 が上から身を翻して突っ込む */
    { t: TALK.cut, T: 1.61, fov: 33, go(t) { level_(t); behind_(t, -72, nose_(me)); abs(0, t, [[0, [-262, 96, -104]], [.8, [-206, 70, -72]], [1.7, [-146, 42, -38]]], D, curve([[0, -24], [.45, 26], [1.0, 46], [1.7, 30]], t), { up: 2 }); },
      cam(t) { const d = D.f, r = norm(cross(d, UP)); return { p: add(set3(at_(D), horiz(d), r, [12.5 - t * 1.9, 3.1 - t * .6, -14.2 - t * .8]), sway(s, .05)), at: add(at_(D), mul(d, .6)), u: norm(add(UP, mul(r, -.12))) }; } },
    /* 미쳤냐! 쭉 가면 죽어!  빨간 코 の肩越し */
    { t: T.r437 - LEAD, T: 1.3, fov: 30, go(t) { level_(t, 1.6); behind_(t, -74, nose_(me, 2)); D.unseen = 1; abs(0, t, [[0, [-210, 70, -60]], [2, [-180, 50, -40]]], D, 20); R.trigger = t > .12 && t < .75 || t > .95; },
      cam(t) { return { p: add(set3(at_(R), F0, R0, [-17.5 + t, 4.4, -3.6]), sway(s * 1.7, .09)), at: set3(at_(me), F0, R0, [-20, .4, -.4]), u: norm(add(UP, mul(R0, .06))) }; } },
    /* 나 믿고 밟아! 속도 줄이지 마!  撃ちながら降りてきて、미그 をかすめ、間へ滑り込む */
    { t: T.r438 - LEAD, T: 1.82, fov: 34, go(t) { level_(t); behind_(t, -74 + 1.5 * Math.sin(t * 7) * smooth(t - .2), nose_(me, 2)); R.trigger = t > .25 && t < .7 || t > 1.15 && t < 1.7; abs(0, t, [[0, [-172, 42, -30]], [.9, [-104, 17, -12]], [1.9, [-40, 4, -2]]], D, curve([[0, 20], [.8, 30], [1.3, 6], [1.9, -18]], t), { aim: t < .85 ? add(R.pos, [0, .6, 0]) : null, up: 2 }); D.trigger = t < .8; if (t > .12 && t < .9 && (hitT -= dt) < 0) { hitT = .075; const q = [rand(-3.5, 3), rand(0, .6), rand(-2.6, 2.6)], r = cross(R.nose, R.u); w.fx.push({ k: 'hit', pos: add(R.pos, add(mul(R.nose, q[0]), add(mul(R.u, q[1]), mul(r, q[2])))), on: R, by: D, he: 0, zone: 'body', at: q }); } },
      cam(t) { const k = smooth(t / 1.7); return { p: add(set3(lead_(s + lag - H), F0, R0, [-50, 7, -80]), sway(s, .2)), at: set3(lead_(s + lag - H), F0, R0, [lerp(-104, -40, k), lerp(15, 4.5, k), lerp(-6, 0, k)]) }; } },
    /* 야! 너 어디로 들어와! 비켜!  원호 の肩越しに、後ろを塞ぐ 덕수 */
    { t: T.r439 - LEAD, T: 1.58, fov: 25, go(t) { level_(t); abs(0, t, [[0, [-47, 11, -8]], [.75, [-33, 2.6, .8]], [1.5, [GAP, .9, 0]], [3, [GAP, .8, 0]]], D, curve([[0, 24], [.4, 30], [.85, -20], [1.4, 2], [3, 0]], t)); behind_(t, -70, nose_(D)); R.trigger = t > .55 && t < 1.05 || t > 1.25; },
      cam(t) { return { p: add(set3(at_(me), F0, R0, [3.4, 2.5, -4.4]), sway(s * 1.4, .03)), at: set3(at_(me), F0, R0, [-30, 2.6, .2]) }; } },
    /* 못 비켜, 인마!  덕수 のすぐ前から。弾が当たり始める */
    { t: T.r440 - LEAD, T: 1.05, fov: 34, go(t) { level_(t); abs(0, t, [[0, [GAP, .8, 0]], [3, [GAP, .8, 0]]], D, 3 * Math.sin(s * 9) * smooth(t * 2)); behind_(t, -68, nose_(D)); R.trigger = true; if ((hitT -= dt) < 0) { hitT = rand(.07, .17); bite(w, D, R); } D.smoke_ = .5 * smooth(t); },
      cam(t) { return { p: add(set3(at_(D), F0, R0, [9.6, -1.1, -7.2 - t * .5]), sway(s * 2.3, .05)), at: set3(at_(D), F0, R0, [-2.5, .7, 0]) }; } },
    /* 심덕수!  大きな弾。덕수 は翼から落ちて画面の下へ消え、미그 は頭の上を抜ける */
    { t: T.r441 - LEAD, fov: 26, go(t) { level_(t); const q = s - H; if (q < 0) { abs(0, t, [[0, [GAP, .8, 0]], [3, [GAP, .8, 0]]], D, 4 * Math.sin(s * 11)); behind_(t, -66, nose_(D)); R.trigger = true; if ((hitT -= dt) < 0) { hitT = rand(.05, .12); bite(w, D, R, 1.3); } } else { const e = fell(q); pose(D, e.p, e.v, curve(FALL.roll, q)); R.trigger = false; abs(0, q, [[0, [-66, 3.2, .6]], [.35, [-48, 6, 1]], [.8, [2, 12, 2.4]], [1.5, [130, 44, 12]], [2.4, [320, 130, 40]]], R, curve([[0, 0], [.5, 10], [1.2, 46], [2.4, 60]], q), { thr: 1 }); } },
      cam(t) { return { p: add(set3(at_(me), F0, R0, [3.4, 2.5, -4.4]), sway(s * 1.4, .03)), at: set3(at_(me), F0, R0, [-30, 1.9 - 1.6 * smooth((s - H) / .9), .2]) }; } },
    /* 엔진 나갔다! 조종간도 안 먹어!  横に並んで、ひっくり返りながら落ちる 덕수 */
    { t: H + 1.1, T: 2.33, fov: 36, go() { down_(); gone_(); },
      cam(t) { const [e, f, r] = by_(s + lag - H); return { p: add(set3(e.p, f, r, [4.6 - t * 1.0, 1.0 + t * 1.3, -17.5 + t * .9]), sway(s * 1.9, .12)), at: set3(e.p, f, r, [-2.2, -1.5, 0]), u: norm(add(UP, mul(f, .10))) }; } },
    /* 뛰어내려! 당장!  원호 が翼を立てて、後ろの下へ向き直る */
    { t: Td.r443 - LEAD, fov: 40, go(t) { down_(); const q0 = Td.r443 - H, B = lead_(q0); ride(me, x => set3(add(B, mul(F0, AIR.V * x * .97)), F0, R0, [0, curve([[0, 0], [.5, -3], [1.3, -22]], x), curve([[0, 0], [.5, -2], [1.3, -16]], x)]), t, curve([[0, -14], [.5, -74], [1.2, -128]], t)); },
      cam(t) { const B = add(lead_(Td.r443 - H), mul(F0, AIR.V * (t + lag) * .97)); return { p: add(set3(B, F0, R0, [13.5, 6.2, 5.5]), sway(s * 1.7, .1)), at: set3(B, F0, R0, [-9, -5.5, -3.4]) }; } },
    /* 덮개가 안 열려!  胴の背に付けたカメラ。発動機の火が風防をなめ、地平線が回る */
    { t: Td.r444 + .18, fov: 46, go() { down_(); gone_(); },
      cam(t) { const v = vis(D), k = .03; return { p: add(local(v, [-3.9, 1.75, .95]), [rand(-k, k), rand(-k, k), rand(-k, k)]), at: local(v, [2.2, .55, -.35]), u: v.u }; } },
    /* 발로 차! 깨고 나와, 인마!  원호 が後を追って降りる */
    { t: Td.r445 + .06, fov: 30, go(t) { down_(); ride(me, chase_, t, curve([[0, -34], [.8, -6], [1.9, 12]], t), { aim: D.pos }); },
      cam(t) { const m = at_(me), d = norm(sub(at_(D), m)), r = norm(cross(d, UP)), u = cross(r, d); return { p: add(add(m, add(mul(d, -21), add(mul(u, 4.6), mul(r, -5.4 + t * .6)))), sway(s * 1.8, .1)), at: add(at_(D), [0, 3, 0]) }; } },
    /* 안 되겠다. 원호야.  すぐ後ろから並んで、そのうちカメラだけが残る */
    { t: Td.r446 - .15, fov: 36, go() { down_(); gone_(); },
      cam(t) { const q = s + lag - H, G = Td.r447 - H - .73, T = 1.9, x = Math.max(0, q - G), e = x < T ? x - x * x / (2 * T) : T / 2, [a, f, r] = by_(Math.min(q, G) + e), [d] = by_(q), k = smooth(t / 3); return { p: add(set3(a.p, f, r, [-10.5 + 2.6 * k, 3.6 - 1.2 * k, 9.2 - 1.4 * k]), sway(s, .05)), at: add(d.p, mul(f, 1.5 * (1 - smooth(x / 1.2)))), u: UP }; } },
    /* 뒤 조심해. 그놈 아직 있다.  遠くから。山の間へ入って、見えなくなる */
    { t: Td.r447 + .97, fov: AIR.fov, go() { down_(); gone_(); if (s - H > GONE) D.unseen = 1; },
      cam() { const [a, e] = AIR.look; return { p: add(AIR.eye, sway(s * .5, .25)), f: dirOf(a, e) }; } }
  ];
  CUTS.forEach((c, i) => { c.k = c.T ? Math.min(1, c.T / (CUTS[i + 1].t - c.t)) : 1; });      // T その画を作った時の長さ。言葉が延びたら、動きもそれだけゆっくりにする
  const END = H + GONE + 3.2;

  /* ---------- 進める ---------- */
  const pin = o => { o.rail = { k: 'sink', fly() {} }; }, fresh = () => { for (const o of [me, D, R]) SCENE.fresh(o); };
  mend(); ready(w); w.free_ = mend; P.hold = { thr: .9 }; P.h = P.ring = P.sting = null; P.mode = ''; me.chaser = null; WAR.S.calm = 1; for (const o of [w.a, w.b]) WAR.park(o); for (const o of [D, R]) { put(o, set3(lead_(s - H), F0, R0, [-300, 40, 0]), F0, AIR.V, { guard: 0 }); o.safe = 1e9; o.sure = 1; } for (const o of [me, D, R]) pin(o); if (me.move) endMove(w, me, R, 'done');
  P.paint = (w_, d) => { if (fires && D.alive && !D.sunk && !D.unseen && d > 0) burn_(fires, D, d); else if (FL) FL.visible = false; motes(d); if (down) pillar(down.t += d); };
  WAR.shot((t, d) => { const q = cut.cam((s - cut.t) * rate, d); return { fov: wideFov(cut.fov), u: UP, ...q }; }, 1e9, { hold: false });
  const enter = c => { cut = c; rate = c.k; for (const o of [me, D, R]) { o.unseen = 0; o.trigger = false; } if (s > H + 1.05) R.unseen = 1; hitT = 0; c.go(Math.max(0, s - c.t) * rate); fresh(); post.cut(); };
  enter(CUTS[0]);
  while (s < END) {
    dt = yield; s += dt; const c = CUTS.findLast(q => q.t <= s) || CUTS[0]; if (c !== cut) enter(c); else cut.go((s - cut.t) * rate);
    if (s > H && !fires) { fires = FIRES(); blow(D); pl = WAR.plume(D, { r: 1.05, life: 60, a: .95, col: [.052, .049, .047] }); D.smoke_ = 0; SCORE.cut(); WAR.stun(20); view.shake = Math.max(view.shake, 1); }
    if (fires && !told && s > H + .5) { told = 1; COMM.play(TALK.d); }
    if (fires) roar_(D, s > H + GONE - .4 ? 0 : 1.1);
    /* 羽根は、撃たれて止まりかける */
    if (s > H + 1 && !D.unseen) { const c_ = craft[D.slot], b = c_ && blades(c_), d = c_ && discOf(c_); if (b) { b.scale.setScalar(1); if (d) d.visible = false; prop += dt * lerp(13, 2.2, smooth((s - H - 1) / 5)); b.rotation.x = prop; } }
    if (pl && !pl.end && s > H + GONE - .05) { pl.end = 1; down = { t: 0 }; } if (down && !thud && s > H + GONE + .9) { thud = 1; snd('far1', { v: .42, rate: .8, cut: 620 }); }
    { const c_ = craft[D.slot]; if (c_) c_.leaks = []; }
    /* 덕수 が間にいる時は、弾は 덕수 で止まる */
    if (s > T.r439 - LEAD) { const x = dot(D.pos, F0) - 7; for (let i = w.shots.length - 1; i >= 0; i--) if (w.shots[i].by === R && dot(w.shots[i].pos, F0) > x) w.shots.splice(i, 1); }
  }

  /* ---------- 부른다 ----------
     '요기 부르기' がもう一度出る。押せば 원호 が呼び、返ってくるのは雑音だけ。押さなくても三度まで呼ぶ */
  WAR.park(D); WAR.park(R); WAR.S.tags = []; fires = null; const X = [PIT[0], groundAt(PIT[0], PIT[2]), PIT[2]], J = { p: X, a: 0, b: 0, want: 0, V: 102 }, say = id => COMM.say(id, { keep: 2 });
  /* 원호 はゆっくり飛び続ける。a 向き, b 傾き, want 目ざす傾き */
  const sit = (az, r, h, a_, b_) => { Object.assign(J, { p: add(X, add(mul(dirOf(az), r), [0, h, 0])), a: a_, b: b_, want: b_ }); fly_(0); }, fly_ = d => { J.b += (J.want - J.b) * (1 - Math.exp(-d * 1.5)); J.a += 9.8 * Math.tan(J.b * D2) / J.V / D2 * d; const f = dirOf(J.a); J.p = mad(J.p, f, J.V * d); pose(me, J.p, mul(f, J.V), J.b + 1.2 * Math.sin(s * .9), { thr: .72 }); };
  /* 원호 越しに、落ちた所を見る。let_ にすると、カメラはそこに残る */
  let eye = null, go_ = null, let_ = 0; const over = (fov, back, side, up, ty) => { eye = null; let_ = 0; WAR.shot((t, d) => { const m = at_(me), c = add(X, [0, ty, 0]), g_ = horiz(sub(c, m)), r = cross(g_, UP); if (!let_) { const E = add(m, add(mul(g_, -back), add(mul(r, side), [0, up, 0]))); if (eye && d > 0) go_ = mul(sub(E, eye), 1 / d); eye = E; } else { let_ += d; eye = mad(eye, go_ || [0, 0, 0], d * (1 - smooth((let_ - .01) / 2.6))); } return { p: add(eye, sway(s * .7, .05)), at: c, fov: wideFov(fov), u: UP }; }, 1e9, { hold: false }); WAR.S.shot.hud = 1; post.cut(); };
  sit(20, 2000, 440, 174, 7); me.unseen = 0; fresh(); over(32, 23.5, 6.2, 5.2, 190);
  let hs = 0, still = 0, rung = 0, up_ = 0; const ring_ = () => { if (rung > 2 || COMM.busy() || hs > 0) return; WAR.click(2); hs = 1.12 + say(['r448', 'r449', 'r450'][rung++]); still = 0; }, quiet = d => { if (hs > 0) { const was = hs; hs -= d; if (was > 1 && hs <= 1) WAR.hiss(1.0); } else if (!COMM.busy()) still += d; };
  while (rung < 3 || hs > 0 || COMM.busy() || still < 1.5) { dt = yield; s += dt; fly_(dt); quiet(dt); if (!up_ && still > .8) { up_ = 1; WAR.btn('call', '요기 부르기', { hot: true, key: 'KeyT', go: ring_ }); } if (up_ && rung < 3 && still > [2.6, .9, .7][rung]) ring_(); if (rung > 2) WAR.hide('call'); }

  /* ---------- 돌아간다 ----------
     남은 둘이 와서 오른쪽에 선다. 왼쪽 자리는 비어 있다. 셋이 함께 등을 돌리고, 그림에는 연기만 남는다 */
  sit(161, 1180, 430, 202, 3); J.want = 0; { const f = dirOf(J.a), r = cross(f, UP); for (const [o, q, back] of [[w.a, [15, 1.2, 15], 130], [w.b, [31, 3.4, 32], 205]]) { put(o, set3(me.pos, f, r, [-back, q[1] - 5, q[0] + 26]), f, J.V + 26, { guard: 0 }); o.safe = 1e9; o.rail = form(me, q, { sway: 1.1 }); SCENE.fresh(o); } } fresh(); over(35, 24, 6.4, 4.4, 200); WAR.S.shot.hud = 0; still = 0; let said = 0, off = 0;
  while (off < 5.5) { dt = yield; s += dt; fly_(dt); quiet(dt); if (!said && still > 2.6) { said = 1; still = 0; COMM.play(TALK.e); } if (said && !off && (COMM.cur?.id === 'r457' || still > 1)) { off = .01; J.want = -52; } if (off) { off += dt; if (!let_ && off > 1.15) let_ = .01; WAR.S.black = smooth((off - 3.6) / 1.8); } }
  WAR.S.black = 1; mend(); w.free_ = null; P.paint = null; WAR.S.calm = 0;
}
return { AIR, FALL, PIT, curve, fell, pose, ready, go, set3, F0, R0 };
})();
