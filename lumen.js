'use strict';
/* ==================================================================
   2편(1970年代)の、月の無い夜と照明弾。任務3と4で使う
     REALM.WHERE.night75        백령도 の夜。REALM.show で入れ替えると、星空と暗い海になる
     LUMEN.drop(p, v, late, T, k)  照明弾を1つ。p から v で落ち、late 秒後に傘が開いて灯る。T(172)秒燃える。k 明るさ(近くで見せる時は小さく)
     LUMEN.step(dt)             毎コマ。落ちて、燃えて、消える          LUMEN.paint(dt)  光の玉、傘、煙
     LUMEN.at(p)                その場所の明るさ(0〜1)              LUMEN.clear()      LUMEN.snuff()  いま燃えているものが、2秒ほどで消える
     LUMEN.S.lamps              作業灯。{ p, e, c, r } を入れておく間だけ灯る      LUMEN.stars(k)  星の見え方。明るい灯のそばでは見えにくい
     LUMEN.wake(船)             航跡。{ step(p, f, V, dt), free() }
   陸と海を塗る式(realm.js)は太陽しか知らないので、灯を4つまで足した式に差し替える。機体と船は、もとからある2つの灯(airU.uLamp)で照らす
   ================================================================== */
const LUMEN = (() => {
const SEAM = ['length(fwidth(q))*.60', 'length(fwidth(d))*.60/f'];      // 별을 그리는 면이 바뀌는 모서리에서 별이 세로줄로 늘어나는 것을 막는다
const ID = 'night75', BURN = 172, S = { on: false, K: null, L: [], hot: [], fires: [], lamps: [], comets: [], t: 0 }, MAX = 4, uStar = { value: 1 };      // lamps: 作業灯 { p, e 明るさ, c 色, r 近くでの鈍り, sea 海への効き }
REALM.WHERE[ID] = { land: 'bng', sea: 'bng_feb', lit: 'spr75', sun: [214, 52], snow: 0, exp: 2.2, night: 1, wx: 'clear', cloud: { base: 5200, amp: 500, deep: -1400, thick: .03, gap: [0, -60000, 0, -60000, 100] }, unit: .05 };
/* 月は出さないが、ごく弱い空の明るさは要る。無いと、海と空の境も、自分の機体も見えない */
const DIM = [.0125, .0195, .0345];
const uF = { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }, uC = { value: Array.from({ length: MAX }, () => new THREE.Vector3()) }, none = { value: new THREE.Vector3() };

/* ---------- 夜の空と地面 ---------- */
const show0 = REALM.show; REALM.show = id => { const K = show0(id); S.on = !!REALM.WHERE[id].night; if (S.on) night(K); return K; };
const off0 = REALM.off; REALM.off = () => { S.on = false; clear(); off0(); };
function night(K) { S.K = K; LUNAR = DIM; airU.uNight.value = 1; tuneAir(); if (!K.night_) { K.night_ = 1; dome(K.world); for (const m of [K.world.parts.ma, K.world.parts.mb]) lit(m); } }
/* 星だけの空。月の丸は描かない */
function dome(W) {
  const d = W.group.children.find(o => o.isMesh && o.geometry === W.dome.geometry), m = W.dome.material; if (!d) return; d.material = new THREE.ShaderMaterial({ uniforms: Object.assign(m.uniforms, { uStar }), side: m.side, depthWrite: false, depthFunc: m.depthFunc, vertexShader: m.vertexShader, fragmentShader: 'uniform float uStar;\n' + m.fragmentShader.replace('if(uNight>.5) c=moonOn(c,d,s); else', 'if(uNight<.5)').replace('c+=stars(d)', 'c+=stars(d)*1.5*uStar').replace(...SEAM) });
}
/* 海は、灯の照り返しの道と、灯の下の明るい水面。泡も同じ灯で光る */
const HEAD = `uniform vec4 uFlr[${MAX}]; uniform vec3 uFlrC[${MAX}];\n`, SEA_ = `
    { vec3 LI=vec3(0.); for(int i=0;i<${MAX};i++) if(uFlr[i].w>0.){ vec3 l=uFlr[i].xyz-vec3(p.x,0.,p.y); float q=dot(l,l); l/=sqrt(q); vec3 I=uFlrC[i]/(q+uFlr[i].w),g=normalize(l-V); float gh=max(dot(N,g),.02),gn=(1.-gh*gh)/(gh*gh),vv=v2*1.25; LI+=I*max(l.y,0.);
      vec3 sp=I*(.02+.98*pow(clamp(1.-dot(g,-V),0.,1.),5.))*exp(-gn/vv)/(3.1416*vv*pow(gh,4.)*4.*max(cv,.10))*(.45+1.1*n3.a*n2.a*2.); float sm=max(sp.r,max(sp.g,sp.b)); S+=body*.3183*I*max(l.y,0.)*(.62+1.35*clamp(.5+(dot(N,l)-l.y)*2.4*exp(-D/2600.)+(n3.a*n2.a*4.-1.)*.20*exp(-D/900.)+(n1.b*n2.b*4.-1.)*.16,0.,1.))+sp*.55/(1.+sm*.55/.95); } sunH+=LI; }
    float cap=`, LAND_ = `for(int i=0;i<${MAX};i++) if(uFlr[i].w>0.){ vec3 l=uFlr[i].xyz-vW; float q=dot(l,l); c+=A*.3183*uFlrC[i]*max(dot(N,l)/sqrt(q),0.)/(q+uFlr[i].w); }
      if(sn>0.) c+=`;
function lit(m) {
  const put = (s, a, b) => { if (s.split(a).length !== 2) console.warn('lumen', a); return s.replace(a, b); }; m.uniforms.uFlr = uF; m.uniforms.uFlrC = uC; m.uniforms.uSunE = none;
  let s = HEAD + m.fragmentShader; s = put(s, 'float cap=', SEA_); s = put(s, 'if(sn>0.) c+=', LAND_); m.fragmentShader = s; m.needsUpdate = true;
}

/* ---------- 灯 ---------- */
/* 爆発と、船の火も灯になる。強いものから4つを陸と海へ、2つを機体と船へ渡す */
const flash0 = GLIM.flash; GLIM.flash = (p, v, k) => { if (!S.on) return flash0(p, v, k); S.hot.push({ p, v: v || [0, 0, 0], t: 0, k }); if (S.hot.length > 10) S.hot.shift(); };
const frame0 = GLIM.frame; let was = 0; GLIM.frame = () => { frame0(); const dt = clamp(clock - was, 0, .1); was = clock; if (S.on) lamps(dt); };
function lamps(dt) {
  if (!airU.uNight.value && S.K) night(S.K); const eye = view.pos, Q = []; for (const q of S.L) if (q.e > .01) Q.push([q.p, 1.35e6 * q.e * q.k, [1, .90, .74], 1500, q.sea ?? 1]);
  for (let i = S.hot.length - 1; i >= 0; i--) { const h = S.hot[i]; h.t += dt; if (h.t > 1.5) { S.hot.splice(i, 1); continue; } h.p = mad(h.p, h.v, dt * .7); const e = h.t < .09 ? 1 : .5 * Math.exp(-(h.t - .09) * 3) * (.85 + .15 * Math.sin(h.t * 47)); Q.push([h.p, 2.4e5 * h.k * e, [1, .58, .27], 420 * h.k + 30]); }
  for (const f of S.lamps) if (f.e > 0) Q.push([f.p, f.e, f.c, f.r, f.sea ?? 1]);
  for (const f of S.fires) Q.push([f.p, 1.5e4 * f.k * (.78 + .44 * Math.random()), [1, .47, .16], 260]); for (const f of S.comets) Q.push([f.p, 3e4 * f.k, [1, .50, .18], 300]);
  const me = fight?.me; if (me?.alive && me.thr > .92 && !me.rail && vis(me)?.pos) { const v = vis(me), j = LOOK[me.type].jets[0]; if (j) Q.push([local(v, [j[0] - 2.4, j[1] + .5, 0]), 26 * (.9 + .2 * Math.random()), [1, .5, .22], 3]); }
  const w = q => q[1] / (len(sub(q[0], eye)) ** 1.3 + 400); Q.sort((a, b) => w(b) - w(a)); for (let i = 0; i < MAX; i++) { const q = Q[i]; if (q) { uF.value[i].set(...q[0], q[3]); uC.value[i].set(...q[2]).multiplyScalar(q[1] * (q[4] ?? 1)); } else uF.value[i].w = 0; } for (let i = 0; i < 2; i++) { const q = Q[i]; if (q) { airU.uLamp.value[i].set(...q[0], q[3]); airU.uLampC.value[i].set(...q[2]).multiplyScalar(q[1]); } else airU.uLamp.value[i].w = 0; }
}

/* ---------- 照明弾 ----------
   傘が開くまでは黒い筒が落ちるだけ。灯ってからは毎秒 3.1m で降りる。風で少し流れる */
const WIND = [-.6, 0, -4.2]; let chute = null;
function drop(p, v = [0, 0, 0], late = 1.4, T = BURN, k = 1) { const q = { p: p.slice(), v: v.slice(), t: -late, T, k, e: 0, m: null, seed: Math.random() * 9 }; S.L.push(q); return q; }
function step(dt) {
  for (let i = S.L.length - 1; i >= 0; i--) { const q = S.L[i], was = q.t; q.t += dt; if (q.t < 0) { q.v = [q.v[0] * (1 - dt * .6), q.v[1] - 9.8 * dt, q.v[2] * (1 - dt * .6)]; q.p = mad(q.p, q.v, dt); q.e = 0; continue; }
    if (was < 0) { light_(q); if (!chute) { const g_ = new THREE.SphereGeometry(1, 14, 5, 0, 6.2832, 0, 1.25); chute = [g_, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: .9, depthWrite: false })]; } q.m = new THREE.Mesh(...chute); q.m.scale.set(4.6, 3.6, 4.6); q.m.userData.land = 1; scene.add(q.m); }
    const k = Math.exp(-dt * 1.7); q.v = [lerp(WIND[0], q.v[0], k), lerp(-3.1, q.v[1], k), lerp(WIND[2], q.v[2], k)]; q.p = mad(q.p, q.v, dt); q.e = smooth(q.t / .7) * (1 - smooth((q.t - q.T + 9) / 9) * .97) * (.94 + .06 * Math.sin(q.t * 29 + q.seed) * Math.sin(q.t * 17)) * (q.out ? Math.exp(-(q.t - q.out) * 1.5) : 1); if (q.m) q.m.position.set(q.p[0] + Math.sin(q.t * .8 + q.seed) * .6, q.p[1] + 11.5, q.p[2] + Math.cos(q.t * .7) * .6);
    if (q.t > q.T || q.p[1] < 1 || q.out && q.t > q.out + 5) { if (q.m) scene.remove(q.m); S.L.splice(i, 1); } }
}
/* ---------- 夜に落ちていく機体 ----------
   黒い煙は夜空に数珠のように浮くだけなので薄くし、代わりに、火の尾を引いて海まで落ちる。その火は海も照らす */
const tails = new Map(), TAIL = 2.1;
function comets(dt) {
  S.comets.length = 0; for (const b of bits) if (b.boom && !b.fire && !b.night) { b.night = 1; b.a *= .28; }
  for (const o of fight?.all || []) {
    if (o.alive || o.sunk || o.p?.surf || o.unseen) { tails.delete(o); continue; } const p = vis(o)?.pos; if (!p) continue; let H = tails.get(o); if (!H) tails.set(o, H = { t: 0, L: [], next: 0, seed: Math.random() * 9 }); H.t += dt; for (const q of H.L) q.t += dt; while (H.L.length && H.L[H.L.length - 1].t > TAIL) H.L.pop();
    if ((H.next -= dt) <= 0) { H.next = .06; H.L.unshift({ p: p.slice(), t: 0, r: Math.random() }); } const far = len(sub(p, view.pos)), px = far * pxSize(), on = smooth(H.t / .35), fl = .82 + .18 * Math.sin(H.t * 23 + H.seed) * Math.sin(H.t * 9.1);
    const Y = [p, ...H.L.map(q => [q.p[0], q.p[1] + 2.2 * q.t, q.p[2]])]; for (let i = 1; i < Y.length; i++) { const q = H.L[i - 1], x = q.t / TAIL, a = (1 - x) ** 1.5 * on, c = [1, .50 - .34 * x, .13 - .11 * x]; const D = sub(Y[i - 1], Y[i]), m = clamp(Math.ceil(len(D) / (few ? 13 : 8.5)), 1, 6); for (let j = 0; j < m; j++) { const e = (q.r * 7.3 + j * .618) % 1; fx.puff(mad(Y[i], D, (j + .6 * e) / m), Math.max(px * 2, 4.4 + 4.6 * Math.sqrt(x) * (.6 + .8 * e)), (i + j) & 3, e * 6.3 + q.t * 1.1, [1, .08 + (.38 + .16 * e) * (1 - x) ** 1.1 * fl, 0], (1 - x) ** .9 * .62 * on, 0, 1); } fx.streak(Y[Math.min(Y.length - 1, i + 1)], Y[i - 1], Math.max(px * 2, 5 + 7 * x), 0, c, a * .022 * fl); }
    if (Y.length > 3) fx.streak(p, Y[3], Math.max(px * 1.4, 2.6), 1, [1, .62, .26], .8 * on * fl); fx.puff(p, Math.max(px * 1.6, 2.6 * fl), 0, 0, [1, .88, .60], .8 * on, 1, 1); for (const [r, k, c] of [[7, .010, .26], [20, .028, .075], [52, .07, .022]]) fx.puff(p, Math.max(r, far * k), 0, 0, [1, .50, .18], c * fl * on, 1, 1);
    if (!few && Math.random() < dt * 16) bit({ line: 1, p: p.slice(), v: add(mul(o.f, o.V * .4), [rand(-10, 10), rand(-4, 10), rand(-10, 10)]), r: .13, life: rand(.6, 1.6), col: [1, .60, .22], a: 1, fall: 9.8, drag: .6 }); S.comets.push({ p, k: 2.2 * fl * on });
  }
}
/* 光の玉、傘の裏、上へ残る煙 */
function paint(dt = .016) {
  comets(dt);
  const px = pxSize(); for (const q of S.L) { const far = len(sub(q.p, view.pos)); if (q.t < 0) { fx.puff(q.p, Math.max(.5, far * px * 1.2), 0, 0, [.02, .02, .02], .8, 0, 0); continue; } const e = q.e; if (q.m) q.m.material.color.setRGB(1.1 * e + .02, 1.0 * e + .02, .82 * e + .02);
    fx.puff(q.p, Math.max(1.5, far * px * 2.9), 0, 0, [1, .97, .90], Math.min(1, e * 1.2), 1, 1); for (const [a, b, c] of [[.0085, 5, .20], [.020, 14, .062], [.052, 40, .020], [.125, 90, .0075]]) fx.puff(q.p, Math.max(b, far * a), 0, 0, [1, .84, .60], c * e, 1, 1);
    const n = few ? 9 : 16; for (let j = 1; j <= n; j++) { const a = j * 1.7 + (q.t * .9 % 1.7); if (a > q.t) break; const x = a / (n * 1.7 + 1.7), c = .62 * (1 - x) ** 2 * e + .012; fx.puff([q.p[0] - WIND[0] * a * .35 + Math.sin(j * 2.1 + q.seed) * a * .25, q.p[1] + 3.1 * a + 5, q.p[2] - WIND[2] * a * .35 + Math.cos(j * 1.7) * a * .25], 1.5 + 1.05 * a, j & 3, j * 1.3, [c, c * .93, c * .82], .26 * (1 - x), 0, 0); } }
}
/* その場所がどれだけ照らされているか */
const at = p => { let s = 0; for (const q of S.L) { if (q.e <= 0) continue; const d = sub(q.p, p); s += 1.35e6 * q.e * q.k * Math.max(0, d[1]) / Math.sqrt(dot(d, d)) / (dot(d, d) + 1500); } return clamp(s / 2.2, 0, 1); };
/* 燃え尽きる。落ちている途中のものは灯らない */
function snuff() { for (const q of S.L) q.out ||= Math.max(q.t, .001); }
function clear() { for (const q of S.L) if (q.m) scene.remove(q.m); S.L.length = S.hot.length = S.fires.length = S.lamps.length = S.comets.length = 0; tails.clear(); uStar.value = 1; for (const v of uF.value) v.w = 0; for (const v of airU.uLamp.value) v.w = 0; }
/* 灯る音。遠くで、ぽん、しゅう */
function light_(q) { if (!ac || !prefs.loud) return; const far = len(sub(q.p, view.pos)), k = clamp(600 / far, .12, 1); setTimeout(() => { shot(420, .09, .30 * k, 'lowpass'); const t = ac.currentTime + .05, v = gain(0, bus.sfx), s = loop(bus.noise, filt('bandpass', 2600, .6, v)); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.10 * k, t + .08); v.gain.exponentialRampToValueAtTime(.0008, t + 2.2); s.stop(t + 2.3); s.onended = () => v.disconnect(); }, far / 340 * 1000); }

/* ---------- 航跡 ----------
   通った道に沿った帯。曲がれば、航跡も曲がる。真ん中は泡立った白、両わきは斜めに開く波 */
const WVS = `attribute vec3 aU; uniform vec3 uEye; varying vec3 vU,vW; void main(){ vU=aU; vW=position; vec2 d=vW.xz-uEye.xz; gl_Position=projectionMatrix*viewMatrix*vec4(vW.x,vW.y-dot(d,d)/12742000.,vW.z,1.); }`;
const WFS = `${HEAD} varying vec3 vU,vW; uniform sampler2D uNoise; uniform float uTime; ${SKY_GLSL}
  void main(){ float y=vU.x,a=abs(y),x=vU.y,V=vU.z; vec2 p=vW.xz; float n=texture2D(uNoise,p/27.+uTime*.006).a,m=texture2D(uNoise,p.yx/9.3-uTime*.011).b,c=texture2D(uNoise,p/71.).a;
    float core=smoothstep(.17+.20*x,.02,a)*exp(-x*1.9)*1.25,arm=exp(-pow((a-(.20+.66*x))*mix(13.,6.,x),2.))*exp(-x*2.3)*.95*(.55+.9*c),f=max(core,arm)*smoothstep(1.,.72,x)*V; float A=smoothstep(.98-f*.92,1.62-f*.92,n*.62+m*.50)*.80; if(A<.01) discard;
    vec3 E=uSkyE; for(int i=0;i<${MAX};i++) if(uFlr[i].w>0.){ vec3 l=uFlr[i].xyz-vW; float q=dot(l,l); E+=uFlrC[i]*max(l.y,0.)/sqrt(q)/(q+uFlr[i].w); } E/=1.+max(E.r,max(E.g,E.b))*.22; vec3 T,H; airTo(vW,T,H); gl_FragColor=vec4((vec3(.80,.86,.88)*.3183*(E*1.15+vec3(.0035,.0050,.0060))*T+H)*A,A); }`;
let wakeM = null;
function wake(len_ = 30, N = few ? 34 : 54) {
  wakeM ||= new THREE.ShaderMaterial({ uniforms: { ...airU, uFlr: uF, uFlrC: uC, uNoise: { value: world.noise }, uEye: S.K.world.shared.uEye }, vertexShader: WVS, fragmentShader: WFS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -30 });
  const P = new Float32Array((N + 1) * 9), U = new Float32Array((N + 1) * 9), I = []; for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; I.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } const G = new THREE.BufferGeometry(), pa = new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage), ua = new THREE.BufferAttribute(U, 3).setUsage(THREE.DynamicDrawUsage); G.setAttribute('position', pa); G.setAttribute('aU', ua); G.setIndex(I);
  const m = new THREE.Mesh(G, wakeM), T = []; m.frustumCulled = false; m.renderOrder = 3; m.userData.land = 1; scene.add(m); const STEP_ = 6, LIFE = 15;
  /* 点は、船首の少し後ろから始める。古い点ほど広がる */
  const draw = (p, f, V) => { const A = [{ p: mad(p, f, len_ * .40), f, t: 0, V }, ...T]; for (let i = 0; i <= N; i++) { const q = A[Math.min(i, A.length - 1)], r = [-q.f[2], 0, q.f[0]], w = 3.4 + q.t * 2.5 * clamp(q.V / 15, .3, 1.2), x = i >= A.length ? 1 : Math.min(1, q.t / LIFE); for (let j = 0; j < 3; j++) { const k = (i * 3 + j) * 3, s = j - 1; P[k] = q.p[0] + r[0] * w * s; P[k + 1] = .22; P[k + 2] = q.p[2] + r[2] * w * s; U[k] = s; U[k + 1] = x; U[k + 2] = clamp(q.V / 12, 0, 1.15); } } pa.needsUpdate = ua.needsUpdate = true; };
  return { m, step(p, f, V, dt) { for (const q of T) q.t += dt; const h = mad(p, f, len_ * .40), l = T[0]; if (!l || Math.hypot(l.p[0] - h[0], l.p[2] - h[2]) > STEP_) T.unshift({ p: [h[0], 0, h[2]], f: f.slice(), t: 0, V }); while (T.length > N || T.length && T[T.length - 1].t > LIFE) T.pop(); draw(p, f, V); }, free() { scene.remove(m); G.dispose(); } };
}
return { S, ID, BURN, SEAM, U: { uFlr: uF, uFlrC: uC }, stars: k => { uStar.value = k; }, drop, step, paint, at, clear, snuff, wake, WIND };
})();
