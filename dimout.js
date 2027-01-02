'use strict';
/* ==================================================================
   2편(1970年代)の、灯火管制の夜。任務10から12で使う
     REALM.WHERE.dim76      동해안、8월의 밤。땅은 1편의 동해안、어둠과 등불은 lumen.js
     DIMOUT.S.glow          もやに広がる光。{ p 場所, k 強さ, c 色, r 元の大きさ } を4つまで。空と陸と海の式に足すので、手前を飛ぶ機体は黒い影になる
     DIMOUT.halo(e, V, T)   目 e から向き V、遠さ T までの、もやの明るさ。目で見えるかどうかも、画と同じ式で決める
     DIMOUT.town()          町と村と港と、沖のいか釣り船の灯り。1度だけ撒く
     DIMOUT.out(t)          消灯が始まって t 秒。-1 なら全部灯っている。999 なら全部消えている    DIMOUT.S.last  最後の1軒が消える時(秒)
     DIMOUT.paint()         毎コマ
   ================================================================== */
const DIMOUT = (() => {
const ID = 'dim76', MAX = 4, S = { glow: [], t: -1, last: 9e9, m: null, towns: [], n: 0 }, UP_ = 620;      // UP_ もやの厚さ(m)
REALM.WHERE[ID] = { land: 'east', sea: 'east_aug', lit: 'jul53', sun: [250, 42], snow: 0, exp: 2.2, night: 1, dim: 1, wx: 'clear', cloud: { base: 5200, amp: 500, deep: -1400, thick: .03, gap: [0, -60000, 0, -60000, 100] }, unit: .05 };
/* 정유공장이 서는 들。활주로를 고르는 식(realm.js)으로 평평하게만 하고、칠은 하지 않는다(종류 0) */
REALM.STRIP[ID] = [5600, 4620, 90, 0, 1];

/* ---------- もやに広がる光 ----------
   点の光が、目からその面までの間のもやを照らす量。光の近くを通る視線ほど明るい。手前の物には、手前の分しか足さない */
const uG = { value: Array.from({ length: MAX }, () => new THREE.Vector4()) }, uC = { value: Array.from({ length: MAX }, () => new THREE.Vector3()) };
const GLSL = `uniform vec4 uGlw[${MAX}]; uniform vec3 uGlwC[${MAX}];
  vec3 haloOf(vec3 e,vec3 V,float T){ vec3 s=vec3(0.); for(int i=0;i<${MAX};i++) if(uGlw[i].w>0.){ vec3 q=e-uGlw[i].xyz; float b=dot(V,q),h=sqrt(max(dot(q,q)-b*b,0.)+uGlw[i].w*uGlw[i].w),y=max(e.y+V.y*clamp(-b,0.,T),0.); s+=uGlwC[i]*(atan((T+b)/h)-atan(b/h))/h*exp(-y/${UP_}.); } return s; }\n`;
function halo(e, V, T = 1e6) { let s = 0; for (const g_ of S.glow) { const q = sub(e, g_.p), b = dot(V, q), r = g_.r || 40, h = Math.sqrt(Math.max(dot(q, q) - b * b, 0) + r * r), y = Math.max(e[1] + V[1] * clamp(-b, 0, T), 0); s += g_.k * (.3 * g_.c[0] + .6 * g_.c[1] + .1 * g_.c[2]) * (Math.atan((T + b) / h) - Math.atan(b / h)) / h * Math.exp(-y / UP_); } return s; }
const show0 = REALM.show; REALM.show = id => { const K = show0(id); S.on = !!REALM.WHERE[id].dim; if (S.on && !K.dim_) { K.dim_ = 1; soak(K); } return K; };
function soak(K) {
  const put = (s, a, b) => { if (s.split(a).length !== 2) console.warn('dimout', a); return s.replace(a, b); }, W = K.world, add_ = (m, edit) => { m.uniforms.uGlw = uG; m.uniforms.uGlwC = uC; m.fragmentShader = edit(m.fragmentShader); m.needsUpdate = true; };
  for (const m of [W.parts.ma, W.parts.mb]) add_(m, s => put(GLSL + s, 'gl_FragColor=vec4(mix(z,hazeColor(V),', 'z+=haloOf(cameraPosition,V,D); gl_FragColor=vec4(mix(z,hazeColor(V)+haloOf(cameraPosition,V,1e6),'));
  const d = W.group.children.find(o => o.isMesh && o.geometry === W.dome.geometry); if (d) add_(d.material, s => put(GLSL + put(s, ...LUMEN.SEAM), 'vec4 x=wxTo(cameraPosition+d*70000.);', 'c+=haloOf(cameraPosition,d,1e6); vec4 x=wxTo(cameraPosition+d*70000.);'));
}

/* ---------- 町の灯り ----------
   通りは、ゆがんだ碁盤。街灯は水銀灯の青白、窓は電球の橙と蛍光灯の白。1976년의 작은 도시라서、간판의 불은 거의 없다 */
const WARM = [1, .62, .30], TUBE = [.74, .92, 1], MERC = [.66, 1, .88], DECK = [.84, 1, .95];
const VS = `attribute vec4 aL; attribute vec3 aC; uniform float uT,uPx,uK; varying vec3 vC; varying vec2 vK;
  void main(){ vec3 p=position; vec2 d=p.xz-cameraPosition.xz; p.y-=dot(d,d)/12742000.; vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; float D=length(q.xyz),on=uT<0.?1.:1.-smoothstep(0.,.10,uT-aL.y); on*=.94+.06*sin(uT*7.+aL.w*40.);
    float F=aL.x*9.e6/(D*D); vK=vec2(aL.z,aL.w); vC=aC*clamp(pow(F,.42),.10,2.6)*on*uK; gl_PointSize=(aL.z>.5?clamp(1500000./(D*uPx)*.0011,5.,60.):clamp(1.55+.80*log2(1.+F),1.55,aL.x>9.?9.:5.))*uPx; if(on<.002) gl_Position=vec4(2.,2.,2.,1.); }`;
const FS = `varying vec3 vC; varying vec2 vK; void main(){ vec2 q=gl_PointCoord*2.-1.; float a;
  if(vK.x>.5){ float y=q.y*.5+.5; a=exp(-q.x*q.x*(22.+40.*(1.-y)))*pow(1.-y,1.6)*smoothstep(0.,.05,y)*.20; } else { float r=dot(q,q); a=exp(-r*4.2)*1.15*(1.-r); } if(a<=0.) discard; gl_FragColor=vec4(vC*a,0.); }`;
/* 消える順。山の村から海の方へ。[x, z, 半分の幅, 半分の奥行き, 向き(度), 通りの間, 消える時, 濃さ] */
const TOWNS = [
  [-900, 2250, 130, 90, 20, 60, .0, .5], [250, 3350, 210, 120, 62, 70, .25, .5], [950, 5250, 150, 120, 30, 64, .1, .55], [1700, 3750, 230, 190, 8, 74, .5, .6], [1650, 6350, 240, 170, 25, 74, .35, .6], [650, 2450, 120, 110, 0, 60, .3, .45],
  [2150, 2650, 160, 110, 40, 64, .8, .45], [2600, 5150, 170, 110, 15, 66, .9, .5], [3700, 6100, 190, 210, 75, 70, 1.0, .5], [5350, 6150, 330, 260, 20, 78, 1.3, .7], [6050, 7250, 170, 330, 12, 72, 1.1, .6], [5300, 7550, 210, 190, 50, 70, .95, .5],
  [1950, -450, 190, 110, 20, 66, 1.6, .5], [2750, 700, 260, 120, 42, 70, 1.8, .55], [4450, 1450, 130, 330, 130, 70, 2.1, .6],
  [3650, 4330, 640, 300, 14, 92, 2.9, .85], [3350, 2250, 420, 420, 28, 88, 3.7, .85], [4250, 2950, 560, 480, 33, 92, 4.5, 1.0], [4950, 2450, 380, 330, 24, 86, 5.2, .95], [5650, 2850, 260, 130, 32, 62, 5.9, 1.0]
];
const ROADS = [[[1700, 3000], [1700, 4900], 2.6], [[3150, 1650], [3720, 2700], 3.6], [[3720, 2700], [5300, 3450], 4.2], [[3900, 5050], [5050, 6000], 2.2], [[5050, 6000], [5350, 6900], 1.9], [[6330, 4420], [6440, 5780], 5.6], [[6440, 5780], [6900, 7000], 2.3], [[2900, 4330], [4800, 4420], 3.3], [[4800, 4420], [5500, 4560], 5.4]];
/* 沖のいか釣り船。水平線に並ぶ、白い灯の列 */
const BOATS = 34;
function sow() {
  const rnd = seeded(1976), P = [], L = [], C = [], thin = few ? .6 : 1, h = (x, z) => groundAt(x, z), dry = (x, z) => h(x, z) > 1.3 && Math.abs(h(x + 30, z) - h(x - 30, z)) < 26 && Math.abs(h(x, z + 30) - h(x, z - 30)) < 26;
  const put_ = (x, y, z, e, off, c, kind = 0) => { P.push(x, y, z); L.push(e, off, kind, rnd()); C.push(c[0], c[1], c[2]); };
  const late = off => off + (rnd() < .07 ? .25 + 1.1 * rnd() : .16 * rnd()), win = () => rnd() < .68 ? WARM : TUBE;
  for (const [x, z, w, d, a_, gap, off, den] of TOWNS) {
    const a = a_ * PI / 180, c = Math.cos(a), s = Math.sin(a), one = (u, v, lamp) => { const r = (u / w) ** 2 + (v / d) ** 2, X = x + u * c - v * s, Z = z + u * s + v * c; if (rnd() > den * thin * Math.exp(-r * 1.15) * (lamp ? .62 : .9) || !dry(X, Z)) return; if (lamp) put_(X, h(X, Z) + 7, Z, 1.5 + .5 * rnd(), off + .10 * rnd(), rnd() < .8 ? MERC : WARM); else put_(X, h(X, Z) + 2.5 + (rnd() < .12 ? 6 * rnd() : 0), Z, .22 + .75 * rnd() ** 2, late(off), win()); };
    for (let u = -w * 1.3; u <= w * 1.3; u += gap) for (let v = -d * 1.3; v <= d * 1.3; v += 15) { const k = (rnd() - .5) * 5, n = Math.round(v / 15); if (n % 3 === 0) one(u + k, v, 1); one(u + (rnd() < .5 ? -1 : 1) * (9 + 14 * rnd()), v + 9 * rnd(), 0); }
    for (let v = -d * 1.3; v <= d * 1.3; v += gap * 1.45) for (let u = -w * 1.3; u <= w * 1.3; u += 15) { const n = Math.round(u / 15); if (n % 3 === 0) one(u, v, 1); if (rnd() < .6) one(u + 9 * rnd(), v + (rnd() < .5 ? -1 : 1) * (9 + 14 * rnd()), 0); }
  }
  for (const [A, B, off] of ROADS) { const d = Math.hypot(B[0] - A[0], B[1] - A[1]); for (let s = 0; s < d; s += 52) { const k = s / d, x = lerp(A[0], B[0], k) + 30 * Math.sin(k * 5), z = lerp(A[1], B[1], k); if (dry(x, z)) put_(x, h(x, z) + 8, z, 1.5, off + .5 * k, MERC); } }
  for (let i = 0; i < BOATS; i++) { const a = lerp(28, 128, (i + .8 * rnd()) / BOATS) * PI / 180, r = 9000 + 9000 * rnd(), x = 6200 + Math.sin(a) * r, z = 3600 - Math.cos(a) * r, off = 6.5 - 4.6 * (r - 9000) / 9000 + .7 * rnd(), e = 16 + 16 * rnd(); put_(x, 9, z, e, off, DECK); put_(x, 0, z, e, off, DECK, 1); }
  if (typeof REFINERY !== 'undefined') for (const q of REFINERY.lamps()) put_(q[0], q[1], q[2], 1.1 + .6 * rnd(), 6.7 + .5 * rnd(), rnd() < .75 ? MERC : WARM);
  S.n = P.length / 3; const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); G.setAttribute('aL', new THREE.BufferAttribute(new Float32Array(L), 4)); G.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(C), 3));
  return G;
}
const uT = { value: -1 }, uPx = { value: 1 }, uK = { value: 1 };
function town() {
  if (!S.m) { const M = new THREE.ShaderMaterial({ uniforms: { uT, uPx, uK }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }); S.m = new THREE.Points(sow(), M); S.m.frustumCulled = false; S.m.renderOrder = 2; S.m.userData.land = 1; } uPx.value = renderer.getPixelRatio(); scene.add(S.m); return S.m;
}
/* 灯りの残り(0〜1)。町の上のもやの明るさに使う */
const left_ = (t, a, b) => t < 0 ? 1 : 1 - smooth((t - a) / (b - a));
function out(t) { S.t = t; uT.value = t; if (S.m) S.m.visible = t < 60; }
/* もやの色と強さを、毎コマ渡す */
function paint() { const L = S.glow.slice().sort((a, b) => b.k / (b.r || 40) - a.k / (a.r || 40)); for (let i = 0; i < MAX; i++) { const q = L[i]; if (q && q.k > 0) { uG.value[i].set(...q.p, q.r || 40); uC.value[i].set(...q.c).multiplyScalar(q.k); } else uG.value[i].w = 0; } }
/* 町の上に広がるもや。강한 세 곳만 */
const SKYGLOW = [[[4250, 30, 2800], 950, 7.5, 3.4, 5.9], [[3600, 30, 4300], 620, 3, 2.9, 3.3], [[5600, 30, 6300], 480, 2, 1.2, 1.9]];
const sheen = t => SKYGLOW.map(([p, r, k, a, b]) => ({ p, r, k: k * left_(t, a, b), c: [.95, .86, .66] })).filter(q => q.k > .01);
function clear() { S.glow.length = 0; paint(); if (S.m) scene.remove(S.m); S.t = -1; uT.value = -1; }
const off0 = REALM.off; REALM.off = () => { S.on = false; clear(); off0(); };
return { S, ID, TOWNS, GLSL, U: { uGlw: uG, uGlwC: uC }, halo, town, out, paint, sheen, clear };
})();
