'use strict';
/* ==================================================================
   体積で描く物:再燃焼の炎、強く引いた時に翼の上へ湧く水蒸気、排気のかげろう
   それぞれを囲む箱の中で視線に沿って光を積み上げるので、真後ろから見ても形が崩れない
   ================================================================== */
const BOX_VS = `uniform vec3 uCam; varying vec3 vL; varying float vZ; void main(){ vL=position*vec3(1.); vec4 mv=modelViewMatrix*vec4(position,1.); vZ=-mv.z; gl_Position=projectionMatrix*mv; }`;
const BOX_FS = `uniform highp sampler2D uDepth; uniform sampler2D uNoise,uCloud; uniform vec2 uNF,uInv; uniform vec3 uCam,uLo,uHi; uniform float uTime; varying vec3 vL; varying float vZ;
  bool span(out vec3 ro,out vec3 rd,out float t0,out float t1){ ro=uCam; vec3 v=vL-uCam; float L=length(v); rd=v/L; vec3 a=(uLo-ro)/rd,b=(uHi-ro)/rd,lo=min(a,b),hi=max(a,b); t0=max(0.,max(lo.x,max(lo.y,lo.z))); t1=min(hi.x,min(hi.y,hi.z));
    vec2 u=gl_FragCoord.xy*uInv; float d=texture2D(uDepth,u).r,z=d>=1.?1e6:(uNF.x*uNF.y)/((uNF.y-uNF.x)*(1.-d)+uNF.x); t1=min(t1,z/vZ*L); return t1>t0; }
  float cover(){ vec4 k=texture2D(uCloud,gl_FragCoord.xy*uInv); return mix(1.,k.z,smoothstep(.72,1.35,vZ/k.w)); }
  float ign(){ return fract(52.9829189*fract(dot(gl_FragCoord.xy+mod(uTime*60.,64.)*5.588,vec2(.06711056,.00583715)))); }`;
/* 翼の形(水蒸気の湧く所)。前縁x・後縁x・上面y を、半幅の55%と85%で測った値: [前55, 前85, 後55, 後85, 上55, 上85] */
const WING = { p51: [1.68, 1.58, -.19, .09, -.08, .02], yak9p: [.47, .33, -1.23, -.91, -.21, -.08], f86: [.71, -.62, -1.70, -2.54, -.37, -.30], mig15: [.12, -1.02, -1.84, -2.57, -.06, -.13], f5e: [-1.03, -1.79, -3.00, -2.99, -.50, -.52], mig21: [-.50, -2.14, -3.48, -3.46, -.05, -.09], f16c: [.45, -.60, -2.38, -2.38, .09, .05], mig29: [.22, -1.29, -2.91, -3.20, .03, -.06],
  mig17: [-1.09, -2.34, -3.51, -4.17, -.01, -.12], mig19s: [-.58, -2.65, -3.45, -4.65, .03, -.11], f4e: [.25, -1.75, -3.71, -4.12, -.68, -.55], f4d: [.25, -1.75, -3.71, -4.12, -.68, -.55], mig23: [-.62, -2.39, -2.95, -4.23, .45, .34], su25: [.22, -.59, -1.93, -1.89, .24, .20], fa50: [.36, -.62, -2.03, -2.03, .15, .10], f15k: [.50, -1.49, -3.70, -4.03, .56, .50], kf21: [.66, -.72, -3.19, -2.91, .06, 0],
  il10: [.64, .19, -1.54, -1.37, -.05, .15], f5a: [-1.05, -1.78, -2.97, -2.96, -.50, -.52], a37: [.58, .58, -1.03, -.86, .13, .18], su7: [.01, -2.66, -2.56, -4.57, -.11, -.20], a5: [-.04, -2.08, -2.76, -3.92, -.01, -.14], f35a: [.67, -.43, -3.12, -2.75, .16, .10] };
/* 付け根の張り出し(ストレーキ)から出る渦: [始まりx, z, y, 濃さ] */
const LEX = { f16c: [3.5, .62, .12, 1], fa50: [3.1, .60, .18, 1], mig29: [4.0, .85, .10, 1], kf21: [4.2, .85, .10, .9], f35a: [3.8, 1.0, .22, .8], f15k: [2.4, 1.5, .60, .45], f5e: [1.2, 1.0, -.52, .85], f5a: [.9, .60, -.48, .45] };
const SUN3 = () => (SUN3.v || (SUN3.v = [0, 0, 0]), SUN3.v[0] = SUN.x, SUN3.v[1] = SUN.y, SUN3.v[2] = SUN.z, SUN3.v);
function makeBurn(noise) {
  const deep = fx.deep, base = { ...deep, uNoise: { value: noise }, uTime: airU.uTime }, jobs = [], group = new THREE.Group(), geo = new THREE.BoxGeometry(1, 1, 1);
  const boxMesh = (fs, blend, u) => {
    const m = new THREE.ShaderMaterial({ uniforms: { ...base, uCam: { value: new THREE.Vector3() }, uLo: { value: new THREE.Vector3() }, uHi: { value: new THREE.Vector3() }, ...u }, vertexShader: BOX_VS, fragmentShader: BOX_FS + fs, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: blend });
    const o = new THREE.Mesh(geo.clone(), m); o.frustumCulled = false; o.visible = false; o.matrixAutoUpdate = false; group.add(o); return o;
  };
  /* x,y,z 方向の軸と箱の大きさを入れる */
  const put = (o, pos, x, y, z, lo, hi) => {
    const u = o.material.uniforms; M4.makeBasis(A3[0].set(...x), A3[1].set(...y), A3[2].set(...z)); o.matrix.copy(M4).setPosition(...pos); const d = sub(view.pos, pos); u.uCam.value.set(dot(d, x), dot(d, y), dot(d, z)); u.uLo.value.set(...lo); u.uHi.value.set(...hi);
    const p = o.geometry.attributes.position, c = [lo, hi]; if (o.box !== lo.join() + hi.join()) { o.box = lo.join() + hi.join(); const s = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, c[s.getX(i) > 0 ? 1 : 0][0], c[s.getY(i) > 0 ? 1 : 0][1], c[s.getZ(i) > 0 ? 1 : 0][2]); p.needsUpdate = true; } o.visible = true;
  };
  /* 炎。明るい雲の前でも色が残るように、後ろの景色を少し隠しながら光る。くびれるたびに明るい節(ショックダイヤ)ができる */
  const flameFs = `uniform vec4 uF;                       // 長さ, 半径, 強さ, 種
    void main(){ vec3 ro,rd; float t0,t1; if(!span(ro,rd,t0,t1)) discard; const int N=${few ? 18 : 28}; float dt=(t1-t0)/float(N),t=t0+dt*(.5+(ign()-.5)*.45),T=0.; vec3 s=vec3(0.); float L=uF.x,R=uF.y;
      for(int i=0;i<N;i++){ vec3 p=ro+rd*t; t+=dt; float u=max(p.x,0.)/L,r=length(p.yz)/R; if(r>1.75||u>1.) continue; float a=atan(p.y,p.z),n=textureLod(uNoise,vec2(p.x*.11-uTime*4.3+uF.w,a*.15915*2.+uF.w*.37),0.).a,n2=textureLod(uNoise,vec2(p.x*.34-uTime*9.,a*.15915*3.+.4),0.).b;
        float w=mix(.97,.44,smoothstep(0.,.9,u))*(1.+(n-.5)*.7*u),k=p.x/(R*2.35),ph=fract(k)-.5,fade=smoothstep(-.02,.03,u)*smoothstep(1.,.5,u);
        float dia=exp(-ph*ph*20.-pow(r*(2.1+ph*ph*15.),2.))*exp(-u*2.0),body=exp(-pow(r/(w*.80),4.))*exp(-u*2.1),rim=exp(-pow((r-w*.95)*5.,2.))*exp(-u*1.7)*(.4+1.2*n),lace=exp(-pow((r-w*(.30+1.15*abs(ph)))*7.,2.))*exp(-u*2.4);
        s+=(vec3(1.,.42,.13)*body*.95+vec3(1.,.80,.52)*dia*4.6+vec3(1.,.26,.07)*rim*.75+vec3(.62,.46,1.)*lace*.38)*(.72+.56*n2)*fade; T+=(body*.9+dia*1.4+rim*.5)*fade; }
      float q=dt/R*uF.z,c=cover(); gl_FragColor=vec4(s*q*c,(1.-exp(-T*q*.62))*c*.86); }`;
  /* 翼の上の水蒸気。翼の形に沿って湧き、流れに引かれて筋になる。ストレーキのある機体は、付け根から渦の綱が後ろへ伸びる */
  const vaporFs = `uniform vec3 uSunC,uSkyE,uSunL; uniform vec4 uV,uY,uW,uL;      // uV: 前縁x(半幅の55%,85%), 後縁x  uY: 上面y(55%,85%), 翼端z  uW: 濃さ, 速さ, 0, 種  uL: 渦の始まり x,z,y, 濃さ
    float flow(vec3 p){ float q=uTime*uW.y; return textureLod(uNoise,vec2(p.x*.055+q,p.z*.40+p.y*.13+uW.w),0.).a*.60+textureLod(uNoise,vec2(p.x*.15+q*2.6,p.z*1.10+p.y*.5+.3),0.).a*.40; }
    float wet(vec3 p){ float z=abs(p.z),s=z/uY.z,d=0.; if(s<1.){ float k=(s-.55)/.30,le=uV.x+(uV.y-uV.x)*k,c=max(le-(uV.z+(uV.w-uV.z)*k),.7),x=(le-p.x)/c,y0=uY.x+(uY.y-uY.x)*k;
        if(x>0.&&x<2.5){ float h=(.09+.30*smoothstep(0.,1.3,x))*min(c*.45,1.),y=(p.y-y0-h*.6)/h,e=smoothstep(.02,.30,x)*smoothstep(2.4,.9,x)*exp(-y*y*1.7)*smoothstep(1.,.88,s)*smoothstep(.03,.36,s); d=e*smoothstep(.46-.10*uW.x,.74,flow(p)+.10*e); } }
      if(uL.w>0.){ float t=(uL.x-p.x)/5.4; if(t>0.&&t<1.4){ vec2 q=vec2(z,p.y)-vec2(uL.y+t*.75,uL.z+.10+t*.46); float R=mix(.06,.50,sqrt(t)),r=length(q)/R; if(r<2.2){ float n=textureLod(uNoise,vec2(p.x*.10+uTime*2.4,atan(q.y,q.x)*.15915*2.+p.x*.22),0.).a; d+=uL.w*exp(-r*r*1.5)*(.25+1.5*smoothstep(.36,.66,n))*smoothstep(0.,.10,t)*smoothstep(1.35,.55,t); } } }
      return d; }
    void main(){ vec3 ro,rd; float t0,t1; if(!span(ro,rd,t0,t1)) discard; const int N=NSTEP; float dt=(t1-t0)/float(N),t=t0+dt*(.5+(ign()-.5)*.6),A=0.; vec3 C=vec3(0.),sunv=mix(uSunC,vec3(dot(uSunC,vec3(.2126,.7152,.0722))),.62);      // 夕日で炎の色に見えないように、色を薄める
      for(int i=0;i<N;i++){ vec3 p=ro+rd*t; t+=dt; float d=wet(p); if(d<.004) continue; float a=(1.-A)*(1.-exp(-d*uW.x*2.7*dt)),l=exp(-(wet(p+uSunL*.12)+wet(p+uSunL*.34))*1.1); C+=a*(sunv*(.022+.20*l)+uSkyE*(.17+.10*l)); A+=a; if(A>.97) break; }
      if(A<.003) discard; float c=cover(); gl_FragColor=vec4(C*c,A*c); }`;
  /* 音の壁を越える時の、円すいの雲。前は薄く、後ろの端で急に切れる */
  const coneFs = `uniform vec3 uSunC,uSkyE,uSunL; uniform vec4 uC,uW;      // uC: 前の端x, 長さ, 後ろの半径, 濃さ  uW: 0, 0, 0, 種
    float veil(vec3 p){ float t=(uC.x-p.x)/uC.y; if(t<0.||t>1.) return 0.; float r=length(p.yz*vec2(1.10,1.)),R=mix(.45,uC.z,pow(t,.66)); if(r>R+1.) return 0.; float a=atan(p.y,p.z)*.15915,n=textureLod(uNoise,vec2(p.x*.07+uTime*1.7+uW.w,a*2.),0.).a*.6+textureLod(uNoise,vec2(p.x*.19+uTime*4.1,a*5.+r*.12),0.).a*.4,q=(r-R)/(.10+.26*t);
      return (exp(-q*q)*1.25+smoothstep(R,R*.70,r)*smoothstep(.45,.98,t)*.30)*smoothstep(0.,.42,t)*smoothstep(1.,.93,t)*(.10+1.45*smoothstep(.36,.72,n)); }
    void main(){ vec3 ro,rd; float t0,t1; if(!span(ro,rd,t0,t1)) discard; const int N=NSTEP; float dt=(t1-t0)/float(N),t=t0+dt*(.5+(ign()-.5)*.6),A=0.; vec3 C=vec3(0.),sunv=mix(uSunC,vec3(dot(uSunC,vec3(.2126,.7152,.0722))),.62);      // 夕日で炎の色に見えないように、色を薄める
      for(int i=0;i<N;i++){ vec3 p=ro+rd*t; t+=dt; float d=veil(p); if(d<.004) continue; float a=(1.-A)*(1.-exp(-d*uC.w*.85*dt)),l=exp(-(veil(p+uSunL*.5)+veil(p+uSunL*1.5))*1.0); C+=a*(uSunC*(.025+.19*l)+uSkyE*(.17+.10*l)); A+=a; if(A>.95) break; }
      if(A<.003) discard; float c=cover(); gl_FragColor=vec4(C*c,A*c); }`;
  const steps = n => fs => fs.replace('NSTEP', n), v4 = () => ({ value: new THREE.Vector4() }), OVER = THREE.OneMinusSrcAlphaFactor, sunL = () => ({ value: new THREE.Vector3() });
  const flames = Array.from({ length: few ? 4 : 8 }, () => boxMesh(flameFs, OVER, { uF: v4() })), vapor = Array.from({ length: few ? 2 : 3 }, () => boxMesh(steps(few ? 18 : 26)(vaporFs), OVER, { uV: v4(), uY: v4(), uW: v4(), uL: v4(), uSunL: sunL() })), cones = Array.from({ length: 2 }, () => boxMesh(steps(few ? 18 : 26)(coneFs), OVER, { uC: v4(), uW: v4(), uSunL: sunL() }));
  /* かげろう:小さな画面に「ずれ」だけを描き、仕上げで景色をずらす */
  const N = 60, wg = new THREE.InstancedBufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); wg.setIndex([0, 1, 2, 0, 2, 3]); const wA = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), wB = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); wg.setAttribute('aA', wA); wg.setAttribute('aB', wB);
  const warpM = new THREE.Mesh(wg, new THREE.ShaderMaterial({ uniforms: { ...base, uAsp: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: `attribute vec4 aA; attribute float aB; varying vec2 vP; varying float vA,vZ; void main(){ vec4 mv=viewMatrix*vec4(aA.xyz,1.); mv.xy+=position.xy*aA.w; vP=position.xy; vA=aB; vZ=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform highp sampler2D uDepth; uniform sampler2D uNoise; uniform vec2 uNF; uniform float uTime; varying vec2 vP; varying float vA,vZ; void main(){ float r=dot(vP,vP); if(r>1.) discard; if(vA<0.){ float q=sqrt(r),k=exp(-pow((q-.90)*17.,2.)); gl_FragColor=vec4(vP/max(q,.01)*k*vA,0.,0.); return; } vec2 u=gl_FragCoord.xy/vec2(textureSize(uDepth,0))*4.; float d=texture2D(uDepth,u).r,z=d>=1.?1e6:(uNF.x*uNF.y)/((uNF.y-uNF.x)*(1.-d)+uNF.x);
      vec2 n=texture2D(uNoise,vP*.21+vec2(vA*7.,-uTime*1.9)).rg+texture2D(uNoise,vP*.09+vec2(uTime*.8,vA*3.)).rg-1.; gl_FragColor=vec4(n*vA*(1.-r)*(1.-r)*clamp((z-vZ)/.6,0.,1.),0.,0.); }` })); warpM.frustumCulled = false; const warpScene = new THREE.Scene(); warpScene.add(warpM);
  fxScene.add(group); let wn = 0;
  return {
    warp: warpScene, get hot() { return wn; },
    begin() { for (const o of group.children) o.visible = false; wn = 0; this.f = 0; this.v = 0; this.c = 0; },
    /* 1機ぶんの炎。v:姿勢 thr:推力 k:拡大(リビュー用) */
    jet(type, v, thr, k = 1) {
      const L = LOOK[type], ab = L.flame && thr > .90 ? smooth((thr - .90) / .08) : 0, back = mul(v.n, -1); for (const [x, y, z, r] of L.jets) {
        const a = mad(mad(mad(v.pos, v.n, x * k), v.u, y * k), v.r, z * k); if (ab > .02 && this.f < flames.length) { const o = flames[this.f++], len_ = L.flame * 1.28 * k * (.65 + .35 * ab), R = r * k; put(o, a, back, v.u, cross(back, v.u), [-.10 * k, -R * 1.75, -R * 1.75], [len_, R * 1.75, R * 1.75]); o.material.uniforms.uF.value.set(len_, R * 1.02, (1.55 + rand(-.14, .14)) * ab, this.f * .27); }
        const far = len(sub(a, view.pos)); if (far < 260 && thr > .3) for (let i = 0; i < 7 && wn < N; i++) { const d = (1.2 + i * 2.4) * k; wA.array.set([...mad(a, back, d), (r * 1.5 + i * .23) * k], wn * 4); wB.array[wn++] = (ab ? .0062 : .0036) * (1 - i / 8) * clamp(30 / far, .25, 1.6); }
      }
    },
    /* 翼の上の水蒸気。amt 0..1 */
    mist(o, v, amt) {
      if (amt < .03 || this.v >= vapor.length) return; const G = WING[o.type], S = LOOK[o.type].tip[2], X = LEX[o.type], q = vapor[this.v++], u = q.material.uniforms, y0 = Math.min(G[4], G[5]), y1 = Math.max(G[4], G[5], X ? X[2] + .75 : -9), k = q => (q - .55) / .30, fore = Math.max(G[0] + (G[1] - G[0]) * k(.04), X ? X[0] : -99);
      put(q, v.pos, v.n, v.u, v.r, [Math.min(G[2], G[3]) - 3.2, y0 - .12, -S], [fore, y1 + .55, S]); u.uV.value.set(G[0], G[1], G[2], G[3]); u.uY.value.set(G[4], G[5], S, 0); u.uW.value.set(amt, .85, 0, (o.no || 1) * .37); u.uL.value.set(...(X || [0, 0, 0]), X ? X[3] * clamp(amt * 2.2, 0, 1) : 0); u.uSunL.value.set(dot(SUN3(), v.n), dot(SUN3(), v.u), dot(SUN3(), v.r));
    },
    /* 音の壁の雲。amt 0..1 */
    cone(o, v, amt) {
      if (amt < .02 || this.c >= cones.length) return; const G = WING[o.type], S = LOOK[o.type].tip[2], q = cones[this.c++], u = q.material.uniforms, a = G[0] - (G[1] - G[0]) * 1.2 + .8, b = Math.min(G[2], G[3]) - .5, R = Math.min(S * .98, 5.2) * (.82 + .18 * amt);
      put(q, v.pos, v.n, v.u, v.r, [b, -R - .7, -R - .7], [a, R + .7, R + .7]); u.uC.value.set(a, a - b, R, amt); u.uW.value.set(0, 0, 0, (o.no || 1) * .29); u.uSunL.value.set(dot(SUN3(), v.n), dot(SUN3(), v.u), dot(SUN3(), v.r));
    },
    ring(p, r, a) { if (wn < N && a > .01) { wA.array.set([...p, r], wn * 4); wB.array[wn++] = -.019 * a; } },      // 爆風。空気の壁が広がって景色がゆがむ
    end() { wg.instanceCount = wn; wA.needsUpdate = wB.needsUpdate = true; }
  };
}
