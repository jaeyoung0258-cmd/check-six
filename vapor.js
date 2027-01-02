'use strict';
/* ==================================================================
   높은 하늘의 비행운。엔진에서 나온 김이 얼어서、지나온 길에 하얀 줄로 남는다(2편 임무 8)
   길을 따라 안개 기둥을 이어 놓는다。기둥은 가운데가 짙고 밖으로 옅어지므로、눈길이 지나는 동안 쌓이는 양을 식 하나로 구한다(smoke.js 처럼 안을 여러 걸음으로 나누어 걷지 않는다)
     밖에서는 흰 줄로 보이고、안에 들어가면 앞이 안 보인다。줄 속의 기체는 배경보다 덜 가려져서、가까워지면 그림자로 떠오른다
     VAPOR.on(o, 종류)     그 기체에 줄을 단다。종류는 KIND 의 이름
     VAPOR.step()          지나온 길을 적는다(매 걸음)
     VAPOR.draw()          그리기 전에 한 번。기둥을 다시 늘어놓는다
     VAPOR.at(p)           그 자리의 짙기(0〜1)。누가 줄 속에 있는지는 이것으로 안다
     VAPOR.cut(o)          줄이 거기서 끊긴다(떨어질 때)     VAPOR.off()
     VAPOR.S.keep = 1      지나온 길을 버리지 않고 모아 둔다     VAPOR.sky()  모아 둔 하늘을 통째로 그린다(끝나는 장면)
   ================================================================== */
const VAPOR = (() => {
/* 기둥의 종류。r 처음 굵기, 다 퍼진 굵기, 퍼지는 거리(m)   k 짙기(1m 마다)   in 나타나기 시작하는 거리와 다 나타난 거리   out 옅어지기 시작하는 거리와 다 사라진 거리   n 무늬의 크기(m)   z, y 기체의 어디에서 나오나 */
const PIPE = [
  { r: [.9, 7.5, 210], k: .34, in: [16, 60], out: [230, 560], n: 21 },          // 0 B-52 의 엔진 한 쌍
  { r: [5, 23, 900], k: .085, in: [110, 420], out: [7600, 9800], n: 74 },       // 1 두 줄로 뭉친 것
  { r: [.45, 4.6, 420], k: .46, in: [12, 70], out: [2100, 3400], n: 14 },       // 2 팬텀
  { r: [.35, 3.7, 420], k: .50, in: [10, 60], out: [2100, 3400], n: 12 },       // 3 미그
  { r: [5, 30, 1500], k: .075, in: [110, 420], out: [9e4, 1e5], n: 96 },        // 4 모아 둔 굵은 줄
  { r: [.6, 12, 2600], k: .095, in: [12, 90], out: [9e4, 1e5], n: 30 }          // 5 모아 둔 가는 줄
];
const KIND = { b52: [[0, 10.4, -.4], [0, -10.4, -.4], [0, 18.3, 0], [0, -18.3, 0], [1, 14.4, -.4], [1, -14.4, -.4]], f4: [[2, 0, 0]], mig: [[3, 0, 0]] };
const KEPT = { b52: [[4, 14.4, -.4], [4, -14.4, -.4]], f4: [[5, 0, 0]], mig: [[5, 0, 0]] };
const MAX = 1600, REACH = 2.15, S = { L: [], n: 0, in_: 0, keep: 0, old: [], all: null }; let mesh = null, U = null, B = null, geo = null;
const LOW = few && (prefs.gfx === 'auto' ? LEVEL0 : +prefs.gfx) < 1;
const COMMON = `uniform vec4 uP[${PIPE.length * 2}]; flat varying vec4 fA,fB,fM,fN,fK,fQ; varying vec3 vX; varying float vZ; float rad(float s,vec4 q){ return q.x+(q.y-q.x)*(1.-exp(-max(s,0.)*q.z)); }`;
const VS = `attribute vec4 iA,iB,iM,iN; ${COMMON}
  /* iA, iB: 두 끝과、기체에서 거기까지의 거리  iM, iN: 이웃한 기둥과 만나는 면과 종류、주인 */
  void main(){ int k=int(iM.w+.5); fK=uP[k*2]; fQ=uP[k*2+1]; fA=iA; fB=iB; fM=iM; fN=iN; vec3 T=iB.xyz-iA.xyz; float L=length(T); T/=max(L,1e-4); vec3 N=normalize(cross(T,abs(T.y)<.92?vec3(0.,1.,0.):vec3(1.,0.,0.))),D=cross(T,N); float R=${REACH.toFixed(2)}*max(rad(iA.w,fK),rad(iB.w,fK)),ca=max(dot(T,iM.xyz),.3),cb=max(dot(T,iN.xyz),.3);
    float x=position.x<0.?-R*sqrt(max(0.,1.-ca*ca))/ca:L+R*sqrt(max(0.,1.-cb*cb))/cb; vX=iA.xyz+T*x+(N*position.y+D*position.z)*2.*R; vec4 mv=viewMatrix*vec4(vX,1.); vZ=-mv.z; gl_Position=projectionMatrix*mv; }`;
const FS = `precision highp float; precision highp sampler3D; uniform highp sampler2D uDepth; uniform sampler2D uCloud; uniform sampler3D uDet; uniform vec2 uNF,uInv; uniform float uSee,uThin[4]; uniform vec3 uL,uSunC,uSkyE; ${COMMON}
  const mat3 TW=mat3(-0.8625,-0.1745,-0.4750,-0.1397,-0.8201,0.5549,-0.4863,0.5450,0.6830);      // 무늬를 비스듬히 읽는다. 곧은 줄이 무늬의 축과 나란하면 84m 마다 같은 점이 되풀이된다
  float E(float x){ float a=x*x; return sign(x)*sqrt(max(0.,1.-exp(-a*(1.2732+.147*a)/(1.+.147*a)))); }
  void main(){
    vec3 ro=cameraPosition,rd=vX-ro; float far=length(rd); rd/=far; vec3 T=fB.xyz-fA.xyz; float L=length(T); T/=L; vec3 o=ro-fA.xyz; float t0=0.,t1=far;
    float d=dot(rd,fM.xyz),e=dot(o,fM.xyz); if(abs(d)>1e-6){ float t=-e/d; if(d>0.) t0=max(t0,t); else t1=min(t1,t); } else if(e<0.) discard;
    d=dot(rd,fN.xyz); e=dot(ro-fB.xyz,fN.xyz); if(abs(d)>1e-6){ float t=-e/d; if(d>0.) t1=min(t1,t); else t0=max(t0,t); } else if(e>0.) discard;
    vec2 u=gl_FragCoord.xy*uInv; float w=texture2D(uDepth,u).r,z=w>=1.?1e6:(uNF.x*uNF.y)/((uNF.y-uNF.x)*(1.-w)+uNF.x); t1=min(t1,z/vZ*far); if(t1<=t0) discard;      // 물체에 가리는 데서 멈춘다
    float in_=uThin[int(fN.w+.5)],sig=fQ.x*mix(1.,.26,in_)*uSee,oT=dot(o,T),dT=dot(rd,T); vec3 op=o-T*oT,dp=rd-T*dT; float a=max(dot(dp,dp),1e-7),sa=sqrt(a),b=dot(op,dp),c=dot(op,op),tm=-b/a;
    /* ts: 빛이 주로 돌아오는 깊이。밖에서 보면 기둥의 겉、안에서는 눈앞(기둥을 이은 자리가 보이지 않게、어느 도막에서나 같은 깊이로) */
    float r=rad(mix(fA.w,fB.w,clamp((oT+dT*clamp(tm,t0,t1))/L,0.,1.)),fK),te=max(t0,tm-r*1.15/sa),ts=mix(clamp(tm,te,min(te+1.25/sig,t1)),34.,in_),s=mix(fA.w,fB.w,clamp((oT+dT*clamp(tm,te,min(te+1.25/sig,t1)))/L,0.,1.)); r=rad(s,fK);
    /* 나타나고 옅어지는 정도는、눈길이 지나는 동안을 셋으로 나누어 고른다(속에서 앞을 보면 길게 지나므로) */
    float wa=max(t0,tm-1.5*r/sa),wb=max(wa+.01,min(t1,tm+1.5*r/sa)); vec3 wt=vec3(.12,.5,.88)*(wb-wa)+wa,ws=mix(vec3(fA.w),vec3(fB.w),clamp((oT+dT*wt)/L,0.,1.)),wv=smoothstep(vec3(fK.w),vec3(fQ.y),ws)*(1.-smoothstep(vec3(fQ.z),vec3(fQ.w),ws)); float win=dot(wv,vec3(.3333));
    if(win<.002) discard; float nl=1./(fK.y*3.3),lod=clamp(log2(ts*.0016*nl*64.),0.,5.); vec3 Q=TW*(ro+rd*ts);
    float n1=textureLod(uDet,Q*nl*.9+fN.w*.37,lod).r,n2=textureLod(uDet,Q*nl*2.7+.31,lod+.6).g,n3=textureLod(uDet,(Q+TW*uL*fK.y*.30)*nl*.9+fN.w*.37,lod).r,ax=mix(.15,1.,smoothstep(.012,.15,a)),bump=((n1-.5)*1.9+(n2-.5)*.95)*mix(1.,.45,in_)*ax;      // ax 기둥을 세로로 들여다볼 때는 무늬가 동그라미로 겹쳐 보이므로 죽인다
    float m=(c-b*b/a)/(r*r)+bump,tau=sig*win*r*.8862/sa*(E(sa*(t1-tm)/r)-E(sa*(t0-tm)/r))*exp(-max(m,-.6)); float al=1.-exp(-tau); if(fM.w>3.5) al*=clamp(r/(ts*.0019),0.,1.); if(al<.003) discard;      // 모아 둔 줄은 까마득히 먼 데까지 이어져서, 화소보다 가늘어지면 그만큼 옅게
    vec3 n=op+dp*mix(min(ts,tm-.55*r/sa),ts,in_); n/=max(length(n),1e-3); float l=dot(n,uL)*mix(1.,.25,in_)+(n1-n3)*1.7*ax,lit=smoothstep(-1.05,.95,l),g=max(dot(rd,uL),0.); vec3 sc=mix(uSunC,vec3(dot(uSunC,vec3(.30,.55,.15))),.14+.62*in_),C=sc*(mix(.030,.235,lit)+.12*pow(g,6.)*mix(1.,.5,in_))+uSkyE*vec3(.88,.98,1.13)*(.27+.10*n.y-.02*lit);
    if(in_>.01){ /* 줄 속。눈앞과 저만치에서 덩이가 뒤로 흘러간다 */ float m1=textureLod(uDet,TW*(ro+rd*16.)*nl*2.1+.13,0.).g,m2=textureLod(uDet,TW*(ro+rd*78.)*nl*.8+.57,0.).r,m3=textureLod(uDet,TW*(ro+rd*150.)*nl*.5+.21,0.).r; C*=mix(1.,.80+.95*((m1-.5)*.30+(m2-.5)*.62+(m3-.5)*.50)+.20*g,in_); } else C*=1.+(n2-.5)*.30*ax; float V=ts*vZ/far; vec4 k=texture2D(uCloud,u); float cv=mix(1.,k.z,smoothstep(.72,1.35,V/max(k.w,1.)))*exp(-ts/60000.); al*=cv; gl_FragColor=vec4(C*al,al); }`;
function make() {
  geo = new THREE.InstancedBufferGeometry(); const b = new THREE.BoxGeometry(1, 1, 1); geo.setAttribute('position', b.attributes.position); geo.setIndex(b.index); B = {}; for (const k of ['iA', 'iB', 'iM', 'iN']) { const a = B[k] = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); }
  const P = []; for (const q of PIPE) P.push(new THREE.Vector4(q.r[0], q.r[1], 1 / q.r[2], q.in[0]), new THREE.Vector4(q.k, q.in[1], q.out[0], q.out[1]));
  U = { ...fx.deep, uDet: { value: clouds.det }, uP: { value: P }, uSee: { value: 1 }, uThin: { value: [0, 0, 0, 0] }, uL: { value: new THREE.Vector3(0, 1, 0) } };
  mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, depthTest: false, depthWrite: false, side: THREE.BackSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.visible = false; fxScene.add(mesh);
  /* 기체 앞에 겹칠 때(post.js 의 atop)는 옅게。그래서 흰 속에서도 가까운 기체는 그림자로 보인다 */
  mesh.onBeforeRender = () => { U.uSee.value = U.uDepth.value === post.targets.craft?.depthTexture ? S.see : 1; mesh.material.uniformsNeedUpdate = true; };
}
/* ---------- 길 ---------- */
const turnOf = o => o.ward ? .012 : .045, stepOf = o => o.ward ? 1400 : 150;      // 이만큼 꺾이거나 이만큼 나아가면 한 점을 적는다
function on(o, kind) { off_(o); const own = kind === 'b52' ? S.L.filter(T => T.kind === 'b52').length : 3; S.L.push({ o, kind, own, P: [], s: 0, live: 1 }); if (!mesh) make(); }
/* 버릴 점을 모아 둔다。곧은 데는 드문드문 */
const store = (T, a) => { const A = T.gone ||= [], b = A.at(-1); if (!b || a.w !== b.w || a.s - b.s > (T.kind === 'b52' ? 900 : 400) || T.kind !== 'b52' && between(a.f, b.f) > .11) A.push(a); };
const close_ = T => { if (!S.keep || T.P.length < 2) return; for (const a of T.P) store(T, a); if (T.live) store(T, { ...mark(T.o, T.s), w: 0 }); if (T.gone.length > 1) S.old.push({ kind: T.kind, own: T.own, P: T.gone, s: T.gone.at(-1).s }); T.gone = null; };
const off_ = o => { for (const T of S.L) if (T.o === o) close_(T); S.L = S.L.filter(T => T.o !== o); };
const mark = (o, s, w = 0) => ({ p: [...o.pos], f: [...o.f], r: cross(o.f, o.cu || o.u), u: [...(o.cu || o.u)], s, w });      // w 1 폭격기의 줄 속. 전투기가 거기서 끄는 줄은 안 그린다  2 곧게만 난 길. 모아 둔 하늘에는 안 넣는다
/* 벌써 오래 날아온 것처럼、곧은 길을 뒤로 깔아 둔다 */
function lay(o, far) { const T = S.L.find(T => T.o === o); if (!T) return; const m = mark(o, 0); T.s = 0; T.P = [{ ...m, p: mad(o.pos, o.f, -far), s: -far }, m]; }
function step() { for (const T of S.L) { const o = T.o, a = T.P.at(-1); if (!T.live) continue; if (!o.alive && !o.ward || o.sunk || o.hide_) { T.live = 0; continue; } if (!a) { T.P.push(mark(o, 0)); T.s = 0; continue; } const d = len(sub(o.pos, a.p)); if (d > 900 + stepOf(o)) { const l = T.live; T.live = 0; close_(T); T.live = l; T.P = [mark(o, 0)]; T.s = 0; continue; } T.s = a.s + d; const w = T.kind !== 'b52' && at(o.pos) > .35 ? 1 : o.dim ? 2 : 0; if (d > stepOf(o) || d > 14 && between(o.f, a.f) > turnOf(o) || w !== a.w) T.P.push(mark(o, T.s, w)); const far = PIPE[KIND[T.kind].at(-1)[0]].out[1]; while (T.P.length > 2 && T.s - T.P[1].s > far) { const a = T.P.shift(); if (S.keep) store(T, a); } } }
function cut(o) { const T = S.L.find(T => T.o === o); if (T) T.live = 0; }
/* ---------- 늘어놓기 ---------- */
/* 점을 이은 길 L 을 기둥으로 늘어놓는다 */
function tube(T, L, K, n) {
  const A = B.iA.array, D = B.iB.array, M = B.iM.array, N = B.iN.array;
  for (const [k, z, y] of K) {
    const Q = PIPE[k], W = []; for (const a of L) { const age = T.s - a.s; W.push([add(a.p, add(mul(a.r, z), mul(a.u, y))), age, a.w]); } const d = []; for (let i = 0; i + 1 < W.length; i++) d.push(norm(sub(W[i + 1][0], W[i][0])));
    for (let i = W.length - 2; i >= 0 && n < MAX; i--) { const a = W[i], b = W[i + 1]; if (a[2] === 1 || a[2] && k > 3 || b[1] > Q.out[1] || a[1] < Q.in[0] || len(sub(a[0], b[0])) < .5) continue; const m0 = i ? norm(add(d[i - 1], d[i])) : d[i], m1 = i + 1 < d.length ? norm(add(d[i], d[i + 1])) : d[i]; A.set([...a[0], a[1]], n * 4); D.set([...b[0], b[1]], n * 4); M.set([...m0, k], n * 4); N.set([...m1, T.own], n * 4); n++; }
  }
  return n;
}
function seal(n) { geo.instanceCount = S.n = n; mesh.visible = n > 0; for (const k in B) { B[k].updateRange.count = Math.max(4, n * 4); B[k].needsUpdate = true; } }
/* 싸우는 동안 그려진 하늘을 통째로。한 번만 늘어놓는다 */
function sky() { for (const T of S.L) close_(T); S.L = []; S.all = S.old; S.old = []; if (!mesh) make(); let n = 0; for (const T of S.all.sort((a, b) => (b.kind === 'b52') - (a.kind === 'b52'))) n = tube(T, T.P, KEPT[T.kind], n); U.uThin.value = [0, 0, 0, 0]; seal(n); return n; }
function draw() {
  if (!mesh) return; if (S.all) { U.uL.value.set(SUN.x, SUN.y, SUN.z).normalize(); S.see = .5; S.in_ = 0; return; } let n = 0; for (const T of S.L) {
    const L = T.P.slice(); if (T.live) { const v = vis(T.o), m = mark(T.o, T.s); if (v.pos) { m.p = [...v.pos]; if (v.r) { m.r = v.r; m.u = v.u; } } L.push(m); } if (L.length < 2) continue;
    n = tube(T, L, KIND[T.kind], n);
  }
  seal(n); if (!n) return; U.uL.value.set(SUN.x, SUN.y, SUN.z).normalize();
  /* 눈이 어느 줄 속에 있나。들어간 줄만 엷게 해서、바로 앞은 보이게 */
  const own = [0, 0, 0, 0]; for (const T of S.L) if (T.kind === 'b52') own[T.own] = Math.max(own[T.own], dense(T, view.pos)); for (let i = 0; i < 4; i++) U.uThin.value[i] += (smooth(clamp(own[i] * 2.2, 0, 1)) - U.uThin.value[i]) * .22; S.in_ = Math.max(...own); S.see = lerp(.50, .34, clamp(S.in_ * 2, 0, 1));
}
/* 굵은 두 줄만 센다 */
function dense(T, p) { let k = 0; const q = PIPE[1], n = T.P.length; for (let i = 0; i < n; i++) { const a = T.P[i], b = i + 1 < n ? T.P[i + 1] : T.live ? { p: T.o.pos, s: T.s } : null; if (!b) break; const d = sub(b.p, a.p), L = len(d); if (L < 1) continue; const f = mul(d, 1 / L), x = dot(sub(p, a.p), f); if (x < 0 || x > L) continue; const age = T.s - (a.s + x), r = q.r[0] + (q.r[1] - q.r[0]) * (1 - Math.exp(-age / q.r[2])), e = sub(sub(p, a.p), mul(f, x)), z = dot(e, a.r), y2 = dot(e, e) - z * z, w = smooth(clamp((age - q.in[0]) / (q.in[1] - q.in[0]), 0, 1)) * (1 - smooth(clamp((age - q.out[0]) / (q.out[1] - q.out[0]), 0, 1))); let g_ = 0; for (const c of [14.4, -14.4]) g_ += Math.exp(-((z - c) ** 2 + y2) / (r * r)); k = Math.max(k, Math.min(1, g_) * w); } return k; }
const at = p => { let k = 0; for (const T of S.L) if (T.kind === 'b52') k = Math.max(k, dense(T, p)); return k; };
function off() { S.L = []; S.old = []; S.all = null; S.keep = 0; S.n = 0; if (mesh) { mesh.visible = false; geo.instanceCount = 0; } if (U) U.uThin.value = [0, 0, 0, 0]; }
return { S, PIPE, KIND, on, lay, step, draw, sky, at, dense, cut, drop: off_, off };
})();
